import crypto from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import { findUserByEmail, findUserById, toPublicUser, upsertUser } from '../db.js';
import {
  ADMIN_COOKIE_NAME,
  USER_COOKIE_NAME,
  getAdminEmail,
  getAdminPassword,
  getClearCookieOptions,
  getCookieOptions,
  requireCustomer,
  signToken,
  verifyToken,
} from '../middleware/auth.js';
import { isSmtpConfigured, sendOtpEmail, sendPasswordResetOtpEmail } from '../services/mailer.js';
import { isVnpayConfigured } from '../services/vnpay.js';
import type { User } from '../types.js';

export const authRouter = Router();

function generateOtp() {
  return String(crypto.randomInt(100000, 999999));
}

function getGoogleClientId() {
  return process.env.GOOGLE_CLIENT_ID?.trim() || '';
}

/** Cấu hình Auth công khai cho frontend biết có Google Client ID / Gmail SMTP hay chưa */
authRouter.get('/config', (_req, res) => {
  res.json({
    googleClientId: getGoogleClientId(),
    smtpConfigured: isSmtpConfigured(),
    vnpayConfigured: isVnpayConfigured(),
  });
});

/** Đăng ký tài khoản mới + gửi mã OTP xác nhận về email */
authRouter.post('/register', async (req, res) => {
  const fullName = String(req.body?.fullName ?? '').trim();
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const phone = String(req.body?.phone ?? '').trim();
  const password = String(req.body?.password ?? '');

  if (fullName.length < 2) {
    res.status(400).json({ error: 'Vui lòng nhập họ và tên (tối thiểu 2 ký tự).' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Địa chỉ email không hợp lệ.' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'Mật khẩu phải có tối thiểu 6 ký tự.' });
    return;
  }

  if (email === getAdminEmail().toLowerCase()) {
    res.status(409).json({ error: 'Email này đã được sử dụng. Vui lòng chọn email khác.' });
    return;
  }

  const existing = await findUserByEmail(email);
  if (existing && existing.verified) {
    res.status(409).json({ error: 'Email này đã được đăng ký. Vui lòng đăng nhập.' });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const otpCode = generateOtp();
  const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  const user: User = {
    id: existing?.id ?? `usr-${Date.now()}`,
    email,
    fullName,
    phone: phone || undefined,
    passwordHash,
    provider: 'local',
    verified: false,
    role: 'customer',
    otpCode,
    otpExpiresAt,
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  };

  await upsertUser(user);
  const mailResult = await sendOtpEmail(email, fullName, otpCode);

  res.status(201).json({
    requiresVerification: true,
    email,
    delivery: mailResult.delivery,
    message:
      mailResult.delivery === 'smtp'
        ? `Mã xác nhận 6 chữ số đã được gửi tới ${email}. Vui lòng kiểm tra hộp thư Gmail của bạn.`
        : `Đã tạo mã xác nhận 6 chữ số cho ${email} (chế độ thử nghiệm chưa cấu hình Gmail SMTP).`,
    ...(mailResult.delivery === 'local-preview' ? { devOtp: otpCode } : {}),
  });
});

/** Xác nhận mã OTP để kích hoạt tài khoản và đăng nhập luôn */
authRouter.post('/verify-email', async (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const code = String(req.body?.code ?? '').trim();

  if (!email || !/^\d{6}$/.test(code)) {
    res.status(400).json({ error: 'Vui lòng nhập đầy đủ mã xác nhận 6 chữ số.' });
    return;
  }

  const user = await findUserByEmail(email);
  if (!user) {
    res.status(404).json({ error: 'Không tìm thấy tài khoản với email này.' });
    return;
  }
  if (user.disabled) {
    res.status(403).json({ error: 'Tài khoản này đã bị tạm khóa. Vui lòng liên hệ bộ phận hỗ trợ.' });
    return;
  }
  if (user.verified) {
    res.status(400).json({ error: 'Tài khoản này đã được xác thực trước đó. Vui lòng đăng nhập.' });
    return;
  }
  if (!user.otpCode || user.otpCode !== code) {
    res.status(400).json({ error: 'Mã xác nhận không chính xác. Vui lòng kiểm tra lại email.' });
    return;
  }
  if (user.otpExpiresAt && new Date(user.otpExpiresAt).getTime() < Date.now()) {
    res.status(400).json({ error: 'Mã xác nhận đã hết hạn. Vui lòng yêu cầu gửi lại mã mới.' });
    return;
  }

  user.verified = true;
  user.otpCode = undefined;
  user.otpExpiresAt = undefined;
  await upsertUser(user);

  const token = signToken({ sub: user.id, email: user.email, role: user.role, fullName: user.fullName });
  res.clearCookie(ADMIN_COOKIE_NAME, getClearCookieOptions());
  res.cookie(USER_COOKIE_NAME, token, getCookieOptions());
  res.json({
    user: toPublicUser(user),
    token,
    message: 'Xác thực email thành công! Bạn đã đăng nhập vào Mộc Gia.',
  });
});

/** Gửi lại mã xác nhận OTP */
authRouter.post('/resend-otp', async (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const user = await findUserByEmail(email);
  if (!user) {
    res.status(404).json({ error: 'Không tìm thấy tài khoản với email này.' });
    return;
  }
  if (user.verified) {
    res.status(400).json({ error: 'Tài khoản này đã được xác thực trước đó.' });
    return;
  }

  const otpCode = generateOtp();
  user.otpCode = otpCode;
  user.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
  await upsertUser(user);

  const mailResult = await sendOtpEmail(user.email, user.fullName, otpCode);
  res.json({
    delivery: mailResult.delivery,
    message:
      mailResult.delivery === 'smtp'
        ? `Đã gửi lại mã xác nhận mới tới ${user.email}.`
        : `Đã tạo mã xác nhận mới cho ${user.email} (chế độ thử nghiệm).`,
    ...(mailResult.delivery === 'local-preview' ? { devOtp: otpCode } : {}),
  });
});

/** Đăng nhập bằng Email & Mật khẩu */
authRouter.post('/login', async (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');

  if (!email || !password) {
    res.status(400).json({ error: 'Vui lòng nhập email và mật khẩu.' });
    return;
  }

  const adminEmail = getAdminEmail();
  if (email === adminEmail.toLowerCase()) {
    if (password !== getAdminPassword()) {
      res.status(401).json({ error: 'Email hoặc mật khẩu chưa chính xác.' });
      return;
    }
    const token = signToken({ sub: 'admin-root', email: adminEmail, role: 'admin', fullName: 'Quản trị viên' });
    res.clearCookie(USER_COOKIE_NAME, getClearCookieOptions());
    res.cookie(ADMIN_COOKIE_NAME, token, getCookieOptions());
    res.json({
      authenticated: true,
      isAdmin: true,
      redirectTo: '/',
      user: {
        id: 'admin-root',
        email: adminEmail,
        fullName: 'Quản trị viên',
        provider: 'local',
        verified: true,
        disabled: false,
        role: 'admin',
        hasPassword: true,
        createdAt: new Date().toISOString(),
      },
      token,
    });
    return;
  }

  const user = await findUserByEmail(email);
  if (!user) {
    res.status(401).json({ error: 'Email hoặc mật khẩu chưa chính xác.' });
    return;
  }
  if (user.disabled) {
    res.status(403).json({ error: 'Tài khoản này đã bị tạm khóa. Vui lòng liên hệ bộ phận hỗ trợ.' });
    return;
  }

  if (user.provider === 'google' && !user.passwordHash) {
    res.status(400).json({ error: 'Tài khoản này đăng ký bằng Gmail. Vui lòng dùng nút “Đăng nhập bằng Gmail”.' });
    return;
  }

  const valid = user.passwordHash ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!valid) {
    res.status(401).json({ error: 'Email hoặc mật khẩu chưa chính xác.' });
    return;
  }

  if (!user.verified) {
    res.status(403).json({
      requiresVerification: true,
      email: user.email,
      error: 'Tài khoản chưa được xác thực email. Vui lòng nhập mã OTP đã gửi về email.',
    });
    return;
  }

  const token = signToken({ sub: user.id, email: user.email, role: user.role, fullName: user.fullName });
  res.clearCookie(ADMIN_COOKIE_NAME, getClearCookieOptions());
  res.cookie(USER_COOKIE_NAME, token, getCookieOptions());
  res.json({ user: toPublicUser(user), token });
});

/**
 * Đăng nhập bằng Gmail / Google OAuth 2.0
 * - Nếu backend có GOOGLE_CLIENT_ID: xác thực Google ID Token (`credential`) thật bằng google-auth-library.
 * - Nếu chưa cấu hình GOOGLE_CLIENT_ID (môi trường phát triển): cho phép đăng nhập nhanh với Gmail mô phỏng (`demoGmail`) để kiểm thử đầy đủ.
 */
authRouter.post('/google', async (req, res) => {
  const googleClientId = getGoogleClientId();
  const credential = req.body?.credential ? String(req.body.credential) : '';
  const demoGmail = req.body?.demoGmail as { email?: string; fullName?: string } | undefined;

  let email = '';
  let fullName = '';
  let googleId = '';
  let avatar: string | undefined;

  if (credential) {
    if (!googleClientId) {
      res.status(400).json({ error: 'Máy chủ chưa cấu hình GOOGLE_CLIENT_ID.' });
      return;
    }
    try {
      const client = new OAuth2Client(googleClientId);
      const ticket = await client.verifyIdToken({ idToken: credential, audience: googleClientId });
      const payload = ticket.getPayload();
      if (!payload?.email) {
        res.status(401).json({ error: 'Không thể đọc thông tin tài khoản Google.' });
        return;
      }
      email = payload.email.toLowerCase();
      fullName = payload.name || email.split('@')[0];
      googleId = payload.sub;
      avatar = payload.picture;
    } catch {
      res.status(401).json({ error: 'Mã xác thực Google không hợp lệ hoặc đã hết hạn.' });
      return;
    }
  } else if (demoGmail && !googleClientId) {
    const rawEmail = String(demoGmail.email ?? '').trim().toLowerCase();
    if (!/^[^\s@]+@gmail\.com$/.test(rawEmail)) {
      res.status(400).json({ error: 'Vui lòng nhập địa chỉ Gmail hợp lệ (kết thúc bằng @gmail.com).' });
      return;
    }
    email = rawEmail;
    fullName = String(demoGmail.fullName ?? '').trim() || rawEmail.split('@')[0];
    googleId = `demo-google-${rawEmail}`;
  } else {
    res.status(400).json({ error: 'Thiếu thông tin xác thực Gmail.' });
    return;
  }

  let user = await findUserByEmail(email);
  if (user?.disabled) {
    res.status(403).json({ error: 'Tài khoản này đã bị tạm khóa. Vui lòng liên hệ bộ phận hỗ trợ.' });
    return;
  }

  // Đăng nhập bằng Google OAuth thật (ID Token đã được Google xác thực email) -> kích hoạt và đăng nhập thẳng
  if (credential) {
    if (!user) {
      user = {
        id: `usr-${Date.now()}`,
        email,
        fullName,
        avatar,
        provider: 'google',
        googleId,
        verified: true,
        role: 'customer',
        createdAt: new Date().toISOString(),
      };
    } else {
      user.verified = true;
      user.otpCode = undefined;
      user.otpExpiresAt = undefined;
      user.googleId = user.googleId || googleId;
      if (avatar) user.avatar = avatar;
      if (!user.fullName && fullName) user.fullName = fullName;
    }

    await upsertUser(user);
    const token = signToken({ sub: user.id, email: user.email, role: user.role, fullName: user.fullName });
    res.clearCookie(ADMIN_COOKIE_NAME, getClearCookieOptions());
    res.cookie(USER_COOKIE_NAME, token, getCookieOptions());
    res.json({ user: toPublicUser(user), token, message: 'Đăng nhập bằng Gmail thành công!' });
    return;
  }

  if (!user || !user.verified) {
    const otpCode = generateOtp();
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    user = {
      id: user?.id ?? `usr-${Date.now()}`,
      email,
      fullName: user?.fullName || fullName,
      phone: user?.phone,
      address: user?.address,
      province: user?.province,
      passwordHash: user?.passwordHash,
      avatar: avatar || user?.avatar,
      provider: 'google',
      googleId: user?.googleId || googleId,
      verified: false,
      role: 'customer',
      otpCode,
      otpExpiresAt,
      createdAt: user?.createdAt ?? new Date().toISOString(),
    };
    await upsertUser(user);
    const mailResult = await sendOtpEmail(email, user.fullName, otpCode);
    res.status(202).json({
      requiresVerification: true,
      email,
      delivery: mailResult.delivery,
      message:
        mailResult.delivery === 'smtp'
          ? `Mã xác nhận 6 chữ số đã được gửi tới Gmail ${email}. Vui lòng kiểm tra hộp thư của bạn.`
          : `Đã tạo mã xác nhận 6 chữ số cho ${email} (chế độ thử nghiệm chưa cấu hình Gmail SMTP).`,
      ...(mailResult.delivery === 'local-preview' ? { devOtp: otpCode } : {}),
    });
    return;
  }

  user.googleId = user.googleId || googleId;
  if (avatar) user.avatar = avatar;
  if (!user.fullName && fullName) user.fullName = fullName;

  await upsertUser(user);
  const token = signToken({ sub: user.id, email: user.email, role: user.role, fullName: user.fullName });
  res.clearCookie(ADMIN_COOKIE_NAME, getClearCookieOptions());
  res.cookie(USER_COOKIE_NAME, token, getCookieOptions());
  res.json({ user: toPublicUser(user), token, message: 'Đăng nhập bằng Gmail thành công!' });
});

/** Kiểm tra phiên đăng nhập khách hàng hiện tại */
authRouter.get('/me', async (req, res) => {
  const token =
    (req.cookies?.[USER_COOKIE_NAME] as string | undefined) ||
    (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7).trim() : undefined);
  const payload = verifyToken(token);
  if (!payload) {
    res.json({ authenticated: false, user: null });
    return;
  }
  const user = await findUserById(payload.sub);
  if (!user || !user.verified || user.disabled) {
    res.json({ authenticated: false, user: null });
    return;
  }
  res.json({ authenticated: true, user: toPublicUser(user) });
});

/** Cập nhật hồ sơ khách hàng (họ tên, SĐT, địa chỉ, tỉnh/thành) */
authRouter.patch('/me', requireCustomer, async (req, res) => {
  const user = await findUserById(req.authUser!.sub);
  if (!user) {
    res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
    return;
  }
  const fullName = req.body?.fullName != null ? String(req.body.fullName).trim() : user.fullName;
  if (fullName.length < 2) {
    res.status(400).json({ error: 'Họ và tên phải có tối thiểu 2 ký tự.' });
    return;
  }
  user.fullName = fullName;
  if ('phone' in (req.body ?? {})) user.phone = String(req.body.phone ?? '').trim() || undefined;
  if ('address' in (req.body ?? {})) user.address = String(req.body.address ?? '').trim() || undefined;
  if ('province' in (req.body ?? {})) user.province = String(req.body.province ?? '').trim() || undefined;
  await upsertUser(user);
  res.json({ user: toPublicUser(user), message: 'Cập nhật thông tin tài khoản thành công!' });
});

/** Đổi mật khẩu (khi đã đăng nhập) */
authRouter.post('/change-password', requireCustomer, async (req, res) => {
  const user = await findUserById(req.authUser!.sub);
  if (!user) {
    res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
    return;
  }
  const currentPassword = String(req.body?.currentPassword ?? '');
  const newPassword = String(req.body?.newPassword ?? '');

  if (newPassword.length < 6) {
    res.status(400).json({ error: 'Mật khẩu mới phải có tối thiểu 6 ký tự.' });
    return;
  }
  if (user.passwordHash) {
    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      res.status(400).json({ error: 'Mật khẩu hiện tại chưa chính xác.' });
      return;
    }
  }
  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await upsertUser(user);
  res.json({ ok: true, user: toPublicUser(user), message: 'Đổi mật khẩu thành công!' });
});

/** Quên mật khẩu: gửi mã xác nhận OTP 6 chữ số về email */
authRouter.post('/forgot-password', async (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Vui lòng nhập địa chỉ email hợp lệ.' });
    return;
  }
  const user = await findUserByEmail(email);
  if (!user) {
    res.status(404).json({ error: 'Không tìm thấy tài khoản nào đăng ký bằng email này.' });
    return;
  }
  if (user.disabled) {
    res.status(403).json({ error: 'Tài khoản này đã bị tạm khóa. Vui lòng liên hệ bộ phận hỗ trợ.' });
    return;
  }

  const otpCode = generateOtp();
  user.resetOtpCode = otpCode;
  user.resetOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
  await upsertUser(user);

  const mailResult = await sendPasswordResetOtpEmail(user.email, user.fullName, otpCode);
  res.json({
    email: user.email,
    delivery: mailResult.delivery,
    message:
      mailResult.delivery === 'smtp'
        ? `Mã xác nhận đặt lại mật khẩu đã được gửi tới ${user.email}.`
        : `Đã tạo mã xác nhận đặt lại mật khẩu cho ${user.email} (chế độ thử nghiệm chưa cấu hình Gmail SMTP).`,
    ...(mailResult.delivery === 'local-preview' ? { devOtp: otpCode } : {}),
  });
});

/** Đặt lại mật khẩu mới bằng mã OTP đã nhận qua email */
authRouter.post('/reset-password', async (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const code = String(req.body?.code ?? '').trim();
  const newPassword = String(req.body?.newPassword ?? '');

  if (!email || !/^\d{6}$/.test(code)) {
    res.status(400).json({ error: 'Vui lòng nhập đầy đủ mã xác nhận 6 chữ số.' });
    return;
  }
  if (newPassword.length < 6) {
    res.status(400).json({ error: 'Mật khẩu mới phải có tối thiểu 6 ký tự.' });
    return;
  }

  const user = await findUserByEmail(email);
  if (!user || !user.resetOtpCode || user.resetOtpCode !== code) {
    res.status(400).json({ error: 'Mã xác nhận không chính xác. Vui lòng kiểm tra lại email.' });
    return;
  }
  if (user.disabled) {
    res.status(403).json({ error: 'Tài khoản này đã bị tạm khóa. Vui lòng liên hệ bộ phận hỗ trợ.' });
    return;
  }
  if (user.resetOtpExpiresAt && new Date(user.resetOtpExpiresAt).getTime() < Date.now()) {
    res.status(400).json({ error: 'Mã xác nhận đã hết hạn. Vui lòng yêu cầu gửi lại mã mới.' });
    return;
  }

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  user.verified = true;
  user.resetOtpCode = undefined;
  user.resetOtpExpiresAt = undefined;
  await upsertUser(user);

  res.json({ ok: true, message: 'Đặt lại mật khẩu thành công! Bạn có thể đăng nhập bằng mật khẩu mới.' });
});

/** Đăng xuất khách hàng */
authRouter.post('/logout', (_req, res) => {
  res.clearCookie(USER_COOKIE_NAME, getClearCookieOptions());
  res.json({ authenticated: false });
});

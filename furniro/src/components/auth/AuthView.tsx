'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from '@hummingbirdui/react';
import { ArrowLeft, CheckCircle2, KeyRound, Lock, Mail, RefreshCw } from 'lucide-react';
import { API_BASE, apiFetch, clearAdminToken, clearUserToken, setAdminToken, setUserToken } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import type { PublicUser } from '@/lib/types';
import { GoogleSignInButton } from './GoogleSignInButton';

type Mode = 'login' | 'register' | 'verify' | 'forgot' | 'reset';

export function AuthView({ initialMode = 'login' }: { initialMode?: 'login' | 'register' }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/account';
  const { user, setUser, setAdminUser } = useAuth();

  const [mode, setMode] = React.useState<Mode>(initialMode);
  const [fullName, setFullName] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [otpCode, setOtpCode] = React.useState('');
  const [pendingEmail, setPendingEmail] = React.useState('');
  const [devOtpHint, setDevOtpHint] = React.useState<string | null>(null);
  const [infoMsg, setInfoMsg] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (user) {
      router.replace(redirectTo);
    }
  }, [user, router, redirectTo]);

  function finishAuth(loggedInUser: PublicUser) {
    setUser(loggedInUser);
    router.push(redirectTo);
  }

  const handleGoogleRequireOtp = React.useCallback(
    (info: { email: string; message?: string; devOtp?: string }) => {
      setPendingEmail(info.email);
      setInfoMsg(info.message || `Mã xác nhận 6 chữ số đã được gửi tới ${info.email}.`);
      setDevOtpHint(info.devOtp || null);
      setOtpCode('');
      setError(null);
      setMode('verify');
    },
    [],
  );

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      const json = (await res.json()) as {
        user?: PublicUser;
        token?: string;
        isAdmin?: boolean;
        redirectTo?: string;
        error?: string;
        requiresVerification?: boolean;
        email?: string;
      };
      if (res.status === 403 && json.requiresVerification) {
        setPendingEmail(json.email || email);
        setInfoMsg('Tài khoản của bạn chưa xác thực email. Vui lòng nhập mã xác nhận 6 chữ số hoặc bấm gửi lại mã.');
        setMode('verify');
        return;
      }
      if (!res.ok || !json.user) {
        setError(json.error || 'Đăng nhập thất bại.');
        return;
      }
      if (json.isAdmin || json.user.role === 'admin') {
        clearUserToken();
        setAdminToken(json.token);
        setUser(null);
        setAdminUser({ email: json.user.email });
        toast.success('Đăng nhập tài khoản Quản trị viên thành công!');
        router.push('/');
        return;
      }
      clearAdminToken();
      setAdminUser(null);
      setUserToken(json.token);
      toast.success(`Chào mừng trở lại, ${json.user.fullName}!`);
      finishAuth(json.user);
    } catch {
      setError(`Không thể kết nối Backend API (${API_BASE}).`);
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setDevOtpHint(null);
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ fullName, email, phone, password }),
      });
      const json = (await res.json()) as {
        user?: PublicUser;
        token?: string;
        requiresVerification?: boolean;
        email?: string;
        message?: string;
        devOtp?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(json.error || 'Đăng ký thất bại.');
        return;
      }
      if (json.user) {
        clearAdminToken();
        setAdminUser(null);
        setUserToken(json.token);
        toast.success(json.message || 'Đăng ký tài khoản thành công!');
        finishAuth(json.user);
        return;
      }
      setPendingEmail(json.email || email);
      setInfoMsg(json.message || 'Mã xác nhận đã được gửi tới email của bạn.');
      setDevOtpHint(json.devOtp || null);
      setOtpCode('');
      setMode('verify');
      toast.success('Đã gửi mã xác nhận về email của bạn!');
    } catch {
      setError(`Không thể kết nối Backend API (${API_BASE}).`);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ email: pendingEmail, code: otpCode }),
      });
      const json = (await res.json()) as { user?: PublicUser; token?: string; message?: string; error?: string };
      if (!res.ok || !json.user) {
        setError(json.error || 'Mã xác nhận không hợp lệ.');
        return;
      }
      clearAdminToken();
      setAdminUser(null);
      setUserToken(json.token);
      toast.success(json.message || 'Xác thực email thành công!');
      finishAuth(json.user);
    } catch {
      setError('Không thể kết nối máy chủ.');
    } finally {
      setLoading(false);
    }
  }

  async function handleResendOtp() {
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/resend-otp', {
        method: 'POST',
        body: JSON.stringify({ email: pendingEmail }),
      });
      const json = (await res.json()) as { message?: string; devOtp?: string; error?: string };
      if (!res.ok) {
        setError(json.error || 'Không thể gửi lại mã.');
        return;
      }
      setInfoMsg(json.message || 'Đã gửi lại mã xác nhận mới.');
      setDevOtpHint(json.devOtp || null);
      toast.success('Đã gửi lại mã xác nhận mới!');
    } catch {
      setError('Lỗi kết nối máy chủ.');
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setDevOtpHint(null);
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      const json = (await res.json()) as { email?: string; message?: string; devOtp?: string; error?: string };
      if (!res.ok) {
        setError(json.error || 'Không thể gửi mã đặt lại mật khẩu.');
        return;
      }
      setPendingEmail(json.email || email);
      setInfoMsg(json.message || 'Mã xác nhận đặt lại mật khẩu đã được gửi về email.');
      setDevOtpHint(json.devOtp || null);
      setOtpCode('');
      setNewPassword('');
      setConfirmPassword('');
      setMode('reset');
      toast.success('Đã gửi mã xác nhận đặt lại mật khẩu về email!');
    } catch {
      setError(`Không thể kết nối Backend API (${API_BASE}).`);
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (newPassword !== confirmPassword) {
      setError('Mật khẩu nhập lại không khớp.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email: pendingEmail, code: otpCode, newPassword }),
      });
      const json = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok) {
        setError(json.error || 'Không thể đặt lại mật khẩu.');
        return;
      }
      toast.success(json.message || 'Đặt lại mật khẩu thành công!');
      setEmail(pendingEmail);
      setPassword('');
      setDevOtpHint(null);
      setInfoMsg('Mật khẩu đã được cập nhật. Vui lòng đăng nhập bằng mật khẩu mới.');
      setMode('login');
    } catch {
      setError('Lỗi kết nối máy chủ.');
    } finally {
      setLoading(false);
    }
  }

  async function handleResendResetOtp() {
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: pendingEmail }),
      });
      const json = (await res.json()) as { message?: string; devOtp?: string; error?: string };
      if (!res.ok) {
        setError(json.error || 'Không thể gửi lại mã.');
        return;
      }
      setInfoMsg(json.message || 'Đã gửi lại mã xác nhận mới.');
      setDevOtpHint(json.devOtp || null);
      toast.success('Đã gửi lại mã xác nhận đặt lại mật khẩu!');
    } catch {
      setError('Lỗi kết nối máy chủ.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="container-page py-12 lg:py-20">
      <div className="mx-auto max-w-[30rem] rounded-2xl border border-[#ece5d8] bg-white p-7 shadow-sm sm:p-10">
        {(mode === 'login' || mode === 'register') && (
          <div className="mb-7 grid grid-cols-2 rounded-xl bg-highlight p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
                setInfoMsg(null);
              }}
              className={`h-10 cursor-pointer rounded-lg text-sm font-semibold transition-colors ${
                mode === 'login' ? 'bg-primary text-white shadow-xs' : 'text-highlight hover:text-black'
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
                setInfoMsg(null);
              }}
              className={`h-10 cursor-pointer rounded-lg text-sm font-semibold transition-colors ${
                mode === 'register' ? 'bg-primary text-white shadow-xs' : 'text-highlight hover:text-black'
              }`}
            >
              Đăng ký tài khoản
            </button>
          </div>
        )}

        {/* ==================== LOGIN ==================== */}
        {mode === 'login' && (
          <div>
            <h2 className="mb-1 text-2xl font-bold text-black">Chào mừng trở lại</h2>
            <p className="mb-6 text-sm text-subtle">
              Đăng nhập để mua sắm, lưu giỏ hàng và nhận email xác nhận đơn hàng tự động.
            </p>

            {infoMsg && (
              <div className="mb-4 flex items-start gap-2 rounded-xl bg-sand p-3.5 text-xs text-highlight">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-info" />
                <span>{infoMsg}</span>
              </div>
            )}

            <GoogleSignInButton onSuccess={finishAuth} onRequireVerification={handleGoogleRequireOtp} />

            <div className="my-6 flex items-center gap-3 text-xs text-subtle">
              <span className="h-px grow bg-[#e5e5e5]" />
              <span>hoặc bằng email</span>
              <span className="h-px grow bg-[#e5e5e5]" />
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="mb-1.5 block text-sm font-medium text-black">
                  Email *
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tenban@gmail.com"
                  className="h-12 w-full rounded-[0.625rem] border border-[#9f9f9f] px-4 text-sm text-black focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="login-password" className="text-sm font-medium text-black">
                    Mật khẩu *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError(null);
                      setInfoMsg(null);
                    }}
                    className="cursor-pointer text-xs font-medium text-primary hover:underline"
                  >
                    Quên mật khẩu?
                  </button>
                </div>
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu"
                  className="h-12 w-full rounded-[0.625rem] border border-[#9f9f9f] px-4 text-sm text-black focus:border-primary focus:outline-none"
                />
              </div>

              {error && <p className="mb-0 rounded-lg bg-danger-lighter px-3.5 py-2.5 text-sm text-danger">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="btn mt-2 h-12 w-full rounded-[0.625rem] font-semibold btn-primary disabled:opacity-50"
              >
                {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
              </button>
            </form>

            <div className="mt-6 rounded-xl bg-sand p-3.5 text-xs text-subtle">
              <p className="mb-1 font-semibold text-black">Tài khoản khách hàng mẫu:</p>
              <p className="mb-0">
                Email: <code className="font-mono text-black">minhanh.nguyen@gmail.com</code> · Mật khẩu:{' '}
                <code className="font-mono text-black">123456</code>
              </p>
            </div>
          </div>
        )}

        {/* ==================== REGISTER ==================== */}
        {mode === 'register' && (
          <div>
            <h2 className="mb-1 text-2xl font-bold text-black">Tạo tài khoản mới</h2>
            <p className="mb-6 text-sm text-subtle">
              Sau khi đăng ký, hệ thống sẽ gửi <strong>mã xác nhận 6 chữ số</strong> về email của bạn.
            </p>

            <GoogleSignInButton onSuccess={finishAuth} onRequireVerification={handleGoogleRequireOtp} />

            <div className="my-6 flex items-center gap-3 text-xs text-subtle">
              <span className="h-px grow bg-[#e5e5e5]" />
              <span>hoặc đăng ký bằng email</span>
              <span className="h-px grow bg-[#e5e5e5]" />
            </div>

            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label htmlFor="reg-name" className="mb-1.5 block text-sm font-medium text-black">
                  Họ và tên *
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nguyễn Minh Anh"
                  className="h-12 w-full rounded-[0.625rem] border border-[#9f9f9f] px-4 text-sm text-black focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="reg-email" className="mb-1.5 block text-sm font-medium text-black">
                  Email (khuyên dùng Gmail) *
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tenban@gmail.com"
                  className="h-12 w-full rounded-[0.625rem] border border-[#9f9f9f] px-4 text-sm text-black focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="reg-phone" className="mb-1.5 block text-sm font-medium text-black">
                  Số điện thoại
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0909 123 456"
                  className="h-12 w-full rounded-[0.625rem] border border-[#9f9f9f] px-4 text-sm text-black focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="reg-password" className="mb-1.5 block text-sm font-medium text-black">
                  Mật khẩu (tối thiểu 6 ký tự) *
                </label>
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-12 w-full rounded-[0.625rem] border border-[#9f9f9f] px-4 text-sm text-black focus:border-primary focus:outline-none"
                />
              </div>

              {error && <p className="mb-0 rounded-lg bg-danger-lighter px-3.5 py-2.5 text-sm text-danger">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="btn mt-2 h-12 w-full rounded-[0.625rem] font-semibold btn-primary disabled:opacity-50"
              >
                <Mail className="size-4" />
                {loading ? 'Đang gửi mã xác nhận...' : 'Đăng ký & gửi mã xác nhận'}
              </button>
            </form>
          </div>
        )}

        {/* ==================== VERIFY REGISTER OTP ==================== */}
        {mode === 'verify' && (
          <div>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className="mb-4 inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-subtle hover:text-primary"
            >
              <ArrowLeft className="size-3.5" /> Quay lại
            </button>

            <div className="mb-4 grid size-12 place-items-center rounded-xl bg-primary-lighter text-primary">
              <KeyRound className="size-6" />
            </div>

            <h2 className="mb-1 text-2xl font-bold text-black">Nhập mã xác nhận Email</h2>
            <p className="mb-5 text-sm text-subtle">
              Chúng tôi đã gửi mã xác nhận 6 chữ số đến <strong className="text-black">{pendingEmail}</strong>.
            </p>

            {infoMsg && (
              <div className="mb-4 flex items-start gap-2 rounded-xl bg-sand p-3.5 text-xs text-highlight">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-info" />
                <span>{infoMsg}</span>
              </div>
            )}

            {devOtpHint && (
              <div className="mb-5 rounded-xl border border-dashed border-primary bg-cream p-4 text-center">
                <p className="mb-1 text-xs font-medium text-subtle">
                  Mã OTP (chế độ thử nghiệm chưa cấu hình Gmail SMTP):
                </p>
                <p className="mb-0 font-mono text-3xl font-bold tracking-[0.35em] text-primary">{devOtpHint}</p>
              </div>
            )}

            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label htmlFor="otp-input" className="mb-1.5 block text-sm font-medium text-black">
                  Mã xác nhận 6 chữ số *
                </label>
                <input
                  id="otp-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="h-14 w-full rounded-[0.625rem] border border-[#9f9f9f] text-center font-mono text-2xl font-bold tracking-[0.4em] text-black focus:border-primary focus:outline-none"
                />
              </div>

              {error && <p className="mb-0 rounded-lg bg-danger-lighter px-3.5 py-2.5 text-sm text-danger">{error}</p>}

              <button
                type="submit"
                disabled={loading || otpCode.length !== 6}
                className="btn h-12 w-full rounded-[0.625rem] font-semibold btn-primary disabled:opacity-50"
              >
                {loading ? 'Đang xác thực...' : 'Xác nhận & hoàn tất đăng ký'}
              </button>
            </form>

            <div className="mt-5 text-center">
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleResendOtp()}
                className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-primary hover:underline disabled:opacity-50"
              >
                <RefreshCw className="size-3.5" /> Chưa nhận được email? Gửi lại mã mới
              </button>
            </div>
          </div>
        )}

        {/* ==================== FORGOT PASSWORD (ENTER EMAIL) ==================== */}
        {mode === 'forgot' && (
          <div>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className="mb-4 inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-subtle hover:text-primary"
            >
              <ArrowLeft className="size-3.5" /> Quay lại đăng nhập
            </button>

            <div className="mb-4 grid size-12 place-items-center rounded-xl bg-primary-lighter text-primary">
              <Lock className="size-6" />
            </div>

            <h2 className="mb-1 text-2xl font-bold text-black">Quên mật khẩu?</h2>
            <p className="mb-6 text-sm text-subtle">
              Nhập email tài khoản của bạn, Mộc Gia sẽ gửi <strong>mã xác nhận 6 chữ số</strong> qua email để bạn đặt
              lại mật khẩu mới.
            </p>

            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div>
                <label htmlFor="forgot-email" className="mb-1.5 block text-sm font-medium text-black">
                  Email đã đăng ký *
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tenban@gmail.com"
                  className="h-12 w-full rounded-[0.625rem] border border-[#9f9f9f] px-4 text-sm text-black focus:border-primary focus:outline-none"
                />
              </div>

              {error && <p className="mb-0 rounded-lg bg-danger-lighter px-3.5 py-2.5 text-sm text-danger">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="btn h-12 w-full rounded-[0.625rem] font-semibold btn-primary disabled:opacity-50"
              >
                <Mail className="size-4" />
                {loading ? 'Đang gửi mã xác nhận...' : 'Gửi mã xác nhận qua email'}
              </button>
            </form>
          </div>
        )}

        {/* ==================== RESET PASSWORD (OTP + NEW PASSWORD) ==================== */}
        {mode === 'reset' && (
          <div>
            <button
              type="button"
              onClick={() => {
                setMode('forgot');
                setError(null);
              }}
              className="mb-4 inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-subtle hover:text-primary"
            >
              <ArrowLeft className="size-3.5" /> Quay lại
            </button>

            <div className="mb-4 grid size-12 place-items-center rounded-xl bg-primary-lighter text-primary">
              <KeyRound className="size-6" />
            </div>

            <h2 className="mb-1 text-2xl font-bold text-black">Đặt lại mật khẩu mới</h2>
            <p className="mb-5 text-sm text-subtle">
              Nhập mã xác nhận đã gửi tới <strong className="text-black">{pendingEmail}</strong> và mật khẩu mới của
              bạn.
            </p>

            {infoMsg && (
              <div className="mb-4 flex items-start gap-2 rounded-xl bg-sand p-3.5 text-xs text-highlight">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-info" />
                <span>{infoMsg}</span>
              </div>
            )}

            {devOtpHint && (
              <div className="mb-5 rounded-xl border border-dashed border-primary bg-cream p-4 text-center">
                <p className="mb-1 text-xs font-medium text-subtle">
                  Mã OTP đặt lại mật khẩu (chế độ thử nghiệm chưa cấu hình Gmail SMTP):
                </p>
                <p className="mb-0 font-mono text-3xl font-bold tracking-[0.35em] text-primary">{devOtpHint}</p>
              </div>
            )}

            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label htmlFor="reset-otp" className="mb-1.5 block text-sm font-medium text-black">
                  Mã xác nhận 6 chữ số *
                </label>
                <input
                  id="reset-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="h-12 w-full rounded-[0.625rem] border border-[#9f9f9f] text-center font-mono text-xl font-bold tracking-[0.35em] text-black focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="reset-new-pw" className="mb-1.5 block text-sm font-medium text-black">
                  Mật khẩu mới (tối thiểu 6 ký tự) *
                </label>
                <input
                  id="reset-new-pw"
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-12 w-full rounded-[0.625rem] border border-[#9f9f9f] px-4 text-sm text-black focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="reset-confirm-pw" className="mb-1.5 block text-sm font-medium text-black">
                  Nhập lại mật khẩu mới *
                </label>
                <input
                  id="reset-confirm-pw"
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-12 w-full rounded-[0.625rem] border border-[#9f9f9f] px-4 text-sm text-black focus:border-primary focus:outline-none"
                />
              </div>

              {error && <p className="mb-0 rounded-lg bg-danger-lighter px-3.5 py-2.5 text-sm text-danger">{error}</p>}

              <button
                type="submit"
                disabled={loading || otpCode.length !== 6}
                className="btn h-12 w-full rounded-[0.625rem] font-semibold btn-primary disabled:opacity-50"
              >
                {loading ? 'Đang cập nhật...' : 'Xác nhận đặt lại mật khẩu'}
              </button>
            </form>

            <div className="mt-5 text-center">
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleResendResetOtp()}
                className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-primary hover:underline disabled:opacity-50"
              >
                <RefreshCw className="size-3.5" /> Gửi lại mã xác nhận mới
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

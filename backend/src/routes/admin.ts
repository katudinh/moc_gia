import { Router } from 'express';
import { deleteReview, getAdminStats, listAllReviews, listEmailLogs, listUsers, updateReviewModeration } from '../db.js';
import {
  ADMIN_COOKIE_NAME,
  getCookieOptions,
  requireAdmin,
  signToken,
  verifyToken,
} from '../middleware/auth.js';

export const adminRouter = Router();

const getAdminEmail = () => process.env.ADMIN_EMAIL || 'admin@mocgia.vn';
const getAdminPassword = () => process.env.ADMIN_PASSWORD || 'admin123';

adminRouter.get('/auth', (req, res) => {
  const token =
    (req.cookies?.[ADMIN_COOKIE_NAME] as string | undefined) ||
    (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7).trim() : undefined);
  const payload = verifyToken(token);
  if (!payload || payload.role !== 'admin') {
    res.json({ authenticated: false, user: null });
    return;
  }
  res.json({ authenticated: true, user: { email: payload.email } });
});

adminRouter.post('/auth', (req, res) => {
  const email = String(req.body?.email ?? '').trim();
  const password = String(req.body?.password ?? '');

  if (email.toLowerCase() !== getAdminEmail().toLowerCase() || password !== getAdminPassword()) {
    res.status(401).json({ error: 'Email hoặc mật khẩu quản trị chưa chính xác.' });
    return;
  }

  const token = signToken({ sub: 'admin-root', email, role: 'admin', fullName: 'Quản trị viên' });
  res.cookie(ADMIN_COOKIE_NAME, token, getCookieOptions());
  res.json({ authenticated: true, user: { email }, token });
});

adminRouter.delete('/auth', (_req, res) => {
  res.clearCookie(ADMIN_COOKIE_NAME, { path: '/' });
  res.json({ authenticated: false });
});

adminRouter.get('/stats', requireAdmin, async (_req, res) => {
  const stats = await getAdminStats();
  res.json(stats);
});

adminRouter.get('/users', requireAdmin, async (_req, res) => {
  const users = await listUsers();
  res.json({ users, total: users.length });
});

adminRouter.get('/emails', requireAdmin, async (_req, res) => {
  const emails = await listEmailLogs();
  res.json({ emails, total: emails.length });
});

/** Quản lý đánh giá theo từng sản phẩm (Admin) */
adminRouter.get('/reviews', requireAdmin, async (req, res) => {
  const productId = typeof req.query.productId === 'string' ? req.query.productId : undefined;
  const data = await listAllReviews(productId);
  res.json(data);
});

adminRouter.patch('/reviews/:id', requireAdmin, async (req, res) => {
  const body = req.body ?? {};
  const updated = await updateReviewModeration(String(req.params.id), {
    ...('reply' in body ? { reply: String(body.reply ?? '') } : {}),
    ...('hidden' in body ? { hidden: Boolean(body.hidden) } : {}),
  });
  if (!updated) {
    res.status(404).json({ error: 'Không tìm thấy đánh giá.' });
    return;
  }
  res.json({ review: updated });
});

adminRouter.delete('/reviews/:id', requireAdmin, async (req, res) => {
  const ok = await deleteReview(String(req.params.id));
  if (!ok) {
    res.status(404).json({ error: 'Không tìm thấy đánh giá.' });
    return;
  }
  res.json({ ok: true });
});

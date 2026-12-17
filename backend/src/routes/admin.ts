import { Router } from 'express';
import {
  decideReturnRequest,
  deleteReview,
  deleteUser,
  getAdminStats,
  listAllReviews,
  listAuditLogs,
  listEmailLogs,
  listReturnRequests,
  listUsers,
  recordManualRefund,
  restockReturnRequest,
  setUserDisabled,
  updateReviewModeration,
} from '../db.js';
import {
  ADMIN_COOKIE_NAME,
  getAdminEmail,
  getAdminPassword,
  getClearCookieOptions,
  getCookieOptions,
  requireAdmin,
  signToken,
  verifyToken,
} from '../middleware/auth.js';
import { sendRefundRecordedEmail } from '../services/mailer.js';

export const adminRouter = Router();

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
  res.clearCookie(ADMIN_COOKIE_NAME, getClearCookieOptions());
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

adminRouter.patch('/users/:id/status', requireAdmin, async (req, res) => {
  const disabled = Boolean(req.body?.disabled);
  const updated = await setUserDisabled(String(req.params.id), disabled, req.adminUser!.email);
  if (!updated) {
    res.status(404).json({ error: 'Không tìm thấy khách hàng.' });
    return;
  }
  res.json({ user: updated });
});

adminRouter.delete('/users/:id', requireAdmin, async (req, res) => {
  const deleted = await deleteUser(String(req.params.id), req.adminUser!.email);
  if (!deleted) {
    res.status(404).json({ error: 'Không tìm thấy khách hàng.' });
    return;
  }
  res.json({ ok: true, user: deleted });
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
  const updated = await updateReviewModeration(
    String(req.params.id),
    {
      ...('reply' in body ? { reply: String(body.reply ?? '') } : {}),
      ...('hidden' in body ? { hidden: Boolean(body.hidden) } : {}),
    },
    req.adminUser!.email,
  );
  if (!updated) {
    res.status(404).json({ error: 'Không tìm thấy đánh giá.' });
    return;
  }
  res.json({ review: updated });
});

adminRouter.delete('/reviews/:id', requireAdmin, async (req, res) => {
  const ok = await deleteReview(String(req.params.id), req.adminUser!.email);
  if (!ok) {
    res.status(404).json({ error: 'Không tìm thấy đánh giá.' });
    return;
  }
  res.json({ ok: true });
});

/** Quản lý yêu cầu hủy đơn đã trả tiền / trả hàng & hoàn tiền thủ công */
adminRouter.get('/returns', requireAdmin, async (_req, res) => {
  const returns = await listReturnRequests();
  res.json({ returns, total: returns.length });
});

adminRouter.patch('/returns/:id/decision', requireAdmin, async (req, res) => {
  try {
    const decision = req.body?.decision === 'rejected' ? 'rejected' : 'approved';
    const adminNote = String(req.body?.adminNote ?? '');
    const updated = await decideReturnRequest(String(req.params.id), decision, adminNote, req.adminUser!.email);
    if (!updated) {
      res.status(404).json({ error: 'Không tìm thấy yêu cầu.' });
      return;
    }
    res.json({ returnRequest: updated });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Không thể xử lý yêu cầu.' });
  }
});

adminRouter.post('/returns/:id/restock', requireAdmin, async (req, res) => {
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const updated = await restockReturnRequest(String(req.params.id), items, req.adminUser!.email);
    if (!updated) {
      res.status(404).json({ error: 'Không tìm thấy yêu cầu.' });
      return;
    }
    res.json({ returnRequest: updated });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Không thể ghi nhận nhập kho.' });
  }
});

adminRouter.post('/returns/:id/refund', requireAdmin, async (req, res) => {
  try {
    const body = req.body ?? {};
    const updated = await recordManualRefund(
      String(req.params.id),
      {
        amount: Number(body.amount),
        method: String(body.method ?? 'Chuyển khoản ngân hàng'),
        referenceCode: String(body.referenceCode ?? ''),
        note: body.note ? String(body.note) : undefined,
      },
      req.adminUser!.email,
    );
    if (!updated) {
      res.status(404).json({ error: 'Không tìm thấy yêu cầu.' });
      return;
    }
    const mail = await sendRefundRecordedEmail(updated);
    res.json({ returnRequest: updated, emailDelivery: mail.delivery });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Không thể ghi nhận hoàn tiền.' });
  }
});

/** Nhật ký kiểm toán (Audit Log) */
adminRouter.get('/audit', requireAdmin, async (req, res) => {
  const entityType = typeof req.query.entityType === 'string' ? req.query.entityType : undefined;
  const logs = await listAuditLogs(entityType);
  res.json({ logs, total: logs.length });
});

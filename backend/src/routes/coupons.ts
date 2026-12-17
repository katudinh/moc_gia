import { Router } from 'express';
import {
  createCoupon,
  deleteCoupon,
  listActiveCoupons,
  listCoupons,
  updateCoupon,
  validateCouponCode,
} from '../db.js';
import { requireAdmin } from '../middleware/auth.js';

export const couponsRouter = Router();

/** Danh sách mã giảm giá đang còn hiệu lực để hiển thị gợi ý khi thanh toán */
couponsRouter.get('/active', async (_req, res) => {
  const coupons = await listActiveCoupons();
  res.json({ coupons });
});

/** Kiểm tra và tính số tiền giảm của mã giảm giá theo tổng tiền hàng */
couponsRouter.post('/validate', async (req, res) => {
  const code = String(req.body?.code ?? '').trim();
  const subtotal = Number(req.body?.subtotal ?? 0);
  if (!code) {
    res.status(400).json({ error: 'Vui lòng nhập mã giảm giá.' });
    return;
  }
  const result = await validateCouponCode(code, Number.isFinite(subtotal) ? subtotal : 0);
  if (!result.valid) {
    res.status(400).json({ valid: false, error: result.error });
    return;
  }
  res.json({ valid: true, coupon: result.coupon, discountAmount: result.discountAmount });
});

/** Toàn bộ mã giảm giá (Admin) */
couponsRouter.get('/', requireAdmin, async (_req, res) => {
  const coupons = await listCoupons();
  res.json({ coupons, total: coupons.length });
});

/** Tạo mã giảm giá mới (Admin) */
couponsRouter.post('/', requireAdmin, async (req, res) => {
  try {
    const body = req.body ?? {};
    const coupon = await createCoupon(
      {
        code: String(body.code ?? ''),
        description: String(body.description ?? ''),
        discountType: body.discountType === 'fixed' ? 'fixed' : 'percent',
        discountValue: Number(body.discountValue),
        maxDiscount: body.maxDiscount ? Number(body.maxDiscount) : undefined,
        minOrderValue: Number(body.minOrderValue ?? 0),
        usageLimit: body.usageLimit ? Number(body.usageLimit) : undefined,
        expiresAt: String(body.expiresAt ?? ''),
        active: body.active !== false,
      },
      req.adminUser?.email,
    );
    res.status(201).json({ coupon });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Không thể tạo mã giảm giá.' });
  }
});

/** Cập nhật mã giảm giá (Admin) */
couponsRouter.patch('/:id', requireAdmin, async (req, res) => {
  try {
    const body = req.body ?? {};
    const updated = await updateCoupon(
      String(req.params.id),
      {
        code: body.code != null ? String(body.code) : undefined,
        description: body.description != null ? String(body.description) : undefined,
        discountType: body.discountType != null ? (body.discountType === 'fixed' ? 'fixed' : 'percent') : undefined,
        discountValue: body.discountValue != null ? Number(body.discountValue) : undefined,
        maxDiscount: 'maxDiscount' in body ? (body.maxDiscount ? Number(body.maxDiscount) : undefined) : undefined,
        minOrderValue: body.minOrderValue != null ? Number(body.minOrderValue) : undefined,
        usageLimit: 'usageLimit' in body ? (body.usageLimit ? Number(body.usageLimit) : undefined) : undefined,
        expiresAt: body.expiresAt != null ? String(body.expiresAt) : undefined,
        active: body.active != null ? Boolean(body.active) : undefined,
      },
      req.adminUser?.email,
    );
    if (!updated) {
      res.status(404).json({ error: 'Không tìm thấy mã giảm giá.' });
      return;
    }
    res.json({ coupon: updated });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Không thể cập nhật mã giảm giá.' });
  }
});

/** Xóa mã giảm giá (Admin) */
couponsRouter.delete('/:id', requireAdmin, async (req, res) => {
  const ok = await deleteCoupon(String(req.params.id), req.adminUser?.email);
  if (!ok) {
    res.status(404).json({ error: 'Không tìm thấy mã giảm giá.' });
    return;
  }
  res.json({ ok: true });
});

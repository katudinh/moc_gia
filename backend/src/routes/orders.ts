import { Router } from 'express';
import { createOrder, deleteOrder, listOrders, listOrdersByUser, updateOrderStatus } from '../db.js';
import { requireAdmin, requireCustomer } from '../middleware/auth.js';
import { sendOrderConfirmationEmail } from '../services/mailer.js';
import type { OrderStatus } from '../types.js';

export const ordersRouter = Router();
const validStatuses = new Set<OrderStatus>(['pending', 'confirmed', 'shipping', 'delivered', 'cancelled']);

/** Lịch sử đơn hàng của khách hàng đang đăng nhập */
ordersRouter.get('/my', requireCustomer, async (req, res) => {
  const orders = await listOrdersByUser(req.authUser!.sub, req.authUser!.email);
  res.json({ orders, total: orders.length });
});

/** Toàn bộ đơn hàng (chỉ Admin) */
ordersRouter.get('/', requireAdmin, async (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const orders = await listOrders(status);
  res.json({ orders, total: orders.length });
});

/**
 * Tạo đơn hàng mới — BẮT BUỘC khách hàng đã đăng nhập (`requireCustomer`).
 * Tự động gửi email xác nhận đơn hàng tới địa chỉ email của khách hàng.
 */
ordersRouter.post('/', requireCustomer, async (req, res) => {
  const body = req.body ?? {};
  const customer = body.customer;
  const items = body.items;
  const paymentMethod = body.paymentMethod === 'cod' ? 'cod' : 'bank';

  if (
    !customer ||
    !customer.firstName ||
    !customer.lastName ||
    !customer.phone ||
    !customer.email ||
    !customer.street
  ) {
    res.status(400).json({ error: 'Vui lòng điền đầy đủ thông tin nhận hàng.' });
    return;
  }
  if (!Array.isArray(items) || items.length === 0) {
    res.status(400).json({ error: 'Giỏ hàng đang trống.' });
    return;
  }

  try {
    const order = await createOrder({
      userId: req.authUser!.sub,
      customer: {
        firstName: String(customer.firstName).trim(),
        lastName: String(customer.lastName).trim(),
        company: customer.company ? String(customer.company).trim() : undefined,
        country: String(customer.country || 'Việt Nam').trim(),
        street: String(customer.street).trim(),
        city: String(customer.city || '').trim(),
        province: String(customer.province || '').trim(),
        zip: String(customer.zip || '').trim(),
        phone: String(customer.phone).trim(),
        email: String(customer.email).trim(),
        notes: customer.notes ? String(customer.notes).trim() : undefined,
      },
      items: items.map((i: { productId: string; qty: number }) => ({
        productId: String(i.productId),
        qty: Number(i.qty) || 1,
      })),
      paymentMethod,
      couponCode: body.couponCode ? String(body.couponCode).trim() : undefined,
    });

    const mail = await sendOrderConfirmationEmail(order);

    res.status(201).json({
      order,
      emailDelivery: mail.delivery,
      emailLogId: mail.emailLog.id,
    });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Không thể tạo đơn hàng.' });
  }
});

ordersRouter.patch('/:id', requireAdmin, async (req, res) => {
  const status = String(req.body?.status ?? '') as OrderStatus;
  if (!validStatuses.has(status)) {
    res.status(400).json({ error: 'Trạng thái đơn hàng không hợp lệ.' });
    return;
  }
  const order = await updateOrderStatus(String(req.params.id), status);
  if (!order) {
    res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });
    return;
  }
  res.json({ order });
});

ordersRouter.delete('/:id', requireAdmin, async (req, res) => {
  const ok = await deleteOrder(String(req.params.id));
  if (!ok) {
    res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });
    return;
  }
  res.json({ ok: true });
});

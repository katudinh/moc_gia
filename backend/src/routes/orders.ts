import { Router } from 'express';
import {
  cancelOrderByCustomer,
  createOrder,
  createReturnRequest,
  deleteOrder,
  listOrders,
  listOrdersByUser,
  prepareReorder,
  updateOrderStatus,
} from '../db.js';
import { requireAdmin, requireCustomer } from '../middleware/auth.js';
import { sendOrderConfirmationEmail } from '../services/mailer.js';
import { createVnpayPaymentUrl, isVnpayConfigured, normalizeVnpayIp } from '../services/vnpay.js';
import type { OrderStatus, PaymentMethod, PaymentStatus } from '../types.js';

export const ordersRouter = Router();
const validStatuses = new Set<OrderStatus>(['pending', 'confirmed', 'shipping', 'delivered', 'cancelled']);
const validPaymentStatuses = new Set<PaymentStatus>(['unpaid', 'pending', 'paid', 'failed', 'refunded']);

/** Lịch sử đơn hàng của khách hàng đang đăng nhập (kèm trạng thái thanh toán & trả hàng) */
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
 * Hỗ trợ VNPAY Sandbox (thật hoặc mô phỏng Demo), Chuyển khoản & COD.
 */
ordersRouter.post('/', requireCustomer, async (req, res) => {
  const body = req.body ?? {};
  const customer = body.customer;
  const items = body.items;
  const paymentMethod: PaymentMethod =
    body.paymentMethod === 'vnpay' ? 'vnpay' : body.paymentMethod === 'cod' ? 'cod' : 'bank';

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
    const { order, payment } = await createOrder({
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
      reorderedFrom: body.reorderedFrom ? String(body.reorderedFrom).trim() : undefined,
    });

    if (paymentMethod === 'vnpay') {
      const originHeader = typeof req.headers.origin === 'string' ? req.headers.origin.trim().replace(/\/+$/, '') : '';
      const defaultFrontend = process.env.RENDER === 'true' ? 'https://moc-gia-three.vercel.app' : 'http://localhost:3000';
      const frontendBase = (process.env.FRONTEND_URL || originHeader || defaultFrontend)
        .split(',')[0]
        .trim()
        .replace(/\/+$/, '');
      if (isVnpayConfigured()) {
        const paymentUrl = createVnpayPaymentUrl({
          txnRef: payment.txnRef,
          amount: order.total,
          orderInfo: `Thanh toan don hang ${order.id} tai Moc Gia`,
          returnUrl: `${frontendBase}/payment/return`,
          ipAddr: normalizeVnpayIp(req.headers['x-forwarded-for'] || req.ip),
        });
        res.status(201).json({ order, payment, paymentMode: 'vnpay-sandbox', paymentUrl });
        return;
      }
      res.status(201).json({ order, payment, paymentMode: 'vnpay-demo' });
      return;
    }

    const mail = await sendOrderConfirmationEmail(order);
    res.status(201).json({
      order,
      payment,
      paymentMode: paymentMethod,
      emailDelivery: mail.delivery,
      emailLogId: mail.emailLog.id,
    });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Không thể tạo đơn hàng.' });
  }
});

/** Đặt lại đơn hàng (kiểm tra lại giá hiện tại, tồn kho và trạng thái ngừng bán) */
ordersRouter.post('/:id/reorder', requireCustomer, async (req, res) => {
  const result = await prepareReorder(String(req.params.id), req.authUser!.sub, req.authUser!.email);
  if (!result) {
    res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });
    return;
  }
  if (!result.readyItems.length) {
    res.status(400).json({
      error: 'Không có sản phẩm nào trong đơn cũ còn hàng để đặt lại.',
      unavailableItems: result.unavailableItems,
    });
    return;
  }
  res.json(result);
});

/** Khách hàng hủy đơn (trực tiếp nếu chưa trả tiền; tạo yêu cầu hoàn tiền nếu đã trả tiền) */
ordersRouter.post('/:id/cancel', requireCustomer, async (req, res) => {
  try {
    const reason = String(req.body?.reason ?? '');
    const result = await cancelOrderByCustomer(String(req.params.id), req.authUser!.sub, req.authUser!.email, reason);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Không thể hủy đơn hàng.' });
  }
});

/** Khách hàng gửi yêu cầu trả hàng & hoàn tiền (trong vòng 7 ngày sau khi giao hoặc đơn đã trả tiền chưa giao) */
ordersRouter.post('/:id/return-request', requireCustomer, async (req, res) => {
  try {
    const body = req.body ?? {};
    const returnRequest = await createReturnRequest(String(req.params.id), req.authUser!.sub, req.authUser!.email, {
      reason: String(body.reason ?? ''),
      bankName: body.bankName ? String(body.bankName) : undefined,
      bankAccount: body.bankAccount ? String(body.bankAccount) : undefined,
      bankHolder: body.bankHolder ? String(body.bankHolder) : undefined,
      photos: Array.isArray(body.photos) ? body.photos.map(String) : undefined,
    });
    res.status(201).json({ returnRequest });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Không thể gửi yêu cầu trả hàng.' });
  }
});

ordersRouter.patch('/:id', requireAdmin, async (req, res) => {
  const status = String(req.body?.status ?? '') as OrderStatus;
  if (!validStatuses.has(status)) {
    res.status(400).json({ error: 'Trạng thái đơn hàng không hợp lệ.' });
    return;
  }
  const rawPaymentStatus = req.body?.paymentStatus;
  let paymentStatus: PaymentStatus | undefined;
  if (rawPaymentStatus != null && rawPaymentStatus !== '') {
    const ps = String(rawPaymentStatus) as PaymentStatus;
    if (!validPaymentStatuses.has(ps)) {
      res.status(400).json({ error: 'Trạng thái thanh toán không hợp lệ.' });
      return;
    }
    paymentStatus = ps;
  }
  const order = await updateOrderStatus(String(req.params.id), status, req.adminUser?.email, paymentStatus);
  if (!order) {
    res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });
    return;
  }
  res.json({ order });
});

ordersRouter.delete('/:id', requireAdmin, async (req, res) => {
  const ok = await deleteOrder(String(req.params.id), req.adminUser?.email);
  if (!ok) {
    res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });
    return;
  }
  res.json({ ok: true });
});

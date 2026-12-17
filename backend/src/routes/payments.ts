import { Router } from 'express';
import { finalizeVnpayPayment, getPaymentByTxnRef, listPaymentTransactions } from '../db.js';
import { requireAdmin, requireCustomer } from '../middleware/auth.js';
import { sendOrderConfirmationEmail } from '../services/mailer.js';
import { isVnpayConfigured, verifyVnpaySignature } from '../services/vnpay.js';

export const paymentsRouter = Router();

function extractQueryStrings(rawQuery: Record<string, unknown>) {
  const query: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawQuery)) {
    if (typeof v === 'string') query[k] = v;
  }
  return query;
}

/** Toàn bộ giao dịch thanh toán (Admin) */
paymentsRouter.get('/', requireAdmin, async (_req, res) => {
  const payments = await listPaymentTransactions();
  res.json({ payments, total: payments.length });
});

/**
 * Hoàn tất thanh toán VNPAY Demo (khi chưa cấu hình VNPAY_TMN_CODE / VNPAY_HASH_SECRET)
 * Hỗ trợ thử cả 2 kịch bản: Thành công (00) và Thất bại / Hủy (24)
 */
paymentsRouter.post('/vnpay/simulate', requireCustomer, async (req, res) => {
  if (isVnpayConfigured()) {
    res.status(403).json({ error: 'Cổng VNPAY Sandbox thật đang được bật, không thể dùng chế độ mô phỏng.' });
    return;
  }

  const txnRef = String(req.body?.txnRef ?? '').trim();
  const success = Boolean(req.body?.success);
  const bankCode = String(req.body?.bankCode ?? 'NCB').trim();
  const responseCode = success ? '00' : String(req.body?.responseCode ?? '24');

  if (!txnRef) {
    res.status(400).json({ error: 'Thiếu mã giao dịch txnRef.' });
    return;
  }

  const found = await getPaymentByTxnRef(txnRef);
  if (!found) {
    res.status(404).json({ error: 'Không tìm thấy giao dịch thanh toán.' });
    return;
  }
  if (
    found.payment.userId !== req.authUser!.sub &&
    found.order.customer.email.toLowerCase() !== req.authUser!.email.toLowerCase()
  ) {
    res.status(403).json({ error: 'Bạn không có quyền thao tác trên giao dịch này.' });
    return;
  }

  const result = await finalizeVnpayPayment({
    txnRef,
    success,
    responseCode,
    bankCode,
  });

  if (!result) {
    res.status(404).json({ error: 'Không tìm thấy giao dịch thanh toán.' });
    return;
  }

  let emailDelivery: 'smtp' | 'local-preview' | undefined;
  if (success && !result.alreadyFinalized) {
    const mail = await sendOrderConfirmationEmail(result.order);
    emailDelivery = mail.delivery;
  }

  res.json({ ...result, emailDelivery });
});

/**
 * Xác nhận callback trả về từ VNPAY Sandbox thật (trang /payment/return gọi sang)
 */
paymentsRouter.get('/vnpay/return', async (req, res) => {
  const query = extractQueryStrings(req.query as Record<string, unknown>);
  const txnRef = query.vnp_TxnRef || '';
  const responseCode = query.vnp_ResponseCode || '99';

  if (!txnRef) {
    res.status(400).json({ error: 'Thiếu thông tin giao dịch từ VNPAY.' });
    return;
  }

  if (isVnpayConfigured() && !verifyVnpaySignature(query)) {
    res.status(400).json({ error: 'Chữ ký giao dịch VNPAY không hợp lệ.' });
    return;
  }

  const found = await getPaymentByTxnRef(txnRef);
  if (!found) {
    res.status(404).json({ error: 'Không tìm thấy đơn hàng cho giao dịch này.' });
    return;
  }

  if (query.vnp_Amount) {
    const receivedAmount = Number(query.vnp_Amount);
    const expectedAmount = Math.round(found.order.total) * 100;
    if (!Number.isFinite(receivedAmount) || receivedAmount !== expectedAmount) {
      res.status(400).json({ error: 'Số tiền giao dịch VNPAY không khớp với đơn hàng.' });
      return;
    }
  }

  const success = responseCode === '00' && (!query.vnp_TransactionStatus || query.vnp_TransactionStatus === '00');
  const result = await finalizeVnpayPayment({
    txnRef,
    success,
    responseCode,
    transactionNo: query.vnp_TransactionNo,
    bankCode: query.vnp_BankCode,
  });

  if (!result) {
    res.status(404).json({ error: 'Không tìm thấy đơn hàng cho giao dịch này.' });
    return;
  }

  let emailDelivery: 'smtp' | 'local-preview' | undefined;
  if (success && !result.alreadyFinalized) {
    const mail = await sendOrderConfirmationEmail(result.order);
    emailDelivery = mail.delivery;
  }

  res.json({ ...result, emailDelivery });
});

/**
 * VNPAY IPN URL chuẩn (Server-to-Server webhook)
 * Có thể đăng ký `<URL-backend>/api/payments/vnpay/ipn` tại VNPAY Merchant Portal.
 */
paymentsRouter.get('/vnpay/ipn', async (req, res) => {
  try {
    const query = extractQueryStrings(req.query as Record<string, unknown>);
    if (!isVnpayConfigured() || !verifyVnpaySignature(query)) {
      res.json({ RspCode: '97', Message: 'Checksum failed' });
      return;
    }

    const txnRef = query.vnp_TxnRef || '';
    const found = txnRef ? await getPaymentByTxnRef(txnRef) : null;
    if (!found) {
      res.json({ RspCode: '01', Message: 'Order not found' });
      return;
    }

    const receivedAmount = Number(query.vnp_Amount);
    const expectedAmount = Math.round(found.order.total) * 100;
    if (!Number.isFinite(receivedAmount) || receivedAmount !== expectedAmount) {
      res.json({ RspCode: '04', Message: 'Amount invalid' });
      return;
    }

    if (
      found.payment.status === 'succeeded' ||
      found.payment.status === 'failed' ||
      found.payment.status === 'refunded'
    ) {
      res.json({ RspCode: '02', Message: 'This order has been updated to the payment status' });
      return;
    }

    const responseCode = query.vnp_ResponseCode || '99';
    const success = responseCode === '00' && (!query.vnp_TransactionStatus || query.vnp_TransactionStatus === '00');
    const result = await finalizeVnpayPayment({
      txnRef,
      success,
      responseCode,
      transactionNo: query.vnp_TransactionNo,
      bankCode: query.vnp_BankCode,
    });

    if (result && success && !result.alreadyFinalized) {
      await sendOrderConfirmationEmail(result.order).catch(() => {});
    }

    res.json({ RspCode: '00', Message: 'Confirm Success' });
  } catch {
    res.json({ RspCode: '99', Message: 'Unknown error' });
  }
});

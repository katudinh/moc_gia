import nodemailer from 'nodemailer';
import { appendEmailLog } from '../db.js';
import type { EmailLog, Order, ReturnRequest } from '../types.js';

const vnd = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });
const formatPrice = (v: number) => `${vnd.format(Math.round(v))} ₫`;

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isSmtpConfigured() {
  return Boolean(
    process.env.MAIL_RELAY_URL?.trim() || (process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim()),
  );
}

function getTransporter() {
  if (!process.env.SMTP_USER?.trim() || !process.env.SMTP_PASS?.trim()) return null;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 465),
    secure: process.env.SMTP_SECURE !== 'false',
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

async function sendViaRelay(params: { to: string; subject: string; text: string; html: string }): Promise<boolean> {
  const relayUrl = process.env.MAIL_RELAY_URL?.trim();
  if (!relayUrl) return false;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (process.env.MAIL_RELAY_SECRET?.trim()) {
    headers['x-mail-secret'] = process.env.MAIL_RELAY_SECRET.trim();
  }
  if (process.env.VERCEL_AUTOMATION_BYPASS_SECRET?.trim()) {
    headers['x-vercel-protection-bypass'] = process.env.VERCEL_AUTOMATION_BYPASS_SECRET.trim();
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const res = await fetch(relayUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(params),
      signal: controller.signal,
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.error(`[Mailer] Relay trả về lỗi ${res.status}:`, errText.slice(0, 300));
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Mailer] Gửi qua HTTPS Relay thất bại:', err);
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function dispatchEmail(params: {
  to: string;
  subject: string;
  type: EmailLog['type'];
  html: string;
  text: string;
}): Promise<{ delivery: 'smtp' | 'local-preview'; emailLog: EmailLog }> {
  let delivery: 'smtp' | 'local-preview' = 'local-preview';

  if (process.env.MAIL_RELAY_URL?.trim()) {
    const sent = await sendViaRelay({
      to: params.to,
      subject: params.subject,
      text: params.text,
      html: params.html,
    });
    if (sent) delivery = 'smtp';
  } else {
    const transporter = getTransporter();
    if (transporter) {
      try {
        await transporter.sendMail({
          from: process.env.MAIL_FROM || `"Mộc Gia Nội Thất" <${process.env.SMTP_USER}>`,
          to: params.to,
          subject: params.subject,
          text: params.text,
          html: params.html,
        });
        delivery = 'smtp';
      } catch (err) {
        console.error('[Mailer] Gửi Gmail SMTP thất bại, chuyển sang lưu hộp thư nội bộ:', err);
        delivery = 'local-preview';
      }
    } else {
      console.log(`\n========== [Mộc Gia Email Preview -> ${params.to}] ==========`);
      console.log(`Tiêu đề: ${params.subject}`);
      console.log(params.text);
      console.log('==============================================================\n');
    }
  }

  const emailLog = await appendEmailLog({
    to: params.to,
    subject: params.subject,
    type: params.type,
    html: params.html,
    text: params.text,
    delivery,
  });

  return { delivery, emailLog };
}

export async function sendOtpEmail(to: string, fullName: string, otpCode: string) {
  const subject = `[Mộc Gia] Mã xác nhận đăng ký tài khoản: ${otpCode}`;
  const text = [
    `Xin chào ${fullName},`,
    ``,
    `Cảm ơn bạn đã đăng ký tài khoản tại Mộc Gia Nội Thất.`,
    `Mã xác nhận (OTP) của bạn là: ${otpCode}`,
    `Mã có hiệu lực trong vòng 10 phút.`,
    ``,
    `Nếu bạn không yêu cầu đăng ký, vui lòng bỏ qua email này.`,
    `Trân trọng, Đội ngũ Mộc Gia.`,
  ].join('\n');

  const html = `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #ffffff; border: 1px solid #eee6d8; border-radius: 12px; overflow: hidden;">
    <div style="background: #b88e2f; padding: 24px 32px; text-align: center;">
      <h1 style="margin: 0; color: #ffffff; font-size: 26px; letter-spacing: 1px;">Mộc Gia.</h1>
      <p style="margin: 6px 0 0; color: #fff3e3; font-size: 13px;">Nội Thất Hiện Đại &amp; Tinh Tế</p>
    </div>
    <div style="padding: 32px;">
      <p style="margin: 0 0 12px; font-size: 16px; color: #333;">Xin chào <strong>${escapeHtml(fullName)}</strong>,</p>
      <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.6; color: #666;">
        Cảm ơn bạn đã đăng ký tài khoản mua sắm tại <strong>Mộc Gia</strong>. Vui lòng nhập mã xác nhận 6 chữ số bên dưới để hoàn tất kích hoạt tài khoản:
      </p>
      <div style="background: #fcf8f3; border: 1px dashed #b88e2f; border-radius: 10px; padding: 20px; text-align: center; margin-bottom: 24px;">
        <span style="font-size: 34px; font-weight: 700; letter-spacing: 8px; color: #b88e2f;">${otpCode}</span>
        <p style="margin: 8px 0 0; font-size: 12px; color: #888;">Mã có hiệu lực trong 10 phút</p>
      </div>
      <p style="margin: 0; font-size: 12px; color: #999;">
        Nếu bạn không thực hiện yêu cầu này, bạn có thể an toàn bỏ qua email này.
      </p>
    </div>
    <div style="background: #f9f1e7; padding: 16px 32px; text-align: center; font-size: 12px; color: #777;">
      128 Nguyễn Thị Minh Khai, Quận 3, TP. Hồ Chí Minh · Hotline: 1900 6868
    </div>
  </div>`;

  return dispatchEmail({ to, subject, type: 'otp', html, text });
}

export async function sendPasswordResetOtpEmail(to: string, fullName: string, otpCode: string) {
  const subject = `[Mộc Gia] Mã xác nhận đặt lại mật khẩu: ${otpCode}`;
  const text = [
    `Xin chào ${fullName},`,
    ``,
    `Mộc Gia nhận được yêu cầu đặt lại mật khẩu cho tài khoản ${to}.`,
    `Mã xác nhận (OTP) của bạn là: ${otpCode}`,
    `Mã có hiệu lực trong vòng 10 phút.`,
    ``,
    `Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.`,
    `Trân trọng, Đội ngũ Mộc Gia.`,
  ].join('\n');

  const html = `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #ffffff; border: 1px solid #eee6d8; border-radius: 12px; overflow: hidden;">
    <div style="background: #b88e2f; padding: 24px 32px; text-align: center;">
      <h1 style="margin: 0; color: #ffffff; font-size: 26px; letter-spacing: 1px;">Mộc Gia.</h1>
      <p style="margin: 6px 0 0; color: #fff3e3; font-size: 13px;">Khôi phục mật khẩu tài khoản</p>
    </div>
    <div style="padding: 32px;">
      <p style="margin: 0 0 12px; font-size: 16px; color: #333;">Xin chào <strong>${escapeHtml(fullName)}</strong>,</p>
      <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.6; color: #666;">
        Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản <strong>${escapeHtml(to)}</strong>. Vui lòng nhập mã xác nhận 6 chữ số bên dưới để tạo mật khẩu mới:
      </p>
      <div style="background: #fcf8f3; border: 1px dashed #b88e2f; border-radius: 10px; padding: 20px; text-align: center; margin-bottom: 24px;">
        <span style="font-size: 34px; font-weight: 700; letter-spacing: 8px; color: #b88e2f;">${otpCode}</span>
        <p style="margin: 8px 0 0; font-size: 12px; color: #888;">Mã có hiệu lực trong 10 phút</p>
      </div>
      <p style="margin: 0; font-size: 12px; color: #999;">
        Nếu bạn không yêu cầu thao tác này, tài khoản của bạn vẫn an toàn và bạn có thể bỏ qua email này.
      </p>
    </div>
    <div style="background: #f9f1e7; padding: 16px 32px; text-align: center; font-size: 12px; color: #777;">
      128 Nguyễn Thị Minh Khai, Quận 3, TP. Hồ Chí Minh · Hotline: 1900 6868
    </div>
  </div>`;

  return dispatchEmail({ to, subject, type: 'password_reset', html, text });
}

export async function sendOrderConfirmationEmail(order: Order) {
  const fullName = `${order.customer.lastName} ${order.customer.firstName}`.trim();
  const paymentLabel =
    order.paymentMethod === 'vnpay'
      ? 'VNPAY Sandbox'
      : order.paymentMethod === 'bank'
        ? 'Chuyển khoản ngân hàng'
        : 'Thanh toán khi nhận hàng (COD)';
  const subject = `[Mộc Gia] Xác nhận đơn hàng #${order.id} thành công`;

  const itemsText = order.items
    .map((i) => `- ${i.name} × ${i.qty}: ${formatPrice(i.price * i.qty)}`)
    .join('\n');

  const text = [
    `Xin chào ${fullName},`,
    ``,
    `Mộc Gia đã tiếp nhận đơn hàng #${order.id} của bạn!`,
    ``,
    `Danh sách sản phẩm:`,
    itemsText,
    ``,
    `Tạm tính: ${formatPrice(order.subtotal)}`,
    ...(order.discountAmount > 0
      ? [`Mã giảm giá (${order.couponCode ?? 'Ưu đãi'}): -${formatPrice(order.discountAmount)}`]
      : []),
    `Phí vận chuyển: ${order.shippingFee === 0 ? 'Miễn phí' : formatPrice(order.shippingFee)}`,
    `Tổng thanh toán: ${formatPrice(order.total)}`,
    `Phương thức thanh toán: ${paymentLabel}`,
    `Địa chỉ giao hàng: ${order.customer.street}, ${order.customer.city}, ${order.customer.province}, ${order.customer.country}`,
    `Số điện thoại: ${order.customer.phone}`,
    ``,
    `Đội ngũ Mộc Gia sẽ sớm liên hệ xác nhận lịch giao hàng và lắp đặt.`,
    `Trân trọng, Mộc Gia Nội Thất.`,
  ].join('\n');

  const rowsHtml = order.items
    .map(
      (i) => `
      <tr>
        <td style="padding: 10px 0; border-bottom: 1px solid #f0ebe1; font-size: 14px; color: #333;">
          <strong>${escapeHtml(i.name)}</strong> <span style="color: #888;">× ${i.qty}</span>
        </td>
        <td style="padding: 10px 0; border-bottom: 1px solid #f0ebe1; font-size: 14px; color: #333; text-align: right;">
          ${formatPrice(i.price * i.qty)}
        </td>
      </tr>`,
    )
    .join('');

  const html = `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #eee6d8; border-radius: 12px; overflow: hidden;">
    <div style="background: #b88e2f; padding: 24px 32px; text-align: center;">
      <h1 style="margin: 0; color: #ffffff; font-size: 26px;">Mộc Gia.</h1>
      <p style="margin: 6px 0 0; color: #fff3e3; font-size: 13px;">Xác nhận đơn hàng #${order.id}</p>
    </div>
    <div style="padding: 32px;">
      <p style="margin: 0 0 12px; font-size: 16px; color: #333;">Xin chào <strong>${escapeHtml(fullName)}</strong>,</p>
      <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.6; color: #666;">
        Cảm ơn bạn đã tin tưởng mua sắm tại <strong>Mộc Gia</strong>! Đơn hàng <strong>#${order.id}</strong> của bạn đã được ghi nhận và đang chờ xác nhận.
      </p>

      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        <thead>
          <tr>
            <th style="text-align: left; padding-bottom: 8px; border-bottom: 2px solid #b88e2f; font-size: 13px; color: #666;">Sản phẩm</th>
            <th style="text-align: right; padding-bottom: 8px; border-bottom: 2px solid #b88e2f; font-size: 13px; color: #666;">Thành tiền</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>

      <div style="background: #fcf8f3; border-radius: 10px; padding: 16px 20px; margin-bottom: 24px;">
        <div style="display: flex; justify-content: space-between; font-size: 14px; color: #666; margin-bottom: 6px;">
          <span>Tạm tính:</span>
          <span>${formatPrice(order.subtotal)}</span>
        </div>
        ${
          order.discountAmount > 0
            ? `<div style="display: flex; justify-content: space-between; font-size: 14px; color: #2ec1ac; margin-bottom: 6px;">
                <span>Mã giảm giá (${order.couponCode ?? 'Ưu đãi'}):</span>
                <span>-${formatPrice(order.discountAmount)}</span>
              </div>`
            : ''
        }
        <div style="display: flex; justify-content: space-between; font-size: 14px; color: #666; margin-bottom: 10px;">
          <span>Phí vận chuyển:</span>
          <span>${order.shippingFee === 0 ? 'Miễn phí' : formatPrice(order.shippingFee)}</span>
        </div>
        <div style="display: flex; justify-content: space-between; font-size: 18px; font-weight: 700; color: #b88e2f; border-top: 1px solid #e7decb; padding-top: 10px;">
          <span>Tổng thanh toán:</span>
          <span>${formatPrice(order.total)}</span>
        </div>
      </div>

      <div style="font-size: 13px; line-height: 1.7; color: #555;">
        <p style="margin: 0;"><strong>Phương thức thanh toán:</strong> ${escapeHtml(paymentLabel)}</p>
        <p style="margin: 4px 0 0;"><strong>Người nhận:</strong> ${escapeHtml(fullName)} · ${escapeHtml(order.customer.phone)}</p>
        <p style="margin: 4px 0 0;"><strong>Địa chỉ giao hàng:</strong> ${escapeHtml(order.customer.street)}, ${escapeHtml(order.customer.city)}, ${escapeHtml(order.customer.province)}, ${escapeHtml(order.customer.country)}</p>
        ${order.customer.notes ? `<p style="margin: 4px 0 0;"><strong>Ghi chú:</strong> ${escapeHtml(order.customer.notes)}</p>` : ''}
      </div>
    </div>
    <div style="background: #f9f1e7; padding: 16px 32px; text-align: center; font-size: 12px; color: #777;">
      Mọi thắc mắc vui lòng liên hệ Hotline 1900 6868 hoặc email lienhe@mocgia.vn
    </div>
  </div>`;

  return dispatchEmail({ to: order.customer.email, subject, type: 'order_confirmation', html, text });
}

export async function sendRefundRecordedEmail(ret: ReturnRequest) {
  const amount = ret.refund?.amount ?? 0;
  const subject = `[Mộc Gia] Xác nhận hoàn tiền đơn hàng #${ret.orderId}`;
  const text = [
    `Xin chào ${ret.customerName},`,
    ``,
    `Mộc Gia đã hoàn tất ghi nhận hoàn tiền cho yêu cầu #${ret.id} (đơn hàng #${ret.orderId}).`,
    `Số tiền hoàn: ${formatPrice(amount)}`,
    `Hình thức: ${ret.refund?.method || 'Chuyển khoản ngân hàng'}`,
    `Mã tham chiếu giao dịch: ${ret.refund?.referenceCode || '—'}`,
    ret.refund?.note ? `Ghi chú: ${ret.refund.note}` : '',
    ``,
    `Cảm ơn bạn đã đồng hành cùng Mộc Gia Nội Thất.`,
  ]
    .filter(Boolean)
    .join('\n');

  const html = `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #ffffff; border: 1px solid #eee6d8; border-radius: 12px; overflow: hidden;">
    <div style="background: #b88e2f; padding: 24px 32px; text-align: center;">
      <h1 style="margin: 0; color: #ffffff; font-size: 26px;">Mộc Gia.</h1>
      <p style="margin: 6px 0 0; color: #fff3e3; font-size: 13px;">Thông báo hoàn tiền đơn #${ret.orderId}</p>
    </div>
    <div style="padding: 32px;">
      <p style="margin: 0 0 12px; font-size: 16px; color: #333;">Xin chào <strong>${escapeHtml(ret.customerName)}</strong>,</p>
      <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.6; color: #666;">
        Mộc Gia đã thực hiện và ghi nhận hoàn tiền cho đơn hàng <strong>#${escapeHtml(ret.orderId)}</strong> của bạn:
      </p>
      <div style="background: #fcf8f3; border-radius: 10px; padding: 16px 20px; margin-bottom: 20px; font-size: 14px; color: #333;">
        <p style="margin: 0 0 6px;"><strong>Số tiền hoàn:</strong> <span style="color: #b88e2f; font-weight: 700;">${formatPrice(amount)}</span></p>
        <p style="margin: 0 0 6px;"><strong>Hình thức:</strong> ${escapeHtml(ret.refund?.method || 'Chuyển khoản ngân hàng')}</p>
        <p style="margin: 0 0 6px;"><strong>Mã tham chiếu:</strong> ${escapeHtml(ret.refund?.referenceCode || '—')}</p>
        ${ret.refund?.note ? `<p style="margin: 0;"><strong>Ghi chú:</strong> ${escapeHtml(ret.refund.note)}</p>` : ''}
      </div>
      <p style="margin: 0; font-size: 12px; color: #888;">
        Vui lòng kiểm tra số dư tài khoản ngân hàng của bạn. Nếu cần hỗ trợ thêm, gọi Hotline 1900 6868.
      </p>
    </div>
  </div>`;

  return dispatchEmail({ to: ret.customerEmail, subject, type: 'refund_notice', html, text });
}

'use client';

import Image from 'next/image';
import { X } from 'lucide-react';
import { formatDate, formatPrice } from '@/lib/format';
import type { Order, OrderStatus } from '@/lib/types';

export const orderStatusLabels: Record<OrderStatus, { label: string; className: string }> = {
  pending: { label: 'Chờ xác nhận', className: 'bg-amber-100 text-amber-800' },
  confirmed: { label: 'Đã xác nhận', className: 'bg-blue-100 text-blue-800' },
  shipping: { label: 'Đang giao hàng', className: 'bg-purple-100 text-purple-800' },
  delivered: { label: 'Hoàn thành', className: 'bg-emerald-100 text-emerald-800' },
  cancelled: { label: 'Đã hủy', className: 'bg-rose-100 text-rose-800' },
};

export function OrderDetailModal({
  order,
  onClose,
  onStatusChange,
}: {
  order: Order;
  onClose: () => void;
  onStatusChange: (orderId: string, status: OrderStatus) => Promise<void>;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl sm:p-8">
        <div className="flex items-start justify-between border-b border-subtle pb-4">
          <div>
            <h2 id="order-modal-title" className="mb-0 text-xl font-bold text-black">
              Chi tiết đơn hàng #{order.id}
            </h2>
            <p className="mt-1 mb-0 text-xs text-subtle">Đặt lúc: {formatDate(order.createdAt)}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid size-9 cursor-pointer place-items-center rounded-lg text-subtle hover:bg-muted hover:text-black"
            aria-label="Đóng"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div className="rounded-xl bg-sand p-4">
            <h3 className="mb-2 text-sm font-semibold text-black">Thông tin khách hàng</h3>
            <p className="mb-1 text-sm font-medium text-black">
              {order.customer.lastName} {order.customer.firstName}
            </p>
            {order.customer.company && <p className="mb-1 text-xs text-subtle">{order.customer.company}</p>}
            <p className="mb-1 text-xs text-subtle">SĐT: {order.customer.phone}</p>
            <p className="mb-1 text-xs text-subtle">Email: {order.customer.email}</p>
            <p className="mb-0 text-xs text-subtle">
              Địa chỉ: {order.customer.street}, {order.customer.city}, {order.customer.province}, {order.customer.country}
            </p>
            {order.customer.notes && (
              <p className="mt-2 mb-0 rounded bg-white p-2 text-xs text-black">Ghi chú: {order.customer.notes}</p>
            )}
          </div>

          <div className="rounded-xl bg-sand p-4">
            <h3 className="mb-2 text-sm font-semibold text-black">Trạng thái &amp; Thanh toán</h3>
            <label className="mb-1 block text-xs text-subtle">Cập nhật trạng thái đơn</label>
            <select
              value={order.status}
              onChange={(e) => void onStatusChange(order.id, e.target.value as OrderStatus)}
              className="h-10 w-full rounded-lg border border-[#d9d9d9] bg-white px-3 text-sm font-medium text-black focus:border-primary focus:outline-none"
            >
              {(Object.keys(orderStatusLabels) as OrderStatus[]).map((st) => (
                <option key={st} value={st}>
                  {orderStatusLabels[st].label}
                </option>
              ))}
            </select>
            <p className="mt-3 mb-1 text-xs text-subtle">
              Phương thức:{' '}
              <strong className="text-black">
                {order.paymentMethod === 'bank' ? 'Chuyển khoản ngân hàng' : 'Thanh toán khi nhận hàng (COD)'}
              </strong>
            </p>
            <p className="mb-0 text-xs text-subtle">Cập nhật lần cuối: {formatDate(order.updatedAt)}</p>
          </div>
        </div>

        <div className="mt-6">
          <h3 className="mb-3 text-sm font-semibold text-black">Sản phẩm đã đặt ({order.items.length})</h3>
          <ul className="mb-0 list-none divide-y divide-subtle rounded-xl border border-subtle ps-0">
            {order.items.map((item) => (
              <li key={item.productId} className="flex items-center gap-4 p-3.5">
                <div className="size-12 shrink-0 overflow-hidden rounded-lg bg-highlight">
                  <Image src={item.image} alt={item.name} width={48} height={48} className="size-full object-cover" />
                </div>
                <div className="min-w-0 grow">
                  <p className="mb-0 truncate text-sm font-semibold text-black">{item.name}</p>
                  <p className="mb-0 text-xs text-subtle">
                    {formatPrice(item.price)} × {item.qty}
                  </p>
                </div>
                <p className="mb-0 text-sm font-semibold text-black">{formatPrice(item.price * item.qty)}</p>
              </li>
            ))}
          </ul>

          <div className="mt-4 space-y-1.5 border-t border-subtle pt-4 text-sm">
            <div className="flex justify-between text-subtle">
              <span>Tạm tính</span>
              <span>{formatPrice(order.subtotal)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-info">
                <span>Mã giảm giá ({order.couponCode ?? 'Ưu đãi'})</span>
                <span>-{formatPrice(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-subtle">
              <span>Phí vận chuyển</span>
              <span>{order.shippingFee === 0 ? 'Miễn phí' : formatPrice(order.shippingFee)}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-black">
              <span>Tổng cộng</span>
              <span className="text-primary">{formatPrice(order.total)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

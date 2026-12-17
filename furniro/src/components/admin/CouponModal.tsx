'use client';

import * as React from 'react';
import { X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import type { Coupon } from '@/lib/types';

type Props = {
  coupon: Coupon | null;
  onClose: () => void;
  onSaved: () => void;
};

function toLocalDateTimeValue(iso?: string) {
  const d = iso ? new Date(iso) : new Date(Date.now() + 30 * 86_400_000);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function CouponModal({ coupon, onClose, onSaved }: Props) {
  const isEdit = Boolean(coupon);
  const [code, setCode] = React.useState(coupon?.code ?? '');
  const [description, setDescription] = React.useState(coupon?.description ?? '');
  const [discountType, setDiscountType] = React.useState<'percent' | 'fixed'>(coupon?.discountType ?? 'percent');
  const [discountValue, setDiscountValue] = React.useState(String(coupon?.discountValue ?? 10));
  const [maxDiscount, setMaxDiscount] = React.useState(coupon?.maxDiscount ? String(coupon.maxDiscount) : '');
  const [minOrderValue, setMinOrderValue] = React.useState(String(coupon?.minOrderValue ?? 2_000_000));
  const [usageLimit, setUsageLimit] = React.useState(coupon?.usageLimit ? String(coupon.usageLimit) : '');
  const [expiresAt, setExpiresAt] = React.useState(toLocalDateTimeValue(coupon?.expiresAt));
  const [active, setActive] = React.useState(coupon?.active ?? true);
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        code: code.trim().toUpperCase(),
        description,
        discountType,
        discountValue: Number(discountValue),
        maxDiscount: discountType === 'percent' && maxDiscount ? Number(maxDiscount) : undefined,
        minOrderValue: Number(minOrderValue) || 0,
        usageLimit: usageLimit ? Number(usageLimit) : undefined,
        expiresAt: new Date(expiresAt).toISOString(),
        active,
      };
      const res = await apiFetch(isEdit ? `/api/coupons/${coupon!.id}` : '/api/coupons', {
        method: isEdit ? 'PATCH' : 'POST',
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || 'Không thể lưu mã giảm giá.');
        return;
      }
      onSaved();
    } catch {
      setError('Lỗi kết nối máy chủ.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="coupon-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl sm:p-8">
        <div className="flex items-center justify-between border-b border-subtle pb-4">
          <h2 id="coupon-modal-title" className="mb-0 text-xl font-bold text-black">
            {isEdit ? `Chỉnh sửa mã: ${coupon!.code}` : 'Tạo mã giảm giá mới'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="grid size-9 cursor-pointer place-items-center rounded-lg text-subtle hover:bg-muted hover:text-black"
            aria-label="Đóng"
          >
            <X className="size-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="mt-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-black">Mã giảm giá *</label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s+/g, ''))}
                placeholder="VD: MOCGIA20"
                className="h-10 w-full rounded-lg border border-[#d9d9d9] px-3 font-mono text-sm font-semibold uppercase focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-black">Loại ưu đãi *</label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as 'percent' | 'fixed')}
                className="h-10 w-full rounded-lg border border-[#d9d9d9] bg-white px-3 text-sm focus:border-primary focus:outline-none"
              >
                <option value="percent">Giảm theo phần trăm (%)</option>
                <option value="fixed">Giảm số tiền cố định (VNĐ)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-black">Mô tả ưu đãi *</label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="VD: Giảm 15% cho đơn nội thất phòng khách từ 5 triệu"
              className="h-10 w-full rounded-lg border border-[#d9d9d9] px-3 text-sm focus:border-primary focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-black">
                {discountType === 'percent' ? 'Mức giảm (%) *' : 'Số tiền giảm (VNĐ) *'}
              </label>
              <input
                type="number"
                required
                min={1}
                max={discountType === 'percent' ? 100 : undefined}
                step={discountType === 'percent' ? 1 : 10000}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#d9d9d9] px-3 text-sm focus:border-primary focus:outline-none"
              />
            </div>

            {discountType === 'percent' ? (
              <div>
                <label className="mb-1.5 block text-sm font-medium text-black">Giảm tối đa (VNĐ)</label>
                <input
                  type="number"
                  min={0}
                  step={50000}
                  value={maxDiscount}
                  onChange={(e) => setMaxDiscount(e.target.value)}
                  placeholder="Để trống nếu không giới hạn"
                  className="h-10 w-full rounded-lg border border-[#d9d9d9] px-3 text-sm focus:border-primary focus:outline-none"
                />
              </div>
            ) : (
              <div>
                <label className="mb-1.5 block text-sm font-medium text-black">Giới hạn số lượt dùng</label>
                <input
                  type="number"
                  min={1}
                  value={usageLimit}
                  onChange={(e) => setUsageLimit(e.target.value)}
                  placeholder="Không giới hạn"
                  className="h-10 w-full rounded-lg border border-[#d9d9d9] px-3 text-sm focus:border-primary focus:outline-none"
                />
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-black">Đơn hàng tối thiểu (VNĐ)</label>
              <input
                type="number"
                min={0}
                step={100000}
                value={minOrderValue}
                onChange={(e) => setMinOrderValue(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#d9d9d9] px-3 text-sm focus:border-primary focus:outline-none"
              />
            </div>

            {discountType === 'percent' && (
              <div>
                <label className="mb-1.5 block text-sm font-medium text-black">Giới hạn số lượt dùng</label>
                <input
                  type="number"
                  min={1}
                  value={usageLimit}
                  onChange={(e) => setUsageLimit(e.target.value)}
                  placeholder="Không giới hạn"
                  className="h-10 w-full rounded-lg border border-[#d9d9d9] px-3 text-sm focus:border-primary focus:outline-none"
                />
              </div>
            )}
          </div>

          <div className="grid items-end gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-black">Ngày &amp; giờ hết hạn ưu đãi *</label>
              <input
                type="datetime-local"
                required
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#d9d9d9] px-3 text-sm focus:border-primary focus:outline-none"
              />
            </div>

            <label className="flex h-10 cursor-pointer items-center gap-2.5 text-sm font-medium text-black">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="size-4 accent-primary"
              />
              Kích hoạt mã giảm giá ngay
            </label>
          </div>

          {error && <p className="mb-0 rounded-lg bg-danger-lighter px-3.5 py-2 text-sm text-danger">{error}</p>}

          <div className="flex justify-end gap-3 border-t border-subtle pt-4">
            <button
              type="button"
              onClick={onClose}
              className="btn h-10 rounded-lg border-[#d9d9d9] bg-white px-5 text-sm font-medium text-black hover:bg-muted"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn h-10 rounded-lg px-6 text-sm font-semibold btn-primary disabled:opacity-50"
            >
              {saving ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Tạo mã giảm giá'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

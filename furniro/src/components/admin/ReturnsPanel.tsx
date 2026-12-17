'use client';

import * as React from 'react';
import { toast } from '@hummingbirdui/react';
import { Banknote, CheckCircle2, PackageCheck, X, XCircle } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { formatDate, formatPrice } from '@/lib/format';
import type { ReturnRequest, ReturnRequestStatus } from '@/lib/types';

const statusMap: Record<ReturnRequestStatus, { label: string; className: string }> = {
  pending: { label: 'Chờ duyệt', className: 'bg-amber-100 text-amber-800' },
  approved: { label: 'Đã duyệt', className: 'bg-blue-100 text-blue-800' },
  rejected: { label: 'Từ chối', className: 'bg-rose-100 text-rose-800' },
  completed: { label: 'Đã hoàn tiền', className: 'bg-emerald-100 text-emerald-800' },
};

export function ReturnsPanel({
  returns,
  onChanged,
}: {
  returns: ReturnRequest[];
  onChanged: () => Promise<void>;
}) {
  const [restockTarget, setRestockTarget] = React.useState<ReturnRequest | null>(null);
  const [sellableMap, setSellableMap] = React.useState<Record<string, number>>({});
  const [refundTarget, setRefundTarget] = React.useState<ReturnRequest | null>(null);
  const [refundAmount, setRefundAmount] = React.useState('');
  const [refundMethod, setRefundMethod] = React.useState('Chuyển khoản ngân hàng');
  const [refundRef, setRefundRef] = React.useState('');
  const [refundNote, setRefundNote] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  async function handleDecision(r: ReturnRequest, decision: 'approved' | 'rejected') {
    const adminNote = window.prompt(
      decision === 'approved'
        ? `Ghi chú duyệt yêu cầu #${r.id} (không bắt buộc):`
        : `Nhập lý do từ chối yêu cầu #${r.id}:`,
      decision === 'approved' ? 'Đã duyệt, cửa hàng sẽ tiến hành kiểm tra và hoàn tiền.' : '',
    );
    if (adminNote === null) return;
    setBusy(true);
    try {
      const res = await apiFetch(`/api/admin/returns/${r.id}/decision`, {
        method: 'PATCH',
        body: JSON.stringify({ decision, adminNote }),
      });
      if (!res.ok) {
        const j = (await res.json()) as { error?: string };
        toast.error(j.error || 'Không thể cập nhật yêu cầu.');
        return;
      }
      toast.success(decision === 'approved' ? `Đã duyệt yêu cầu #${r.id}` : `Đã từ chối yêu cầu #${r.id}`);
      await onChanged();
    } finally {
      setBusy(false);
    }
  }

  function openRestockModal(r: ReturnRequest) {
    const init: Record<string, number> = {};
    for (const item of r.order?.items ?? []) {
      init[item.productId] = item.qty;
    }
    setSellableMap(init);
    setRestockTarget(r);
  }

  async function submitRestock(e: React.FormEvent) {
    e.preventDefault();
    if (!restockTarget) return;
    setBusy(true);
    try {
      const items = Object.entries(sellableMap).map(([productId, sellableQty]) => ({
        productId,
        sellableQty: Number(sellableQty) || 0,
      }));
      const res = await apiFetch(`/api/admin/returns/${restockTarget.id}/restock`, {
        method: 'POST',
        body: JSON.stringify({ items }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(json.error || 'Không thể ghi nhận nhập kho.');
        return;
      }
      toast.success('Đã ghi nhận nhập lại kho số lượng còn bán được!');
      setRestockTarget(null);
      await onChanged();
    } finally {
      setBusy(false);
    }
  }

  function openRefundModal(r: ReturnRequest) {
    setRefundTarget(r);
    setRefundAmount(String(r.order?.total ?? 0));
    setRefundMethod(r.bankName ? `Chuyển khoản ${r.bankName}` : 'Chuyển khoản ngân hàng');
    setRefundRef(`FT${String(Date.now()).slice(-8)}`);
    setRefundNote('');
  }

  async function submitRefund(e: React.FormEvent) {
    e.preventDefault();
    if (!refundTarget) return;
    setBusy(true);
    try {
      const res = await apiFetch(`/api/admin/returns/${refundTarget.id}/refund`, {
        method: 'POST',
        body: JSON.stringify({
          amount: Number(refundAmount),
          method: refundMethod,
          referenceCode: refundRef,
          note: refundNote,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(json.error || 'Không thể ghi nhận hoàn tiền.');
        return;
      }
      toast.success('Đã ghi nhận hoàn tiền thủ công và gửi email thông báo tới khách hàng!');
      setRefundTarget(null);
      await onChanged();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[#ece7dd] bg-white p-6">
      <div className="pb-5">
        <h2 className="mb-1 text-lg font-bold text-black">Quản lý Hủy đơn đã trả tiền &amp; Trả hàng ({returns.length})</h2>
        <p className="mb-0 text-xs text-subtle">
          Nhập lại kho và ghi nhận hoàn tiền thủ công được tách riêng — cửa hàng kiểm tra hàng trả rồi chọn đúng số lượng còn bán được để cộng lại kho.
        </p>
      </div>

      {returns.length ? (
        <ul className="mb-0 list-none space-y-5 ps-0">
          {returns.map((r) => (
            <li key={r.id} className="rounded-xl border border-[#e6dec9] bg-sand/40 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-black">#{r.id}</span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-primary">
                      Đơn #{r.orderId}
                    </span>
                    <span className="rounded-full bg-highlight px-2.5 py-0.5 text-xs font-medium text-highlight">
                      {r.type === 'cancel_paid' ? 'Hủy đơn đã trả tiền' : 'Trả hàng sau giao (7 ngày)'}
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusMap[r.status].className}`}>
                      {statusMap[r.status].label}
                    </span>
                  </div>
                  <p className="mt-1.5 mb-0 text-xs text-subtle">
                    Khách: <strong className="text-black">{r.customerName}</strong> ({r.customerEmail}) ·{' '}
                    {formatDate(r.createdAt)}
                    {r.order && (
                      <>
                        {' '}
                        · Giá trị đơn: <strong className="text-primary">{formatPrice(r.order.total)}</strong>
                      </>
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {r.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleDecision(r, 'approved')}
                        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-white hover:bg-primary-dark"
                      >
                        <CheckCircle2 className="size-3.5" /> Duyệt yêu cầu
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleDecision(r, 'rejected')}
                        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-danger bg-white px-3.5 text-xs font-semibold text-danger hover:bg-danger-lighter"
                      >
                        <XCircle className="size-3.5" /> Từ chối
                      </button>
                    </>
                  )}
                  {(r.status === 'approved' || r.status === 'completed') && !r.restockProcessed && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => openRestockModal(r)}
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-primary bg-white px-3.5 text-xs font-semibold text-primary hover:bg-primary hover:text-white"
                    >
                      <PackageCheck className="size-3.5" /> Nhập lại kho
                    </button>
                  )}
                  {(r.status === 'approved' || r.status === 'completed') && !r.refund && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => openRefundModal(r)}
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <Banknote className="size-3.5" /> Ghi nhận hoàn tiền
                    </button>
                  )}
                </div>
              </div>

              <p className="mt-3 mb-0 text-sm text-black">
                <strong>Lý do khách nêu:</strong> {r.reason}
              </p>

              {(r.bankName || r.bankAccount) && (
                <p className="mt-1.5 mb-0 text-xs text-subtle">
                  TK nhận hoàn: <strong className="text-black">{r.bankName}</strong> · STK:{' '}
                  <strong className="text-black">{r.bankAccount}</strong> · Chủ TK:{' '}
                  <strong className="text-black">{r.bankHolder}</strong>
                </p>
              )}

              {r.photos && r.photos.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {r.photos.map((src, idx) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={idx}
                      src={src}
                      alt={`Ảnh minh chứng ${idx + 1}`}
                      className="size-16 rounded-lg border border-subtle object-cover"
                    />
                  ))}
                </div>
              )}

              <div className="mt-3 flex flex-wrap gap-3 text-xs">
                {r.restockProcessed && r.restockItems && (
                  <div className="rounded-lg bg-white px-3 py-2 text-emerald-800">
                    <strong>Đã nhập kho:</strong>{' '}
                    {r.restockItems.map((i) => `${i.name} (+${i.sellableQty}/${i.orderedQty})`).join(', ')}
                  </div>
                )}
                {r.refund && (
                  <div className="rounded-lg bg-emerald-50 px-3 py-2 text-emerald-800">
                    <strong>Đã hoàn tiền:</strong> {formatPrice(r.refund.amount)} · {r.refund.method} · Mã GD:{' '}
                    <code>{r.refund.referenceCode}</code> ({formatDate(r.refund.recordedAt)})
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-12 text-center text-sm text-subtle">Chưa có yêu cầu hủy đơn đã trả tiền hoặc trả hàng nào.</p>
      )}

      {/* Restock Modal */}
      {restockTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-subtle pb-3">
              <h3 className="mb-0 text-lg font-bold text-black">Nhập lại kho — Yêu cầu #{restockTarget.id}</h3>
              <button type="button" onClick={() => setRestockTarget(null)} className="cursor-pointer p-1 text-subtle">
                <X className="size-5" />
              </button>
            </div>
            <p className="mt-3 mb-4 text-xs text-subtle">
              Chọn đúng số lượng sản phẩm còn đạt chất lượng bán lại sau khi kiểm tra hàng trả (0 nếu hàng hư hỏng không nhập kho).
            </p>
            <form onSubmit={submitRestock} className="space-y-3">
              {(restockTarget.order?.items ?? []).map((item) => (
                <div key={item.productId} className="flex items-center justify-between gap-3 rounded-lg bg-sand p-3">
                  <div>
                    <p className="mb-0 text-sm font-semibold text-black">{item.name}</p>
                    <p className="mb-0 text-xs text-subtle">Số lượng trong đơn: {item.qty}</p>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-medium text-black">
                    Nhập kho:
                    <input
                      type="number"
                      min={0}
                      max={item.qty}
                      value={sellableMap[item.productId] ?? 0}
                      onChange={(e) =>
                        setSellableMap((prev) => ({
                          ...prev,
                          [item.productId]: Math.max(0, Math.min(item.qty, Number(e.target.value) || 0)),
                        }))
                      }
                      className="h-9 w-16 rounded-lg border border-[#d9d9d9] bg-white text-center text-sm font-semibold"
                    />
                  </label>
                </div>
              ))}
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setRestockTarget(null)} className="btn h-10 rounded-lg border-[#d9d9d9] bg-white px-4 text-sm text-black">
                  Hủy
                </button>
                <button type="submit" disabled={busy} className="btn h-10 rounded-lg px-5 text-sm font-semibold btn-primary">
                  Xác nhận nhập kho
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manual Refund Modal */}
      {refundTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-subtle pb-3">
              <h3 className="mb-0 text-lg font-bold text-black">Ghi nhận hoàn tiền thủ công — Đơn #{refundTarget.orderId}</h3>
              <button type="button" onClick={() => setRefundTarget(null)} className="cursor-pointer p-1 text-subtle">
                <X className="size-5" />
              </button>
            </div>
            <form onSubmit={submitRefund} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-black">Số tiền đã hoàn (VNĐ) *</label>
                <input
                  type="number"
                  required
                  min={1000}
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#d9d9d9] px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-black">Hình thức hoàn tiền *</label>
                <input
                  type="text"
                  required
                  value={refundMethod}
                  onChange={(e) => setRefundMethod(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#d9d9d9] px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-black">Mã tham chiếu giao dịch ngân hàng *</label>
                <input
                  type="text"
                  required
                  value={refundRef}
                  onChange={(e) => setRefundRef(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#d9d9d9] px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-black">Ghi chú (không bắt buộc)</label>
                <textarea
                  rows={2}
                  value={refundNote}
                  onChange={(e) => setRefundNote(e.target.value)}
                  placeholder="Đã chuyển hoàn qua Internet Banking..."
                  className="w-full rounded-lg border border-[#d9d9d9] p-3 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setRefundTarget(null)} className="btn h-10 rounded-lg border-[#d9d9d9] bg-white px-4 text-sm text-black">
                  Hủy
                </button>
                <button type="submit" disabled={busy} className="btn h-10 rounded-lg px-5 text-sm font-semibold btn-primary">
                  Lưu biên nhận &amp; gửi email khách
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

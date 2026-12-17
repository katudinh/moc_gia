'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from '@hummingbirdui/react';
import { CircleCheck, CircleX, RotateCcw } from 'lucide-react';
import { PageBanner } from '@/components/layout/PageBanner';
import { apiFetch } from '@/lib/api';
import { useStore } from '@/lib/cart';
import { formatPrice } from '@/lib/format';
import type { Order, PaymentTransaction } from '@/lib/types';

function PaymentReturnContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { addToCart, clearCart, refreshProducts } = useStore();
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<{ order: Order; payment: PaymentTransaction } | null>(null);

  React.useEffect(() => {
    const qs = searchParams.toString();
    if (!qs) {
      setError('Không có thông tin giao dịch trả về từ VNPAY.');
      setLoading(false);
      return;
    }

    apiFetch(`/api/payments/vnpay/return?${qs}`, { cache: 'no-store' })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }: { ok: boolean; data: { order?: Order; payment?: PaymentTransaction; error?: string } }) => {
        if (!ok || !data.order || !data.payment) {
          setError(data.error || 'Xác thực giao dịch VNPAY không thành công.');
          return;
        }
        setResult({ order: data.order, payment: data.payment });
        if (data.payment.status === 'succeeded') {
          clearCart();
        }
        void refreshProducts();
      })
      .catch(() => setError('Không thể kết nối máy chủ xác nhận thanh toán.'))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  async function handleReorder(orderId: string) {
    try {
      const res = await apiFetch(`/api/orders/${orderId}/reorder`, { method: 'POST' });
      const data = (await res.json()) as {
        readyItems?: { productId: string; qty: number }[];
        error?: string;
      };
      if (!res.ok || !data.readyItems?.length) {
        toast.error(data.error || 'Không thể đặt lại đơn hàng.');
        return;
      }
      clearCart();
      for (const item of data.readyItems) addToCart(item.productId, item.qty);
      toast.success('Đã nạp lại sản phẩm vào giỏ hàng theo giá và tồn kho hiện tại.');
      router.push('/checkout');
    } catch {
      toast.error('Lỗi kết nối máy chủ.');
    }
  }

  if (loading) {
    return (
      <section className="container-page py-24 text-center">
        <p className="text-lg font-medium text-subtle">Đang xác thực kết quả thanh toán VNPAY...</p>
      </section>
    );
  }

  if (error || !result) {
    return (
      <section className="container-page py-20 text-center">
        <CircleX className="mx-auto size-16 text-danger" strokeWidth={1.5} />
        <h2 className="mt-5 mb-2 text-2xl font-bold text-black">Không thể xác thực giao dịch</h2>
        <p className="mb-0 text-subtle">{error}</p>
        <Link href="/account" className="btn mt-8 font-semibold btn-primary">
          Xem đơn hàng của tôi
        </Link>
      </section>
    );
  }

  const ok = result.payment.status === 'succeeded';

  return (
    <section className="container-page py-20 text-center">
      {ok ? (
        <CircleCheck className="mx-auto size-16 text-info" strokeWidth={1.5} />
      ) : (
        <CircleX className="mx-auto size-16 text-danger" strokeWidth={1.5} />
      )}
      <h2 className="mt-5 mb-2 text-3xl font-bold text-black">
        {ok ? 'Thanh toán VNPAY thành công!' : 'Thanh toán VNPAY chưa thành công'}
      </h2>
      <p className="mx-auto mb-0 max-w-lg text-subtle">
        Đơn hàng <strong className="text-black">#{result.order.id}</strong> · Mã giao dịch{' '}
        <strong className="text-black">{result.payment.txnRef}</strong> · Số tiền{' '}
        <strong className="text-primary">{formatPrice(result.order.total)}</strong>.
      </p>
      {ok ? (
        <p className="mt-2 mb-0 text-sm text-subtle">
          Email xác nhận đơn hàng đã được gửi tới <strong>{result.order.customer.email}</strong>.
        </p>
      ) : (
        <p className="mt-2 mb-0 text-sm text-danger">
          Đơn hàng đã được hủy và hoàn lại tồn kho. Bạn có thể đặt lại đơn mới bên dưới.
        </p>
      )}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {!ok && (
          <button
            type="button"
            onClick={() => void handleReorder(result.order.id)}
            className="btn font-semibold btn-primary"
          >
            <RotateCcw className="size-4" /> Đặt lại đơn này
          </button>
        )}
        <Link href="/account" className={`btn font-semibold ${ok ? 'btn-primary' : 'btn-outline-primary'}`}>
          Xem đơn hàng của tôi
        </Link>
        <Link href="/shop" className="btn font-semibold btn-outline-primary">
          Tiếp tục mua sắm
        </Link>
      </div>
    </section>
  );
}

export default function PaymentReturnPage() {
  return (
    <>
      <PageBanner
        title="Kết quả thanh toán"
        logo
        crumbs={[{ label: 'Trang chủ', href: '/' }, { label: 'Thanh toán' }]}
      />
      <React.Suspense fallback={<div className="min-h-[24rem]" />}>
        <PaymentReturnContent />
      </React.Suspense>
    </>
  );
}

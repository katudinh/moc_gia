'use client';

import * as React from 'react';
import Link from 'next/link';
import { toast } from '@hummingbirdui/react';
import { CircleCheck, CircleX, CreditCard, Lock, MailCheck, RotateCcw, ShoppingBag, Tag, X } from 'lucide-react';
import { Field, SelectField, TextareaField, email, required, validate } from '@/components/forms/Field';
import { useCartLines } from '@/components/cart/useCartLines';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { countries } from '@/lib/regions';
import { formatPrice } from '@/lib/format';
import type { Coupon, Order, PaymentMethod, PaymentTransaction } from '@/lib/types';

const payments: { id: PaymentMethod; label: string; text: string }[] = [
  {
    id: 'vnpay',
    label: 'Thanh toán qua VNPAY Sandbox (Thẻ ATM / QR / Visa)',
    text: 'Thanh toán trực tuyến qua cổng VNPAY Sandbox (tiền thử nghiệm). Đơn hàng sẽ được xác nhận ngay khi giao dịch thành công và gửi hóa đơn về email.',
  },
  {
    id: 'bank',
    label: 'Chuyển khoản ngân hàng',
    text: 'Chuyển khoản trực tiếp vào tài khoản Mộc Gia. Vui lòng ghi Mã đơn hàng trong nội dung chuyển khoản.',
  },
  {
    id: 'cod',
    label: 'Thanh toán khi nhận hàng (COD)',
    text: 'Thanh toán bằng tiền mặt hoặc chuyển khoản trực tiếp cho nhân viên giao hàng khi bạn kiểm tra và nhận sản phẩm.',
  },
];

const rules = {
  firstName: required('tên'),
  lastName: required('họ'),
  country: (v: string) => (v ? undefined : 'Vui lòng chọn quốc gia.'),
  street: required('địa chỉ nhận hàng'),
  city: required('quận / huyện'),
  province: required('tỉnh / thành phố'),
  zip: (v: string) =>
    !v ? 'Vui lòng nhập mã bưu điện.' : /^[\w -]{3,10}$/.test(v) ? undefined : 'Mã bưu điện không hợp lệ.',
  phone: (v: string) =>
    !v
      ? 'Vui lòng nhập số điện thoại.'
      : /^[+\d][\d\s()-]{6,}$/.test(v)
        ? undefined
        : 'Số điện thoại không hợp lệ.',
  email,
};

function splitFullName(fullName?: string) {
  if (!fullName) return { lastName: '', firstName: '' };
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return { lastName: '', firstName: parts[0] };
  return { lastName: parts.slice(0, -1).join(' '), firstName: parts[parts.length - 1] };
}

export function CheckoutView() {
  const { user, ready: authReady } = useAuth();
  const { lines, subtotal, ready, addToCart, clearCart, refreshProducts } = useCartLines();
  const [country, setCountry] = React.useState('Việt Nam');
  const [province, setProvince] = React.useState('TP. Hồ Chí Minh');
  const [payment, setPayment] = React.useState<PaymentMethod>('vnpay');
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [apiError, setApiError] = React.useState<string | null>(null);

  // VNPAY Demo dialog state
  const [vnpayDemo, setVnpayDemo] = React.useState<{ order: Order; payment: PaymentTransaction } | null>(null);
  const [vnpayBank, setVnpayBank] = React.useState('NCB');
  const [simulatingVnpay, setSimulatingVnpay] = React.useState(false);

  const [orderResult, setOrderResult] = React.useState<{
    order: Order;
    failed?: boolean;
    emailDelivery?: 'smtp' | 'local-preview';
  } | null>(null);

  // Coupon state
  const [activeCoupons, setActiveCoupons] = React.useState<Coupon[]>([]);
  const [couponInput, setCouponInput] = React.useState('');
  const [appliedCoupon, setAppliedCoupon] = React.useState<{ coupon: Coupon; discountAmount: number } | null>(null);
  const [couponError, setCouponError] = React.useState<string | null>(null);
  const [checkingCoupon, setCheckingCoupon] = React.useState(false);

  React.useEffect(() => {
    if (user?.province) setProvince(user.province);
  }, [user?.province]);

  React.useEffect(() => {
    apiFetch('/api/coupons/active', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : { coupons: [] }))
      .then((data: { coupons?: Coupon[] }) => setActiveCoupons(data.coupons ?? []))
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    if (!appliedCoupon || subtotal <= 0) return;
    apiFetch('/api/coupons/validate', {
      method: 'POST',
      body: JSON.stringify({ code: appliedCoupon.coupon.code, subtotal }),
    })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }: { ok: boolean; data: { coupon?: Coupon; discountAmount?: number; error?: string } }) => {
        if (ok && data.coupon && data.discountAmount != null) {
          setAppliedCoupon({ coupon: data.coupon, discountAmount: data.discountAmount });
          setCouponError(null);
        } else {
          setAppliedCoupon(null);
          setCouponError(data.error || 'Mã giảm giá không còn áp dụng cho giỏ hàng hiện tại.');
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subtotal]);

  const regions = countries.find((c) => c.name === country)?.regions;

  async function applyCoupon(codeToApply: string) {
    const trimmed = codeToApply.trim().toUpperCase();
    if (!trimmed) {
      setCouponError('Vui lòng nhập mã giảm giá.');
      return;
    }
    setCouponError(null);
    setCheckingCoupon(true);
    try {
      const res = await apiFetch('/api/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code: trimmed, subtotal }),
      });
      const json = (await res.json()) as {
        valid?: boolean;
        coupon?: Coupon;
        discountAmount?: number;
        error?: string;
      };
      if (!res.ok || !json.valid || !json.coupon) {
        setAppliedCoupon(null);
        setCouponError(json.error || 'Mã giảm giá không hợp lệ.');
        return;
      }
      setAppliedCoupon({ coupon: json.coupon, discountAmount: json.discountAmount ?? 0 });
      setCouponInput(json.coupon.code);
    } catch {
      setCouponError('Không thể kiểm tra mã giảm giá.');
    } finally {
      setCheckingCoupon(false);
    }
  }

  async function handleSimulateVnpay(success: boolean) {
    if (!vnpayDemo) return;
    setSimulatingVnpay(true);
    try {
      const res = await apiFetch('/api/payments/vnpay/simulate', {
        method: 'POST',
        body: JSON.stringify({
          txnRef: vnpayDemo.payment.txnRef,
          success,
          bankCode: vnpayBank,
          responseCode: success ? '00' : '24',
        }),
      });
      const json = (await res.json()) as {
        order?: Order;
        emailDelivery?: 'smtp' | 'local-preview';
        error?: string;
      };
      if (!res.ok || !json.order) {
        toast.error(json.error || 'Không thể xử lý giao dịch VNPAY.');
        return;
      }
      setVnpayDemo(null);
      if (success) {
        clearCart();
        setOrderResult({ order: json.order, failed: false, emailDelivery: json.emailDelivery });
      } else {
        setOrderResult({ order: json.order, failed: true });
      }
      void refreshProducts();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      toast.error('Lỗi kết nối cổng thanh toán.');
    } finally {
      setSimulatingVnpay(false);
    }
  }

  async function handleReorderFailed(orderId: string) {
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
      setOrderResult(null);
      toast.success('Đã khôi phục sản phẩm theo giá và tồn kho hiện tại — bạn có thể đặt lại ngay!');
    } catch {
      toast.error('Lỗi kết nối máy chủ.');
    }
  }

  if (!ready || !authReady) return <section className="min-h-[42rem]" aria-busy="true" />;

  if (!user) {
    return (
      <section className="container-page py-16 text-center lg:py-24">
        <div className="mx-auto max-w-lg rounded-2xl border border-[#ece5d8] bg-sand p-8 sm:p-12">
          <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-primary-lighter text-primary">
            <Lock className="size-8" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h2 className="mt-5 mb-0 text-[1.75rem] font-bold text-black">Vui lòng đăng nhập để đặt hàng</h2>
          <p className="mt-3 mb-0 text-sm leading-relaxed text-subtle">
            Để đảm bảo quyền lợi bảo hành, theo dõi tiến độ giao lắp và nhận <strong>email xác nhận đơn hàng</strong>,
            khách hàng cần đăng nhập tài khoản Mộc Gia hoặc đăng nhập nhanh bằng Gmail.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/login?redirect=/checkout" className="btn font-semibold btn-primary">
              Đăng nhập / Gmail
            </Link>
            <Link href="/register?redirect=/checkout" className="btn font-semibold btn-outline-primary">
              Đăng ký tài khoản mới
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (orderResult) {
    const { order, failed } = orderResult;
    if (failed) {
      return (
        <section className="container-page py-20 text-center lg:py-28" aria-live="polite">
          <CircleX className="mx-auto size-16 text-danger" strokeWidth={1.5} aria-hidden="true" />
          <h2 className="mt-5 mb-0 text-[2rem] font-semibold text-black">Thanh toán chưa thành công</h2>
          <p className="mx-auto mt-3 mb-0 max-w-xl text-[#666]">
            Đơn hàng <strong className="text-black">#{order.id}</strong> đã bị hủy do thanh toán VNPAY không hoàn tất
            và tồn kho đã được hoàn lại. Bạn có thể đặt lại đơn mới ngay bên dưới.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <button
              type="button"
              onClick={() => void handleReorderFailed(order.id)}
              className="btn font-semibold btn-primary"
            >
              <RotateCcw className="size-4" /> Đặt lại đơn này
            </button>
            <Link href="/account" className="btn font-semibold btn-outline-primary">
              Xem lịch sử đơn hàng
            </Link>
          </div>
        </section>
      );
    }

    return (
      <section className="container-page py-20 text-center lg:py-28" aria-live="polite">
        <CircleCheck className="mx-auto size-16 text-info" strokeWidth={1.5} aria-hidden="true" />
        <h2 className="mt-5 mb-0 text-[2rem] font-semibold text-black">
          Cảm ơn {order.customer.lastName} {order.customer.firstName}!
        </h2>
        <p className="mx-auto mt-3 mb-0 max-w-xl text-[#666]">
          Đơn hàng <strong className="text-black">#{order.id}</strong> trị giá{' '}
          <strong className="text-primary">{formatPrice(order.total)}</strong> đã được đặt thành công.
          {order.couponCode && order.discountAmount > 0 && (
            <span>
              {' '}
              (Đã áp dụng mã <strong>{order.couponCode}</strong> giảm {formatPrice(order.discountAmount)}).
            </span>
          )}
        </p>

        <div className="mx-auto mt-6 flex max-w-xl items-start gap-3 rounded-xl border border-[#e6dec9] bg-sand p-4 text-start text-sm text-highlight">
          <MailCheck className="mt-0.5 size-5 shrink-0 text-primary" />
          <div>
            <p className="mb-1 font-semibold text-black">
              Email xác nhận đơn hàng đã được gửi tới {order.customer.email}
            </p>
            <p className="mb-0 text-xs text-subtle">
              Vui lòng kiểm tra hộp thư đến của bạn để xem chi tiết hóa đơn và thông tin giao hàng.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <Link href="/account" className="btn font-semibold btn-primary">
            Xem lịch sử đơn hàng
          </Link>
          <Link href="/shop" className="btn font-semibold btn-outline-primary">
            Tiếp tục mua sắm
          </Link>
        </div>
      </section>
    );
  }

  if (!lines.length) {
    return (
      <section className="container-page py-20 text-center lg:py-28">
        <ShoppingBag className="mx-auto size-16 text-[#d9d9d9]" strokeWidth={1.25} aria-hidden="true" />
        <h2 className="mt-5 mb-0 text-[2rem] font-semibold text-black">Giỏ hàng của bạn đang trống</h2>
        <p className="mt-2 mb-0 text-[#9f9f9f]">Vui lòng thêm sản phẩm vào giỏ trước khi tiến hành thanh toán.</p>
        <Link href="/shop" className="btn mt-8 font-semibold btn-primary">
          Đi tới cửa hàng
        </Link>
      </section>
    );
  }

  const nameParts = splitFullName(user.fullName);
  const discountAmount = appliedCoupon?.discountAmount ?? 0;
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const shippingFee = afterDiscount >= 500_000 ? 0 : 25_000;
  const grandTotal = afterDiscount + shippingFee;

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setApiError(null);
    const { data, errors } = validate(event.currentTarget, rules);
    setErrors(errors);
    if (Object.keys(errors).length) return;

    setSubmitting(true);
    try {
      const res = await apiFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customer: {
            firstName: data.firstName,
            lastName: data.lastName,
            company: data.company,
            country: data.country,
            street: data.street,
            city: data.city,
            province: data.province,
            zip: data.zip,
            phone: data.phone,
            email: data.email,
            notes: data.notes,
          },
          items: lines.map((l) => ({ productId: l.product.id, qty: l.qty })),
          paymentMethod: payment,
          couponCode: appliedCoupon?.coupon.code,
        }),
      });
      const json = (await res.json()) as {
        order?: Order;
        payment?: PaymentTransaction;
        paymentMode?: string;
        paymentUrl?: string;
        emailDelivery?: 'smtp' | 'local-preview';
        error?: string;
      };
      if (!res.ok || !json.order) {
        setApiError(json.error || 'Không thể đặt hàng, vui lòng thử lại.');
        return;
      }

      if (json.paymentMode === 'vnpay-sandbox' && json.paymentUrl) {
        window.location.href = json.paymentUrl;
        return;
      }

      if (json.paymentMode === 'vnpay-demo' && json.payment) {
        setVnpayDemo({ order: json.order, payment: json.payment });
        return;
      }

      setOrderResult({ order: json.order, emailDelivery: json.emailDelivery ?? 'local-preview' });
      clearCart();
      void refreshProducts();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setApiError('Lỗi kết nối Backend API (cổng 4000), vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  }

  const err = (name: string) => errors[name];

  return (
    <>
      <form
        noValidate
        onSubmit={onSubmit}
        className="container-page grid gap-12 pt-14 pb-16 lg:grid-cols-[minmax(0,28.3125rem)_minmax(0,33.1875rem)] lg:justify-center lg:gap-x-[5.125rem] lg:pt-[6.125rem] lg:pb-[3.9375rem] xl:grid-cols-[minmax(0,32.9375rem)_minmax(0,33.1875rem)] xl:justify-start xl:gap-x-[9.0625rem]"
        aria-label="Thanh toán đơn hàng"
      >
        <fieldset className="min-w-0 xl:ms-[4.625rem]">
          <legend className="float-none mb-3 text-3xl leading-[1.4] font-semibold text-black sm:text-4xl">
            Thông tin giao hàng
          </legend>
          <p className="mb-8 text-sm text-subtle">
            Đặt hàng bằng tài khoản <strong className="text-black">{user.email}</strong> — hóa đơn xác nhận sẽ tự động
            gửi về email bên dưới.
          </p>

          <div className="grid gap-x-[1.9375rem] gap-y-8 sm:grid-cols-2">
            <Field
              label="Họ"
              name="lastName"
              defaultValue={nameParts.lastName}
              placeholder="Nguyễn"
              autoComplete="family-name"
              error={err('lastName')}
            />
            <Field
              label="Tên"
              name="firstName"
              defaultValue={nameParts.firstName}
              placeholder="Minh Anh"
              autoComplete="given-name"
              error={err('firstName')}
            />
            <Field
              label="Tên công ty (Không bắt buộc)"
              name="company"
              placeholder="Công ty / Studio"
              autoComplete="organization"
              className="sm:col-span-2"
            />
            <SelectField
              label="Quốc gia / Khu vực"
              name="country"
              autoComplete="country-name"
              value={country}
              onChange={(e) => {
                setCountry(e.target.value);
                setProvince(countries.find((c) => c.name === e.target.value)?.regions?.[0] ?? '');
              }}
              error={err('country')}
              className="sm:col-span-2"
            >
              {countries.map((c) => (
                <option key={c.name}>{c.name}</option>
              ))}
            </SelectField>
            <Field
              label="Địa chỉ cụ thể"
              name="street"
              defaultValue={user.address || ''}
              placeholder="Số nhà, tên đường, phường/xã"
              autoComplete="street-address"
              error={err('street')}
              className="sm:col-span-2"
            />
            <Field
              label="Quận / Huyện"
              name="city"
              placeholder="Quận 3"
              autoComplete="address-level2"
              error={err('city')}
              className="sm:col-span-2"
            />
            {regions ? (
              <SelectField
                label="Tỉnh / Thành phố"
                name="province"
                autoComplete="address-level1"
                value={province}
                onChange={(e) => setProvince(e.target.value)}
                error={err('province')}
                className="sm:col-span-2"
              >
                {regions.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </SelectField>
            ) : (
              <Field
                label="Tỉnh / Bang"
                name="province"
                autoComplete="address-level1"
                error={err('province')}
                className="sm:col-span-2"
              />
            )}
            <Field
              label="Mã bưu điện"
              name="zip"
              defaultValue="700000"
              autoComplete="postal-code"
              inputMode="numeric"
              error={err('zip')}
              className="sm:col-span-2"
            />
            <Field
              label="Số điện thoại"
              name="phone"
              type="tel"
              defaultValue={user.phone || ''}
              placeholder="0909 123 456"
              autoComplete="tel"
              error={err('phone')}
              className="sm:col-span-2"
            />
            <Field
              label="Email nhận xác nhận đơn hàng"
              name="email"
              type="email"
              defaultValue={user.email}
              placeholder="email@gmail.com"
              autoComplete="email"
              error={err('email')}
              className="sm:col-span-2"
            />
            <TextareaField
              name="notes"
              aria-label="Ghi chú đơn hàng"
              placeholder="Ghi chú giao hàng (thời gian nhận, yêu cầu lắp đặt...)"
              rows={2}
              className="mt-4 sm:col-span-2 [&_textarea]:min-h-[4.6875rem] [&_textarea]:py-[1.25rem]"
            />
          </div>
        </fieldset>

        <div className="min-w-0 lg:pt-[3.875rem]">
          {/* Coupon box */}
          <div className="mb-8 rounded-xl border border-[#e6dec9] bg-sand p-4 sm:p-5">
            <p className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-black">
              <Tag className="size-4 text-primary" /> Mã giảm giá / Ưu đãi
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Nhập mã ưu đãi (VD: MOCGIA10)"
                className="h-11 min-w-0 flex-1 rounded-lg border border-[#d9d9d9] bg-white px-3.5 text-sm font-medium uppercase text-black focus:border-primary focus:outline-none"
              />
              <button
                type="button"
                disabled={checkingCoupon}
                onClick={() => void applyCoupon(couponInput)}
                className="btn h-11 shrink-0 rounded-lg px-5 text-sm font-semibold btn-primary disabled:opacity-50"
              >
                {checkingCoupon ? 'Kiểm tra...' : 'Áp dụng'}
              </button>
            </div>

            {appliedCoupon && (
              <div className="mt-3 flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                <span>
                  Đã áp dụng <strong>{appliedCoupon.coupon.code}</strong>: giảm{' '}
                  <strong>{formatPrice(appliedCoupon.discountAmount)}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setAppliedCoupon(null);
                    setCouponInput('');
                  }}
                  className="cursor-pointer text-emerald-800 hover:text-danger"
                  aria-label="Gỡ mã giảm giá"
                >
                  <X className="size-4" />
                </button>
              </div>
            )}

            {couponError && <p className="mt-2 mb-0 text-xs text-danger">{couponError}</p>}

            {activeCoupons.length > 0 && !appliedCoupon && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {activeCoupons.slice(0, 3).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => void applyCoupon(c.code)}
                    title={c.description}
                    className="cursor-pointer rounded-full border border-primary/40 bg-white px-2.5 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-white"
                  >
                    {c.code} ({c.discountType === 'percent' ? `-${c.discountValue}%` : `-${formatPrice(c.discountValue)}`})
                  </button>
                ))}
              </div>
            )}
          </div>

          <section aria-labelledby="order-title">
            <h2 id="order-title" className="sr-only">
              Đơn hàng của bạn
            </h2>
            <table className="w-full text-base">
              <thead>
                <tr className="text-2xl font-medium text-black">
                  <th scope="col" className="pb-3.5 text-start font-medium">
                    Sản phẩm
                  </th>
                  <th scope="col" className="pb-3.5 text-end font-medium">
                    Thành tiền
                  </th>
                </tr>
              </thead>
              <tbody>
                {lines.map(({ product, qty, total }) => (
                  <tr key={product.id}>
                    <td className="py-1.5 pe-4 text-[#9f9f9f]">
                      {product.name}
                      <span className="ms-3 text-xs font-medium text-black">× {qty}</span>
                    </td>
                    <td className="py-1.5 text-end font-light text-black">{formatPrice(total)}</td>
                  </tr>
                ))}
                <tr>
                  <th scope="row" className="pt-5 text-start font-normal text-black">
                    Tạm tính
                  </th>
                  <td className="pt-5 text-end font-light text-black">{formatPrice(subtotal)}</td>
                </tr>
                {discountAmount > 0 && (
                  <tr>
                    <th scope="row" className="pt-3 text-start font-normal text-info">
                      Mã giảm giá ({appliedCoupon?.coupon.code})
                    </th>
                    <td className="pt-3 text-end font-medium text-info">-{formatPrice(discountAmount)}</td>
                  </tr>
                )}
                <tr>
                  <th scope="row" className="pt-3 text-start font-normal text-black">
                    Phí vận chuyển
                  </th>
                  <td className="pt-3 text-end font-light text-black">
                    {shippingFee === 0 ? 'Miễn phí' : formatPrice(shippingFee)}
                  </td>
                </tr>
                <tr>
                  <th scope="row" className="pt-5 text-start font-medium text-black">
                    Tổng thanh toán
                  </th>
                  <td className="pt-5 text-end text-2xl font-bold text-primary">{formatPrice(grandTotal)}</td>
                </tr>
              </tbody>
            </table>
            <p className="mt-2 mb-0 text-xs text-subtle">
              Phí vận chuyển 25.000 ₫ — Miễn phí từ 500.000 ₫ sau giảm giá.
            </p>
          </section>

          <fieldset className="mt-8 border-t border-[#d9d9d9] pt-5">
            <legend className="sr-only">Phương thức thanh toán</legend>
            <div className="flex flex-col gap-3">
              {payments.map((p) => (
                <div key={p.id}>
                  <label className="flex cursor-pointer items-center gap-4 text-base">
                    <input
                      type="radio"
                      name="payment"
                      value={p.id}
                      checked={payment === p.id}
                      onChange={() => setPayment(p.id)}
                      className="peer size-3.5 shrink-0 cursor-pointer appearance-none rounded-full border border-[#9f9f9f] checked:border-black checked:bg-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    />
                    <span className="font-medium text-[#9f9f9f] peer-checked:font-medium peer-checked:text-black">
                      {p.label}
                    </span>
                  </label>
                  {payment === p.id && (
                    <p className="mt-2.5 mb-2 text-justify text-sm leading-[1.6] font-light text-[#666]">{p.text}</p>
                  )}
                </div>
              ))}
            </div>
          </fieldset>

          {apiError && <p className="mt-4 mb-0 text-sm font-medium text-danger">{apiError}</p>}

          <div className="mt-10 text-center">
            <button
              type="submit"
              disabled={submitting}
              className="btn h-16 w-full max-w-[19.875rem] rounded-[0.9375rem] border-black bg-transparent text-xl font-medium text-black hover:bg-black hover:text-white disabled:opacity-50"
            >
              {submitting
                ? 'Đang xử lý đơn hàng...'
                : payment === 'vnpay'
                  ? 'Thanh toán qua VNPAY'
                  : 'Đặt hàng ngay'}
            </button>
          </div>
        </div>
      </form>

      {/* VNPAY Demo Sandbox Modal */}
      {vnpayDemo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl sm:p-7">
            <div className="flex items-center gap-3 border-b border-subtle pb-4">
              <span className="grid size-11 place-items-center rounded-xl bg-blue-50 text-blue-700">
                <CreditCard className="size-6" />
              </span>
              <div>
                <h3 className="mb-0 text-lg font-bold text-black">Cổng VNPAY Sandbox (Demo)</h3>
                <p className="mb-0 text-xs text-subtle">Mã giao dịch: {vnpayDemo.payment.txnRef}</p>
              </div>
            </div>

            <div className="mt-5 rounded-xl bg-sand p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-subtle">Đơn hàng</span>
                <strong className="text-black">#{vnpayDemo.order.id}</strong>
              </div>
              <div className="mt-2 flex justify-between">
                <span className="text-subtle">Số tiền thanh toán</span>
                <strong className="text-lg text-primary">{formatPrice(vnpayDemo.order.total)}</strong>
              </div>
            </div>

            <div className="mt-4">
              <label className="mb-1.5 block text-sm font-medium text-black">Chọn ngân hàng thử nghiệm</label>
              <select
                value={vnpayBank}
                onChange={(e) => setVnpayBank(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#d9d9d9] bg-white px-3 text-sm text-black focus:border-primary focus:outline-none"
              >
                <option value="NCB">NCB — Ngân hàng Quốc Dân (Sandbox)</option>
                <option value="VIETCOMBANK">Vietcombank (Sandbox)</option>
                <option value="TECHCOMBANK">Techcombank (Sandbox)</option>
                <option value="BIDV">BIDV (Sandbox)</option>
              </select>
            </div>

            <p className="mt-3 mb-0 text-xs text-subtle">
              Tiền thử nghiệm Sandbox — chọn kết quả mô phỏng bên dưới (khi cấu hình `VNPAY_TMN_CODE` thật trong{' '}
              <code>backend/.env</code> sẽ chuyển thẳng sang trang VNPAY).
            </p>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                disabled={simulatingVnpay}
                onClick={() => void handleSimulateVnpay(true)}
                className="btn h-11 w-full rounded-lg font-semibold btn-primary disabled:opacity-50"
              >
                {simulatingVnpay ? 'Đang xác nhận...' : 'Xác nhận thanh toán thành công (00)'}
              </button>
              <button
                type="button"
                disabled={simulatingVnpay}
                onClick={() => void handleSimulateVnpay(false)}
                className="btn h-11 w-full rounded-lg border-danger bg-white text-sm font-semibold text-danger hover:bg-danger-lighter disabled:opacity-50"
              >
                Mô phỏng thanh toán thất bại / Hủy (24)
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

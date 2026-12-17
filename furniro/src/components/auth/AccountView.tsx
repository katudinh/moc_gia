'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from '@hummingbirdui/react';
import {
  BadgeCheck,
  Ban,
  Camera,
  KeyRound,
  LogOut,
  Mail,
  Package,
  RotateCcw,
  Save,
  ShoppingBag,
  Star,
  Tag,
  Undo2,
  User as UserIcon,
  X,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useStore } from '@/lib/cart';
import { countries } from '@/lib/regions';
import { formatDate, formatPrice } from '@/lib/format';
import { orderStatusLabels } from '@/components/admin/OrderDetailModal';
import type { Order, PaymentStatus, PublicUser, ReturnRequestStatus } from '@/lib/types';

type AccountTab = 'orders' | 'profile' | 'password';

const vnProvinces = countries.find((c) => c.name === 'Việt Nam')?.regions ?? ['TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng'];

const paymentStatusBadge: Record<PaymentStatus, { label: string; className: string }> = {
  unpaid: { label: 'Chưa thanh toán', className: 'bg-neutral-100 text-neutral-700' },
  pending: { label: 'Chờ thanh toán', className: 'bg-amber-50 text-amber-800' },
  paid: { label: 'Đã thanh toán', className: 'bg-emerald-50 text-emerald-700' },
  failed: { label: 'Thanh toán thất bại', className: 'bg-rose-50 text-rose-700' },
  refunded: { label: 'Đã hoàn tiền', className: 'bg-blue-50 text-blue-700' },
};

const returnStatusBadge: Record<ReturnRequestStatus, { label: string; className: string }> = {
  pending: { label: 'Chờ duyệt hoàn/trả', className: 'bg-amber-100 text-amber-800' },
  approved: { label: 'Đã duyệt — Đang xử lý hoàn tiền', className: 'bg-blue-100 text-blue-800' },
  rejected: { label: 'Từ chối yêu cầu', className: 'bg-rose-100 text-rose-800' },
  completed: { label: 'Đã hoàn tất hoàn tiền', className: 'bg-emerald-100 text-emerald-800' },
};

function canReturnWithin7Days(order: Order) {
  if (order.status !== 'delivered') return false;
  if (order.returnRequest && order.returnRequest.status !== 'rejected') return false;
  const ref = order.deliveredAt || order.updatedAt || order.createdAt;
  return (Date.now() - new Date(ref).getTime()) / 86_400_000 <= 7;
}

export function AccountView() {
  const router = useRouter();
  const { user, ready, setUser, logout } = useAuth();
  const { addToCart, clearCart } = useStore();
  const [tab, setTab] = React.useState<AccountTab>('orders');
  const [orders, setOrders] = React.useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = React.useState(false);

  // Edit profile state
  const [fullName, setFullName] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [address, setAddress] = React.useState('');
  const [province, setProvince] = React.useState('TP. Hồ Chí Minh');
  const [savingProfile, setSavingProfile] = React.useState(false);

  // Change password state
  const [currentPassword, setCurrentPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [savingPw, setSavingPw] = React.useState(false);
  const [pwError, setPwError] = React.useState<string | null>(null);

  // Return / Cancel Paid modal state
  const [returnTarget, setReturnTarget] = React.useState<Order | null>(null);
  const [returnReason, setReturnReason] = React.useState('');
  const [bankName, setBankName] = React.useState('');
  const [bankAccount, setBankAccount] = React.useState('');
  const [bankHolder, setBankHolder] = React.useState('');
  const [returnPhotos, setReturnPhotos] = React.useState<string[]>([]);
  const [submittingReturn, setSubmittingReturn] = React.useState(false);

  const loadOrders = React.useCallback(async () => {
    setLoadingOrders(true);
    try {
      const res = await apiFetch('/api/orders/my', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as { orders?: Order[] };
        setOrders(data.orders ?? []);
      }
    } catch {
      /* ignore */
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  React.useEffect(() => {
    if (!ready) return;
    if (!user) {
      router.replace('/login?redirect=/account');
      return;
    }
    setFullName(user.fullName);
    setPhone(user.phone || '');
    setAddress(user.address || '');
    setProvince(user.province || 'TP. Hồ Chí Minh');
    void loadOrders();
  }, [ready, user, router, loadOrders]);

  if (!ready || !user) {
    return <section className="min-h-[30rem]" aria-busy="true" />;
  }

  async function handleLogout() {
    await logout();
    toast('Đã đăng xuất tài khoản.');
    router.push('/');
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await apiFetch('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ fullName, phone, address, province }),
      });
      const json = (await res.json()) as { user?: PublicUser; message?: string; error?: string };
      if (!res.ok || !json.user) {
        toast.error(json.error || 'Không thể cập nhật thông tin.');
        return;
      }
      setUser(json.user);
      toast.success(json.message || 'Cập nhật thông tin tài khoản thành công!');
    } catch {
      toast.error('Lỗi kết nối máy chủ.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwError(null);
    if (newPassword !== confirmPassword) {
      setPwError('Mật khẩu nhập lại không khớp.');
      return;
    }
    setSavingPw(true);
    try {
      const res = await apiFetch('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = (await res.json()) as { user?: PublicUser; message?: string; error?: string };
      if (!res.ok) {
        setPwError(json.error || 'Không thể đổi mật khẩu.');
        return;
      }
      if (json.user) setUser(json.user);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success(json.message || 'Đổi mật khẩu thành công!');
    } catch {
      setPwError('Lỗi kết nối máy chủ.');
    } finally {
      setSavingPw(false);
    }
  }

  async function handleReorder(orderId: string) {
    try {
      const res = await apiFetch(`/api/orders/${orderId}/reorder`, { method: 'POST' });
      const data = (await res.json()) as {
        readyItems?: { productId: string; qty: number }[];
        unavailableItems?: { name: string; reason: string }[];
        error?: string;
      };
      if (!res.ok || !data.readyItems?.length) {
        toast.error(data.error || 'Không thể đặt lại đơn hàng này.');
        return;
      }
      clearCart();
      for (const item of data.readyItems) addToCart(item.productId, item.qty);
      if (data.unavailableItems?.length) {
        toast(`Đã thêm ${data.readyItems.length} sản phẩm còn hàng (một số sản phẩm đã hết hoặc ngừng bán).`);
      } else {
        toast.success('Đã nạp lại đơn hàng vào giỏ theo giá và tồn kho hiện tại!');
      }
      router.push('/checkout');
    } catch {
      toast.error('Lỗi kết nối máy chủ.');
    }
  }

  async function handleDirectCancel(order: Order) {
    if (order.paymentStatus === 'paid') {
      // Đơn đã trả tiền -> mở modal nhập thông tin nhận hoàn tiền
      setReturnTarget(order);
      setReturnReason('');
      setBankHolder(user?.fullName || '');
      setReturnPhotos([]);
      return;
    }
    const reason = window.prompt(`Nhập lý do hủy đơn #${order.id}:`, 'Thay đổi nhu cầu mua hàng');
    if (reason === null) return;
    const res = await apiFetch(`/api/orders/${order.id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      toast.error(json.error || 'Không thể hủy đơn.');
      return;
    }
    toast.success(`Đã hủy đơn hàng #${order.id} và hoàn lại tồn kho.`);
    await loadOrders();
  }

  function handlePhotoFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, 3);
    for (const file of files) {
      if (file.size > 1_500_000) {
        toast.error(`Ảnh "${file.name}" lớn hơn 1.5MB, vui lòng chọn ảnh nhẹ hơn.`);
        continue;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setReturnPhotos((prev) => [...prev, reader.result as string].slice(0, 3));
        }
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  }

  async function handleSubmitReturn(e: React.FormEvent) {
    e.preventDefault();
    if (!returnTarget) return;
    setSubmittingReturn(true);
    try {
      const res = await apiFetch(`/api/orders/${returnTarget.id}/return-request`, {
        method: 'POST',
        body: JSON.stringify({
          reason: returnReason,
          bankName,
          bankAccount,
          bankHolder,
          photos: returnPhotos,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(json.error || 'Không thể gửi yêu cầu.');
        return;
      }
      toast.success('Đã gửi yêu cầu hoàn tiền/trả hàng! Cửa hàng sẽ kiểm tra và phản hồi sớm.');
      setReturnTarget(null);
      await loadOrders();
    } catch {
      toast.error('Lỗi kết nối máy chủ.');
    } finally {
      setSubmittingReturn(false);
    }
  }

  return (
    <section className="container-page py-12 lg:py-16">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        {/* Sidebar Profile Card */}
        <aside className="self-start rounded-2xl border border-[#ece5d8] bg-sand p-6">
          <div className="flex items-center gap-4">
            <div className="grid size-14 shrink-0 place-items-center rounded-full bg-primary text-xl font-bold text-white">
              {user.fullName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h2 className="mb-0 truncate text-xl font-bold text-black">{user.fullName}</h2>
              <p className="mb-0 truncate text-sm text-subtle">{user.email}</p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
              <BadgeCheck className="size-3.5" /> Đã xác thực email
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-medium text-highlight">
              <Mail className="size-3.5 text-primary" />
              {user.provider === 'google' ? 'Tài khoản Gmail' : 'Email & Mật khẩu'}
            </span>
          </div>

          <nav className="mt-6 space-y-1.5 border-t border-[#e4dac9] pt-5" aria-label="Quản lý tài khoản">
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                tab === 'orders' ? 'bg-primary text-white' : 'text-highlight hover:bg-white'
              }`}
            >
              <Package className="size-4" /> Đơn hàng của tôi ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('profile')}
              className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                tab === 'profile' ? 'bg-primary text-white' : 'text-highlight hover:bg-white'
              }`}
            >
              <UserIcon className="size-4" /> Chỉnh sửa thông tin
            </button>
            <button
              type="button"
              onClick={() => setTab('password')}
              className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                tab === 'password' ? 'bg-primary text-white' : 'text-highlight hover:bg-white'
              }`}
            >
              <KeyRound className="size-4" /> {user.hasPassword ? 'Đổi mật khẩu' : 'Tạo mật khẩu đăng nhập'}
            </button>
          </nav>

          <div className="mt-6 flex flex-col gap-2.5 border-t border-[#e4dac9] pt-5">
            <Link href="/shop" className="btn h-11 rounded-lg text-sm font-semibold btn-primary">
              <ShoppingBag className="size-4" /> Tiếp tục mua sắm
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="btn h-11 rounded-lg border-[#d9d9d9] bg-white text-sm font-semibold text-danger hover:border-danger hover:bg-danger-lighter"
            >
              <LogOut className="size-4" /> Đăng xuất
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <div>
          {/* ==================== ORDERS TAB ==================== */}
          {tab === 'orders' && (
            <div>
              <div className="flex items-center justify-between border-b border-subtle pb-4">
                <h2 className="mb-0 flex items-center gap-2.5 text-2xl font-bold text-black">
                  <Package className="size-6 text-primary" /> Lịch sử đơn hàng của tôi
                </h2>
              </div>

              {loadingOrders ? (
                <p className="py-12 text-center text-sm text-subtle">Đang tải danh sách đơn hàng...</p>
              ) : orders.length ? (
                <ul className="mt-6 mb-0 list-none space-y-5 ps-0">
                  {orders.map((order) => {
                    const canCancel =
                      (order.status === 'pending' || order.status === 'confirmed') &&
                      (!order.returnRequest || order.returnRequest.status === 'rejected');
                    const canReturn = canReturnWithin7Days(order);
                    const canReorder =
                      order.status === 'cancelled' ||
                      order.paymentStatus === 'failed' ||
                      order.status === 'delivered';

                    return (
                      <li key={order.id} className="rounded-2xl border border-[#ece5d8] bg-white p-5 sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-subtle pb-4">
                          <div>
                            <p className="mb-0 text-base font-bold text-black">Đơn hàng #{order.id}</p>
                            <p className="mb-0 text-xs text-subtle">
                              Đặt lúc: {formatDate(order.createdAt)} ·{' '}
                              {order.paymentMethod === 'vnpay'
                                ? 'VNPAY'
                                : order.paymentMethod === 'bank'
                                  ? 'Chuyển khoản'
                                  : 'COD'}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${paymentStatusBadge[order.paymentStatus || 'unpaid'].className}`}
                            >
                              {paymentStatusBadge[order.paymentStatus || 'unpaid'].label}
                            </span>
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${orderStatusLabels[order.status].className}`}
                            >
                              {orderStatusLabels[order.status].label}
                            </span>
                          </div>
                        </div>

                        <ul className="mt-4 mb-0 list-none space-y-3 ps-0">
                          {order.items.map((item) => (
                            <li key={item.productId} className="flex items-center gap-4">
                              <div className="size-14 shrink-0 overflow-hidden rounded-lg bg-highlight">
                                <Image
                                  src={item.image}
                                  alt={item.name}
                                  width={56}
                                  height={56}
                                  className="size-full object-cover"
                                />
                              </div>
                              <div className="min-w-0 grow">
                                <Link
                                  href={`/product/${item.productId}`}
                                  className="font-semibold text-black no-underline hover:text-primary"
                                >
                                  {item.name}
                                </Link>
                                <p className="mb-0 text-xs text-subtle">
                                  {formatPrice(item.price)} × {item.qty}
                                </p>
                              </div>
                              <div className="flex items-center gap-3">
                                {order.status === 'delivered' && (
                                  <Link
                                    href={`/product/${item.productId}#reviews`}
                                    className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-sand px-2.5 py-1 text-xs font-semibold text-primary no-underline hover:bg-primary hover:text-white"
                                  >
                                    <Star className="size-3" /> Đánh giá
                                  </Link>
                                )}
                                <span className="text-sm font-semibold text-black">
                                  {formatPrice(item.price * item.qty)}
                                </span>
                              </div>
                            </li>
                          ))}
                        </ul>

                        {order.returnRequest && (
                          <div className="mt-4 rounded-xl border border-[#e6dec9] bg-sand p-3.5 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <strong className="text-black">
                                {order.returnRequest.type === 'cancel_paid'
                                  ? 'Yêu cầu hủy đơn đã thanh toán'
                                  : 'Yêu cầu trả hàng & hoàn tiền'}{' '}
                                #{order.returnRequest.id}
                              </strong>
                              <span
                                className={`rounded-full px-2.5 py-0.5 font-semibold ${returnStatusBadge[order.returnRequest.status].className}`}
                              >
                                {returnStatusBadge[order.returnRequest.status].label}
                              </span>
                            </div>
                            <p className="mt-1.5 mb-0 text-subtle">Lý do: {order.returnRequest.reason}</p>
                            {order.returnRequest.adminNote && (
                              <p className="mt-1 mb-0 text-black">Ghi chú cửa hàng: {order.returnRequest.adminNote}</p>
                            )}
                            {order.returnRequest.refund && (
                              <p className="mt-1 mb-0 font-semibold text-emerald-700">
                                Đã hoàn tiền {formatPrice(order.returnRequest.refund.amount)} ({order.returnRequest.refund.method} · mã{' '}
                                {order.returnRequest.refund.referenceCode})
                              </p>
                            )}
                          </div>
                        )}

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-subtle pt-4 text-sm">
                          <div className="space-y-1 text-subtle">
                            <p className="mb-0 text-xs">
                              Giao tới: {order.customer.street}, {order.customer.province}
                            </p>
                            {order.couponCode && order.discountAmount > 0 && (
                              <p className="mb-0 inline-flex items-center gap-1 text-xs font-medium text-info">
                                <Tag className="size-3.5" /> Mã {order.couponCode}: -{formatPrice(order.discountAmount)}
                              </p>
                            )}
                          </div>
                          <span className="text-base font-bold text-primary">Tổng: {formatPrice(order.total)}</span>
                        </div>

                        {(canCancel || canReturn || canReorder) && (
                          <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-subtle pt-3">
                            {canReorder && (
                              <button
                                type="button"
                                onClick={() => void handleReorder(order.id)}
                                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-primary bg-white px-3.5 text-xs font-semibold text-primary hover:bg-primary hover:text-white"
                              >
                                <RotateCcw className="size-3.5" /> Đặt lại đơn này
                              </button>
                            )}
                            {canCancel && (
                              <button
                                type="button"
                                onClick={() => void handleDirectCancel(order)}
                                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-danger/50 bg-white px-3.5 text-xs font-semibold text-danger hover:bg-danger-lighter"
                              >
                                <Ban className="size-3.5" />{' '}
                                {order.paymentStatus === 'paid' ? 'Yêu cầu hủy & hoàn tiền' : 'Hủy đơn hàng'}
                              </button>
                            )}
                            {canReturn && (
                              <button
                                type="button"
                                onClick={() => {
                                  setReturnTarget(order);
                                  setReturnReason('');
                                  setBankHolder(user.fullName);
                                  setReturnPhotos([]);
                                }}
                                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-amber-500/60 bg-amber-50 px-3.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                              >
                                <Undo2 className="size-3.5" /> Yêu cầu trả hàng (7 ngày)
                              </button>
                            )}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="mt-8 rounded-2xl border-2 border-dashed border-[#e5dfd3] py-16 text-center">
                  <UserIcon className="mx-auto size-12 text-[#d9d9d9]" strokeWidth={1.25} />
                  <p className="mt-4 mb-0 text-lg font-medium text-black">Bạn chưa có đơn hàng nào</p>
                  <p className="mt-1 mb-0 text-sm text-subtle">Hãy chọn những món nội thất yêu thích cho ngôi nhà bạn.</p>
                  <Link href="/shop" className="btn mt-6 font-semibold btn-primary">
                    Khám phá sản phẩm
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* ==================== EDIT PROFILE TAB ==================== */}
          {tab === 'profile' && (
            <div className="rounded-2xl border border-[#ece5d8] bg-white p-6 sm:p-8">
              <h2 className="mb-1 text-2xl font-bold text-black">Chỉnh sửa thông tin cá nhân</h2>
              <p className="mb-6 text-sm text-subtle">
                Thông tin này sẽ được điền sẵn khi bạn thanh toán đơn hàng mới.
              </p>

              <form onSubmit={handleSaveProfile} className="max-w-xl space-y-5">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-black">Email tài khoản</label>
                  <input
                    type="email"
                    value={user.email}
                    disabled
                    className="h-12 w-full rounded-[0.625rem] border border-[#e5e5e5] bg-muted px-4 text-sm text-subtle"
                  />
                </div>

                <div>
                  <label htmlFor="prof-name" className="mb-1.5 block text-sm font-medium text-black">
                    Họ và tên *
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    required
                    minLength={2}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="h-12 w-full rounded-[0.625rem] border border-[#9f9f9f] px-4 text-sm text-black focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="prof-phone" className="mb-1.5 block text-sm font-medium text-black">
                    Số điện thoại
                  </label>
                  <input
                    id="prof-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0909 123 456"
                    className="h-12 w-full rounded-[0.625rem] border border-[#9f9f9f] px-4 text-sm text-black focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="prof-address" className="mb-1.5 block text-sm font-medium text-black">
                    Địa chỉ giao hàng mặc định
                  </label>
                  <input
                    id="prof-address"
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Số nhà, tên đường, phường/xã, quận/huyện"
                    className="h-12 w-full rounded-[0.625rem] border border-[#9f9f9f] px-4 text-sm text-black focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="prof-province" className="mb-1.5 block text-sm font-medium text-black">
                    Tỉnh / Thành phố
                  </label>
                  <select
                    id="prof-province"
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    className="h-12 w-full rounded-[0.625rem] border border-[#9f9f9f] bg-white px-4 text-sm text-black focus:border-primary focus:outline-none"
                  >
                    {vnProvinces.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="btn h-12 rounded-[0.625rem] px-8 font-semibold btn-primary disabled:opacity-50"
                >
                  <Save className="size-4" />
                  {savingProfile ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </form>
            </div>
          )}

          {/* ==================== CHANGE PASSWORD TAB ==================== */}
          {tab === 'password' && (
            <div className="rounded-2xl border border-[#ece5d8] bg-white p-6 sm:p-8">
              <h2 className="mb-1 text-2xl font-bold text-black">
                {user.hasPassword ? 'Đổi mật khẩu tài khoản' : 'Tạo mật khẩu đăng nhập'}
              </h2>
              <p className="mb-6 text-sm text-subtle">
                {user.hasPassword
                  ? 'Nên dùng mật khẩu mạnh tối thiểu 6 ký tự để bảo vệ tài khoản của bạn.'
                  : 'Tài khoản Gmail của bạn chưa đặt mật khẩu riêng. Bạn có thể tạo mật khẩu để đăng nhập bằng email bất cứ lúc nào.'}
              </p>

              <form onSubmit={handleChangePassword} className="max-w-xl space-y-5">
                {user.hasPassword && (
                  <div>
                    <label htmlFor="cur-pw" className="mb-1.5 block text-sm font-medium text-black">
                      Mật khẩu hiện tại *
                    </label>
                    <input
                      id="cur-pw"
                      type="password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Nhập mật khẩu hiện tại"
                      className="h-12 w-full rounded-[0.625rem] border border-[#9f9f9f] px-4 text-sm text-black focus:border-primary focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="new-pw" className="mb-1.5 block text-sm font-medium text-black">
                    Mật khẩu mới (tối thiểu 6 ký tự) *
                  </label>
                  <input
                    id="new-pw"
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-12 w-full rounded-[0.625rem] border border-[#9f9f9f] px-4 text-sm text-black focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="cfm-pw" className="mb-1.5 block text-sm font-medium text-black">
                    Nhập lại mật khẩu mới *
                  </label>
                  <input
                    id="cfm-pw"
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-12 w-full rounded-[0.625rem] border border-[#9f9f9f] px-4 text-sm text-black focus:border-primary focus:outline-none"
                  />
                </div>

                {pwError && <p className="mb-0 rounded-lg bg-danger-lighter px-3.5 py-2.5 text-sm text-danger">{pwError}</p>}

                <button
                  type="submit"
                  disabled={savingPw}
                  className="btn h-12 rounded-[0.625rem] px-8 font-semibold btn-primary disabled:opacity-50"
                >
                  <KeyRound className="size-4" />
                  {savingPw ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Return / Cancel Paid Modal */}
      {returnTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl sm:p-7">
            <div className="flex items-center justify-between border-b border-subtle pb-4">
              <div>
                <h3 className="mb-0 text-lg font-bold text-black">
                  {returnTarget.status === 'delivered'
                    ? `Yêu cầu trả hàng đơn #${returnTarget.id}`
                    : `Yêu cầu hủy & hoàn tiền đơn #${returnTarget.id}`}
                </h3>
                <p className="mb-0 text-xs text-subtle">
                  Hoàn toàn bộ đơn ({formatPrice(returnTarget.total)}) — cửa hàng xử lý hoàn tiền thủ công.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReturnTarget(null)}
                className="grid size-8 cursor-pointer place-items-center rounded-lg text-subtle hover:bg-muted"
                aria-label="Đóng"
              >
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitReturn} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-black">Lý do yêu cầu *</label>
                <textarea
                  required
                  minLength={5}
                  rows={3}
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  placeholder="Mô tả rõ tình trạng sản phẩm hoặc lý do hủy/trả hàng..."
                  className="w-full rounded-lg border border-[#d9d9d9] p-3 text-sm text-black focus:border-primary focus:outline-none"
                />
              </div>

              <div className="rounded-xl bg-sand p-4 space-y-3">
                <p className="mb-0 text-xs font-semibold text-black">Thông tin tài khoản nhận hoàn tiền</p>
                <input
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="Tên ngân hàng (VD: Vietcombank, MB Bank)"
                  className="h-10 w-full rounded-lg border border-[#d9d9d9] bg-white px-3 text-sm"
                />
                <input
                  type="text"
                  value={bankAccount}
                  onChange={(e) => setBankAccount(e.target.value)}
                  placeholder="Số tài khoản nhận tiền"
                  className="h-10 w-full rounded-lg border border-[#d9d9d9] bg-white px-3 text-sm"
                />
                <input
                  type="text"
                  value={bankHolder}
                  onChange={(e) => setBankHolder(e.target.value)}
                  placeholder="Tên chủ tài khoản"
                  className="h-10 w-full rounded-lg border border-[#d9d9d9] bg-white px-3 text-sm"
                />
              </div>

              {returnTarget.status === 'delivered' && (
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-black">
                    <Camera className="size-4 text-primary" /> Ảnh tình trạng sản phẩm (tối đa 3 ảnh, lưu cục bộ)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handlePhotoFileChange}
                    className="block w-full text-xs text-subtle file:me-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-highlight file:px-3 file:py-2 file:text-xs file:font-semibold file:text-black"
                  />
                  {returnPhotos.length > 0 && (
                    <div className="mt-2 flex gap-2">
                      {returnPhotos.map((src, i) => (
                        <div key={i} className="relative size-16 overflow-hidden rounded-lg border border-subtle">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={src} alt="" className="size-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setReturnPhotos((prev) => prev.filter((_, idx) => idx !== i))}
                            className="absolute top-0.5 right-0.5 grid size-5 cursor-pointer place-items-center rounded-full bg-black/70 text-white"
                          >
                            <X className="size-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setReturnTarget(null)}
                  className="btn h-10 rounded-lg border-[#d9d9d9] bg-white px-4 text-sm text-black"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submittingReturn}
                  className="btn h-10 rounded-lg px-5 text-sm font-semibold btn-primary disabled:opacity-50"
                >
                  {submittingReturn ? 'Đang gửi...' : 'Gửi yêu cầu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

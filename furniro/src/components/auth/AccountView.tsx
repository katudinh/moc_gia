'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from '@hummingbirdui/react';
import { BadgeCheck, KeyRound, LogOut, Mail, Package, Save, ShoppingBag, Tag, User as UserIcon } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { countries } from '@/lib/regions';
import { formatDate, formatPrice } from '@/lib/format';
import { orderStatusLabels } from '@/components/admin/OrderDetailModal';
import type { Order, PublicUser } from '@/lib/types';

type AccountTab = 'orders' | 'profile' | 'password';

const vnProvinces = countries.find((c) => c.name === 'Việt Nam')?.regions ?? ['TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng'];

export function AccountView() {
  const router = useRouter();
  const { user, ready, setUser, logout } = useAuth();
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

    setLoadingOrders(true);
    apiFetch('/api/orders/my', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : { orders: [] }))
      .then((data: { orders?: Order[] }) => setOrders(data.orders ?? []))
      .catch(() => {})
      .finally(() => setLoadingOrders(false));
  }, [ready, user, router]);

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
                  {orders.map((order) => (
                    <li key={order.id} className="rounded-2xl border border-[#ece5d8] bg-white p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-subtle pb-4">
                        <div>
                          <p className="mb-0 text-base font-bold text-black">Đơn hàng #{order.id}</p>
                          <p className="mb-0 text-xs text-subtle">Đặt lúc: {formatDate(order.createdAt)}</p>
                        </div>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${orderStatusLabels[order.status].className}`}
                        >
                          {orderStatusLabels[order.status].label}
                        </span>
                      </div>

                      <ul className="mt-4 mb-0 list-none space-y-3 ps-0">
                        {order.items.map((item) => (
                          <li key={item.productId} className="flex items-center gap-4">
                            <div className="size-14 shrink-0 overflow-hidden rounded-lg bg-highlight">
                              <Image src={item.image} alt={item.name} width={56} height={56} className="size-full object-cover" />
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
                            <span className="text-sm font-semibold text-black">{formatPrice(item.price * item.qty)}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-subtle pt-4 text-sm">
                        <div className="space-y-1 text-subtle">
                          <p className="mb-0">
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
                    </li>
                  ))}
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
    </section>
  );
}

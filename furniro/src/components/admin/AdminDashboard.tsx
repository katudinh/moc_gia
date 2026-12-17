'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { toast } from '@hummingbirdui/react';
import {
  AlertTriangle,
  BadgeCheck,
  Banknote,
  CalendarClock,
  ClipboardList,
  CreditCard,
  Eye,
  EyeOff,
  ExternalLink,
  Inbox,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Menu,
  MessageSquareReply,
  Package,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShoppingBag,
  Star,
  Tag,
  Trash2,
  Undo2,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import { Stars } from '@/components/product/Stars';
import { apiFetch, clearAdminToken } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { categoryList } from '@/lib/data';
import { formatDate, formatPrice } from '@/lib/format';
import { useStore } from '@/lib/cart';
import type {
  AdminCustomerItem,
  AdminReviewItem,
  AuditLog,
  Coupon,
  EmailLog,
  Order,
  OrderStatus,
  PaymentTransaction,
  Product,
  ProductReviewSummary,
  ReturnRequest,
  Subscriber,
} from '@/lib/types';
import { AdminLogin } from './AdminLogin';
import { CouponModal } from './CouponModal';
import { OrderDetailModal, orderStatusLabels } from './OrderDetailModal';
import { ProductModal } from './ProductModal';
import { ReturnsPanel } from './ReturnsPanel';

type TabId =
  | 'overview'
  | 'products'
  | 'orders'
  | 'returns'
  | 'payments'
  | 'reviews'
  | 'coupons'
  | 'customers'
  | 'audit'
  | 'messages';

type AdminStats = {
  totalRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  pendingReturns: number;
  totalProducts: number;
  discontinuedCount: number;
  totalCustomers: number;
  totalReviews: number;
  activeCoupons: number;
  totalEmailsSent: number;
  lowStockCount: number;
  lowStockProducts: Product[];
  unreadContacts: number;
  totalSubscribers: number;
  recentOrders: Order[];
  categoryBreakdown: { id: string; label: string; count: number; revenue: number }[];
};

const categoryName = (id: string) => categoryList.find((c) => c.id === id)?.label ?? id;

const payTxStatusMap = {
  pending: { label: 'Chờ xử lý', className: 'bg-amber-100 text-amber-800' },
  succeeded: { label: 'Thành công', className: 'bg-emerald-100 text-emerald-800' },
  failed: { label: 'Thất bại', className: 'bg-rose-100 text-rose-800' },
  refunded: { label: 'Đã hoàn tiền', className: 'bg-blue-100 text-blue-800' },
} as const;

function getCouponStatus(c: Coupon) {
  if (!c.active) return { label: 'Tạm tắt', className: 'bg-neutral-200 text-neutral-700' };
  if (new Date(c.expiresAt).getTime() < Date.now()) {
    return { label: 'Đã hết hạn', className: 'bg-rose-100 text-rose-800' };
  }
  if (c.usageLimit && c.usedCount >= c.usageLimit) {
    return { label: 'Hết lượt', className: 'bg-amber-100 text-amber-800' };
  }
  return { label: 'Đang hiệu lực', className: 'bg-emerald-100 text-emerald-800' };
}

export function AdminDashboard() {
  const { refreshProducts } = useStore();
  const { setAdminUser } = useAuth();
  const [authChecked, setAuthChecked] = React.useState(false);
  const [user, setUser] = React.useState<{ email: string } | null>(null);
  const [tab, setTab] = React.useState<TabId>('overview');
  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  const [loading, setLoading] = React.useState(false);
  const [stats, setStats] = React.useState<AdminStats | null>(null);
  const [products, setProducts] = React.useState<Product[]>([]);
  const [orders, setOrders] = React.useState<Order[]>([]);
  const [returnsList, setReturnsList] = React.useState<ReturnRequest[]>([]);
  const [payments, setPayments] = React.useState<PaymentTransaction[]>([]);
  const [coupons, setCoupons] = React.useState<Coupon[]>([]);
  const [reviews, setReviews] = React.useState<AdminReviewItem[]>([]);
  const [reviewSummaries, setReviewSummaries] = React.useState<ProductReviewSummary[]>([]);
  const [selectedReviewProduct, setSelectedReviewProduct] = React.useState<string>('all');
  const [replyDrafts, setReplyDrafts] = React.useState<Record<string, string>>({});
  const [customers, setCustomers] = React.useState<AdminCustomerItem[]>([]);
  const [emails, setEmails] = React.useState<EmailLog[]>([]);
  const [auditLogs, setAuditLogs] = React.useState<AuditLog[]>([]);
  const [auditFilter, setAuditFilter] = React.useState('all');
  const [subscribers, setSubscribers] = React.useState<Subscriber[]>([]);

  const [productSearch, setProductSearch] = React.useState('');
  const [productCat, setProductCat] = React.useState('all');
  const [orderFilter, setOrderFilter] = React.useState<'all' | OrderStatus>('all');
  const [editingProduct, setEditingProduct] = React.useState<Product | null | undefined>(undefined);
  const [editingCoupon, setEditingCoupon] = React.useState<Coupon | null | undefined>(undefined);
  const [selectedOrder, setSelectedOrder] = React.useState<Order | null>(null);
  const [previewEmail, setPreviewEmail] = React.useState<EmailLog | null>(null);

  React.useEffect(() => {
    apiFetch('/api/admin/auth', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : { authenticated: false }))
      .then((json: { authenticated?: boolean; user?: { email: string } | null }) => {
        if (json.authenticated && json.user) {
          setUser(json.user);
          setAdminUser(json.user);
        } else {
          clearAdminToken();
          setUser(null);
          setAdminUser(null);
        }
      })
      .catch(() => setUser(null))
      .finally(() => setAuthChecked(true));
  }, [setAdminUser]);

  const loadAll = React.useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, prodRes, ordRes, retRes, payRes, cpRes, revRes, usrRes, mailRes, audRes, subRes] =
        await Promise.all([
          apiFetch('/api/admin/stats', { cache: 'no-store' }),
          apiFetch('/api/products?includeDiscontinued=1', { cache: 'no-store' }),
          apiFetch('/api/orders', { cache: 'no-store' }),
          apiFetch('/api/admin/returns', { cache: 'no-store' }),
          apiFetch('/api/payments', { cache: 'no-store' }),
          apiFetch('/api/coupons', { cache: 'no-store' }),
          apiFetch('/api/admin/reviews', { cache: 'no-store' }),
          apiFetch('/api/admin/users', { cache: 'no-store' }),
          apiFetch('/api/admin/emails', { cache: 'no-store' }),
          apiFetch('/api/admin/audit', { cache: 'no-store' }),
          apiFetch('/api/newsletter', { cache: 'no-store' }),
        ]);

      if (statsRes.status === 401) {
        clearAdminToken();
        setUser(null);
        setAdminUser(null);
        return;
      }

      if (statsRes.ok) setStats((await statsRes.json()) as AdminStats);
      if (prodRes.ok) setProducts(((await prodRes.json()) as { products: Product[] }).products);
      if (ordRes.ok) setOrders(((await ordRes.json()) as { orders: Order[] }).orders);
      if (retRes.ok) setReturnsList(((await retRes.json()) as { returns: ReturnRequest[] }).returns);
      if (payRes.ok) setPayments(((await payRes.json()) as { payments: PaymentTransaction[] }).payments);
      if (cpRes.ok) setCoupons(((await cpRes.json()) as { coupons: Coupon[] }).coupons);
      if (revRes.ok) {
        const revData = (await revRes.json()) as {
          reviews: AdminReviewItem[];
          productSummaries: ProductReviewSummary[];
        };
        setReviews(revData.reviews);
        setReviewSummaries(revData.productSummaries);
      }
      if (usrRes.ok) setCustomers(((await usrRes.json()) as { users: AdminCustomerItem[] }).users);
      if (mailRes.ok) setEmails(((await mailRes.json()) as { emails: EmailLog[] }).emails);
      if (audRes.ok) setAuditLogs(((await audRes.json()) as { logs: AuditLog[] }).logs);
      if (subRes.ok) setSubscribers(((await subRes.json()) as { subscribers: Subscriber[] }).subscribers);
    } catch {
      toast.error('Không thể tải dữ liệu từ Backend API (cổng 4000).');
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (user) void loadAll();
  }, [user, loadAll]);

  async function handleLogout() {
    await apiFetch('/api/admin/auth', { method: 'DELETE' });
    clearAdminToken();
    setUser(null);
    setAdminUser(null);
    toast('Đã đăng xuất khỏi trang quản trị.');
  }

  async function handleToggleDiscontinued(p: Product) {
    const next = !p.discontinued;
    const res = await apiFetch(`/api/products/${p.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ discontinued: next }),
    });
    if (res.ok) {
      toast.success(
        next ? `Đã ngừng bán "${p.name}" (ẩn khỏi cửa hàng, giữ lịch sử đơn)` : `Đã mở bán lại "${p.name}"`,
      );
      await loadAll();
      void refreshProducts();
    } else {
      toast.error('Không thể thay đổi trạng thái bán.');
    }
  }

  async function handleDeleteProduct(p: Product) {
    if (!window.confirm(`Bạn có chắc muốn xóa vĩnh viễn sản phẩm "${p.name}"? (Nếu muốn giữ lịch sử, hãy dùng Ngừng bán)`)) return;
    const res = await apiFetch(`/api/products/${p.id}`, { method: 'DELETE' });
    if (res.ok) {
      toast.success(`Đã xóa sản phẩm ${p.name}`);
      await loadAll();
      void refreshProducts();
    } else {
      toast.error('Không thể xóa sản phẩm.');
    }
  }

  async function handleOrderStatus(orderId: string, status: OrderStatus) {
    const res = await apiFetch(`/api/orders/${orderId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const json = (await res.json()) as { order: Order };
      toast.success(`Đã cập nhật trạng thái đơn #${orderId}`);
      if (selectedOrder?.id === orderId) setSelectedOrder(json.order);
      await loadAll();
    } else {
      toast.error('Không thể cập nhật trạng thái đơn hàng.');
    }
  }

  async function handleDeleteOrder(orderId: string) {
    if (!window.confirm(`Xóa đơn hàng #${orderId}?`)) return;
    const res = await apiFetch(`/api/orders/${orderId}`, { method: 'DELETE' });
    if (res.ok) {
      toast.success(`Đã xóa đơn hàng #${orderId}`);
      if (selectedOrder?.id === orderId) setSelectedOrder(null);
      await loadAll();
    }
  }

  async function handleSaveReviewReply(review: AdminReviewItem) {
    const replyText = (replyDrafts[review.id] ?? review.reply ?? '').trim();
    const res = await apiFetch(`/api/admin/reviews/${review.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ reply: replyText }),
    });
    if (res.ok) {
      toast.success(replyText ? 'Đã gửi phản hồi cho đánh giá!' : 'Đã xóa phản hồi.');
      await loadAll();
    } else {
      toast.error('Không thể lưu phản hồi.');
    }
  }

  async function handleToggleReviewVisibility(review: AdminReviewItem) {
    const res = await apiFetch(`/api/admin/reviews/${review.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ hidden: !review.hidden }),
    });
    if (res.ok) {
      toast.success(review.hidden ? 'Đã hiển thị lại đánh giá.' : 'Đã ẩn đánh giá khỏi trang sản phẩm.');
      await loadAll();
    }
  }

  async function handleDeleteReview(review: AdminReviewItem) {
    if (!window.confirm(`Xóa đánh giá của "${review.name}"?`)) return;
    const res = await apiFetch(`/api/admin/reviews/${review.id}`, { method: 'DELETE' });
    if (res.ok) {
      toast.success('Đã xóa đánh giá.');
      await loadAll();
    }
  }

  async function handleToggleCoupon(c: Coupon) {
    const res = await apiFetch(`/api/coupons/${c.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ active: !c.active }),
    });
    if (res.ok) {
      toast.success(c.active ? `Đã tạm tắt mã ${c.code}` : `Đã kích hoạt lại mã ${c.code}`);
      await loadAll();
    }
  }

  async function handleDeleteCoupon(c: Coupon) {
    if (!window.confirm(`Xóa mã giảm giá "${c.code}"?`)) return;
    const res = await apiFetch(`/api/coupons/${c.id}`, { method: 'DELETE' });
    if (res.ok) {
      toast.success(`Đã xóa mã ${c.code}`);
      await loadAll();
    }
  }

  async function handleToggleCustomerLock(c: AdminCustomerItem) {
    const next = !c.disabled;
    const res = await apiFetch(`/api/admin/users/${c.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ disabled: next }),
    });
    if (res.ok) {
      toast.success(next ? `Đã khóa tài khoản ${c.email}` : `Đã mở khóa tài khoản ${c.email}`);
      await loadAll();
    }
  }

  async function handleDeleteCustomer(c: AdminCustomerItem) {
    const warning =
      c.orderCount > 0
        ? `Bạn có chắc muốn xóa tài khoản "${c.fullName}" (${c.email})?\nTài khoản này có ${c.orderCount} đơn hàng (lịch sử đơn hàng vẫn được giữ nguyên).`
        : `Bạn có chắc muốn xóa vĩnh viễn tài khoản "${c.fullName}" (${c.email})?`;
    if (!window.confirm(warning)) return;
    const res = await apiFetch(`/api/admin/users/${c.id}`, { method: 'DELETE' });
    if (res.ok) {
      toast.success(`Đã xóa tài khoản ${c.email}`);
      await loadAll();
    } else {
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      toast.error(json.error || 'Không thể xóa tài khoản.');
    }
  }

  if (!authChecked) return <div className="min-h-screen bg-sand" aria-busy="true" />;
  if (!user) return <AdminLogin onSuccess={(email) => setUser({ email })} />;

  const filteredProducts = products.filter((p) => {
    const matchCat = productCat === 'all' || p.category === productCat;
    const q = productSearch.trim().toLowerCase();
    const matchQ =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      (p.dimensions?.toLowerCase().includes(q) ?? false);
    return matchCat && matchQ;
  });

  const filteredOrders = orders.filter((o) => orderFilter === 'all' || o.status === orderFilter);
  const filteredReviews =
    selectedReviewProduct === 'all' ? reviews : reviews.filter((r) => r.productId === selectedReviewProduct);
  const filteredAudit = auditFilter === 'all' ? auditLogs : auditLogs.filter((a) => a.entityType === auditFilter);

  const navItems: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[] = [
    { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
    { id: 'products', label: 'Sản phẩm & Kho', icon: Package, badge: stats?.totalProducts },
    { id: 'orders', label: 'Đơn hàng', icon: ShoppingBag, badge: stats?.pendingOrders || undefined },
    { id: 'returns', label: 'Trả hàng & Hoàn tiền', icon: Undo2, badge: stats?.pendingReturns || undefined },
    { id: 'payments', label: 'Giao dịch thanh toán', icon: CreditCard, badge: payments.length || undefined },
    { id: 'reviews', label: 'Đánh giá sản phẩm', icon: Star, badge: reviews.length || undefined },
    { id: 'coupons', label: 'Mã giảm giá', icon: Tag, badge: stats?.activeCoupons || undefined },
    { id: 'customers', label: 'Khách hàng & Email', icon: Inbox, badge: customers.length || undefined },
    { id: 'audit', label: 'Nhật ký Audit', icon: ClipboardList },
    { id: 'messages', label: 'Đăng ký bản tin', icon: Mail, badge: subscribers.length || undefined },
  ];

  const maxCatRevenue = Math.max(1, ...(stats?.categoryBreakdown.map((c) => c.revenue) ?? [1]));

  return (
    <div className="flex min-h-screen bg-[#f8f7f4] text-default">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-[#e8e3d9] bg-white transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-20 items-center justify-between border-b border-subtle px-6">
          <Logo className="[&_span]:text-2xl" />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="grid size-8 place-items-center text-subtle lg:hidden"
            aria-label="Đóng thanh điều hướng"
          >
            <X className="size-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3.5" aria-label="Điều hướng quản trị">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active ? 'bg-primary text-white shadow-xs' : 'text-highlight hover:bg-highlight hover:text-black'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="size-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge != null && item.badge > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      active ? 'bg-white/20 text-white' : 'bg-primary-lighter text-primary'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-subtle p-4">
          <p className="mb-1 truncate px-2 text-xs font-medium text-subtle">{user.email}</p>
          <Link
            href="/"
            className="mt-2 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-black no-underline transition-colors hover:bg-highlight hover:text-primary"
          >
            <ExternalLink className="size-4" /> Xem cửa hàng
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-1 flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-danger transition-colors hover:bg-danger-lighter"
          >
            <LogOut className="size-4" /> Đăng xuất
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between gap-4 border-b border-[#e8e3d9] bg-white/95 px-5 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="grid size-10 place-items-center rounded-lg border border-subtle text-black lg:hidden"
              aria-label="Mở menu quản trị"
            >
              <Menu className="size-5" />
            </button>
            <div>
              <h1 className="mb-0 text-xl font-bold text-black sm:text-2xl">
                {navItems.find((n) => n.id === tab)?.label}
              </h1>
              <p className="mb-0 hidden text-xs text-subtle sm:block">
                Vận hành thương mại điện tử Mộc Gia · Đơn hàng, VNPAY, Trả hàng &amp; Nhật ký Audit
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void loadAll()}
              disabled={loading}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-[#d9d9d9] bg-white px-3.5 text-sm font-medium text-black transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
            >
              <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Làm mới</span>
            </button>
            {tab === 'coupons' ? (
              <button
                type="button"
                onClick={() => setEditingCoupon(null)}
                className="btn h-10 rounded-lg px-4 text-sm font-semibold btn-primary"
              >
                <Plus className="size-4" /> Tạo mã giảm giá
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setTab('products');
                  setEditingProduct(null);
                }}
                className="btn h-10 rounded-lg px-4 text-sm font-semibold btn-primary"
              >
                <Plus className="size-4" /> Thêm sản phẩm
              </button>
            )}
          </div>
        </header>

        <div className="flex-1 p-5 sm:p-8">
          {/* ==================== OVERVIEW TAB ==================== */}
          {tab === 'overview' && stats && (
            <div className="space-y-8">
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                <KpiCard
                  title="Tổng doanh thu"
                  value={formatPrice(stats.totalRevenue)}
                  sub={`${stats.totalOrders} đơn hàng · ${stats.pendingOrders} chờ duyệt`}
                  icon={Banknote}
                />
                <KpiCard
                  title="Sản phẩm & Kho"
                  value={`${stats.totalProducts} SP`}
                  sub={`${stats.discontinuedCount} ngừng bán · ${stats.lowStockCount} sắp hết`}
                  icon={Package}
                />
                <KpiCard
                  title="Trả hàng & Ưu đãi"
                  value={`${stats.pendingReturns} yêu cầu`}
                  sub={`${stats.activeCoupons} mã giảm giá đang hiệu lực`}
                  icon={Undo2}
                />
                <KpiCard
                  title="Khách hàng & Email"
                  value={String(stats.totalCustomers)}
                  sub={`${stats.totalEmailsSent} email · ${stats.totalReviews} đánh giá`}
                  icon={Users}
                />
              </div>

              <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
                <section className="rounded-2xl border border-[#ece7dd] bg-white p-6">
                  <div className="flex items-center justify-between">
                    <h2 className="mb-0 text-lg font-bold text-black">Đơn hàng gần đây</h2>
                    <button
                      type="button"
                      onClick={() => setTab('orders')}
                      className="cursor-pointer text-sm font-medium text-primary hover:underline"
                    >
                      Xem tất cả
                    </button>
                  </div>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-subtle text-start text-xs text-subtle uppercase">
                          <th className="py-3 pe-3 text-start font-medium">Mã đơn</th>
                          <th className="py-3 pe-3 text-start font-medium">Khách hàng</th>
                          <th className="py-3 pe-3 text-start font-medium">Tổng tiền</th>
                          <th className="py-3 text-start font-medium">Trạng thái</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-subtle">
                        {stats.recentOrders.map((o) => (
                          <tr
                            key={o.id}
                            className="cursor-pointer transition-colors hover:bg-sand/60"
                            onClick={() => setSelectedOrder(o)}
                          >
                            <td className="py-3.5 pe-3 font-semibold text-black">#{o.id}</td>
                            <td className="py-3.5 pe-3">
                              {o.customer.lastName} {o.customer.firstName}
                            </td>
                            <td className="py-3.5 pe-3 font-medium text-primary">{formatPrice(o.total)}</td>
                            <td className="py-3.5">
                              <span
                                className={`inline-block rounded-full px-2.5 py-1 text-xs font-medium ${orderStatusLabels[o.status].className}`}
                              >
                                {orderStatusLabels[o.status].label}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <div className="space-y-6">
                  <section className="rounded-2xl border border-[#ece7dd] bg-white p-6">
                    <h2 className="mb-4 text-lg font-bold text-black">Doanh thu theo danh mục</h2>
                    <div className="space-y-4">
                      {stats.categoryBreakdown.map((cat) => (
                        <div key={cat.id}>
                          <div className="flex items-center justify-between text-sm">
                            <span className="font-medium text-black">
                              {cat.label} <span className="text-xs text-subtle">({cat.count} SP)</span>
                            </span>
                            <span className="font-semibold text-primary">{formatPrice(cat.revenue)}</span>
                          </div>
                          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-highlight">
                            <div
                              className="h-full rounded-full bg-primary transition-all"
                              style={{ width: `${Math.max(4, Math.round((cat.revenue / maxCatRevenue) * 100))}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="rounded-2xl border border-[#ece7dd] bg-white p-6">
                    <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-black">
                      <AlertTriangle className="size-5 text-primary" /> Cảnh báo tồn kho thấp
                    </h2>
                    {stats.lowStockProducts.length ? (
                      <ul className="mb-0 list-none space-y-2.5 ps-0">
                        {stats.lowStockProducts.map((p) => (
                          <li key={p.id} className="flex items-center justify-between rounded-lg bg-sand px-3.5 py-2.5 text-sm">
                            <span className="font-medium text-black">{p.name}</span>
                            <span className="rounded-full bg-danger-lighter px-2.5 py-0.5 text-xs font-semibold text-danger">
                              Còn {p.stock}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mb-0 text-sm text-subtle">Tất cả sản phẩm đang bán đều còn đủ hàng.</p>
                    )}
                  </section>
                </div>
              </div>
            </div>
          )}

          {/* ==================== PRODUCTS TAB (WITH DISCONTINUE / REOPEN) ==================== */}
          {tab === 'products' && (
            <div className="rounded-2xl border border-[#ece7dd] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative w-64">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
                    <input
                      type="search"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Tìm theo tên, mô tả, SKU..."
                      className="h-10 w-full rounded-lg border border-[#d9d9d9] ps-9 pe-3 text-sm focus:border-primary focus:outline-none"
                    />
                  </div>
                  <select
                    value={productCat}
                    onChange={(e) => setProductCat(e.target.value)}
                    aria-label="Lọc theo danh mục"
                    className="h-10 rounded-lg border border-[#d9d9d9] bg-white px-3 text-sm focus:border-primary focus:outline-none"
                  >
                    <option value="all">Tất cả danh mục ({products.length})</option>
                    {categoryList.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="mb-0 text-sm text-subtle">
                  Hiển thị {filteredProducts.length} sản phẩm · Ngừng bán chỉ ẩn khỏi cửa hàng, giữ nguyên lịch sử đơn.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[54rem] text-sm">
                  <thead>
                    <tr className="border-y border-subtle bg-sand/70 text-xs text-subtle uppercase">
                      <th className="px-3 py-3 text-start font-medium">Sản phẩm</th>
                      <th className="px-3 py-3 text-start font-medium">SKU</th>
                      <th className="px-3 py-3 text-start font-medium">Kích thước</th>
                      <th className="px-3 py-3 text-start font-medium">Danh mục</th>
                      <th className="px-3 py-3 text-start font-medium">Giá bán</th>
                      <th className="px-3 py-3 text-start font-medium">Tồn kho</th>
                      <th className="px-3 py-3 text-start font-medium">Trạng thái</th>
                      <th className="px-3 py-3 text-end font-medium">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-subtle">
                    {filteredProducts.map((p) => (
                      <tr key={p.id} className={p.discontinued ? 'bg-neutral-50/80 opacity-75' : 'hover:bg-sand/40'}>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-3">
                            <div className="size-12 shrink-0 overflow-hidden rounded-lg bg-highlight">
                              <Image src={p.image} alt={p.name} width={48} height={48} className="size-full object-cover" />
                            </div>
                            <div>
                              <p className="mb-0 font-semibold text-black">{p.name}</p>
                              <p className="mb-0 text-xs text-subtle">{p.description}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 font-mono text-xs text-subtle">{p.sku}</td>
                        <td className="px-3 py-3 text-xs whitespace-nowrap text-subtle">{p.dimensions || '—'}</td>
                        <td className="px-3 py-3">
                          <span className="rounded-full bg-highlight px-2.5 py-1 text-xs font-medium text-highlight">
                            {categoryName(p.category)}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <p className="mb-0 font-semibold text-black">{formatPrice(p.price)}</p>
                          {p.oldPrice && <del className="text-xs text-faint">{formatPrice(p.oldPrice)}</del>}
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              p.stock <= 5 ? 'bg-danger-lighter text-danger' : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {p.stock}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              p.discontinued ? 'bg-neutral-200 text-neutral-700' : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {p.discontinued ? 'Ngừng bán' : 'Đang bán'}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleToggleDiscontinued(p)}
                              title={p.discontinued ? 'Mở bán lại' : 'Ngừng bán (ẩn khỏi cửa hàng)'}
                              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-subtle bg-white px-2.5 text-xs font-medium text-black hover:border-primary hover:text-primary"
                            >
                              {p.discontinued ? <PlayCircle className="size-3.5" /> : <PauseCircle className="size-3.5" />}
                              {p.discontinued ? 'Mở bán' : 'Ngừng bán'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingProduct(p)}
                              className="grid size-8 cursor-pointer place-items-center rounded-lg border border-subtle bg-white text-black hover:border-primary hover:text-primary"
                              aria-label={`Sửa ${p.name}`}
                            >
                              <Pencil className="size-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteProduct(p)}
                              className="grid size-8 cursor-pointer place-items-center rounded-lg border border-subtle bg-white text-danger hover:border-danger hover:bg-danger-lighter"
                              aria-label={`Xóa ${p.name}`}
                            >
                              <Trash2 className="size-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== ORDERS TAB ==================== */}
          {tab === 'orders' && (
            <div className="rounded-2xl border border-[#ece7dd] bg-white p-6">
              <div className="flex flex-wrap items-center gap-2 pb-5">
                {(['all', 'pending', 'confirmed', 'shipping', 'delivered', 'cancelled'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setOrderFilter(st)}
                    className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                      orderFilter === st
                        ? 'bg-primary text-white'
                        : 'bg-highlight text-highlight hover:bg-primary-lighter hover:text-primary'
                    }`}
                  >
                    {st === 'all' ? `Tất cả (${orders.length})` : orderStatusLabels[st].label}
                  </button>
                ))}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[56rem] text-sm">
                  <thead>
                    <tr className="border-y border-subtle bg-sand/70 text-xs text-subtle uppercase">
                      <th className="px-3 py-3 text-start font-medium">Mã đơn</th>
                      <th className="px-3 py-3 text-start font-medium">Khách hàng</th>
                      <th className="px-3 py-3 text-start font-medium">Ngày đặt</th>
                      <th className="px-3 py-3 text-start font-medium">Thanh toán</th>
                      <th className="px-3 py-3 text-start font-medium">Tổng tiền</th>
                      <th className="px-3 py-3 text-start font-medium">Trạng thái</th>
                      <th className="px-3 py-3 text-end font-medium">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-subtle">
                    {filteredOrders.map((o) => (
                      <tr key={o.id} className="hover:bg-sand/40">
                        <td className="px-3 py-3.5 font-semibold text-black">#{o.id}</td>
                        <td className="px-3 py-3.5">
                          <p className="mb-0 font-medium text-black">
                            {o.customer.lastName} {o.customer.firstName}
                          </p>
                          <p className="mb-0 text-xs text-subtle">{o.customer.phone}</p>
                        </td>
                        <td className="px-3 py-3.5 text-xs text-subtle">{formatDate(o.createdAt)}</td>
                        <td className="px-3 py-3.5 text-xs">
                          <p className="mb-0 font-medium uppercase text-black">{o.paymentMethod}</p>
                          <span className="text-subtle">{o.paymentStatus}</span>
                        </td>
                        <td className="px-3 py-3.5">
                          <p className="mb-0 font-semibold text-primary">{formatPrice(o.total)}</p>
                          {o.couponCode && (
                            <span className="text-[11px] font-medium text-info">Mã {o.couponCode}</span>
                          )}
                        </td>
                        <td className="px-3 py-3.5">
                          <select
                            value={o.status}
                            onChange={(e) => void handleOrderStatus(o.id, e.target.value as OrderStatus)}
                            aria-label={`Trạng thái đơn ${o.id}`}
                            className={`cursor-pointer rounded-full border-0 px-3 py-1 text-xs font-semibold focus:outline-none ${orderStatusLabels[o.status].className}`}
                          >
                            {(Object.keys(orderStatusLabels) as OrderStatus[]).map((st) => (
                              <option key={st} value={st} className="bg-white text-black">
                                {orderStatusLabels[st].label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedOrder(o)}
                              className="grid size-8 cursor-pointer place-items-center rounded-lg border border-subtle text-black hover:border-primary hover:text-primary"
                              aria-label={`Xem đơn ${o.id}`}
                            >
                              <Eye className="size-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteOrder(o.id)}
                              className="grid size-8 cursor-pointer place-items-center rounded-lg border border-subtle text-danger hover:border-danger hover:bg-danger-lighter"
                              aria-label={`Xóa đơn ${o.id}`}
                            >
                              <Trash2 className="size-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredOrders.length === 0 && (
                  <p className="py-10 text-center text-sm text-subtle">Không có đơn hàng nào ở trạng thái này.</p>
                )}
              </div>
            </div>
          )}

          {/* ==================== RETURNS & MANUAL REFUNDS TAB ==================== */}
          {tab === 'returns' && <ReturnsPanel returns={returnsList} onChanged={loadAll} />}

          {/* ==================== PAYMENTS TAB ==================== */}
          {tab === 'payments' && (
            <div className="rounded-2xl border border-[#ece7dd] bg-white p-6">
              <h2 className="mb-1 text-lg font-bold text-black">Chi tiết Giao dịch Thanh toán ({payments.length})</h2>
              <p className="mb-5 text-xs text-subtle">
                Lịch sử giao dịch VNPAY Sandbox, chuyển khoản ngân hàng, COD và hoàn tiền thủ công.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[54rem] text-sm">
                  <thead>
                    <tr className="border-y border-subtle bg-sand/70 text-xs text-subtle uppercase">
                      <th className="px-3 py-3 text-start font-medium">Mã giao dịch</th>
                      <th className="px-3 py-3 text-start font-medium">Đơn hàng</th>
                      <th className="px-3 py-3 text-start font-medium">Cổng / Ngân hàng</th>
                      <th className="px-3 py-3 text-start font-medium">Số tiền</th>
                      <th className="px-3 py-3 text-start font-medium">Trạng thái</th>
                      <th className="px-3 py-3 text-start font-medium">Chi tiết</th>
                      <th className="px-3 py-3 text-start font-medium">Thời gian</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-subtle">
                    {payments.map((p) => (
                      <tr key={p.id} className="hover:bg-sand/40">
                        <td className="px-3 py-3 font-mono text-xs font-semibold text-black">{p.txnRef}</td>
                        <td className="px-3 py-3 font-semibold text-primary">#{p.orderId}</td>
                        <td className="px-3 py-3 text-xs">
                          <span className="font-semibold uppercase text-black">{p.method}</span>
                          {p.bankCode && <span className="ms-1.5 text-subtle">({p.bankCode})</span>}
                        </td>
                        <td className="px-3 py-3 font-semibold text-black">{formatPrice(p.amount)}</td>
                        <td className="px-3 py-3">
                          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${payTxStatusMap[p.status].className}`}>
                            {payTxStatusMap[p.status].label}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-xs text-subtle">
                          {p.note || '—'}
                          {p.providerTransactionNo && <span className="block font-mono">VNP No: {p.providerTransactionNo}</span>}
                        </td>
                        <td className="px-3 py-3 text-xs text-subtle">{formatDate(p.updatedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== REVIEWS PER PRODUCT TAB ==================== */}
          {tab === 'reviews' && (
            <div className="grid gap-6 xl:grid-cols-[20rem_minmax(0,1fr)]">
              <section className="self-start rounded-2xl border border-[#ece7dd] bg-white p-4">
                <h2 className="mb-3 px-2 text-base font-bold text-black">Chọn theo sản phẩm</h2>
                <div className="max-h-[38rem] space-y-1.5 overflow-y-auto">
                  <button
                    type="button"
                    onClick={() => setSelectedReviewProduct('all')}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                      selectedReviewProduct === 'all' ? 'bg-primary text-white' : 'text-highlight hover:bg-sand'
                    }`}
                  >
                    <span>Tất cả sản phẩm</span>
                    <span className="rounded-full bg-black/10 px-2 py-0.5 text-xs font-semibold">{reviews.length}</span>
                  </button>
                  {reviewSummaries
                    .slice()
                    .sort((a, b) => b.reviewCount - a.reviewCount)
                    .map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedReviewProduct(p.id)}
                        className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-start transition-colors ${
                          selectedReviewProduct === p.id ? 'bg-primary text-white' : 'text-highlight hover:bg-sand'
                        }`}
                      >
                        <div className="size-10 shrink-0 overflow-hidden rounded-lg bg-highlight">
                          <Image src={p.image} alt={p.name} width={40} height={40} className="size-full object-cover" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="mb-0 truncate text-sm font-semibold">{p.name}</p>
                          <p className={`mb-0 text-xs ${selectedReviewProduct === p.id ? 'text-white/80' : 'text-subtle'}`}>
                            {p.reviewCount > 0 ? `${p.avgRating} ★ · ${p.reviewCount} đánh giá` : 'Chưa có đánh giá'}
                          </p>
                        </div>
                      </button>
                    ))}
                </div>
              </section>

              <section className="rounded-2xl border border-[#ece7dd] bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-subtle pb-4">
                  <h2 className="mb-0 text-lg font-bold text-black">
                    {selectedReviewProduct === 'all'
                      ? `Tất cả đánh giá (${filteredReviews.length})`
                      : `Đánh giá của ${reviewSummaries.find((p) => p.id === selectedReviewProduct)?.name ?? ''} (${filteredReviews.length})`}
                  </h2>
                </div>

                {filteredReviews.length ? (
                  <ul className="mt-5 mb-0 list-none space-y-5 ps-0">
                    {filteredReviews.map((r) => (
                      <li
                        key={r.id}
                        className={`rounded-xl border p-4 sm:p-5 ${
                          r.hidden ? 'border-dashed border-neutral-300 bg-neutral-50 opacity-75' : 'border-subtle bg-sand/40'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="size-11 shrink-0 overflow-hidden rounded-lg bg-highlight">
                              <Image src={r.productImage} alt={r.productName} width={44} height={44} className="size-full object-cover" />
                            </div>
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-black">{r.name}</span>
                                <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-primary">
                                  {r.productName}
                                </span>
                                {r.hidden && (
                                  <span className="rounded-full bg-neutral-200 px-2 py-0.5 text-xs font-semibold text-neutral-700">
                                    Đang ẩn
                                  </span>
                                )}
                              </div>
                              <div className="mt-1 flex items-center gap-2">
                                <Stars value={r.rating} className="size-3.5" />
                                <span className="text-xs text-subtle">{r.date}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleToggleReviewVisibility(r)}
                              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-subtle bg-white px-2.5 text-xs font-medium text-black hover:border-primary hover:text-primary"
                            >
                              {r.hidden ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                              {r.hidden ? 'Hiện' : 'Ẩn'}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteReview(r)}
                              className="grid size-8 cursor-pointer place-items-center rounded-lg border border-subtle bg-white text-danger hover:border-danger hover:bg-danger-lighter"
                              aria-label="Xóa đánh giá"
                            >
                              <Trash2 className="size-4" />
                            </button>
                          </div>
                        </div>

                        <p className="mt-3 mb-0 text-sm leading-relaxed text-black">{r.text}</p>

                        <div className="mt-4 rounded-lg border border-[#e8e1d4] bg-white p-3">
                          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-primary">
                            <MessageSquareReply className="size-3.5" /> Phản hồi chính thức từ Mộc Gia
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={replyDrafts[r.id] ?? r.reply ?? ''}
                              onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [r.id]: e.target.value }))}
                              placeholder="Nhập nội dung cảm ơn hoặc hỗ trợ khách hàng..."
                              className="h-9 min-w-0 flex-1 rounded-lg border border-[#d9d9d9] px-3 text-xs text-black focus:border-primary focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => void handleSaveReviewReply(r)}
                              className="btn h-9 shrink-0 rounded-lg px-3.5 text-xs font-semibold btn-primary"
                            >
                              <Send className="size-3.5" /> Lưu phản hồi
                            </button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-12 text-center text-sm text-subtle">Sản phẩm này chưa có đánh giá nào.</p>
                )}
              </section>
            </div>
          )}

          {/* ==================== COUPONS TAB ==================== */}
          {tab === 'coupons' && (
            <div className="rounded-2xl border border-[#ece7dd] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5">
                <div>
                  <h2 className="mb-0 text-lg font-bold text-black">Quản lý Mã giảm giá &amp; Ưu đãi ({coupons.length})</h2>
                  <p className="mb-0 text-xs text-subtle">
                    Tạo, chỉnh sửa, xóa mã giảm giá và thiết lập ngày hết hạn tự động kiểm tra khi khách thanh toán.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingCoupon(null)}
                  className="btn h-10 rounded-lg px-4 text-sm font-semibold btn-primary"
                >
                  <Plus className="size-4" /> Tạo mã mới
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[54rem] text-sm">
                  <thead>
                    <tr className="border-y border-subtle bg-sand/70 text-xs text-subtle uppercase">
                      <th className="px-3 py-3 text-start font-medium">Mã ưu đãi</th>
                      <th className="px-3 py-3 text-start font-medium">Mức giảm</th>
                      <th className="px-3 py-3 text-start font-medium">Đơn tối thiểu</th>
                      <th className="px-3 py-3 text-start font-medium">Lượt dùng</th>
                      <th className="px-3 py-3 text-start font-medium">Ngày hết hạn</th>
                      <th className="px-3 py-3 text-start font-medium">Trạng thái</th>
                      <th className="px-3 py-3 text-end font-medium">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-subtle">
                    {coupons.map((c) => {
                      const st = getCouponStatus(c);
                      return (
                        <tr key={c.id} className="hover:bg-sand/40">
                          <td className="px-3 py-3.5">
                            <p className="mb-0 font-mono text-sm font-bold text-primary">{c.code}</p>
                            <p className="mb-0 max-w-xs truncate text-xs text-subtle">{c.description}</p>
                          </td>
                          <td className="px-3 py-3.5 font-semibold text-black">
                            {c.discountType === 'percent' ? `-${c.discountValue}%` : `-${formatPrice(c.discountValue)}`}
                            {c.discountType === 'percent' && c.maxDiscount && (
                              <span className="block text-xs font-normal text-subtle">
                                Tối đa {formatPrice(c.maxDiscount)}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-3.5 text-subtle">{formatPrice(c.minOrderValue)}</td>
                          <td className="px-3 py-3.5 font-medium text-black">
                            {c.usedCount} / {c.usageLimit ?? '∞'}
                          </td>
                          <td className="px-3 py-3.5 text-xs text-black">
                            <span className="inline-flex items-center gap-1.5">
                              <CalendarClock className="size-3.5 text-primary" />
                              {formatDate(c.expiresAt)}
                            </span>
                          </td>
                          <td className="px-3 py-3.5">
                            <button
                              type="button"
                              onClick={() => void handleToggleCoupon(c)}
                              className={`cursor-pointer rounded-full px-2.5 py-1 text-xs font-semibold ${st.className}`}
                            >
                              {st.label}
                            </button>
                          </td>
                          <td className="px-3 py-3.5">
                            <div className="flex justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditingCoupon(c)}
                                className="grid size-8 cursor-pointer place-items-center rounded-lg border border-subtle text-black hover:border-primary hover:text-primary"
                                aria-label={`Sửa mã ${c.code}`}
                              >
                                <Pencil className="size-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteCoupon(c)}
                                className="grid size-8 cursor-pointer place-items-center rounded-lg border border-subtle text-danger hover:border-danger hover:bg-danger-lighter"
                                aria-label={`Xóa mã ${c.code}`}
                              >
                                <Trash2 className="size-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== CUSTOMERS & EMAIL OUTBOX TAB ==================== */}
          {tab === 'customers' && (
            <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1.3fr)]">
              <section className="rounded-2xl border border-[#ece7dd] bg-white p-6">
                <h2 className="mb-4 text-lg font-bold text-black">Tài khoản khách hàng ({customers.length})</h2>
                {customers.length ? (
                  <ul className="mb-0 list-none divide-y divide-subtle ps-0">
                    {customers.map((c) => (
                      <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="mb-0 truncate font-semibold text-black">{c.fullName}</p>
                            {c.disabled && (
                              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                                Đã khóa
                              </span>
                            )}
                          </div>
                          <p className="mb-0 truncate text-xs text-subtle">
                            {c.email} · {c.orderCount} đơn · {formatPrice(c.totalSpent)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              c.verified ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {c.verified && <BadgeCheck className="size-3" />}
                            {c.verified ? 'Xác thực' : 'Chờ OTP'}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleToggleCustomerLock(c)}
                            title={c.disabled ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}
                            className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold ${
                              c.disabled
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                                : 'border-subtle bg-white text-danger hover:border-danger hover:bg-danger-lighter'
                            }`}
                          >
                            {c.disabled ? <Unlock className="size-3.5" /> : <Lock className="size-3.5" />}
                            {c.disabled ? 'Mở khóa' : 'Khóa'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteCustomer(c)}
                            title="Xóa tài khoản khách hàng"
                            aria-label={`Xóa tài khoản ${c.email}`}
                            className="grid size-8 cursor-pointer place-items-center rounded-lg border border-subtle bg-white text-danger hover:border-danger hover:bg-danger-lighter"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-10 text-center text-sm text-subtle">Chưa có khách hàng đăng ký.</p>
                )}
              </section>

              <section className="rounded-2xl border border-[#ece7dd] bg-white p-6">
                <h2 className="mb-1 text-lg font-bold text-black">Hộp thư Email đã gửi ({emails.length})</h2>
                <p className="mb-4 text-xs text-subtle">
                  Nhật ký email OTP đăng ký, quên mật khẩu, xác nhận đơn hàng và thông báo hoàn tiền.
                </p>
                {emails.length ? (
                  <ul className="mb-0 list-none space-y-3 ps-0">
                    {emails.map((mail) => (
                      <li
                        key={mail.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-subtle bg-sand/50 p-4"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                mail.type === 'otp'
                                  ? 'bg-blue-100 text-blue-800'
                                  : mail.type === 'password_reset'
                                    ? 'bg-amber-100 text-amber-800'
                                    : mail.type === 'refund_notice'
                                      ? 'bg-purple-100 text-purple-800'
                                      : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {mail.type === 'otp'
                                ? 'OTP Đăng ký'
                                : mail.type === 'password_reset'
                                  ? 'OTP Quên mật khẩu'
                                  : mail.type === 'refund_notice'
                                    ? 'Thông báo Hoàn tiền'
                                    : 'Xác nhận Đơn hàng'}
                            </span>
                            <span className="rounded-full bg-white px-2.5 py-0.5 text-xs text-subtle">
                              {mail.delivery === 'smtp' ? 'Gmail SMTP' : 'Xem trước cục bộ'}
                            </span>
                          </div>
                          <p className="mt-1.5 mb-0 truncate text-sm font-semibold text-black">{mail.subject}</p>
                          <p className="mb-0 text-xs text-subtle">
                            Tới: {mail.to} · {formatDate(mail.createdAt)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPreviewEmail(mail)}
                          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#d9d9d9] bg-white px-3 text-xs font-semibold text-black hover:border-primary hover:text-primary"
                        >
                          <Eye className="size-3.5" /> Xem
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-10 text-center text-sm text-subtle">Chưa có email nào được gửi.</p>
                )}
              </section>
            </div>
          )}

          {/* ==================== AUDIT LOG TAB ==================== */}
          {tab === 'audit' && (
            <div className="rounded-2xl border border-[#ece7dd] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-5">
                <div>
                  <h2 className="mb-0 text-lg font-bold text-black">Nhật ký Kiểm toán (Audit Log)</h2>
                  <p className="mb-0 text-xs text-subtle">
                    Ghi nhận tự động mọi thao tác quản trị: sản phẩm, đơn hàng, trả hàng, hoàn tiền, mã giảm giá, đánh giá và tài khoản khách.
                  </p>
                </div>
                <select
                  value={auditFilter}
                  onChange={(e) => setAuditFilter(e.target.value)}
                  className="h-10 rounded-lg border border-[#d9d9d9] bg-white px-3 text-sm"
                >
                  <option value="all">Tất cả thao tác ({auditLogs.length})</option>
                  <option value="product">Sản phẩm</option>
                  <option value="order">Đơn hàng</option>
                  <option value="return">Trả hàng</option>
                  <option value="payment">Thanh toán / Hoàn tiền</option>
                  <option value="coupon">Mã giảm giá</option>
                  <option value="review">Đánh giá</option>
                  <option value="customer">Khách hàng</option>
                </select>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[46rem] text-sm">
                  <thead>
                    <tr className="border-y border-subtle bg-sand/70 text-xs text-subtle uppercase">
                      <th className="px-3 py-3 text-start font-medium">Thời gian</th>
                      <th className="px-3 py-3 text-start font-medium">Người thực hiện</th>
                      <th className="px-3 py-3 text-start font-medium">Hành động</th>
                      <th className="px-3 py-3 text-start font-medium">Mô tả chi tiết</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-subtle">
                    {filteredAudit.map((log) => (
                      <tr key={log.id} className="hover:bg-sand/40">
                        <td className="px-3 py-3 text-xs text-subtle">{formatDate(log.createdAt)}</td>
                        <td className="px-3 py-3 text-xs font-medium text-black">{log.actor}</td>
                        <td className="px-3 py-3">
                          <span className="rounded bg-highlight px-2 py-0.5 font-mono text-[11px] font-semibold text-primary">
                            {log.action}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-sm text-black">{log.summary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== NEWSLETTER TAB ==================== */}
          {tab === 'messages' && (
            <section className="rounded-2xl border border-[#ece7dd] bg-white p-6">
              <h2 className="mb-1 text-lg font-bold text-black">Đăng ký bản tin ({subscribers.length})</h2>
              <p className="mb-4 text-xs text-subtle">
                Danh sách email khách hàng đã đăng ký nhận tin khuyến mãi và bộ sưu tập mới từ Mộc Gia.
              </p>
              {subscribers.length ? (
                <ul className="mb-0 list-none divide-y divide-subtle ps-0">
                  {subscribers.map((s) => (
                    <li key={s.id} className="flex items-center justify-between py-3 text-sm">
                      <span className="font-medium text-black">{s.email}</span>
                      <span className="text-xs text-subtle">{formatDate(s.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-10 text-center text-sm text-subtle">Chưa có email đăng ký.</p>
              )}
            </section>
          )}
        </div>
      </div>

      {editingProduct !== undefined && (
        <ProductModal
          product={editingProduct}
          onClose={() => setEditingProduct(undefined)}
          onSaved={async () => {
            setEditingProduct(undefined);
            toast.success(editingProduct ? 'Đã cập nhật sản phẩm!' : 'Đã thêm sản phẩm mới!');
            await loadAll();
            void refreshProducts();
          }}
        />
      )}

      {editingCoupon !== undefined && (
        <CouponModal
          coupon={editingCoupon}
          onClose={() => setEditingCoupon(undefined)}
          onSaved={async () => {
            setEditingCoupon(undefined);
            toast.success(editingCoupon ? 'Đã cập nhật mã giảm giá!' : 'Đã tạo mã giảm giá mới!');
            await loadAll();
          }}
        />
      )}

      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onStatusChange={handleOrderStatus}
        />
      )}

      {previewEmail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-subtle pb-4">
              <div>
                <h3 className="mb-0 text-lg font-bold text-black">{previewEmail.subject}</h3>
                <p className="mt-1 mb-0 text-xs text-subtle">
                  Người nhận: {previewEmail.to} · {formatDate(previewEmail.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewEmail(null)}
                className="grid size-8 cursor-pointer place-items-center rounded-lg text-subtle hover:bg-muted hover:text-black"
                aria-label="Đóng"
              >
                <X className="size-5" />
              </button>
            </div>
            <div className="mt-5" dangerouslySetInnerHTML={{ __html: previewEmail.html }} />
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({
  title,
  value,
  sub,
  icon: Icon,
}: {
  title: string;
  value: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="rounded-2xl border border-[#ece7dd] bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="mb-0 text-sm font-medium text-subtle">{title}</p>
        <span className="grid size-10 place-items-center rounded-xl bg-primary-lighter text-primary">
          <Icon className="size-5" />
        </span>
      </div>
      <p className="mt-3 mb-0 text-2xl font-bold text-black">{value}</p>
      <p className="mt-1 mb-0 text-xs text-subtle">{sub}</p>
    </div>
  );
}

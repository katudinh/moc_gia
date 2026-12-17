import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { categoryList, createSeedDatabase } from './seed.js';
import type {
  CategoryId,
  ContactMessage,
  Coupon,
  EmailLog,
  Order,
  OrderCustomer,
  OrderStatus,
  Product,
  ProductReview,
  PublicUser,
  StoreDatabase,
  Subscriber,
  User,
} from './types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'store.json');

export function slugify(input: string) {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function toPublicUser(u: User): PublicUser {
  return {
    id: u.id,
    email: u.email,
    fullName: u.fullName,
    phone: u.phone,
    address: u.address,
    province: u.province,
    avatar: u.avatar,
    provider: u.provider,
    verified: u.verified,
    role: u.role,
    hasPassword: Boolean(u.passwordHash),
    createdAt: u.createdAt,
  };
}

let writeQueue: Promise<void> = Promise.resolve();

async function ensureDb(): Promise<StoreDatabase> {
  try {
    const raw = await fs.readFile(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreDatabase>;
    if (Array.isArray(parsed.products) && parsed.products.length > 0) {
      const seed = createSeedDatabase();
      return {
        users: Array.isArray(parsed.users) ? parsed.users : seed.users,
        products: parsed.products,
        orders: Array.isArray(parsed.orders)
          ? parsed.orders.map((o) => ({ ...o, discountAmount: o.discountAmount ?? 0 }))
          : [],
        coupons: Array.isArray(parsed.coupons) ? parsed.coupons : seed.coupons,
        contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
        subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : [],
        reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
        emails: Array.isArray(parsed.emails) ? parsed.emails : [],
      };
    }
  } catch {
    /* initialize seed DB */
  }
  const seeded = createSeedDatabase();
  await saveDb(seeded);
  return seeded;
}

async function saveDb(db: StoreDatabase): Promise<void> {
  const task = writeQueue.then(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const json = JSON.stringify(db, null, 2);
    const tmp = `${DB_FILE}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, json, 'utf8');
    try {
      await fs.rename(tmp, DB_FILE);
    } catch {
      await fs.writeFile(DB_FILE, json, 'utf8');
      await fs.unlink(tmp).catch(() => {});
    }
  });
  writeQueue = task.catch(() => {});
  return task;
}

/* ==================== USERS ==================== */

export async function findUserByEmail(email: string): Promise<User | undefined> {
  const db = await ensureDb();
  const normalized = email.trim().toLowerCase();
  return db.users.find((u) => u.email.toLowerCase() === normalized);
}

export async function findUserById(id: string): Promise<User | undefined> {
  const db = await ensureDb();
  return db.users.find((u) => u.id === id);
}

export async function listUsers(): Promise<PublicUser[]> {
  const db = await ensureDb();
  return [...db.users].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(toPublicUser);
}

export async function upsertUser(user: User): Promise<User> {
  const db = await ensureDb();
  const idx = db.users.findIndex((u) => u.id === user.id || u.email.toLowerCase() === user.email.toLowerCase());
  if (idx >= 0) db.users[idx] = user;
  else db.users.unshift(user);
  await saveDb(db);
  return user;
}

/* ==================== PRODUCTS ==================== */

export type ProductQueryFilters = {
  category?: string;
  search?: string;
  sale?: boolean;
  fresh?: boolean;
  min?: number;
  max?: number;
  sort?: string;
};

export async function listProducts(filters?: ProductQueryFilters): Promise<Product[]> {
  const db = await ensureDb();
  let list = [...db.products];

  if (filters) {
    if (filters.category) {
      const cats = filters.category.split(',').filter(Boolean);
      if (cats.length) list = list.filter((p) => cats.includes(p.category));
    }
    if (filters.search) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q),
      );
    }
    if (filters.sale) list = list.filter((p) => Boolean(p.oldPrice && p.oldPrice > p.price));
    if (filters.fresh) list = list.filter((p) => p.badge?.tone === 'info');
    if (filters.min != null) list = list.filter((p) => p.price >= filters.min!);
    if (filters.max != null) list = list.filter((p) => p.price <= filters.max!);

    switch (filters.sort) {
      case 'price-asc':
        list.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        list.sort((a, b) => b.price - a.price);
        break;
      case 'name':
        list.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
        break;
      case 'sale':
        list.sort((a, b) => {
          const da = a.oldPrice ? 1 - a.price / a.oldPrice : 0;
          const dbPct = b.oldPrice ? 1 - b.price / b.oldPrice : 0;
          return dbPct - da;
        });
        break;
    }
  }

  return list;
}

export async function getProductById(id: string): Promise<Product | undefined> {
  const db = await ensureDb();
  return db.products.find((p) => p.id === id);
}

export type CreateProductInput = {
  name: string;
  description: string;
  category: CategoryId;
  price: number;
  oldPrice?: number;
  isNew?: boolean;
  image: string;
  stock: number;
  sku?: string;
  featured?: boolean;
};

function computeBadge(price: number, oldPrice?: number, isNew?: boolean): Product['badge'] {
  if (oldPrice && oldPrice > price) {
    const pct = Math.max(1, Math.round((1 - price / oldPrice) * 100));
    return { label: `-${pct}%`, tone: 'danger' };
  }
  if (isNew) return { label: 'Mới', tone: 'info' };
  return undefined;
}

export async function createProduct(input: CreateProductInput): Promise<Product> {
  const db = await ensureDb();
  const baseSlug = slugify(input.name) || `san-pham-${Date.now()}`;
  let id = baseSlug;
  let counter = 2;
  while (db.products.some((p) => p.id === id)) {
    id = `${baseSlug}-${counter++}`;
  }

  const price = Math.max(0, Math.round(Number(input.price) || 0));
  const oldPrice =
    input.oldPrice && Number(input.oldPrice) > price ? Math.round(Number(input.oldPrice)) : undefined;

  const product: Product = {
    id,
    name: input.name.trim(),
    description: input.description.trim(),
    category: input.category,
    price,
    oldPrice,
    badge: computeBadge(price, oldPrice, input.isNew),
    image: input.image.trim() || '/photos/product-syltherine.webp',
    stock: Math.max(0, Math.floor(Number(input.stock) || 0)),
    sku: input.sku?.trim() || `MG-${String(db.products.length + 1).padStart(3, '0')}`,
    featured: Boolean(input.featured),
    createdAt: new Date().toISOString(),
  };

  db.products.unshift(product);
  await saveDb(db);
  return product;
}

export async function updateProduct(id: string, patch: Partial<CreateProductInput>): Promise<Product | null> {
  const db = await ensureDb();
  const idx = db.products.findIndex((p) => p.id === id);
  if (idx === -1) return null;

  const current = db.products[idx];
  const price = patch.price != null ? Math.max(0, Math.round(Number(patch.price))) : current.price;
  const oldPriceRaw = 'oldPrice' in patch ? patch.oldPrice : current.oldPrice;
  const oldPrice = oldPriceRaw && Number(oldPriceRaw) > price ? Math.round(Number(oldPriceRaw)) : undefined;
  const isNew = 'isNew' in patch ? Boolean(patch.isNew) : current.badge?.tone === 'info';

  const updated: Product = {
    ...current,
    name: patch.name != null ? patch.name.trim() : current.name,
    description: patch.description != null ? patch.description.trim() : current.description,
    category: patch.category ?? current.category,
    price,
    oldPrice,
    badge: computeBadge(price, oldPrice, isNew),
    image: patch.image != null ? patch.image.trim() || current.image : current.image,
    stock: patch.stock != null ? Math.max(0, Math.floor(Number(patch.stock))) : current.stock,
    sku: patch.sku != null ? patch.sku.trim() || current.sku : current.sku,
    featured: patch.featured != null ? Boolean(patch.featured) : current.featured,
  };

  db.products[idx] = updated;
  await saveDb(db);
  return updated;
}

export async function deleteProduct(id: string): Promise<boolean> {
  const db = await ensureDb();
  const before = db.products.length;
  db.products = db.products.filter((p) => p.id !== id);
  if (db.products.length === before) return false;
  await saveDb(db);
  return true;
}

/* ==================== COUPONS ==================== */

const vndFmt = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });
const fmtVnd = (n: number) => `${vndFmt.format(Math.round(n))} ₫`;

export function evaluateCoupon(coupon: Coupon, subtotal: number): { valid: true; discountAmount: number } | { valid: false; error: string } {
  if (!coupon.active) {
    return { valid: false, error: 'Mã giảm giá này hiện đang tạm ngưng áp dụng.' };
  }
  const exp = new Date(coupon.expiresAt).getTime();
  if (!Number.isFinite(exp) || exp < Date.now()) {
    const expDate = new Intl.DateTimeFormat('vi-VN').format(new Date(coupon.expiresAt));
    return { valid: false, error: `Mã giảm giá ${coupon.code} đã hết hạn vào ngày ${expDate}.` };
  }
  if (coupon.usageLimit != null && coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, error: `Mã giảm giá ${coupon.code} đã hết lượt sử dụng.` };
  }
  if (subtotal < coupon.minOrderValue) {
    return {
      valid: false,
      error: `Đơn hàng cần tối thiểu ${fmtVnd(coupon.minOrderValue)} để áp dụng mã ${coupon.code}.`,
    };
  }

  let discountAmount =
    coupon.discountType === 'percent'
      ? Math.round((subtotal * coupon.discountValue) / 100)
      : Math.round(coupon.discountValue);

  if (coupon.discountType === 'percent' && coupon.maxDiscount && coupon.maxDiscount > 0) {
    discountAmount = Math.min(discountAmount, coupon.maxDiscount);
  }
  discountAmount = Math.min(subtotal, Math.max(0, discountAmount));

  return { valid: true, discountAmount };
}

export async function listCoupons(): Promise<Coupon[]> {
  const db = await ensureDb();
  return [...db.coupons].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listActiveCoupons(): Promise<Coupon[]> {
  const db = await ensureDb();
  const now = Date.now();
  return db.coupons
    .filter(
      (c) =>
        c.active &&
        new Date(c.expiresAt).getTime() > now &&
        (c.usageLimit == null || c.usageLimit <= 0 || c.usedCount < c.usageLimit),
    )
    .sort((a, b) => a.expiresAt.localeCompare(b.expiresAt));
}

export async function validateCouponCode(code: string, subtotal: number) {
  const db = await ensureDb();
  const normalized = code.trim().toUpperCase();
  const coupon = db.coupons.find((c) => c.code.toUpperCase() === normalized);
  if (!coupon) {
    return { valid: false as const, error: 'Mã giảm giá không tồn tại.' };
  }
  const result = evaluateCoupon(coupon, subtotal);
  if (!result.valid) return result;
  return { valid: true as const, coupon, discountAmount: result.discountAmount };
}

export type CouponInput = {
  code: string;
  description: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  maxDiscount?: number;
  minOrderValue: number;
  usageLimit?: number;
  expiresAt: string;
  active?: boolean;
};

export async function createCoupon(input: CouponInput): Promise<Coupon> {
  const db = await ensureDb();
  const code = input.code.trim().toUpperCase().replace(/\s+/g, '');
  if (!code || !/^[A-Z0-9_-]{3,32}$/.test(code)) {
    throw new Error('Mã giảm giá phải dài 3–32 ký tự (chữ in hoa, số, - hoặc _).');
  }
  if (db.coupons.some((c) => c.code.toUpperCase() === code)) {
    throw new Error(`Mã giảm giá "${code}" đã tồn tại.`);
  }
  const expDate = new Date(input.expiresAt);
  if (Number.isNaN(expDate.getTime())) {
    throw new Error('Ngày hết hạn không hợp lệ.');
  }

  const coupon: Coupon = {
    id: `cp-${Date.now()}`,
    code,
    description: input.description.trim() || `Ưu đãi mã ${code}`,
    discountType: input.discountType === 'fixed' ? 'fixed' : 'percent',
    discountValue: Math.max(1, Math.round(Number(input.discountValue) || 0)),
    maxDiscount:
      input.discountType === 'percent' && input.maxDiscount && Number(input.maxDiscount) > 0
        ? Math.round(Number(input.maxDiscount))
        : undefined,
    minOrderValue: Math.max(0, Math.round(Number(input.minOrderValue) || 0)),
    usageLimit:
      input.usageLimit && Number(input.usageLimit) > 0 ? Math.floor(Number(input.usageLimit)) : undefined,
    usedCount: 0,
    expiresAt: expDate.toISOString(),
    active: input.active !== false,
    createdAt: new Date().toISOString(),
  };

  db.coupons.unshift(coupon);
  await saveDb(db);
  return coupon;
}

export async function updateCoupon(id: string, patch: Partial<CouponInput>): Promise<Coupon | null> {
  const db = await ensureDb();
  const idx = db.coupons.findIndex((c) => c.id === id);
  if (idx === -1) return null;

  const cur = db.coupons[idx];
  let nextCode = cur.code;
  if (patch.code != null) {
    nextCode = patch.code.trim().toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z0-9_-]{3,32}$/.test(nextCode)) {
      throw new Error('Mã giảm giá không hợp lệ (3–32 ký tự chữ/số).');
    }
    if (db.coupons.some((c) => c.id !== id && c.code.toUpperCase() === nextCode)) {
      throw new Error(`Mã giảm giá "${nextCode}" đã tồn tại.`);
    }
  }

  let nextExpiresAt = cur.expiresAt;
  if (patch.expiresAt != null) {
    const d = new Date(patch.expiresAt);
    if (Number.isNaN(d.getTime())) throw new Error('Ngày hết hạn không hợp lệ.');
    nextExpiresAt = d.toISOString();
  }

  const discountType = patch.discountType ?? cur.discountType;
  const maxDiscountRaw = 'maxDiscount' in patch ? patch.maxDiscount : cur.maxDiscount;
  const usageLimitRaw = 'usageLimit' in patch ? patch.usageLimit : cur.usageLimit;

  const updated: Coupon = {
    ...cur,
    code: nextCode,
    description: patch.description != null ? patch.description.trim() : cur.description,
    discountType,
    discountValue:
      patch.discountValue != null ? Math.max(1, Math.round(Number(patch.discountValue))) : cur.discountValue,
    maxDiscount:
      discountType === 'percent' && maxDiscountRaw && Number(maxDiscountRaw) > 0
        ? Math.round(Number(maxDiscountRaw))
        : undefined,
    minOrderValue:
      patch.minOrderValue != null ? Math.max(0, Math.round(Number(patch.minOrderValue))) : cur.minOrderValue,
    usageLimit:
      usageLimitRaw && Number(usageLimitRaw) > 0 ? Math.floor(Number(usageLimitRaw)) : undefined,
    expiresAt: nextExpiresAt,
    active: patch.active != null ? Boolean(patch.active) : cur.active,
  };

  db.coupons[idx] = updated;
  await saveDb(db);
  return updated;
}

export async function deleteCoupon(id: string): Promise<boolean> {
  const db = await ensureDb();
  const before = db.coupons.length;
  db.coupons = db.coupons.filter((c) => c.id !== id);
  if (db.coupons.length === before) return false;
  await saveDb(db);
  return true;
}

/* ==================== ORDERS ==================== */

export async function listOrders(status?: string): Promise<Order[]> {
  const db = await ensureDb();
  const sorted = [...db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (status && status !== 'all') return sorted.filter((o) => o.status === status);
  return sorted;
}

export async function listOrdersByUser(userId: string, email?: string): Promise<Order[]> {
  const db = await ensureDb();
  const normEmail = email?.toLowerCase();
  return [...db.orders]
    .filter((o) => o.userId === userId || (normEmail && o.customer.email.toLowerCase() === normEmail))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createOrder(input: {
  userId: string;
  customer: OrderCustomer;
  items: { productId: string; qty: number }[];
  paymentMethod: 'bank' | 'cod';
  couponCode?: string;
}): Promise<Order> {
  const db = await ensureDb();
  const orderItems: Order['items'] = [];

  for (const reqItem of input.items) {
    const product = db.products.find((p) => p.id === reqItem.productId);
    if (!product) continue;
    const qty = Math.max(1, Math.min(99, Math.floor(Number(reqItem.qty) || 1)));
    orderItems.push({
      productId: product.id,
      name: product.name,
      price: product.price,
      qty,
      image: product.image,
    });
    product.stock = Math.max(0, product.stock - qty);
  }

  if (!orderItems.length) {
    throw new Error('Giỏ hàng không có sản phẩm hợp lệ.');
  }

  const subtotal = orderItems.reduce((sum, item) => sum + item.price * item.qty, 0);

  let appliedCouponCode: string | undefined;
  let discountAmount = 0;

  if (input.couponCode && input.couponCode.trim()) {
    const normalized = input.couponCode.trim().toUpperCase();
    const coupon = db.coupons.find((c) => c.code.toUpperCase() === normalized);
    if (!coupon) throw new Error('Mã giảm giá không tồn tại.');
    const check = evaluateCoupon(coupon, subtotal);
    if (!check.valid) throw new Error(check.error);
    appliedCouponCode = coupon.code;
    discountAmount = check.discountAmount;
    coupon.usedCount += 1;
  }

  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const shippingFee = afterDiscount >= 5_000_000 ? 0 : 150_000;
  const total = afterDiscount + shippingFee;
  const now = new Date().toISOString();
  const id = `MG-${String(Date.now()).slice(-6)}`;

  const order: Order = {
    id,
    userId: input.userId,
    customer: input.customer,
    items: orderItems,
    subtotal,
    couponCode: appliedCouponCode,
    discountAmount,
    shippingFee,
    total,
    paymentMethod: input.paymentMethod === 'cod' ? 'cod' : 'bank',
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  };

  db.orders.unshift(order);
  await saveDb(db);
  return order;
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<Order | null> {
  const db = await ensureDb();
  const order = db.orders.find((o) => o.id === id);
  if (!order) return null;
  order.status = status;
  order.updatedAt = new Date().toISOString();
  await saveDb(db);
  return order;
}

export async function deleteOrder(id: string): Promise<boolean> {
  const db = await ensureDb();
  const before = db.orders.length;
  db.orders = db.orders.filter((o) => o.id !== id);
  if (db.orders.length === before) return false;
  await saveDb(db);
  return true;
}

/* ==================== CONTACTS, NEWSLETTER, REVIEWS & EMAIL LOGS ==================== */

export async function listContacts(): Promise<ContactMessage[]> {
  const db = await ensureDb();
  return [...db.contacts].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createContact(input: {
  name: string;
  email: string;
  subject?: string;
  message: string;
}): Promise<ContactMessage> {
  const db = await ensureDb();
  const item: ContactMessage = {
    id: `ct-${Date.now()}`,
    name: input.name.trim(),
    email: input.email.trim(),
    subject: input.subject?.trim() || 'Yêu cầu tư vấn chung',
    message: input.message.trim(),
    status: 'unread',
    createdAt: new Date().toISOString(),
  };
  db.contacts.unshift(item);
  await saveDb(db);
  return item;
}

export async function updateContactStatus(id: string, status: 'unread' | 'replied'): Promise<ContactMessage | null> {
  const db = await ensureDb();
  const msg = db.contacts.find((c) => c.id === id);
  if (!msg) return null;
  msg.status = status;
  await saveDb(db);
  return msg;
}

export async function deleteContact(id: string): Promise<boolean> {
  const db = await ensureDb();
  const before = db.contacts.length;
  db.contacts = db.contacts.filter((c) => c.id !== id);
  if (db.contacts.length === before) return false;
  await saveDb(db);
  return true;
}

export async function listSubscribers(): Promise<Subscriber[]> {
  const db = await ensureDb();
  return [...db.subscribers].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function addSubscriber(email: string): Promise<{ subscriber: Subscriber; alreadyExists: boolean }> {
  const db = await ensureDb();
  const normalized = email.trim().toLowerCase();
  const existing = db.subscribers.find((s) => s.email.toLowerCase() === normalized);
  if (existing) return { subscriber: existing, alreadyExists: true };
  const subscriber: Subscriber = {
    id: `sub-${Date.now()}`,
    email: normalized,
    createdAt: new Date().toISOString(),
  };
  db.subscribers.unshift(subscriber);
  await saveDb(db);
  return { subscriber, alreadyExists: false };
}

export async function listProductReviews(productId: string, includeHidden = false): Promise<ProductReview[]> {
  const db = await ensureDb();
  return db.reviews.filter((r) => r.productId === productId && (includeHidden || !r.hidden));
}

export async function listAllReviews(productId?: string) {
  const db = await ensureDb();
  const reviews = (productId && productId !== 'all'
    ? db.reviews.filter((r) => r.productId === productId)
    : [...db.reviews]
  ).map((r) => {
    const p = db.products.find((x) => x.id === r.productId);
    return {
      ...r,
      productName: p?.name ?? r.productId,
      productImage: p?.image ?? '/photos/product-syltherine.webp',
    };
  });

  const productSummaries = db.products.map((p) => {
    const items = db.reviews.filter((r) => r.productId === p.id);
    const avgRating = items.length ? Number((items.reduce((s, r) => s + r.rating, 0) / items.length).toFixed(1)) : 0;
    return {
      id: p.id,
      name: p.name,
      image: p.image,
      reviewCount: items.length,
      avgRating,
    };
  });

  return { reviews, productSummaries };
}

export async function addProductReview(
  productId: string,
  input: { name: string; rating: number; text: string },
): Promise<ProductReview> {
  const db = await ensureDb();
  const now = new Date();
  const date = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
  const review: ProductReview = {
    id: `rev-${Date.now()}`,
    productId,
    name: input.name.trim(),
    rating: Math.max(1, Math.min(5, Math.round(Number(input.rating) || 5))),
    date,
    text: input.text.trim(),
    createdAt: now.toISOString(),
  };
  db.reviews.unshift(review);
  await saveDb(db);
  return review;
}

export async function updateReviewModeration(
  id: string,
  patch: { reply?: string; hidden?: boolean },
): Promise<ProductReview | null> {
  const db = await ensureDb();
  const review = db.reviews.find((r) => r.id === id);
  if (!review) return null;
  if ('reply' in patch) {
    const trimmed = (patch.reply ?? '').trim();
    review.reply = trimmed || undefined;
    review.repliedAt = trimmed ? new Date().toISOString() : undefined;
  }
  if ('hidden' in patch) {
    review.hidden = Boolean(patch.hidden);
  }
  await saveDb(db);
  return review;
}

export async function deleteReview(id: string): Promise<boolean> {
  const db = await ensureDb();
  const before = db.reviews.length;
  db.reviews = db.reviews.filter((r) => r.id !== id);
  if (db.reviews.length === before) return false;
  await saveDb(db);
  return true;
}

export async function appendEmailLog(log: Omit<EmailLog, 'id' | 'createdAt'>): Promise<EmailLog> {
  const db = await ensureDb();
  const entry: EmailLog = {
    ...log,
    id: `mail-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    createdAt: new Date().toISOString(),
  };
  db.emails.unshift(entry);
  if (db.emails.length > 100) db.emails = db.emails.slice(0, 100);
  await saveDb(db);
  return entry;
}

export async function listEmailLogs(): Promise<EmailLog[]> {
  const db = await ensureDb();
  return [...db.emails].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/* ==================== ADMIN STATS ==================== */

export async function getAdminStats() {
  const db = await ensureDb();
  const activeOrders = db.orders.filter((o) => o.status !== 'cancelled');
  const totalRevenue = activeOrders.reduce((sum, o) => sum + o.total, 0);
  const pendingOrders = db.orders.filter((o) => o.status === 'pending').length;
  const lowStockProducts = db.products.filter((p) => p.stock <= 5);
  const unreadContacts = db.contacts.filter((c) => c.status === 'unread').length;
  const activeCoupons = db.coupons.filter((c) => c.active && new Date(c.expiresAt).getTime() > Date.now()).length;

  const categoryBreakdown = categoryList.map((cat) => {
    const count = db.products.filter((p) => p.category === cat.id).length;
    const revenue = activeOrders.reduce((sum, order) => {
      const catSum = order.items.reduce((itemSum, item) => {
        const prod = db.products.find((p) => p.id === item.productId);
        return prod?.category === cat.id ? itemSum + item.price * item.qty : itemSum;
      }, 0);
      return sum + catSum;
    }, 0);
    return { id: cat.id, label: cat.label, count, revenue };
  });

  return {
    totalRevenue,
    totalOrders: db.orders.length,
    pendingOrders,
    totalProducts: db.products.length,
    totalCustomers: db.users.length,
    totalReviews: db.reviews.length,
    activeCoupons,
    totalEmailsSent: db.emails.length,
    lowStockCount: lowStockProducts.length,
    lowStockProducts: lowStockProducts.slice(0, 5),
    unreadContacts,
    totalSubscribers: db.subscribers.length,
    recentOrders: db.orders.slice(0, 5),
    categoryBreakdown,
  };
}

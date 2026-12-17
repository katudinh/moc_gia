import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { categoryList, createSeedDatabase, seedProducts } from './seed.js';
import type {
  AuditLog,
  CategoryId,
  ContactMessage,
  Coupon,
  EmailLog,
  ManualRefundRecord,
  Order,
  OrderCustomer,
  OrderStatus,
  PaymentMethod,
  PaymentTransaction,
  Product,
  ProductReview,
  PublicUser,
  ReturnRequest,
  ReturnRestockItem,
  StoreDatabase,
  Subscriber,
  User,
} from './types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'store.json');

export const SHIPPING_FEE_STANDARD = 25_000;
export const FREE_SHIPPING_THRESHOLD = 500_000;
export const RETURN_WINDOW_DAYS = 7;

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
    disabled: Boolean(u.disabled),
    role: u.role,
    hasPassword: Boolean(u.passwordHash),
    createdAt: u.createdAt,
  };
}

let dbMutex: Promise<void> = Promise.resolve();

async function withDbLock<T>(fn: () => Promise<T>): Promise<T> {
  const prev = dbMutex;
  let release!: () => void;
  dbMutex = new Promise<void>((resolve) => {
    release = resolve;
  });
  await prev;
  try {
    return await fn();
  } finally {
    release();
  }
}

async function saveDbUnlocked(db: StoreDatabase): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const json = JSON.stringify(db, null, 2);
  const tmp = `${DB_FILE}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`;
  await fs.writeFile(tmp, json, 'utf8');
  try {
    await fs.rename(tmp, DB_FILE);
  } catch {
    await fs.writeFile(DB_FILE, json, 'utf8');
    await fs.unlink(tmp).catch(() => {});
  }
}

async function ensureDb(): Promise<StoreDatabase> {
  try {
    const raw = await fs.readFile(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreDatabase>;
    if (Array.isArray(parsed.products) && parsed.products.length > 0) {
      let lazySeed: StoreDatabase | null = null;
      const getSeed = () => (lazySeed ??= createSeedDatabase());
      const seedDimById = new Map(seedProducts.map((p) => [p.id, p.dimensions]));
      return {
        users: Array.isArray(parsed.users) ? parsed.users : getSeed().users,
        products: parsed.products.map((p) => ({
          ...p,
          dimensions: p.dimensions || seedDimById.get(p.id),
        })),
        orders: Array.isArray(parsed.orders)
          ? parsed.orders.map((o) => ({
              ...o,
              discountAmount: o.discountAmount ?? 0,
              paymentStatus: o.paymentStatus ?? (o.status === 'delivered' ? 'paid' : 'unpaid'),
            }))
          : [],
        payments: Array.isArray(parsed.payments) ? parsed.payments : getSeed().payments,
        returns: Array.isArray(parsed.returns) ? parsed.returns : [],
        coupons: Array.isArray(parsed.coupons) ? parsed.coupons : getSeed().coupons,
        contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
        subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : [],
        reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
        emails: Array.isArray(parsed.emails) ? parsed.emails : [],
        auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : getSeed().auditLogs,
      };
    }
  } catch {
    /* initialize seed DB */
  }
  const seeded = createSeedDatabase();
  await saveDbUnlocked(seeded);
  return seeded;
}

async function mutateDb<T>(fn: (db: StoreDatabase) => T | Promise<T>): Promise<T> {
  return withDbLock(async () => {
    const db = await ensureDb();
    const result = await fn(db);
    await saveDbUnlocked(db);
    return result;
  });
}

function pushAudit(db: StoreDatabase, entry: Omit<AuditLog, 'id' | 'createdAt'>, createdAt = new Date().toISOString()) {
  const log: AuditLog = {
    ...entry,
    id: `aud-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    createdAt,
  };
  db.auditLogs.unshift(log);
  if (db.auditLogs.length > 300) db.auditLogs = db.auditLogs.slice(0, 300);
  return log;
}

function generateUniqueCode(prefix: string, exists: (id: string) => boolean) {
  for (let attempt = 0; attempt < 20; attempt++) {
    const suffix = String((Date.now() + attempt * 7 + Math.floor(Math.random() * 999)) % 1_000_000).padStart(6, '0');
    const candidate = `${prefix}-${suffix}`;
    if (!exists(candidate)) return candidate;
  }
  return `${prefix}-${Date.now()}`;
}

function releaseCouponUsage(db: StoreDatabase, couponCode?: string) {
  if (!couponCode) return;
  const normalized = couponCode.trim().toUpperCase();
  const coupon = db.coupons.find((c) => c.code.toUpperCase() === normalized);
  if (coupon && coupon.usedCount > 0) {
    coupon.usedCount -= 1;
  }
}

/* ==================== AUDIT LOGS ==================== */

export async function recordAudit(entry: Omit<AuditLog, 'id' | 'createdAt'>) {
  return mutateDb((db) => pushAudit(db, entry));
}

export async function listAuditLogs(entityType?: string): Promise<AuditLog[]> {
  const db = await ensureDb();
  const sorted = [...db.auditLogs].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (entityType && entityType !== 'all') return sorted.filter((a) => a.entityType === entityType);
  return sorted;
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

export async function listUsers() {
  const db = await ensureDb();
  return [...db.users]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((u) => {
      const userOrders = db.orders.filter(
        (o) => o.userId === u.id || o.customer.email.toLowerCase() === u.email.toLowerCase(),
      );
      const totalSpent = userOrders
        .filter((o) => o.status !== 'cancelled')
        .reduce((sum, o) => sum + o.total, 0);
      return {
        ...toPublicUser(u),
        orderCount: userOrders.length,
        totalSpent,
      };
    });
}

export async function upsertUser(user: User): Promise<User> {
  return mutateDb((db) => {
    const idx = db.users.findIndex((u) => u.id === user.id || u.email.toLowerCase() === user.email.toLowerCase());
    if (idx >= 0) db.users[idx] = user;
    else db.users.unshift(user);
    return user;
  });
}

export async function setUserDisabled(userId: string, disabled: boolean, actor: string): Promise<PublicUser | null> {
  return mutateDb((db) => {
    const user = db.users.find((u) => u.id === userId);
    if (!user) return null;
    user.disabled = disabled;
    pushAudit(db, {
      actor,
      action: disabled ? 'CUSTOMER_LOCK' : 'CUSTOMER_UNLOCK',
      entityType: 'customer',
      entityId: user.id,
      summary: `${disabled ? 'Khóa' : 'Mở khóa'} tài khoản khách hàng ${user.email}`,
    });
    return toPublicUser(user);
  });
}

export async function deleteUser(userId: string, actor: string): Promise<PublicUser | null> {
  return mutateDb((db) => {
    const target = db.users.find((u) => u.id === userId);
    if (!target) return null;
    db.users = db.users.filter((u) => u.id !== userId);
    pushAudit(db, {
      actor,
      action: 'CUSTOMER_DELETE',
      entityType: 'customer',
      entityId: target.id,
      summary: `Xóa tài khoản khách hàng ${target.fullName} (${target.email})`,
    });
    return toPublicUser(target);
  });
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
  includeDiscontinued?: boolean;
};

export async function listProducts(filters?: ProductQueryFilters): Promise<Product[]> {
  const db = await ensureDb();
  let list = [...db.products];

  if (!filters?.includeDiscontinued) {
    list = list.filter((p) => !p.discontinued);
  }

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
          p.sku.toLowerCase().includes(q) ||
          (p.dimensions?.toLowerCase().includes(q) ?? false),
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
  dimensions?: string;
  featured?: boolean;
  discontinued?: boolean;
};

function computeBadge(price: number, oldPrice?: number, isNew?: boolean): Product['badge'] {
  if (oldPrice && oldPrice > price) {
    const pct = Math.max(1, Math.round((1 - price / oldPrice) * 100));
    return { label: `-${pct}%`, tone: 'danger' };
  }
  if (isNew) return { label: 'Mới', tone: 'info' };
  return undefined;
}

export async function createProduct(input: CreateProductInput, actor = 'admin'): Promise<Product> {
  return mutateDb((db) => {
    const baseSlug = slugify(input.name) || `san-pham-${Date.now()}`;
    let id = baseSlug;
    let counter = 2;
    while (db.products.some((p) => p.id === id)) {
      id = `${baseSlug}-${counter++}`;
    }

    const price = Math.max(0, Math.round(Number(input.price) || 0));
    const oldPriceNum = input.oldPrice != null ? Number(input.oldPrice) : NaN;
    const oldPrice = Number.isFinite(oldPriceNum) && oldPriceNum > price ? Math.round(oldPriceNum) : undefined;
    const stockNum = Number(input.stock);
    const stock = Number.isFinite(stockNum) ? Math.max(0, Math.floor(stockNum)) : 0;

    const product: Product = {
      id,
      name: input.name.trim(),
      description: input.description.trim(),
      category: input.category,
      price,
      oldPrice,
      badge: computeBadge(price, oldPrice, input.isNew),
      image: input.image.trim() || '/photos/product-syltherine.webp',
      stock,
      sku: input.sku?.trim() || `MG-${String(db.products.length + 1).padStart(3, '0')}`,
      dimensions: input.dimensions?.trim() || undefined,
      featured: Boolean(input.featured),
      discontinued: Boolean(input.discontinued),
      createdAt: new Date().toISOString(),
    };

    db.products.unshift(product);
    pushAudit(db, {
      actor,
      action: 'PRODUCT_CREATE',
      entityType: 'product',
      entityId: product.id,
      summary: `Thêm sản phẩm mới "${product.name}" (SKU: ${product.sku}, tồn: ${product.stock})`,
    });
    return product;
  });
}

export async function updateProduct(
  id: string,
  patch: Partial<CreateProductInput>,
  actor = 'admin',
): Promise<Product | null> {
  return mutateDb((db) => {
    const idx = db.products.findIndex((p) => p.id === id);
    if (idx === -1) return null;

    const current = db.products[idx];
    const priceNum = patch.price != null ? Number(patch.price) : NaN;
    const price = patch.price != null && Number.isFinite(priceNum) ? Math.max(0, Math.round(priceNum)) : current.price;
    const oldPriceRaw = 'oldPrice' in patch ? patch.oldPrice : current.oldPrice;
    const oldPriceNum = oldPriceRaw != null ? Number(oldPriceRaw) : NaN;
    const oldPrice = Number.isFinite(oldPriceNum) && oldPriceNum > price ? Math.round(oldPriceNum) : undefined;
    const isNew = 'isNew' in patch ? Boolean(patch.isNew) : current.badge?.tone === 'info';
    const discontinued = 'discontinued' in patch ? Boolean(patch.discontinued) : Boolean(current.discontinued);
    const stockNum = patch.stock != null ? Number(patch.stock) : NaN;
    const stock = patch.stock != null && Number.isFinite(stockNum) ? Math.max(0, Math.floor(stockNum)) : current.stock;

    const updated: Product = {
      ...current,
      name: patch.name != null ? patch.name.trim() || current.name : current.name,
      description: patch.description != null ? patch.description.trim() || current.description : current.description,
      category: patch.category ?? current.category,
      price,
      oldPrice,
      badge: computeBadge(price, oldPrice, isNew),
      image: patch.image != null ? patch.image.trim() || current.image : current.image,
      stock,
      sku: patch.sku != null ? patch.sku.trim() || current.sku : current.sku,
      dimensions: 'dimensions' in patch ? patch.dimensions?.trim() || undefined : current.dimensions,
      featured: patch.featured != null ? Boolean(patch.featured) : current.featured,
      discontinued,
    };

    db.products[idx] = updated;
    const action =
      'discontinued' in patch && patch.discontinued !== current.discontinued
        ? discontinued
          ? 'PRODUCT_DISCONTINUE'
          : 'PRODUCT_REOPEN'
        : 'PRODUCT_UPDATE';
    const summary =
      action === 'PRODUCT_DISCONTINUE'
        ? `Ngừng bán sản phẩm "${updated.name}" (ẩn khỏi cửa hàng, giữ lịch sử đơn)`
        : action === 'PRODUCT_REOPEN'
          ? `Mở bán lại sản phẩm "${updated.name}"`
          : `Cập nhật sản phẩm "${updated.name}" (giá: ${fmtVnd(updated.price)}, tồn: ${updated.stock})`;

    pushAudit(db, {
      actor,
      action,
      entityType: 'product',
      entityId: updated.id,
      summary,
    });
    return updated;
  });
}

export async function deleteProduct(id: string, actor = 'admin'): Promise<boolean> {
  return mutateDb((db) => {
    const target = db.products.find((p) => p.id === id);
    if (!target) return false;
    db.products = db.products.filter((p) => p.id !== id);
    pushAudit(db, {
      actor,
      action: 'PRODUCT_DELETE',
      entityType: 'product',
      entityId: id,
      summary: `Xóa sản phẩm "${target.name}" (${target.sku})`,
    });
    return true;
  });
}

/* ==================== COUPONS ==================== */

const vndFmt = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });
const fmtVnd = (n: number) => `${vndFmt.format(Math.round(n))} ₫`;

export function evaluateCoupon(
  coupon: Coupon,
  subtotal: number,
): { valid: true; discountAmount: number } | { valid: false; error: string } {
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
  if (!coupon) return { valid: false as const, error: 'Mã giảm giá không tồn tại.' };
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

export async function createCoupon(input: CouponInput, actor = 'admin'): Promise<Coupon> {
  return mutateDb((db) => {
    const code = input.code.trim().toUpperCase().replace(/\s+/g, '');
    if (!code || !/^[A-Z0-9_-]{3,32}$/.test(code)) {
      throw new Error('Mã giảm giá phải dài 3–32 ký tự (chữ in hoa, số, - hoặc _).');
    }
    if (db.coupons.some((c) => c.code.toUpperCase() === code)) {
      throw new Error(`Mã giảm giá "${code}" đã tồn tại.`);
    }
    const expDate = new Date(input.expiresAt);
    if (Number.isNaN(expDate.getTime())) throw new Error('Ngày hết hạn không hợp lệ.');

    const discountType: Coupon['discountType'] = input.discountType === 'fixed' ? 'fixed' : 'percent';
    const rawDiscount = Number(input.discountValue);
    if (!Number.isFinite(rawDiscount) || rawDiscount <= 0) {
      throw new Error('Giá trị giảm phải là số lớn hơn 0.');
    }
    if (discountType === 'percent' && rawDiscount > 100) {
      throw new Error('Mã giảm theo phần trăm không được vượt quá 100%.');
    }

    const maxDiscountNum = input.maxDiscount != null ? Number(input.maxDiscount) : NaN;
    const minOrderNum = Number(input.minOrderValue);
    const usageLimitNum = input.usageLimit != null ? Number(input.usageLimit) : NaN;

    const coupon: Coupon = {
      id: `cp-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      code,
      description: input.description.trim() || `Ưu đãi mã ${code}`,
      discountType,
      discountValue: Math.max(1, Math.round(rawDiscount)),
      maxDiscount:
        discountType === 'percent' && Number.isFinite(maxDiscountNum) && maxDiscountNum > 0
          ? Math.round(maxDiscountNum)
          : undefined,
      minOrderValue: Number.isFinite(minOrderNum) ? Math.max(0, Math.round(minOrderNum)) : 0,
      usageLimit:
        Number.isFinite(usageLimitNum) && usageLimitNum > 0 ? Math.floor(usageLimitNum) : undefined,
      usedCount: 0,
      expiresAt: expDate.toISOString(),
      active: input.active !== false,
      createdAt: new Date().toISOString(),
    };

    db.coupons.unshift(coupon);
    pushAudit(db, {
      actor,
      action: 'COUPON_CREATE',
      entityType: 'coupon',
      entityId: coupon.id,
      summary: `Tạo mã giảm giá ${coupon.code} (hết hạn ${new Intl.DateTimeFormat('vi-VN').format(expDate)})`,
    });
    return coupon;
  });
}

export async function updateCoupon(id: string, patch: Partial<CouponInput>, actor = 'admin'): Promise<Coupon | null> {
  return mutateDb((db) => {
    const idx = db.coupons.findIndex((c) => c.id === id);
    if (idx === -1) return null;

    const cur = db.coupons[idx];
    let nextCode = cur.code;
    if (patch.code != null) {
      nextCode = patch.code.trim().toUpperCase().replace(/\s+/g, '');
      if (!/^[A-Z0-9_-]{3,32}$/.test(nextCode)) throw new Error('Mã giảm giá không hợp lệ (3–32 ký tự chữ/số).');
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
    let discountValue = cur.discountValue;
    if (patch.discountValue != null) {
      const val = Number(patch.discountValue);
      if (!Number.isFinite(val) || val <= 0) throw new Error('Giá trị giảm phải là số lớn hơn 0.');
      discountValue = Math.max(1, Math.round(val));
    }
    if (discountType === 'percent' && discountValue > 100) {
      throw new Error('Mã giảm theo phần trăm không được vượt quá 100%.');
    }

    const maxDiscountRaw = 'maxDiscount' in patch ? patch.maxDiscount : cur.maxDiscount;
    const maxDiscountNum = maxDiscountRaw != null ? Number(maxDiscountRaw) : NaN;
    const minOrderNum = patch.minOrderValue != null ? Number(patch.minOrderValue) : NaN;
    const usageLimitRaw = 'usageLimit' in patch ? patch.usageLimit : cur.usageLimit;
    const usageLimitNum = usageLimitRaw != null ? Number(usageLimitRaw) : NaN;

    const updated: Coupon = {
      ...cur,
      code: nextCode,
      description: patch.description != null ? patch.description.trim() : cur.description,
      discountType,
      discountValue,
      maxDiscount:
        discountType === 'percent' && Number.isFinite(maxDiscountNum) && maxDiscountNum > 0
          ? Math.round(maxDiscountNum)
          : undefined,
      minOrderValue:
        patch.minOrderValue != null && Number.isFinite(minOrderNum)
          ? Math.max(0, Math.round(minOrderNum))
          : cur.minOrderValue,
      usageLimit:
        Number.isFinite(usageLimitNum) && usageLimitNum > 0 ? Math.floor(usageLimitNum) : undefined,
      expiresAt: nextExpiresAt,
      active: patch.active != null ? Boolean(patch.active) : cur.active,
    };

    db.coupons[idx] = updated;
    pushAudit(db, {
      actor,
      action: 'COUPON_UPDATE',
      entityType: 'coupon',
      entityId: updated.id,
      summary: `Cập nhật mã giảm giá ${updated.code} (trạng thái: ${updated.active ? 'Bật' : 'Tắt'})`,
    });
    return updated;
  });
}

export async function deleteCoupon(id: string, actor = 'admin'): Promise<boolean> {
  return mutateDb((db) => {
    const target = db.coupons.find((c) => c.id === id);
    if (!target) return false;
    db.coupons = db.coupons.filter((c) => c.id !== id);
    pushAudit(db, {
      actor,
      action: 'COUPON_DELETE',
      entityType: 'coupon',
      entityId: id,
      summary: `Xóa mã giảm giá ${target.code}`,
    });
    return true;
  });
}

/* ==================== ORDERS & PAYMENTS ==================== */

export async function listOrders(status?: string): Promise<Order[]> {
  const db = await ensureDb();
  const sorted = [...db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (status && status !== 'all') return sorted.filter((o) => o.status === status);
  return sorted;
}

export async function getOrderById(id: string): Promise<Order | undefined> {
  const db = await ensureDb();
  return db.orders.find((o) => o.id === id);
}

export async function listOrdersByUser(userId: string, email?: string) {
  const db = await ensureDb();
  const normEmail = email?.toLowerCase();
  const orders = [...db.orders]
    .filter((o) => o.userId === userId || (normEmail && o.customer.email.toLowerCase() === normEmail))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return orders.map((o) => {
    const returnRequest = db.returns.find((r) => r.orderId === o.id);
    const payment = db.payments.find((p) => p.orderId === o.id);
    return { ...o, returnRequest, payment };
  });
}

export async function getPaymentByTxnRef(txnRef: string) {
  const db = await ensureDb();
  const payment = db.payments.find((p) => p.txnRef === txnRef);
  if (!payment) return null;
  const order = db.orders.find((o) => o.id === payment.orderId);
  if (!order) return null;
  return { order, payment };
}

export async function createOrder(input: {
  userId: string;
  customer: OrderCustomer;
  items: { productId: string; qty: number }[];
  paymentMethod: PaymentMethod;
  couponCode?: string;
  reorderedFrom?: string;
}): Promise<{ order: Order; payment: PaymentTransaction }> {
  return mutateDb((db) => {
    // Gộp các dòng trùng productId trước khi kiểm tra tồn kho
    const mergedMap = new Map<string, number>();
    for (const reqItem of input.items) {
      const pid = String(reqItem.productId ?? '').trim();
      if (!pid) continue;
      const qty = Math.max(1, Math.min(99, Math.floor(Number(reqItem.qty) || 1)));
      mergedMap.set(pid, Math.min(99, (mergedMap.get(pid) ?? 0) + qty));
    }

    const orderItems: Order['items'] = [];

    for (const [productId, qty] of mergedMap.entries()) {
      const product = db.products.find((p) => p.id === productId);
      if (!product) {
        throw new Error(`Sản phẩm "${productId}" không tồn tại.`);
      }
      if (product.discontinued) {
        throw new Error(`Sản phẩm "${product.name}" đã ngừng bán.`);
      }
      if (product.stock < qty) {
        throw new Error(`Sản phẩm "${product.name}" chỉ còn ${product.stock} món trong kho.`);
      }
      orderItems.push({
        productId: product.id,
        name: product.name,
        price: product.price,
        qty,
        image: product.image,
      });
    }

    if (!orderItems.length) {
      throw new Error('Giỏ hàng không có sản phẩm hợp lệ.');
    }

    const subtotal = orderItems.reduce((sum, item) => sum + item.price * item.qty, 0);

    // Kiểm tra mã giảm giá trước khi trừ tồn kho
    let appliedCoupon: Coupon | undefined;
    let discountAmount = 0;

    if (input.couponCode && input.couponCode.trim()) {
      const normalized = input.couponCode.trim().toUpperCase();
      const coupon = db.coupons.find((c) => c.code.toUpperCase() === normalized);
      if (!coupon) throw new Error('Mã giảm giá không tồn tại.');
      const check = evaluateCoupon(coupon, subtotal);
      if (!check.valid) throw new Error(check.error);
      appliedCoupon = coupon;
      discountAmount = check.discountAmount;
    }

    // Trừ tồn kho & tăng lượt dùng mã sau khi mọi điều kiện hợp lệ
    for (const item of orderItems) {
      const product = db.products.find((p) => p.id === item.productId)!;
      product.stock = Math.max(0, product.stock - item.qty);
    }
    if (appliedCoupon) {
      appliedCoupon.usedCount += 1;
    }

    const afterDiscount = Math.max(0, subtotal - discountAmount);
    // Quy tắc vận chuyển: 25.000đ, miễn phí từ 500.000đ sau giảm giá
    const shippingFee = afterDiscount >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE_STANDARD;
    const total = afterDiscount + shippingFee;
    const now = new Date().toISOString();
    const id = generateUniqueCode('MG', (candidate) => db.orders.some((o) => o.id === candidate));
    const method: PaymentMethod =
      input.paymentMethod === 'vnpay' ? 'vnpay' : input.paymentMethod === 'cod' ? 'cod' : 'bank';

    const order: Order = {
      id,
      userId: input.userId,
      customer: input.customer,
      items: orderItems,
      subtotal,
      couponCode: appliedCoupon?.code,
      discountAmount,
      shippingFee,
      total,
      paymentMethod: method,
      paymentStatus: method === 'cod' ? 'unpaid' : 'pending',
      status: 'pending',
      reorderedFrom: input.reorderedFrom,
      createdAt: now,
      updatedAt: now,
    };

    const prefix = method === 'vnpay' ? 'VNP' : method === 'bank' ? 'BNK' : 'COD';
    const payment: PaymentTransaction = {
      id: `pay-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      orderId: order.id,
      userId: input.userId,
      method,
      txnRef: `${prefix}-${order.id}`,
      amount: total,
      status: 'pending',
      note:
        method === 'vnpay'
          ? 'Đang chờ thanh toán qua VNPAY Sandbox'
          : method === 'bank'
            ? 'Chờ chuyển khoản ngân hàng'
            : 'Thanh toán khi nhận hàng (COD)',
      createdAt: now,
      updatedAt: now,
    };

    db.orders.unshift(order);
    db.payments.unshift(payment);
    return { order, payment };
  });
}

export async function finalizeVnpayPayment(params: {
  txnRef: string;
  success: boolean;
  responseCode: string;
  transactionNo?: string;
  bankCode?: string;
}) {
  return mutateDb((db) => {
    const payment = db.payments.find((p) => p.txnRef === params.txnRef);
    if (!payment) return null;
    const order = db.orders.find((o) => o.id === payment.orderId);
    if (!order) return null;

    // Idempotent if already finalized
    if (payment.status === 'succeeded' || payment.status === 'failed' || payment.status === 'refunded') {
      return { order, payment, alreadyFinalized: true };
    }

    const now = new Date().toISOString();
    payment.providerResponseCode = params.responseCode;
    payment.providerTransactionNo = params.transactionNo || `VNP${String(Date.now()).slice(-8)}`;
    payment.bankCode = params.bankCode || 'NCB';
    payment.updatedAt = now;

    if (params.success) {
      payment.status = 'succeeded';
      payment.note = 'Thanh toán VNPAY thành công';
      order.paymentStatus = 'paid';
      order.paidAt = now;
      if (order.status === 'pending') order.status = 'confirmed';
    } else {
      const wasAlreadyCancelled = order.status === 'cancelled';
      payment.status = 'failed';
      payment.note = `Thanh toán VNPAY thất bại / hủy (mã ${params.responseCode})`;
      order.paymentStatus = 'failed';
      order.status = 'cancelled';
      order.cancelReason = `Thanh toán VNPAY không thành công (mã ${params.responseCode})`;
      // Hoàn lại tồn kho & lượt dùng mã giảm giá nếu đơn chưa bị hủy trước đó
      if (!wasAlreadyCancelled) {
        for (const item of order.items) {
          const prod = db.products.find((p) => p.id === item.productId);
          if (prod) prod.stock += item.qty;
        }
        releaseCouponUsage(db, order.couponCode);
      }
    }
    order.updatedAt = now;
    return { order, payment, alreadyFinalized: false };
  });
}

export async function prepareReorder(orderId: string, userId: string, email?: string) {
  const db = await ensureDb();
  const order = db.orders.find(
    (o) =>
      o.id === orderId &&
      (o.userId === userId || (email && o.customer.email.toLowerCase() === email.toLowerCase())),
  );
  if (!order) return null;

  const readyItems: { productId: string; name: string; qty: number; price: number; oldOrderPrice: number; stock: number }[] = [];
  const unavailableItems: { productId: string; name: string; reason: string }[] = [];

  for (const item of order.items) {
    const prod = db.products.find((p) => p.id === item.productId);
    if (!prod) {
      unavailableItems.push({ productId: item.productId, name: item.name, reason: 'Sản phẩm không còn tồn tại' });
      continue;
    }
    if (prod.discontinued) {
      unavailableItems.push({ productId: item.productId, name: prod.name, reason: 'Sản phẩm đã ngừng bán' });
      continue;
    }
    if (prod.stock <= 0) {
      unavailableItems.push({ productId: item.productId, name: prod.name, reason: 'Sản phẩm tạm hết hàng' });
      continue;
    }
    const qty = Math.min(item.qty, prod.stock);
    readyItems.push({
      productId: prod.id,
      name: prod.name,
      qty,
      price: prod.price,
      oldOrderPrice: item.price,
      stock: prod.stock,
    });
  }

  return { orderId: order.id, readyItems, unavailableItems };
}

export async function updateOrderStatus(
  id: string,
  status: OrderStatus,
  actor = 'admin',
  paymentStatus?: Order['paymentStatus'],
): Promise<Order | null> {
  return mutateDb((db) => {
    const order = db.orders.find((o) => o.id === id);
    if (!order) return null;
    const prevStatus = order.status;
    const now = new Date().toISOString();

    order.status = status;
    if (prevStatus !== 'cancelled' && status === 'cancelled') {
      const alreadyRestocked = db.returns.some((r) => r.orderId === order.id && r.restockProcessed);
      if (!alreadyRestocked) {
        for (const item of order.items) {
          const prod = db.products.find((p) => p.id === item.productId);
          if (prod) prod.stock += item.qty;
        }
      }
      releaseCouponUsage(db, order.couponCode);
    }
    if (status === 'delivered' && !order.deliveredAt) {
      order.deliveredAt = now;
      if (order.paymentMethod === 'cod') {
        order.paymentStatus = 'paid';
        order.paidAt = now;
        const pay = db.payments.find((p) => p.orderId === order.id);
        if (pay) {
          pay.status = 'succeeded';
          pay.note = 'Đã thu tiền COD khi giao hàng';
          pay.updatedAt = now;
        }
      }
    }
    if (paymentStatus) {
      order.paymentStatus = paymentStatus;
      if (paymentStatus === 'paid' && !order.paidAt) {
        order.paidAt = now;
        const pay = db.payments.find((p) => p.orderId === order.id);
        if (pay) {
          pay.status = 'succeeded';
          pay.note = 'Admin xác nhận đã nhận thanh toán';
          pay.updatedAt = now;
        }
      }
    }
    order.updatedAt = now;

    pushAudit(
      db,
      {
        actor,
        action: 'ORDER_STATUS',
        entityType: 'order',
        entityId: order.id,
        summary: `Cập nhật đơn #${order.id}: ${prevStatus} → ${status} (thanh toán: ${order.paymentStatus})`,
      },
      now,
    );
    return order;
  });
}

export async function deleteOrder(id: string, actor = 'admin'): Promise<boolean> {
  return mutateDb((db) => {
    const before = db.orders.length;
    db.orders = db.orders.filter((o) => o.id !== id);
    if (db.orders.length === before) return false;
    pushAudit(db, {
      actor,
      action: 'ORDER_DELETE',
      entityType: 'order',
      entityId: id,
      summary: `Xóa đơn hàng #${id}`,
    });
    return true;
  });
}

export async function listPaymentTransactions(): Promise<PaymentTransaction[]> {
  const db = await ensureDb();
  return [...db.payments].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/* ==================== CANCELLATIONS, RETURNS & MANUAL REFUNDS ==================== */

export async function cancelOrderByCustomer(orderId: string, userId: string, email: string, reason: string) {
  return mutateDb((db) => {
    const order = db.orders.find(
      (o) =>
        o.id === orderId &&
        (o.userId === userId || o.customer.email.toLowerCase() === email.toLowerCase()),
    );
    if (!order) throw new Error('Không tìm thấy đơn hàng.');
    if (order.status === 'shipping' || order.status === 'delivered') {
      throw new Error('Đơn hàng đã giao hoặc đang vận chuyển nên không thể hủy trực tiếp.');
    }
    if (order.status === 'cancelled') {
      throw new Error('Đơn hàng này đã được hủy trước đó.');
    }

    const now = new Date().toISOString();
    const cleanReason = reason.trim() || 'Khách hàng thay đổi nhu cầu';

    // Nếu đơn ĐÃ THANH TOÁN → tạo yêu cầu hủy đơn đã trả tiền để Admin duyệt & hoàn tiền thủ công
    if (order.paymentStatus === 'paid') {
      const existing = db.returns.find((r) => r.orderId === order.id && r.status !== 'rejected');
      if (existing) throw new Error('Đơn hàng này đã có yêu cầu hủy/hoàn tiền đang xử lý.');

      const req: ReturnRequest = {
        id: generateUniqueCode('RET', (candidate) => db.returns.some((r) => r.id === candidate)),
        orderId: order.id,
        userId,
        customerName: `${order.customer.lastName} ${order.customer.firstName}`.trim(),
        customerEmail: order.customer.email,
        type: 'cancel_paid',
        reason: cleanReason,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      };
      db.returns.unshift(req);
      return { mode: 'return_request' as const, order, returnRequest: req };
    }

    // Đơn chưa thanh toán → hủy trực tiếp, hoàn lại tồn kho & lượt dùng mã giảm giá ngay
    order.status = 'cancelled';
    order.cancelReason = cleanReason;
    order.updatedAt = now;
    for (const item of order.items) {
      const prod = db.products.find((p) => p.id === item.productId);
      if (prod) prod.stock += item.qty;
    }
    releaseCouponUsage(db, order.couponCode);
    const pay = db.payments.find((p) => p.orderId === order.id);
    if (pay && pay.status === 'pending') {
      pay.status = 'failed';
      pay.note = 'Khách hàng hủy đơn trước khi thanh toán';
      pay.updatedAt = now;
    }
    return { mode: 'cancelled' as const, order };
  });
}

export async function createReturnRequest(
  orderId: string,
  userId: string,
  email: string,
  input: { reason: string; bankName?: string; bankAccount?: string; bankHolder?: string; photos?: string[] },
): Promise<ReturnRequest> {
  return mutateDb((db) => {
    const order = db.orders.find(
      (o) =>
        o.id === orderId &&
        (o.userId === userId || o.customer.email.toLowerCase() === email.toLowerCase()),
    );
    if (!order) throw new Error('Không tìm thấy đơn hàng.');

    const existing = db.returns.find((r) => r.orderId === order.id && r.status !== 'rejected');
    if (existing) throw new Error('Đơn hàng này đã có yêu cầu hủy/trả hàng đang xử lý.');

    const isCancelPaid =
      order.paymentStatus === 'paid' && (order.status === 'pending' || order.status === 'confirmed');
    const isDeliveredReturn = order.status === 'delivered';

    if (!isCancelPaid && !isDeliveredReturn) {
      throw new Error('Chỉ hỗ trợ yêu cầu hoàn tiền cho đơn đã trả tiền chưa gửi hàng hoặc đơn đã giao.');
    }

    if (isDeliveredReturn) {
      const deliveredRef = order.deliveredAt || order.updatedAt || order.createdAt;
      const elapsedDays = (Date.now() - new Date(deliveredRef).getTime()) / 86_400_000;
      if (elapsedDays > RETURN_WINDOW_DAYS) {
        throw new Error(`Đã quá thời hạn trả hàng ${RETURN_WINDOW_DAYS} ngày kể từ khi giao.`);
      }
    }

    const reason = input.reason.trim();
    if (reason.length < 5) {
      throw new Error('Vui lòng mô tả lý do tối thiểu 5 ký tự.');
    }

    const now = new Date().toISOString();
    const ret: ReturnRequest = {
      id: generateUniqueCode('RET', (candidate) => db.returns.some((r) => r.id === candidate)),
      orderId: order.id,
      userId,
      customerName: `${order.customer.lastName} ${order.customer.firstName}`.trim(),
      customerEmail: order.customer.email,
      type: isCancelPaid ? 'cancel_paid' : 'return',
      reason,
      bankName: input.bankName?.trim() || undefined,
      bankAccount: input.bankAccount?.trim() || undefined,
      bankHolder: input.bankHolder?.trim() || undefined,
      photos: Array.isArray(input.photos) ? input.photos.filter(Boolean).slice(0, 4) : undefined,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };

    db.returns.unshift(ret);
    return ret;
  });
}

export async function listReturnRequests() {
  const db = await ensureDb();
  return [...db.returns]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((r) => {
      const order = db.orders.find((o) => o.id === r.orderId);
      return { ...r, order };
    });
}

export async function decideReturnRequest(
  id: string,
  decision: 'approved' | 'rejected',
  adminNote: string,
  actor: string,
) {
  return mutateDb((db) => {
    const ret = db.returns.find((r) => r.id === id);
    if (!ret) return null;
    if (ret.status !== 'pending') {
      throw new Error('Yêu cầu này đã được xử lý trước đó.');
    }

    const now = new Date().toISOString();
    ret.status = decision;
    ret.adminNote = adminNote.trim() || undefined;
    ret.updatedAt = now;

    if (decision === 'approved' && ret.type === 'cancel_paid') {
      const order = db.orders.find((o) => o.id === ret.orderId);
      if (order) {
        order.status = 'cancelled';
        order.cancelReason = ret.reason;
        order.updatedAt = now;
      }
    }

    pushAudit(
      db,
      {
        actor,
        action: decision === 'approved' ? 'RETURN_APPROVE' : 'RETURN_REJECT',
        entityType: 'return',
        entityId: ret.id,
        summary: `${decision === 'approved' ? 'Duyệt' : 'Từ chối'} yêu cầu #${ret.id} (đơn #${ret.orderId})`,
      },
      now,
    );
    return ret;
  });
}

/** Ghi nhận nhập lại kho tách biệt hoàn toàn với hoàn tiền — Admin chọn số lượng còn bán được */
export async function restockReturnRequest(
  id: string,
  sellableMap: { productId: string; sellableQty: number }[],
  actor: string,
) {
  return mutateDb((db) => {
    const ret = db.returns.find((r) => r.id === id);
    if (!ret) return null;
    if (ret.status !== 'approved' && ret.status !== 'completed') {
      throw new Error('Cần duyệt yêu cầu trước khi ghi nhận nhập lại kho.');
    }
    if (ret.restockProcessed) {
      throw new Error('Yêu cầu này đã được ghi nhận nhập kho trước đó.');
    }

    const order = db.orders.find((o) => o.id === ret.orderId);
    if (!order) throw new Error('Không tìm thấy đơn hàng liên quan.');

    const restockItems: ReturnRestockItem[] = [];
    let totalRestocked = 0;

    for (const item of order.items) {
      const found = sellableMap.find((x) => x.productId === item.productId);
      const sellableQty = Math.max(0, Math.min(item.qty, Math.floor(Number(found?.sellableQty ?? 0) || 0)));
      if (sellableQty > 0) {
        const prod = db.products.find((p) => p.id === item.productId);
        if (prod) prod.stock += sellableQty;
        totalRestocked += sellableQty;
      }
      restockItems.push({
        productId: item.productId,
        name: item.name,
        orderedQty: item.qty,
        sellableQty,
      });
    }

    const now = new Date().toISOString();
    ret.restockProcessed = true;
    ret.restockItems = restockItems;
    ret.restockedAt = now;
    ret.updatedAt = now;

    pushAudit(
      db,
      {
        actor,
        action: 'RETURN_RESTOCK',
        entityType: 'return',
        entityId: ret.id,
        summary: `Nhập lại kho ${totalRestocked} sản phẩm còn bán được từ yêu cầu #${ret.id} (đơn #${ret.orderId})`,
      },
      now,
    );
    return ret;
  });
}

/** Ghi nhận hoàn tiền thủ công (cửa hàng chuyển khoản bên ngoài, admin lưu biên nhận) */
export async function recordManualRefund(
  id: string,
  input: { amount: number; method: string; referenceCode: string; note?: string },
  actor: string,
) {
  return mutateDb((db) => {
    const ret = db.returns.find((r) => r.id === id);
    if (!ret) return null;
    if (ret.status !== 'approved' && ret.status !== 'completed') {
      throw new Error('Cần duyệt yêu cầu trước khi ghi nhận hoàn tiền.');
    }
    if (ret.refund) {
      throw new Error('Yêu cầu này đã được ghi nhận hoàn tiền trước đó.');
    }

    const order = db.orders.find((o) => o.id === ret.orderId);
    const parsedAmount = Number(input.amount);
    const amount = Number.isFinite(parsedAmount) && parsedAmount > 0 ? Math.round(parsedAmount) : Math.round(order?.total || 0);
    if (amount <= 0) throw new Error('Số tiền hoàn phải lớn hơn 0.');
    if (order && amount > order.total) {
      throw new Error(`Số tiền hoàn không được vượt quá tổng đơn hàng (${fmtVnd(order.total)}).`);
    }

    const now = new Date().toISOString();
    const refund: ManualRefundRecord = {
      amount,
      method: input.method.trim() || 'Chuyển khoản ngân hàng',
      referenceCode: input.referenceCode.trim() || `REF-${Date.now().toString().slice(-6)}`,
      note: input.note?.trim() || undefined,
      recordedBy: actor,
      recordedAt: now,
    };

    ret.refund = refund;
    ret.status = 'completed';
    ret.updatedAt = now;

    if (order) {
      order.paymentStatus = 'refunded';
      order.updatedAt = now;
      const pay = db.payments.find((p) => p.orderId === order.id);
      if (pay) {
        pay.status = 'refunded';
        pay.note = `Hoàn tiền thủ công ${fmtVnd(amount)} (mã ${refund.referenceCode})`;
        pay.updatedAt = now;
      }
    }

    pushAudit(
      db,
      {
        actor,
        action: 'MANUAL_REFUND',
        entityType: 'payment',
        entityId: ret.orderId,
        summary: `Ghi nhận hoàn tiền thủ công ${fmtVnd(amount)} cho đơn #${ret.orderId} (mã GD: ${refund.referenceCode})`,
      },
      now,
    );
    return ret;
  });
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
  return mutateDb((db) => {
    const item: ContactMessage = {
      id: `ct-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: input.name.trim(),
      email: input.email.trim(),
      subject: input.subject?.trim() || 'Yêu cầu tư vấn chung',
      message: input.message.trim(),
      status: 'unread',
      createdAt: new Date().toISOString(),
    };
    db.contacts.unshift(item);
    return item;
  });
}

export async function updateContactStatus(id: string, status: 'unread' | 'replied'): Promise<ContactMessage | null> {
  return mutateDb((db) => {
    const msg = db.contacts.find((c) => c.id === id);
    if (!msg) return null;
    msg.status = status;
    return msg;
  });
}

export async function deleteContact(id: string): Promise<boolean> {
  return mutateDb((db) => {
    const before = db.contacts.length;
    db.contacts = db.contacts.filter((c) => c.id !== id);
    return db.contacts.length !== before;
  });
}

export async function listSubscribers(): Promise<Subscriber[]> {
  const db = await ensureDb();
  return [...db.subscribers].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function addSubscriber(email: string): Promise<{ subscriber: Subscriber; alreadyExists: boolean }> {
  return mutateDb((db) => {
    const normalized = email.trim().toLowerCase();
    const existing = db.subscribers.find((s) => s.email.toLowerCase() === normalized);
    if (existing) return { subscriber: existing, alreadyExists: true };
    const subscriber: Subscriber = {
      id: `sub-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      email: normalized,
      createdAt: new Date().toISOString(),
    };
    db.subscribers.unshift(subscriber);
    return { subscriber, alreadyExists: false };
  });
}

export async function listProductReviews(productId: string, includeHidden = false): Promise<ProductReview[]> {
  const db = await ensureDb();
  return db.reviews.filter((r) => r.productId === productId && (includeHidden || !r.hidden));
}

/** Kiểm tra khách hàng đã mua và ĐÃ NHẬN HÀNG sản phẩm này chưa (Verified Purchase Review) */
export async function checkReviewEligibility(userId: string, email: string, productId: string) {
  const db = await ensureDb();
  const normEmail = email.toLowerCase();
  const deliveredOrder = db.orders.find(
    (o) =>
      o.status === 'delivered' &&
      (o.userId === userId || o.customer.email.toLowerCase() === normEmail) &&
      o.items.some((i) => i.productId === productId),
  );
  if (!deliveredOrder) {
    return { eligible: false as const, reason: 'Chỉ khách hàng đã mua và nhận hàng thành công mới có thể đánh giá sản phẩm này.' };
  }
  const alreadyReviewed = db.reviews.some((r) => r.productId === productId && r.userId === userId);
  if (alreadyReviewed) {
    return { eligible: false as const, reason: 'Bạn đã gửi đánh giá cho sản phẩm này rồi.' };
  }
  return { eligible: true as const, orderId: deliveredOrder.id };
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
  input: { name: string; rating: number; text: string; userId?: string; orderId?: string },
): Promise<ProductReview> {
  return mutateDb((db) => {
    const now = new Date();
    const date = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
    const review: ProductReview = {
      id: `rev-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      productId,
      userId: input.userId,
      orderId: input.orderId,
      name: input.name.trim(),
      rating: Math.max(1, Math.min(5, Math.round(Number(input.rating) || 5))),
      date,
      text: input.text.trim(),
      createdAt: now.toISOString(),
    };
    db.reviews.unshift(review);
    return review;
  });
}

export async function updateReviewModeration(
  id: string,
  patch: { reply?: string; hidden?: boolean },
  actor = 'admin',
): Promise<ProductReview | null> {
  return mutateDb((db) => {
    const review = db.reviews.find((r) => r.id === id);
    if (!review) return null;
    if ('reply' in patch) {
      const trimmed = (patch.reply ?? '').trim();
      review.reply = trimmed || undefined;
      review.repliedAt = trimmed ? new Date().toISOString() : undefined;
    }
    if ('hidden' in patch) review.hidden = Boolean(patch.hidden);

    pushAudit(db, {
      actor,
      action: 'reply' in patch ? 'REVIEW_REPLY' : 'REVIEW_VISIBILITY',
      entityType: 'review',
      entityId: review.id,
      summary:
        'reply' in patch
          ? `Phản hồi đánh giá #${review.id} của ${review.name}`
          : `${review.hidden ? 'Ẩn' : 'Hiện'} đánh giá #${review.id}`,
    });
    return review;
  });
}

export async function deleteReview(id: string, actor = 'admin'): Promise<boolean> {
  return mutateDb((db) => {
    const target = db.reviews.find((r) => r.id === id);
    if (!target) return false;
    db.reviews = db.reviews.filter((r) => r.id !== id);
    pushAudit(db, {
      actor,
      action: 'REVIEW_DELETE',
      entityType: 'review',
      entityId: id,
      summary: `Xóa đánh giá của "${target.name}" trên sản phẩm ${target.productId}`,
    });
    return true;
  });
}

export async function appendEmailLog(log: Omit<EmailLog, 'id' | 'createdAt'>): Promise<EmailLog> {
  return mutateDb((db) => {
    const entry: EmailLog = {
      ...log,
      id: `mail-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      createdAt: new Date().toISOString(),
    };
    db.emails.unshift(entry);
    if (db.emails.length > 100) db.emails = db.emails.slice(0, 100);
    return entry;
  });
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
  const lowStockProducts = db.products.filter((p) => !p.discontinued && p.stock <= 5);
  const discontinuedCount = db.products.filter((p) => p.discontinued).length;
  const unreadContacts = db.contacts.filter((c) => c.status === 'unread').length;
  const activeCoupons = db.coupons.filter((c) => c.active && new Date(c.expiresAt).getTime() > Date.now()).length;
  const pendingReturns = db.returns.filter((r) => r.status === 'pending').length;

  const categoryBreakdown = categoryList.map((cat) => {
    const count = db.products.filter((p) => p.category === cat.id && !p.discontinued).length;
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
    pendingReturns,
    totalProducts: db.products.length,
    discontinuedCount,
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

export type CategoryId = 'dining' | 'living' | 'bedroom' | 'lighting' | 'decor';

export type ProductBadge = {
  label: string;
  tone: 'danger' | 'info';
};

export type Product = {
  id: string;
  name: string;
  description: string;
  category: CategoryId;
  price: number;
  oldPrice?: number;
  badge?: ProductBadge;
  image: string;
  stock: number;
  sku: string;
  featured?: boolean;
  createdAt?: string;
};

export type User = {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  address?: string;
  province?: string;
  avatar?: string;
  passwordHash?: string;
  provider: 'local' | 'google';
  googleId?: string;
  verified: boolean;
  role: 'customer' | 'admin';
  otpCode?: string;
  otpExpiresAt?: string;
  resetOtpCode?: string;
  resetOtpExpiresAt?: string;
  createdAt: string;
};

export type PublicUser = {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  address?: string;
  province?: string;
  avatar?: string;
  provider: 'local' | 'google';
  verified: boolean;
  role: 'customer' | 'admin';
  hasPassword: boolean;
  createdAt: string;
};

export type Coupon = {
  id: string;
  code: string;
  description: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  maxDiscount?: number;
  minOrderValue: number;
  usageLimit?: number;
  usedCount: number;
  expiresAt: string;
  active: boolean;
  createdAt: string;
};

export type OrderStatus = 'pending' | 'confirmed' | 'shipping' | 'delivered' | 'cancelled';

export type OrderItem = {
  productId: string;
  name: string;
  price: number;
  qty: number;
  image: string;
};

export type OrderCustomer = {
  firstName: string;
  lastName: string;
  company?: string;
  country: string;
  street: string;
  city: string;
  province: string;
  zip: string;
  phone: string;
  email: string;
  notes?: string;
};

export type Order = {
  id: string;
  userId?: string;
  customer: OrderCustomer;
  items: OrderItem[];
  subtotal: number;
  couponCode?: string;
  discountAmount: number;
  shippingFee: number;
  total: number;
  paymentMethod: 'bank' | 'cod';
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
};

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'unread' | 'replied';
  createdAt: string;
};

export type Subscriber = {
  id: string;
  email: string;
  createdAt: string;
};

export type ProductReview = {
  id: string;
  productId: string;
  name: string;
  rating: number;
  date: string;
  text: string;
  reply?: string;
  repliedAt?: string;
  hidden?: boolean;
  createdAt?: string;
};

export type EmailLog = {
  id: string;
  to: string;
  subject: string;
  type: 'otp' | 'password_reset' | 'order_confirmation';
  html: string;
  text: string;
  delivery: 'smtp' | 'local-preview';
  createdAt: string;
};

export type StoreDatabase = {
  users: User[];
  products: Product[];
  orders: Order[];
  coupons: Coupon[];
  contacts: ContactMessage[];
  subscribers: Subscriber[];
  reviews: ProductReview[];
  emails: EmailLog[];
};

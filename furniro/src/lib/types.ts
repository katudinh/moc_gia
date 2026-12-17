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
  dimensions?: string;
  featured?: boolean;
  discontinued?: boolean;
  createdAt?: string;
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
  disabled?: boolean;
  role: 'customer' | 'admin';
  hasPassword: boolean;
  createdAt: string;
};

export type AdminCustomerItem = PublicUser & {
  orderCount: number;
  totalSpent: number;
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
export type PaymentMethod = 'vnpay' | 'bank' | 'cod';
export type PaymentStatus = 'unpaid' | 'pending' | 'paid' | 'failed' | 'refunded';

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

export type PaymentTransaction = {
  id: string;
  orderId: string;
  userId?: string;
  method: PaymentMethod;
  txnRef: string;
  amount: number;
  status: 'pending' | 'succeeded' | 'failed' | 'refunded';
  providerResponseCode?: string;
  providerTransactionNo?: string;
  bankCode?: string;
  note?: string;
  createdAt: string;
  updatedAt: string;
};

export type ReturnRequestType = 'cancel_paid' | 'return';
export type ReturnRequestStatus = 'pending' | 'approved' | 'rejected' | 'completed';

export type ReturnRestockItem = {
  productId: string;
  name: string;
  orderedQty: number;
  sellableQty: number;
};

export type ManualRefundRecord = {
  amount: number;
  method: string;
  referenceCode: string;
  note?: string;
  recordedBy: string;
  recordedAt: string;
};

export type ReturnRequest = {
  id: string;
  orderId: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  type: ReturnRequestType;
  reason: string;
  bankName?: string;
  bankAccount?: string;
  bankHolder?: string;
  photos?: string[];
  status: ReturnRequestStatus;
  adminNote?: string;
  restockProcessed?: boolean;
  restockItems?: ReturnRestockItem[];
  restockedAt?: string;
  refund?: ManualRefundRecord;
  createdAt: string;
  updatedAt: string;
  order?: Order;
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
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  deliveredAt?: string;
  paidAt?: string;
  cancelReason?: string;
  reorderedFrom?: string;
  returnRequest?: ReturnRequest;
  payment?: PaymentTransaction;
  createdAt: string;
  updatedAt: string;
};

export type AuditLog = {
  id: string;
  actor: string;
  action: string;
  entityType: 'product' | 'order' | 'return' | 'coupon' | 'review' | 'customer' | 'payment';
  entityId: string;
  summary: string;
  createdAt: string;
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
  userId?: string;
  orderId?: string;
  name: string;
  rating: number;
  date: string;
  text: string;
  reply?: string;
  repliedAt?: string;
  hidden?: boolean;
  createdAt?: string;
};

export type AdminReviewItem = ProductReview & {
  productName: string;
  productImage: string;
};

export type ProductReviewSummary = {
  id: string;
  name: string;
  image: string;
  reviewCount: number;
  avgRating: number;
};

export type EmailLog = {
  id: string;
  to: string;
  subject: string;
  type: 'otp' | 'password_reset' | 'order_confirmation' | 'order_status' | 'refund_notice';
  html: string;
  text: string;
  delivery: 'smtp' | 'local-preview';
  createdAt: string;
};

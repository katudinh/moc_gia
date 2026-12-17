import { Router } from 'express';
import {
  addProductReview,
  checkReviewEligibility,
  createProduct,
  deleteProduct,
  findUserById,
  getProductById,
  listProductReviews,
  listProducts,
  updateProduct,
} from '../db.js';
import { requireAdmin, requireCustomer } from '../middleware/auth.js';
import { categoryList } from '../seed.js';
import type { CategoryId } from '../types.js';

export const productsRouter = Router();
const validCategories = new Set<string>(categoryList.map((c) => c.id));

productsRouter.get('/', async (req, res) => {
  const q = req.query;
  const num = (v: unknown) => {
    if (v == null || v === '') return undefined;
    const n = Number(v);
    return Number.isFinite(n) ? n : undefined;
  };

  const products = await listProducts({
    category: typeof q.category === 'string' ? q.category : undefined,
    search: typeof q.search === 'string' ? q.search : undefined,
    sale: q.sale === '1',
    fresh: q.new === '1',
    min: num(q.min),
    max: num(q.max),
    sort: typeof q.sort === 'string' ? q.sort : undefined,
    includeDiscontinued: q.includeDiscontinued === '1',
  });

  res.json({ products, total: products.length });
});

productsRouter.get('/:id', async (req, res) => {
  const product = await getProductById(req.params.id);
  if (!product) {
    res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
    return;
  }
  const reviews = await listProductReviews(product.id);
  res.json({ product, reviews });
});

productsRouter.post('/', requireAdmin, async (req, res) => {
  const body = req.body ?? {};
  const name = String(body.name ?? '').trim();
  const description = String(body.description ?? '').trim();
  const category = String(body.category ?? 'living') as CategoryId;
  const price = Number(body.price);

  if (!name || !description) {
    res.status(400).json({ error: 'Tên sản phẩm và mô tả ngắn là bắt buộc.' });
    return;
  }
  if (!validCategories.has(category)) {
    res.status(400).json({ error: 'Danh mục không hợp lệ.' });
    return;
  }
  if (!Number.isFinite(price) || price <= 0) {
    res.status(400).json({ error: 'Giá bán phải lớn hơn 0.' });
    return;
  }
  if (body.stock != null && (!Number.isFinite(Number(body.stock)) || Number(body.stock) < 0)) {
    res.status(400).json({ error: 'Số lượng tồn kho phải là số không âm.' });
    return;
  }

  const product = await createProduct(
    {
      name,
      description,
      category,
      price,
      oldPrice: body.oldPrice ? Number(body.oldPrice) : undefined,
      isNew: Boolean(body.isNew),
      image: String(body.image ?? '/photos/product-syltherine.webp'),
      stock: Number(body.stock ?? 10),
      sku: body.sku ? String(body.sku) : undefined,
      dimensions: body.dimensions != null ? String(body.dimensions) : undefined,
      featured: Boolean(body.featured),
      discontinued: Boolean(body.discontinued),
    },
    req.adminUser?.email,
  );

  res.status(201).json({ product });
});

productsRouter.patch('/:id', requireAdmin, async (req, res) => {
  const body = req.body ?? {};
  if (body.category && !validCategories.has(String(body.category))) {
    res.status(400).json({ error: 'Danh mục không hợp lệ.' });
    return;
  }
  if (body.price != null && (!Number.isFinite(Number(body.price)) || Number(body.price) <= 0)) {
    res.status(400).json({ error: 'Giá bán phải lớn hơn 0.' });
    return;
  }
  if (body.stock != null && (!Number.isFinite(Number(body.stock)) || Number(body.stock) < 0)) {
    res.status(400).json({ error: 'Số lượng tồn kho phải là số không âm.' });
    return;
  }

  const updated = await updateProduct(
    String(req.params.id),
    {
      name: body.name != null ? String(body.name) : undefined,
      description: body.description != null ? String(body.description) : undefined,
      category: body.category as CategoryId | undefined,
      price: body.price != null ? Number(body.price) : undefined,
      oldPrice: 'oldPrice' in body ? (body.oldPrice ? Number(body.oldPrice) : undefined) : undefined,
      isNew: 'isNew' in body ? Boolean(body.isNew) : undefined,
      image: body.image != null ? String(body.image) : undefined,
      stock: body.stock != null ? Number(body.stock) : undefined,
      sku: body.sku != null ? String(body.sku) : undefined,
      ...('dimensions' in body ? { dimensions: body.dimensions != null ? String(body.dimensions) : '' } : {}),
      featured: body.featured != null ? Boolean(body.featured) : undefined,
      discontinued: 'discontinued' in body ? Boolean(body.discontinued) : undefined,
    },
    req.adminUser?.email,
  );

  if (!updated) {
    res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
    return;
  }
  res.json({ product: updated });
});

productsRouter.delete('/:id', requireAdmin, async (req, res) => {
  const ok = await deleteProduct(String(req.params.id), req.adminUser?.email);
  if (!ok) {
    res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
    return;
  }
  res.json({ ok: true });
});

productsRouter.get('/:id/reviews', async (req, res) => {
  const reviews = await listProductReviews(String(req.params.id));
  res.json({ reviews });
});

/** Kiểm tra khách hàng hiện tại đã nhận hàng sản phẩm này để được đánh giá chưa */
productsRouter.get('/:id/review-eligibility', requireCustomer, async (req, res) => {
  const result = await checkReviewEligibility(req.authUser!.sub, req.authUser!.email, String(req.params.id));
  res.json(result);
});

/** Chỉ cho phép đánh giá sau khi khách hàng đã mua và ĐÃ NHẬN HÀNG */
productsRouter.post('/:id/reviews', requireCustomer, async (req, res) => {
  const product = await getProductById(String(req.params.id));
  if (!product) {
    res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
    return;
  }

  const eligibility = await checkReviewEligibility(req.authUser!.sub, req.authUser!.email, product.id);
  if (!eligibility.eligible) {
    res.status(403).json({ error: eligibility.reason });
    return;
  }

  const user = await findUserById(req.authUser!.sub);
  const name = String(req.body?.name ?? user?.fullName ?? req.authUser!.fullName ?? '').trim();
  const text = String(req.body?.text ?? '').trim();
  const rating = Number(req.body?.rating ?? 5);
  if (!name || text.length < 5) {
    res.status(400).json({ error: 'Vui lòng nhập nội dung đánh giá (tối thiểu 5 ký tự).' });
    return;
  }
  const review = await addProductReview(product.id, {
    name,
    rating,
    text,
    userId: req.authUser!.sub,
    orderId: eligibility.orderId,
  });
  res.status(201).json({ review });
});

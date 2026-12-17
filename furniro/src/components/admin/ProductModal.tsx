'use client';

import * as React from 'react';
import Image from 'next/image';
import { X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { categoryList, studioPhotos } from '@/lib/data';
import type { CategoryId, Product } from '@/lib/types';

type Props = {
  product: Product | null;
  onClose: () => void;
  onSaved: () => void;
};

export function ProductModal({ product, onClose, onSaved }: Props) {
  const isEdit = Boolean(product);
  const [name, setName] = React.useState(product?.name ?? '');
  const [description, setDescription] = React.useState(product?.description ?? '');
  const [category, setCategory] = React.useState<CategoryId>(product?.category ?? 'living');
  const [price, setPrice] = React.useState(String(product?.price ?? 2_500_000));
  const [oldPrice, setOldPrice] = React.useState(product?.oldPrice ? String(product.oldPrice) : '');
  const [stock, setStock] = React.useState(String(product?.stock ?? 15));
  const [sku, setSku] = React.useState(product?.sku ?? '');
  const [dimensions, setDimensions] = React.useState(product?.dimensions ?? '');
  const [isNew, setIsNew] = React.useState(product?.badge?.tone === 'info');
  const [image, setImage] = React.useState(product?.image ?? studioPhotos[0].value);
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        name,
        description,
        category,
        price: Number(price),
        oldPrice: oldPrice ? Number(oldPrice) : undefined,
        stock: Number(stock),
        sku: sku || undefined,
        dimensions: dimensions.trim(),
        isNew,
        image,
      };
      const res = await apiFetch(isEdit ? `/api/products/${product!.id}` : '/api/products', {
        method: isEdit ? 'PATCH' : 'POST',
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || 'Không thể lưu sản phẩm.');
        return;
      }
      onSaved();
    } catch {
      setError('Lỗi kết nối máy chủ.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl sm:p-8">
        <div className="flex items-center justify-between border-b border-subtle pb-4">
          <h2 id="product-modal-title" className="mb-0 text-xl font-bold text-black">
            {isEdit ? `Chỉnh sửa: ${product!.name}` : 'Thêm sản phẩm mới'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="grid size-9 cursor-pointer place-items-center rounded-lg text-subtle hover:bg-muted hover:text-black"
            aria-label="Đóng"
          >
            <X className="size-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="mt-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-black">Tên sản phẩm *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ví dụ: Ghế Ăn An Nhiên"
                className="h-10 w-full rounded-lg border border-[#d9d9d9] px-3 text-sm focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-black">Danh mục *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CategoryId)}
                className="h-10 w-full rounded-lg border border-[#d9d9d9] bg-white px-3 text-sm focus:border-primary focus:outline-none"
              >
                {categoryList.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-black">Mô tả ngắn *</label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ví dụ: Ghế gỗ sồi tự nhiên đệm vải linen"
              className="h-10 w-full rounded-lg border border-[#d9d9d9] px-3 text-sm focus:border-primary focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-black">Giá bán (VNĐ) *</label>
              <input
                type="number"
                required
                min={1000}
                step={10000}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#d9d9d9] px-3 text-sm focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-black">Giá gốc (nếu giảm giá)</label>
              <input
                type="number"
                min={0}
                step={10000}
                value={oldPrice}
                onChange={(e) => setOldPrice(e.target.value)}
                placeholder="Để trống nếu không giảm"
                className="h-10 w-full rounded-lg border border-[#d9d9d9] px-3 text-sm focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-black">Tồn kho *</label>
              <input
                type="number"
                required
                min={0}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#d9d9d9] px-3 text-sm focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-black">Mã SKU</label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="Tự động tạo nếu để trống"
                className="h-10 w-full rounded-lg border border-[#d9d9d9] px-3 text-sm focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-black">Kích thước (D × R × C)</label>
              <input
                type="text"
                value={dimensions}
                onChange={(e) => setDimensions(e.target.value)}
                placeholder="VD: 180 × 90 × 75 cm"
                className="h-10 w-full rounded-lg border border-[#d9d9d9] px-3 text-sm focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-black">
            <input
              type="checkbox"
              checked={isNew}
              onChange={(e) => setIsNew(e.target.checked)}
              className="size-4 accent-primary"
            />
            Gắn nhãn “Hàng mới” (khi không có giá gốc)
          </label>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-black">Ảnh sản phẩm (chọn từ kho hoặc nhập URL)</label>
            <input
              type="text"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#d9d9d9] px-3 text-sm focus:border-primary focus:outline-none"
            />
            <div className="mt-3 grid max-h-40 grid-cols-5 gap-2 overflow-y-auto rounded-lg border border-subtle p-2 sm:grid-cols-8">
              {studioPhotos.map((photo) => (
                <button
                  key={photo.value}
                  type="button"
                  title={photo.label}
                  onClick={() => setImage(photo.value)}
                  className={`relative aspect-square cursor-pointer overflow-hidden rounded-md border-2 transition-all ${
                    image === photo.value ? 'border-primary ring-2 ring-primary/30' : 'border-transparent opacity-80 hover:opacity-100'
                  }`}
                >
                  <Image src={photo.value} alt={photo.label} width={64} height={64} className="size-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          {error && <p className="mb-0 rounded-lg bg-danger-lighter px-3.5 py-2 text-sm text-danger">{error}</p>}

          <div className="flex justify-end gap-3 border-t border-subtle pt-4">
            <button
              type="button"
              onClick={onClose}
              className="btn h-10 rounded-lg border-[#d9d9d9] bg-white px-5 text-sm font-medium text-black hover:bg-muted"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn h-10 rounded-lg px-6 text-sm font-semibold btn-primary disabled:opacity-50"
            >
              {saving ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Tạo sản phẩm'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

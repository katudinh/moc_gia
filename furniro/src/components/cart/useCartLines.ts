'use client';

import { useStore } from '@/lib/cart';

/** Kết hợp giỏ hàng với dữ liệu sản phẩm trực tiếp từ Backend API. */
export function useCartLines() {
  const store = useStore();
  const lines = store.cart.flatMap((line) => {
    const product = store.getProduct(line.id);
    return product ? [{ ...line, product, total: product.price * line.qty }] : [];
  });
  const subtotal = lines.reduce((sum, l) => sum + l.total, 0);
  const shippingFee = subtotal >= 5_000_000 || subtotal === 0 ? 0 : 150_000;
  const grandTotal = subtotal + shippingFee;
  return { ...store, lines, subtotal, shippingFee, grandTotal };
}

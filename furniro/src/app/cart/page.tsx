import type { Metadata } from 'next';
import { PageBanner } from '@/components/layout/PageBanner';
import { Features } from '@/components/layout/Features';
import { CartView } from '@/components/cart/CartView';

export const metadata: Metadata = { title: 'Giỏ hàng' };

export default function CartPage() {
  return (
    <>
      <PageBanner title="Giỏ hàng" logo crumbs={[{ label: 'Trang chủ', href: '/' }, { label: 'Giỏ hàng' }]} />
      <CartView />
      <Features />
    </>
  );
}

import type { Metadata } from 'next';
import { PageBanner } from '@/components/layout/PageBanner';
import { Features } from '@/components/layout/Features';
import { ShopView } from '@/components/shop/ShopView';
import { fetchServerProducts } from '@/lib/api';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Sản phẩm',
  description: 'Khám phá toàn bộ sản phẩm nội thất Mộc Gia: bàn ăn, ghế, sofa, giường ngủ, đèn và đồ trang trí.',
};

export default async function ShopPage() {
  const products = await fetchServerProducts();
  return (
    <>
      <PageBanner title="Sản phẩm" crumbs={[{ label: 'Trang chủ', href: '/' }, { label: 'Sản phẩm' }]} />
      <ShopView initialProducts={products} />
      <Features />
    </>
  );
}

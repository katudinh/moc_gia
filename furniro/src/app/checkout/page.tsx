import type { Metadata } from 'next';
import { PageBanner } from '@/components/layout/PageBanner';
import { Features } from '@/components/layout/Features';
import { CheckoutView } from '@/components/checkout/CheckoutView';

export const metadata: Metadata = { title: 'Thanh toán' };

export default function CheckoutPage() {
  return (
    <>
      <PageBanner title="Thanh toán" logo crumbs={[{ label: 'Trang chủ', href: '/' }, { label: 'Thanh toán' }]} />
      <CheckoutView />
      <Features />
    </>
  );
}

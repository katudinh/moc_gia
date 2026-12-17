import type { Metadata } from 'next';
import { PageBanner } from '@/components/layout/PageBanner';
import { Features } from '@/components/layout/Features';
import { ComparisonView } from '@/components/compare/ComparisonView';

export const metadata: Metadata = { title: 'So sánh sản phẩm' };

export default function ComparisonPage() {
  return (
    <>
      <PageBanner
        title="So sánh sản phẩm"
        logo
        crumbs={[{ label: 'Trang chủ', href: '/' }, { label: 'So sánh' }]}
      />
      <ComparisonView />
      <Features />
    </>
  );
}

import type { Metadata } from 'next';
import { PageBanner } from '@/components/layout/PageBanner';
import { Features } from '@/components/layout/Features';
import { ContactView } from '@/components/contact/ContactView';

export const metadata: Metadata = { title: 'Liên hệ', description: 'Liên hệ tư vấn cùng đội ngũ nội thất Mộc Gia.' };

export default function ContactPage() {
  return (
    <>
      <PageBanner title="Liên hệ" logo crumbs={[{ label: 'Trang chủ', href: '/' }, { label: 'Liên hệ' }]} />
      <ContactView />
      <Features />
    </>
  );
}

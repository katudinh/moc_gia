import type { Metadata } from 'next';
import { PageBanner } from '@/components/layout/PageBanner';
import { Features } from '@/components/layout/Features';
import { AccountView } from '@/components/auth/AccountView';

export const metadata: Metadata = {
  title: 'Tài khoản của tôi',
  description: 'Quản lý thông tin cá nhân và lịch sử đơn hàng tại Mộc Gia.',
};

export default function AccountPage() {
  return (
    <>
      <PageBanner title="Tài khoản" logo crumbs={[{ label: 'Trang chủ', href: '/' }, { label: 'Tài khoản' }]} />
      <AccountView />
      <Features />
    </>
  );
}

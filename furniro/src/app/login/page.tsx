import * as React from 'react';
import type { Metadata } from 'next';
import { PageBanner } from '@/components/layout/PageBanner';
import { AuthView } from '@/components/auth/AuthView';

export const metadata: Metadata = {
  title: 'Đăng nhập',
  description: 'Đăng nhập hoặc đăng ký tài khoản Mộc Gia để mua sắm và theo dõi đơn hàng.',
};

export default function LoginPage() {
  return (
    <>
      <PageBanner title="Đăng nhập" logo crumbs={[{ label: 'Trang chủ', href: '/' }, { label: 'Đăng nhập' }]} />
      <React.Suspense fallback={<div className="min-h-[30rem]" />}>
        <AuthView initialMode="login" />
      </React.Suspense>
    </>
  );
}

import * as React from 'react';
import type { Metadata } from 'next';
import { PageBanner } from '@/components/layout/PageBanner';
import { AuthView } from '@/components/auth/AuthView';

export const metadata: Metadata = {
  title: 'Đăng ký tài khoản',
  description: 'Đăng ký tài khoản Mộc Gia với mã xác nhận email hoặc Gmail.',
};

export default function RegisterPage() {
  return (
    <>
      <PageBanner title="Đăng ký" logo crumbs={[{ label: 'Trang chủ', href: '/' }, { label: 'Đăng ký' }]} />
      <React.Suspense fallback={<div className="min-h-[30rem]" />}>
        <AuthView initialMode="register" />
      </React.Suspense>
    </>
  );
}

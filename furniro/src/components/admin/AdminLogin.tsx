'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import { apiFetch, setAdminToken } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

export function AdminLogin({ onSuccess }: { onSuccess: (email: string) => void }) {
  const { setAdminUser } = useAuth();
  const [email, setEmail] = React.useState('admin@mocgia.vn');
  const [password, setPassword] = React.useState('admin123');
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch('/api/admin/auth', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      const json = (await res.json()) as {
        authenticated?: boolean;
        user?: { email: string };
        token?: string;
        error?: string;
      };
      if (!res.ok || !json.authenticated) {
        setError(json.error || 'Đăng nhập thất bại.');
        return;
      }
      const adminEmail = json.user?.email || email;
      setAdminToken(json.token);
      setAdminUser({ email: adminEmail });
      onSuccess(adminEmail);
    } catch {
      setError('Không thể kết nối máy chủ.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-sand px-5 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#e6dfd3] bg-white p-8 shadow-sm sm:p-10">
        <div className="flex flex-col items-center text-center">
          <Logo className="[&_span]:text-3xl" />
          <div className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-primary-lighter px-3 py-1 text-xs font-semibold text-primary">
            <ShieldCheck className="size-3.5" /> Hệ thống quản trị Mộc Gia
          </div>
          <h1 className="mt-4 mb-0 text-2xl font-bold text-black">Đăng nhập Quản trị</h1>
          <p className="mt-1.5 mb-0 text-sm text-subtle">
            Quản lý sản phẩm, đơn hàng, tồn kho và phản hồi khách hàng.
          </p>
        </div>

        <form onSubmit={onSubmit} className="mt-7 space-y-5">
          <div>
            <label htmlFor="admin-email" className="mb-1.5 block text-sm font-medium text-black">
              Email quản trị
            </label>
            <input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 w-full rounded-lg border border-[#d9d9d9] bg-white px-3.5 text-sm text-black focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="mb-1.5 block text-sm font-medium text-black">
              Mật khẩu
            </label>
            <input
              id="admin-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-11 w-full rounded-lg border border-[#d9d9d9] bg-white px-3.5 text-sm text-black focus:border-primary focus:outline-none"
            />
          </div>

          {error && <p className="mb-0 rounded-lg bg-danger-lighter px-3.5 py-2.5 text-sm text-danger">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="btn h-12 w-full rounded-lg font-semibold btn-primary disabled:opacity-50"
          >
            <Lock className="size-4" />
            {loading ? 'Đang xác thực...' : 'Đăng nhập vào Dashboard'}
          </button>
        </form>

        <div className="mt-6 rounded-xl bg-highlight p-3.5 text-xs text-subtle">
          <p className="mb-1 font-semibold text-black">Tài khoản quản trị mặc định:</p>
          <p className="mb-0">
            Email: <code className="font-mono text-black">admin@mocgia.vn</code> · Mật khẩu:{' '}
            <code className="font-mono text-black">admin123</code>
          </p>
        </div>

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-subtle no-underline hover:text-primary"
          >
            <ArrowLeft className="size-4" /> Quay lại cửa hàng
          </Link>
        </div>
      </div>
    </div>
  );
}

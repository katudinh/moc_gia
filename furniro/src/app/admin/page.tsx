import type { Metadata } from 'next';
import { AdminDashboard } from '@/components/admin/AdminDashboard';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Quản trị hệ thống',
  description: 'Bảng điều khiển quản lý sản phẩm, đơn hàng, khách hàng và hộp thư email Mộc Gia.',
};

export default function AdminPage() {
  return <AdminDashboard />;
}

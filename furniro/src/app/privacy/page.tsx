import type { Metadata } from 'next';
import { PageBanner } from '@/components/layout/PageBanner';
import { site } from '@/lib/data';

export const metadata: Metadata = {
  title: 'Chính sách bảo mật',
  description: `Chính sách bảo mật thông tin khách hàng của ${site.name}.`,
};

export default function PrivacyPage() {
  return (
    <>
      <PageBanner
        title="Chính sách bảo mật"
        logo
        crumbs={[{ label: 'Trang chủ', href: '/' }, { label: 'Chính sách bảo mật' }]}
      />
      <section className="container-page py-14 lg:py-20">
        <div className="mx-auto max-w-3xl space-y-6 text-base leading-relaxed text-[#555]">
          <p className="mb-0 text-lg font-medium text-black">
            {site.name} cam kết tôn trọng và bảo vệ tuyệt đối thông tin cá nhân của khách hàng khi truy cập và mua sắm
            tại website.
          </p>

          <div>
            <h2 className="mb-2 text-xl font-semibold text-black">1. Thông tin chúng tôi thu thập</h2>
            <p className="mb-0">
              Khi bạn đăng ký tài khoản (bằng email hoặc tài khoản Google/Gmail) hoặc đặt hàng, chúng tôi chỉ thu thập
              các thông tin cần thiết gồm: họ tên, địa chỉ email, số điện thoại và địa chỉ giao nhận hàng.
            </p>
          </div>

          <div>
            <h2 className="mb-2 text-xl font-semibold text-black">2. Mục đích sử dụng thông tin</h2>
            <ul className="mb-0 list-disc space-y-1.5 ps-5">
              <li>Xác thực tài khoản qua mã OTP và hỗ trợ đăng nhập an toàn bằng Google.</li>
              <li>Xử lý đơn hàng, gửi email xác nhận đơn hàng, giao hàng và lắp đặt tận nơi.</li>
              <li>Hỗ trợ bảo hành chính hãng 24 tháng và giải đáp thắc mắc của khách hàng.</li>
            </ul>
          </div>

          <div>
            <h2 className="mb-2 text-xl font-semibold text-black">3. Cam kết bảo mật &amp; chia sẻ dữ liệu</h2>
            <p className="mb-0">
              Mộc Gia không bán, trao đổi hoặc chia sẻ thông tin cá nhân của bạn cho bất kỳ bên thứ ba nào ngoại trừ
              đơn vị vận chuyển trực tiếp phục vụ việc giao hàng theo đơn bạn đã đặt.
            </p>
          </div>

          <div>
            <h2 className="mb-2 text-xl font-semibold text-black">4. Quyền của khách hàng &amp; Liên hệ</h2>
            <p className="mb-0">
              Bạn có thể xem, chỉnh sửa thông tin cá nhân bất cứ lúc nào tại trang Tài khoản, hoặc yêu cầu xóa dữ liệu
              qua email <strong className="text-black">{site.email}</strong> hay hotline{' '}
              <strong className="text-black">1900 6868</strong>.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}

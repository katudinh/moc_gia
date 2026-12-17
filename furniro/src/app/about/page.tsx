import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Award, Leaf, ShieldCheck, Truck } from 'lucide-react';
import { PageBanner } from '@/components/layout/PageBanner';
import { Features } from '@/components/layout/Features';
import { heroImage, site } from '@/lib/data';

export const metadata: Metadata = {
  title: 'Giới thiệu',
  description: `Câu chuyện thương hiệu, xưởng chế tác gỗ tự nhiên và cam kết dịch vụ của ${site.name}.`,
};

const values = [
  {
    icon: Leaf,
    title: 'Gỗ tự nhiên tuyển chọn',
    text: '100% gỗ sồi, tần bì và keo tràm đạt chuẩn sấy tẩm chống cong vênh, thân thiện với môi trường và khí hậu Việt Nam.',
  },
  {
    icon: Award,
    title: 'Chế tác tinh xảo',
    text: 'Đội ngũ nghệ nhân kết hợp công nghệ CNC chính xác cùng hoàn thiện thủ công tỉ mỉ từng mối ghép và lớp sơn mờ an toàn.',
  },
  {
    icon: ShieldCheck,
    title: 'Bảo hành & Đổi trả minh bạch',
    text: 'Bảo hành kết cấu 24 tháng chính hãng, hỗ trợ trả hàng trong 7 ngày sau khi giao và hoàn tiền minh bạch.',
  },
  {
    icon: Truck,
    title: 'Giao lắp tận nơi',
    text: 'Phí vận chuyển tiêu chuẩn 25.000 ₫, miễn phí toàn quốc cho đơn từ 500.000 ₫ sau giảm giá.',
  },
];

export default function AboutPage() {
  return (
    <>
      <PageBanner title="Giới thiệu" logo crumbs={[{ label: 'Trang chủ', href: '/' }, { label: 'Giới thiệu' }]} />

      <section className="container-page py-14 lg:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="overflow-hidden rounded-2xl bg-highlight">
            <Image
              src={heroImage}
              alt="Showroom nội thất Mộc Gia"
              placeholder="blur"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold tracking-[0.2em] text-primary uppercase">Câu chuyện thương hiệu</p>
            <h2 className="mb-4 text-3xl font-bold text-black sm:text-4xl">
              {site.name} — Nơi gỗ mộc hòa quyện cùng nhịp sống hiện đại
            </h2>
            <p className="mb-4 text-base leading-7 text-[#555]">
              Khởi nguồn từ tình yêu với vật liệu gỗ tự nhiên và triết lý sống tối giản, <strong>{site.name}</strong>{' '}
              kiến tạo những sản phẩm nội thất bền vững, tinh tế và tối ưu công năng cho căn hộ và nhà phố Việt Nam.
            </p>
            <p className="mb-6 text-base leading-7 text-[#555]">
              Từ bàn ăn gia đình sum vầy, sofa phòng khách êm ái đến ánh đèn ngủ dịu nhẹ, mỗi sản phẩm đều đi kèm quy
              trình mua sắm trực tuyến rõ ràng: thanh toán an toàn qua VNPAY / chuyển khoản / COD, theo dõi giao hàng
              minh bạch và chăm sóc sau bán tận tâm.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/shop" className="btn font-semibold btn-primary">
                Khám phá bộ sưu tập
              </Link>
              <Link href="/contact" className="btn font-semibold btn-outline-primary">
                Liên hệ tư vấn
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {values.map((v) => {
            const Icon = v.icon;
            return (
              <div key={v.title} className="rounded-2xl border border-[#ece5d8] bg-sand p-6">
                <span className="grid size-12 place-items-center rounded-xl bg-primary-lighter text-primary">
                  <Icon className="size-6" />
                </span>
                <h3 className="mt-4 mb-2 text-lg font-bold text-black">{v.title}</h3>
                <p className="mb-0 text-sm leading-relaxed text-[#666]">{v.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      <Features />
    </>
  );
}

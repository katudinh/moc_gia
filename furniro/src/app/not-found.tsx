import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Không tìm thấy trang' };

export default function NotFound() {
  return (
    <section className="container-page py-16 lg:py-24">
      <div className="mx-auto max-w-[40.1875rem] rounded-[0.625rem] bg-cream px-6 py-14 text-center sm:px-12 lg:py-20">
        <p className="mb-0 leading-6 font-semibold tracking-[0.1875rem] text-default uppercase">Lỗi 404</p>
        <h1 className="mt-2 mb-0 text-[2.25rem] leading-[1.2] font-bold text-primary sm:text-[3rem]">
          Không tìm thấy trang
        </h1>
        <p className="mx-auto mt-4 mb-0 max-w-[28rem] text-base leading-7 font-medium text-default sm:text-lg">
          Trang bạn đang tìm kiếm không tồn tại hoặc đã được di chuyển. Hãy quay lại khám phá bộ sưu tập của Mộc Gia nhé.
        </p>
        <Link href="/" className="btn mt-10 btn-lg btn-primary">
          Về trang chủ
        </Link>
      </div>
    </section>
  );
}

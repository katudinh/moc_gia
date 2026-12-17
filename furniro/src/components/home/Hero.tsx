import Image from 'next/image';
import Link from 'next/link';
import { heroImage } from '@/lib/data';

export function Hero() {
  return (
    <section className="relative mx-auto max-w-[120rem] lg:h-[44.75rem]">
      <Image
        src={heroImage}
        alt="Không gian phòng khách hiện đại với ghế mây, cây xanh và tủ gỗ sáng"
        priority
        sizes="100vw"
        placeholder="blur"
        className="h-[22rem] w-full object-cover object-[30%_center] sm:h-[28rem] lg:absolute lg:inset-0 lg:h-full"
      />

      <div className="relative z-1 mx-5 -mt-24 rounded-[0.625rem] bg-cream px-6 pt-10 pb-8 sm:mx-auto sm:max-w-[40rem] sm:px-10 lg:absolute lg:top-[9.5625rem] lg:right-[max(1.25rem,calc(50%-41.375rem))] lg:mt-0 lg:w-[40.1875rem] lg:max-w-none lg:ps-[2.4375rem] lg:pe-10 lg:pt-[3.875rem] lg:pb-[2.3125rem] xl:right-[max(3.625rem,calc(50%-41.375rem))]">
        <p className="mb-0 leading-6 font-semibold tracking-[0.1875rem] text-default uppercase">Bộ sưu tập mới</p>
        <h1 className="mt-1 mb-0 text-[2.25rem] leading-[1.2] font-bold text-primary sm:text-[3rem] sm:leading-[3.75rem]">
          Khám Phá Không Gian
          <br /> Sống Tinh Tế
        </h1>
        <p className="mt-4 mb-0 max-w-[34rem] text-base leading-7 font-medium text-default sm:text-lg">
          Nội thất gỗ tự nhiên chế tác thủ công kết hợp thiết kế tối giản đương đại — mang sự ấm áp và bền vững vào từng góc tổ ấm Việt.
        </p>
        <Link href="/shop" className="btn mt-8 w-full btn-lg btn-primary sm:w-auto lg:mt-[2.75rem]">
          Mua ngay
        </Link>
      </div>
    </section>
  );
}

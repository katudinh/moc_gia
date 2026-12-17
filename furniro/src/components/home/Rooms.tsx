import Link from 'next/link';
import { RoomsSlider } from './RoomsSlider';

export function Rooms() {
  return (
    <section
      id="rooms"
      className="mt-16 scroll-mt-28 bg-sand py-10 lg:mt-[4.1875rem] lg:py-11"
      aria-labelledby="rooms-title"
      data-reveal
    >
      <div className="flex flex-col gap-10 ps-5 md:ps-10 lg:flex-row lg:items-center lg:gap-[2.625rem] lg:ps-[max(1.25rem,calc(50%-38.75rem))]">
        <div className="pe-5 md:pe-10 lg:w-[26.375rem] lg:shrink-0 lg:pe-0">
          <h2 id="rooms-title" className="mb-0 text-[2rem] leading-[1.25] font-bold text-highlight sm:text-[2.5rem]">
            50+ Gợi Ý Không Gian Sống Đẹp
          </h2>
          <p className="mt-3 mb-0 max-w-[23rem] font-medium text-[#616161]">
            Đội ngũ kiến trúc sư Mộc Gia đã tuyển chọn những phối cảnh phòng mẫu tinh tế, giúp bạn dễ dàng kiến tạo tổ ấm mơ ước.
          </p>
          <Link href="/shop" className="btn mt-6 w-48 px-0 font-semibold whitespace-nowrap btn-primary">
            Khám phá thêm
          </Link>
        </div>
        <div className="min-w-0 grow [--ah:calc(var(--aw)*1.4406)] [--aw:min(25.25rem,72vw)] [--gap:1rem] [--rh:calc(var(--rw)*1.3065)] [--rw:calc(var(--aw)*0.9208)] sm:[--gap:1.5rem]">
          <RoomsSlider />
        </div>
      </div>
    </section>
  );
}

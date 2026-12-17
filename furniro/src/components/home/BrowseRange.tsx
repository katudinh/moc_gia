import Image from 'next/image';
import Link from 'next/link';
import { categories } from '@/lib/data';

export function BrowseRange() {
  return (
    <section className="container-page pt-14" aria-labelledby="range-title" data-reveal>
      <div className="text-center">
        <h2 id="range-title" className="mb-0 text-[2rem] leading-[3rem] font-bold text-default">
          Khám Phá Danh Mục
        </h2>
        <p className="mb-0 text-lg leading-[1.875rem] text-subtle sm:text-xl">
          Lựa chọn phong cách nội thất hài hòa cho từng không gian trong ngôi nhà bạn.
        </p>
      </div>

      <ul className="mx-auto mt-8 mb-0 grid max-w-[73.9375rem] list-none grid-cols-3 gap-3 ps-0 sm:gap-5 lg:mt-[3.875rem]">
        {categories.map((cat) => (
          <li key={cat.label}>
            <Link href={cat.href} className="group block text-center no-underline">
              <span className="block overflow-hidden rounded-[0.625rem]">
                <Image
                  src={cat.image}
                  alt={cat.label}
                  sizes="(min-width: 1240px) 381px, 33vw"
                  placeholder="blur"
                  className="aspect-[381/480] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
              </span>
              <span className="mt-3 block text-base leading-6 font-semibold text-default transition-colors group-hover:text-primary sm:mt-5 sm:text-xl md:text-2xl md:leading-9 lg:mt-[1.875rem]">
                {cat.label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

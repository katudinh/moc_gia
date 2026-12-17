import Link from 'next/link';
import { ProductCard } from '@/components/product/ProductCard';
import { productsPerPage } from '@/lib/data';
import type { Product } from '@/lib/types';

export function OurProducts({ items }: { items: Product[] }) {
  return (
    <section id="products" className="container-page scroll-mt-28 pt-14" aria-labelledby="products-title" data-reveal>
      <h2
        id="products-title"
        className="mb-0 text-center text-[2rem] leading-[1.2] font-bold text-highlight sm:text-[2.5rem]"
      >
        Sản Phẩm Nổi Bật
      </h2>

      <ul className="mx-auto mt-8 mb-0 grid max-w-[77.25rem] list-none grid-cols-2 gap-x-3 gap-y-6 ps-0 sm:gap-8 lg:grid-cols-4 lg:gap-x-5 xl:gap-x-8">
        {items.slice(0, productsPerPage).map((product) => (
          <li key={product.id} className="flex [&>*]:w-full">
            <ProductCard product={product} />
          </li>
        ))}
      </ul>

      <div className="mt-8 text-center">
        <Link href="/shop" className="btn w-[15.3125rem] font-semibold btn-outline-primary">
          Xem thêm sản phẩm
        </Link>
      </div>
    </section>
  );
}

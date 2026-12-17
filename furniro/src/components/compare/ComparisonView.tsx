'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from '@hummingbirdui/react';
import { ChevronDown, Scale, X } from 'lucide-react';
import { Stars } from '@/components/product/Stars';
import { useAuth } from '@/lib/auth-context';
import { COMPARE_LIMIT, useStore } from '@/lib/cart';
import { compareGroups, compareSpecs, productDetails } from '@/lib/catalog';
import { formatPrice } from '@/lib/format';
import type { Product } from '@/lib/types';

function AddProduct({
  products,
  exclude,
  onPick,
}: {
  products: Product[];
  exclude: string[];
  onPick: (id: string) => void;
}) {
  return (
    <div>
      <label htmlFor="compare-add" className="mb-0 block text-2xl font-semibold text-black">
        Thêm sản phẩm
      </label>
      <div className="relative mt-3 w-full max-w-[16rem]">
        <select
          id="compare-add"
          value=""
          onChange={(e) => e.target.value && onPick(e.target.value)}
          className="h-[2.4375rem] w-full cursor-pointer appearance-none rounded-[0.3125rem] border-0 bg-primary ps-3.5 pe-10 text-sm font-semibold text-white transition-colors hover:bg-primary-dark focus:outline-2 focus:outline-offset-2 focus:outline-primary"
        >
          <option value="">Chọn sản phẩm</option>
          {products
            .filter((p) => !exclude.includes(p.id))
            .map((p) => (
              <option key={p.id} value={p.id} className="bg-white text-black">
                {p.name} – {p.description}
              </option>
            ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-white"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

export function ComparisonView() {
  const router = useRouter();
  const { user } = useAuth();
  const { products, getProduct, compare, toggleCompare, addToCart, setCartOpen, ready } = useStore();
  const items = compare.flatMap((id) => {
    const product = getProduct(id);
    return product ? [{ product, details: productDetails(product, products), specs: compareSpecs(product) }] : [];
  });
  const canAdd = items.length < COMPARE_LIMIT;

  const add = (id: string) => {
    toggleCompare(id);
    toast(`Đã thêm ${getProduct(id)?.name ?? 'sản phẩm'} vào bảng so sánh`);
  };

  if (!ready) return <section className="min-h-[40rem]" aria-busy="true" />;

  const intro = (
    <div>
      <p className="mb-0 max-w-[15rem] text-lg leading-[1.3] font-medium text-black sm:text-[1.625rem]">
        Khám phá thêm sản phẩm tại cửa hàng
      </p>
      <Link
        href="/shop"
        className="mt-4 inline-block border-b-2 border-[#727272] pb-1 text-base font-medium text-[#727272] no-underline transition-colors hover:border-primary hover:text-primary sm:text-xl"
      >
        Xem thêm
      </Link>
    </div>
  );

  if (!items.length) {
    return (
      <section className="container-page grid gap-10 py-14 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)] md:items-start lg:py-16">
        {intro}
        <div className="grid place-items-center rounded-[0.625rem] border-2 border-dashed border-[#d9d9d9] px-6 py-14 text-center">
          <Scale className="size-12 text-[#d9d9d9]" strokeWidth={1.25} aria-hidden="true" />
          <p className="mt-4 mb-0 text-lg text-black">Chưa có sản phẩm nào để so sánh</p>
          <p className="mt-1 mb-0 max-w-xs text-sm text-[#9f9f9f]">
            Chọn tối đa {COMPARE_LIMIT} sản phẩm ở bên cạnh hoặc nhấn “So sánh” trên bất kỳ sản phẩm nào.
          </p>
        </div>
        <AddProduct products={products} exclude={[]} onPick={add} />
      </section>
    );
  }

  const cell = 'border-s border-[#e8e8e8] px-6 align-top xl:ps-[3.875rem] xl:pe-8';
  const firstCol = 'sticky left-0 z-1 bg-white pe-4 align-top';

  return (
    <section className="pt-8 pb-16 lg:pt-[2.125rem] lg:pb-[7rem]" aria-label="So sánh sản phẩm">
      <div className="overflow-x-auto">
        <table className="mx-auto w-full max-w-[83.5rem] min-w-[73.75rem] table-fixed border-collapse text-black">
          <colgroup>
            <col className="w-[10.5rem] sm:w-[14rem] xl:w-[18.375rem]" />
            {items.map(({ product }) => (
              <col key={product.id} className="xl:w-[21.625rem]" />
            ))}
            {canAdd && <col />}
          </colgroup>

          <thead>
            <tr>
              <th scope="col" className={`${firstCol} ps-5 pb-10 text-start font-normal xl:ps-[3.375rem]`}>
                {intro}
              </th>
              {items.map(({ product, details }) => (
                <th
                  key={product.id}
                  scope="col"
                  className="px-6 pb-10 text-start align-top font-normal xl:ps-10 xl:pe-8"
                >
                  <div className="relative aspect-[280/177] overflow-hidden rounded-[0.625rem] bg-highlight">
                    <Link href={`/product/${product.id}`}>
                      <Image src={product.image} alt={product.name} width={280} height={177} className="size-full object-cover" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleCompare(product.id)}
                      className="absolute top-2 right-2 grid size-7 cursor-pointer place-items-center rounded-full bg-white/90 text-black shadow-sm transition-colors hover:bg-danger hover:text-white"
                      aria-label={`Bỏ ${product.name} khỏi so sánh`}
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                  <Link
                    href={`/product/${product.id}`}
                    className="mt-3 block text-xl font-medium text-black no-underline hover:text-primary sm:text-2xl"
                  >
                    {product.name}
                  </Link>
                  <p className="mt-1 mb-0 text-lg font-medium">{formatPrice(product.price)}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-lg font-medium">
                    {details.rating.toFixed(1)}
                    <Stars value={details.rating} className="size-4" />
                    <span className="h-[1.875rem] w-px bg-[#9f9f9f]" aria-hidden="true" />
                    <span className="text-[0.8125rem] font-normal text-[#9f9f9f]">{details.reviewCount} đánh giá</span>
                  </div>
                </th>
              ))}
              {canAdd && (
                <td className="px-6 pb-10 align-top xl:ps-[1.75rem]">
                  <div className="pt-6">
                    <AddProduct products={products} exclude={compare} onPick={add} />
                  </div>
                </td>
              )}
            </tr>
          </thead>

          {compareGroups.map((group, gi) => (
            <tbody key={group.title} className={gi === 0 ? 'border-t border-[#e8e8e8]' : ''}>
              <tr>
                <th
                  scope="rowgroup"
                  className={`${firstCol} ps-5 text-start text-xl font-medium sm:text-[1.625rem] xl:ps-[3.375rem] ${gi === 0 ? 'pt-10' : 'pt-[4.375rem]'}`}
                >
                  {group.title}
                </th>
                {items.map(({ product }) => (
                  <td key={product.id} className={cell} aria-hidden="true" />
                ))}
                {canAdd && <td className={cell} aria-hidden="true" />}
              </tr>
              {group.labels.map((label) => (
                <tr key={label}>
                  <th
                    scope="row"
                    className={`${firstCol} ps-5 pt-7 text-start text-base font-normal sm:text-lg xl:ps-[3.375rem]`}
                  >
                    {label}
                  </th>
                  {items.map(({ product, specs }) => (
                    <td key={product.id} className={`${cell} pt-7 text-base sm:text-lg`}>
                      {specs[label]}
                    </td>
                  ))}
                  {canAdd && <td className={cell} />}
                </tr>
              ))}
            </tbody>
          ))}

          <tfoot>
            <tr>
              <td className={firstCol} />
              {items.map(({ product }) => (
                <td key={product.id} className={`${cell} pt-10`}>
                  <button
                    type="button"
                    className="btn h-16 w-full max-w-[13.4375rem] px-0 text-lg font-medium btn-primary"
                    onClick={() => {
                      if (!user) {
                        toast.error('Vui lòng đăng nhập để thêm sản phẩm và mua hàng.');
                        router.push('/login?redirect=/comparison');
                        return;
                      }
                      addToCart(product.id);
                      toast.success(`Đã thêm ${product.name} vào giỏ hàng`, {
                        description: formatPrice(product.price),
                        action: { label: 'Xem giỏ', onClick: () => setCartOpen(true) },
                      });
                    }}
                  >
                    Thêm vào giỏ
                  </button>
                </td>
              ))}
              {canAdd && <td className={cell} />}
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}

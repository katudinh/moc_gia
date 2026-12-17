'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Drawer } from '@hummingbirdui/react';
import { ShoppingBag, X } from 'lucide-react';
import { formatPrice } from '@/lib/format';
import { useCartLines } from './useCartLines';

const pill =
  'flex h-[1.875rem] items-center justify-center rounded-full border border-black px-3 text-xs text-black no-underline transition-colors hover:bg-black hover:text-white';

export function MiniCart() {
  const { lines, subtotal, cartOpen, setCartOpen, removeFromCart, compare } = useCartLines();
  const close = () => setCartOpen(false);

  return (
    <Drawer direction="right" open={cartOpen} onOpenChange={setCartOpen}>
      <Drawer.Content className="flex w-[min(29.25rem,100vw)] flex-col">
        <Drawer.Header className="items-start px-6 pt-7 pb-0 sm:ps-9 sm:pe-11">
          <div className="grow">
            <Drawer.Title className="mb-0 text-2xl leading-9 font-semibold text-black">Giỏ hàng</Drawer.Title>
            <Drawer.Description className="sr-only">Sản phẩm trong giỏ hàng của bạn</Drawer.Description>
            <div className="mt-6 h-px w-[min(20rem,100%)] bg-[#d9d9d9]" />
          </div>
          <Drawer.Close
            className="mt-1.5 grid size-7 cursor-pointer place-items-center text-[#9f9f9f] transition-colors hover:text-black"
            aria-label="Đóng giỏ hàng"
          >
            <span className="relative">
              <ShoppingBag className="size-[1.375rem]" strokeWidth={1.5} />
              <X className="absolute top-[0.5rem] left-[0.4375rem] size-2" strokeWidth={3} />
            </span>
          </Drawer.Close>
        </Drawer.Header>

        <Drawer.Body className="flex grow flex-col overflow-y-auto px-6 pt-10 pb-0 sm:ps-9 sm:pe-11">
          {lines.length ? (
            <ul className="mb-0 list-none space-y-5 ps-0">
              {lines.map(({ product, qty }) => (
                <li key={product.id} className="flex items-center gap-4 sm:gap-6">
                  <Link
                    href={`/product/${product.id}`}
                    onClick={close}
                    className="size-[5.5rem] shrink-0 overflow-hidden rounded-[0.625rem] bg-highlight sm:size-[6.25rem]"
                  >
                    <Image
                      src={product.image}
                      alt={product.name}
                      width={100}
                      height={100}
                      className="size-full object-cover"
                    />
                  </Link>
                  <div className="min-w-0 grow">
                    <Link
                      href={`/product/${product.id}`}
                      onClick={close}
                      className="block truncate text-base font-medium text-black no-underline hover:text-primary"
                    >
                      {product.name}
                    </Link>
                    <p className="mt-2 mb-0 flex items-center gap-2.5 text-base font-light text-black">
                      {qty}
                      <span className="text-xs">×</span>
                      <span className="text-sm font-medium text-primary">{formatPrice(product.price)}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(product.id)}
                    className="grid size-5 shrink-0 cursor-pointer place-items-center rounded-full bg-[#9f9f9f] text-white transition-colors hover:bg-danger"
                    aria-label={`Xóa ${product.name}`}
                  >
                    <X className="size-3" strokeWidth={3} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="my-auto py-10 text-center">
              <ShoppingBag className="mx-auto size-12 text-[#d9d9d9]" strokeWidth={1.25} />
              <p className="mt-4 mb-0 text-lg text-black">Giỏ hàng của bạn đang trống</p>
              <Link href="/shop" onClick={close} className="btn mt-6 font-semibold btn-primary">
                Mua sắm ngay
              </Link>
            </div>
          )}

          <div className="mt-auto flex items-center justify-between pt-8 pb-6 sm:max-w-[20rem]">
            <span className="text-base text-black">Tạm tính</span>
            <span className="text-base font-semibold text-primary">{formatPrice(subtotal)}</span>
          </div>
        </Drawer.Body>

        <div className="flex flex-wrap gap-2.5 border-t border-[#d9d9d9] px-6 py-6 sm:flex-nowrap sm:gap-3 sm:px-8">
          <Link href="/cart" onClick={close} className={`${pill} grow`}>
            Giỏ hàng
          </Link>
          <Link href="/checkout" onClick={close} className={`${pill} grow`}>
            Thanh toán
          </Link>
          <Link href="/comparison" onClick={close} className={`${pill} grow`}>
            So sánh{compare.length ? ` (${compare.length})` : ''}
          </Link>
        </div>
      </Drawer.Content>
    </Drawer>
  );
}

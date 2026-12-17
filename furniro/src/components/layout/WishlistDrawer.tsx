'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Drawer, toast } from '@hummingbirdui/react';
import { Heart, ShoppingCart, X } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { useStore } from '@/lib/cart';
import { formatPrice } from '@/lib/format';

export function WishlistDrawer() {
  const router = useRouter();
  const { user } = useAuth();
  const { wishlistOpen, setWishlistOpen, wishlist, getProduct, toggleWishlist, addToCart, setCartOpen } = useStore();
  const close = () => setWishlistOpen(false);
  const items = wishlist.flatMap((id) => {
    const p = getProduct(id);
    return p ? [p] : [];
  });

  return (
    <Drawer direction="right" open={wishlistOpen} onOpenChange={setWishlistOpen}>
      <Drawer.Content className="flex w-[min(29.25rem,100vw)] flex-col">
        <Drawer.Header className="border-b border-[#d9d9d9] px-6 py-5 sm:px-8">
          <Drawer.Title className="mb-0 text-2xl font-semibold text-black">
            Sản phẩm yêu thích ({items.length})
          </Drawer.Title>
          <Drawer.Description className="sr-only">Danh sách sản phẩm bạn đã lưu</Drawer.Description>
          <Drawer.Close
            className="ms-auto grid size-9 cursor-pointer place-items-center text-[#9f9f9f] hover:text-black"
            aria-label="Đóng danh sách yêu thích"
          >
            <X className="size-6" />
          </Drawer.Close>
        </Drawer.Header>

        <Drawer.Body className="flex grow flex-col overflow-y-auto px-6 py-6 sm:px-8">
          {items.length ? (
            <ul className="mb-0 list-none space-y-5 ps-0">
              {items.map((product) => (
                <li key={product.id} className="flex items-center gap-4 border-b border-subtle pb-5 last:border-0">
                  <Link
                    href={`/product/${product.id}`}
                    onClick={close}
                    className="size-20 shrink-0 overflow-hidden rounded-[0.625rem] bg-highlight"
                  >
                    <Image src={product.image} alt={product.name} width={80} height={80} className="size-full object-cover" />
                  </Link>
                  <div className="min-w-0 grow">
                    <Link
                      href={`/product/${product.id}`}
                      onClick={close}
                      className="block truncate font-semibold text-black no-underline hover:text-primary"
                    >
                      {product.name}
                    </Link>
                    <p className="mb-0 truncate text-xs text-muted">{product.description}</p>
                    <p className="mt-1 mb-0 text-sm font-semibold text-primary">{formatPrice(product.price)}</p>
                    <button
                      type="button"
                      onClick={() => {
                        if (!user) {
                          close();
                          toast.error('Vui lòng đăng nhập để thêm sản phẩm và mua hàng.');
                          router.push(`/login?redirect=${encodeURIComponent(`/product/${product.id}`)}`);
                          return;
                        }
                        addToCart(product.id);
                        toast.success(`Đã thêm ${product.name} vào giỏ hàng`);
                        close();
                        setCartOpen(true);
                      }}
                      className="mt-2 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-black hover:text-primary"
                    >
                      <ShoppingCart className="size-3.5" /> Thêm vào giỏ
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product.id)}
                    className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-full bg-[#9f9f9f] text-white transition-colors hover:bg-danger"
                    aria-label={`Bỏ thích ${product.name}`}
                  >
                    <X className="size-3.5" strokeWidth={2.5} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="my-auto py-12 text-center">
              <Heart className="mx-auto size-12 text-[#d9d9d9]" strokeWidth={1.25} />
              <p className="mt-4 mb-0 text-lg text-black">Chưa có sản phẩm yêu thích</p>
              <p className="mt-1 mb-0 text-sm text-[#9f9f9f]">Nhấn biểu tượng trái tim để lưu lại sản phẩm bạn thích.</p>
              <Link href="/shop" onClick={close} className="btn mt-6 font-semibold btn-primary">
                Khám phá ngay
              </Link>
            </div>
          )}
        </Drawer.Body>
      </Drawer.Content>
    </Drawer>
  );
}

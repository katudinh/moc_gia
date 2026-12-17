'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Drawer, toast } from '@hummingbirdui/react';
import { Search, ShoppingCart, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useStore } from '@/lib/cart';
import { categoryList } from '@/lib/data';
import { formatPrice } from '@/lib/format';
import type { Product } from '@/lib/types';

export function SearchDrawer() {
  const router = useRouter();
  const { user } = useAuth();
  const { searchOpen, setSearchOpen, products, addToCart, setCartOpen } = useStore();
  const [term, setTerm] = React.useState('');
  const [results, setResults] = React.useState<Product[]>([]);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (!searchOpen) return;
    const q = term.trim();
    if (!q) {
      setResults(products.slice(0, 6));
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await apiFetch(`/api/products?search=${encodeURIComponent(q)}`, { signal: controller.signal });
        if (res.ok) {
          const data = (await res.json()) as { products: Product[] };
          setResults(data.products);
        }
      } catch {
        /* aborted or fallback */
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term, searchOpen, products]);

  const close = () => setSearchOpen(false);

  return (
    <Drawer direction="right" open={searchOpen} onOpenChange={setSearchOpen}>
      <Drawer.Content className="flex w-[min(30rem,100vw)] flex-col">
        <Drawer.Header className="border-b border-[#d9d9d9] px-6 py-5 sm:px-8">
          <Drawer.Title className="mb-0 text-2xl font-semibold text-black">Tìm kiếm sản phẩm</Drawer.Title>
          <Drawer.Description className="sr-only">Tìm kiếm sản phẩm nội thất Mộc Gia</Drawer.Description>
          <Drawer.Close
            className="ms-auto grid size-9 cursor-pointer place-items-center text-[#9f9f9f] hover:text-black"
            aria-label="Đóng tìm kiếm"
          >
            <X className="size-6" />
          </Drawer.Close>
        </Drawer.Header>

        <Drawer.Body className="flex grow flex-col overflow-y-auto px-6 py-6 sm:px-8">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-[#9f9f9f]" />
            <input
              type="search"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Nhập tên ghế, sofa, giường, đèn..."
              autoFocus
              className="h-12 w-full rounded-[0.5rem] border border-[#d9d9d9] bg-white ps-11 pe-4 text-base text-black placeholder:text-[#9f9f9f] focus:border-primary focus:outline-none"
            />
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {categoryList.map((cat) => (
              <Link
                key={cat.id}
                href={`/shop?category=${cat.id}`}
                onClick={close}
                className="rounded-full bg-highlight px-3.5 py-1.5 text-xs font-medium text-highlight no-underline transition-colors hover:bg-primary hover:text-white"
              >
                {cat.label}
              </Link>
            ))}
          </div>

          <div className="mt-6 grow">
            <p className="mb-3 text-sm font-medium text-[#9f9f9f]">
              {loading
                ? 'Đang tìm kiếm...'
                : term.trim()
                  ? `Tìm thấy ${results.length} sản phẩm`
                  : 'Gợi ý nổi bật'}
            </p>

            {results.length > 0 ? (
              <ul className="mb-0 list-none space-y-4 ps-0">
                {results.slice(0, 10).map((p) => (
                  <li key={p.id} className="flex items-center gap-4 border-b border-subtle pb-4 last:border-0">
                    <Link
                      href={`/product/${p.id}`}
                      onClick={close}
                      className="size-16 shrink-0 overflow-hidden rounded-[0.5rem] bg-highlight"
                    >
                      <Image src={p.image} alt={p.name} width={64} height={64} className="size-full object-cover" />
                    </Link>
                    <div className="min-w-0 grow">
                      <Link
                        href={`/product/${p.id}`}
                        onClick={close}
                        className="block truncate font-semibold text-black no-underline hover:text-primary"
                      >
                        {p.name}
                      </Link>
                      <p className="mb-0 truncate text-xs text-muted">{p.description}</p>
                      <p className="mt-1 mb-0 text-sm font-semibold text-primary">{formatPrice(p.price)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (!user) {
                          close();
                          toast.error('Vui lòng đăng nhập để mua sản phẩm.');
                          router.push(`/login?redirect=${encodeURIComponent(`/product/${p.id}`)}`);
                          return;
                        }
                        addToCart(p.id);
                        close();
                        setCartOpen(true);
                      }}
                      className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-[0.375rem] border border-[#d9d9d9] text-black transition-colors hover:border-primary hover:bg-primary hover:text-white"
                      aria-label={`Thêm ${p.name} vào giỏ`}
                    >
                      <ShoppingCart className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-10 text-center text-sm text-[#9f9f9f]">Không tìm thấy sản phẩm phù hợp.</p>
            )}
          </div>
        </Drawer.Body>
      </Drawer.Content>
    </Drawer>
  );
}

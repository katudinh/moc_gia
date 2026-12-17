'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { toast } from '@hummingbirdui/react';
import { ArrowRightLeft, Heart, Share2, ShoppingCart } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { categoryList } from '@/lib/data';
import { formatPrice } from '@/lib/format';
import { useStore } from '@/lib/cart';
import type { Product } from '@/lib/types';

const badgeTone = { danger: 'bg-danger', info: 'bg-info' } as const;

function useProductActions(product: Product) {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const { addToCart, toggleWishlist, toggleCompare, wishlist, compare, setCartOpen } = useStore();
  return {
    liked: wishlist.includes(product.id),
    compared: compare.includes(product.id),
    add() {
      if (!user) {
        toast.error('Vui lòng đăng nhập để thêm sản phẩm và mua hàng.', {
          action: { label: 'Đăng nhập', onClick: () => router.push(`/login?redirect=${encodeURIComponent(pathname || '/shop')}`) },
        });
        router.push(`/login?redirect=${encodeURIComponent(pathname || '/shop')}`);
        return;
      }
      addToCart(product.id);
      toast.success(`Đã thêm ${product.name} vào giỏ hàng`, {
        description: formatPrice(product.price),
        action: { label: 'Xem giỏ', onClick: () => setCartOpen(true) },
      });
    },
    like() {
      const added = toggleWishlist(product.id);
      toast(added ? `Đã lưu ${product.name} vào yêu thích` : `Đã bỏ ${product.name} khỏi yêu thích`);
    },
    compare() {
      const added = toggleCompare(product.id);
      toast(added ? `Đã thêm ${product.name} vào so sánh` : `Đã bỏ ${product.name} khỏi so sánh`);
    },
    async share() {
      const shareUrl = `${window.location.origin}/product/${product.id}`;
      const data = { title: product.name, text: `${product.name} – ${product.description}`, url: shareUrl };
      try {
        if (navigator.share) {
          await navigator.share(data);
          return;
        }
        await navigator.clipboard.writeText(shareUrl);
        toast('Đã sao chép liên kết', { description: `Chia sẻ ${product.name} đến bạn bè.` });
      } catch {
        /* dismissed */
      }
    },
  };
}

function Badge({ product }: { product: Product }) {
  if (!product.badge) return null;
  return (
    <span
      className={`absolute top-3 right-3 grid size-10 place-items-center rounded-full text-sm font-medium text-white sm:top-6 sm:right-6 sm:size-12 sm:text-base ${badgeTone[product.badge.tone]}`}
    >
      {product.badge.label}
      <span className="sr-only">{product.badge.tone === 'danger' ? ' giảm giá' : ' sản phẩm mới'}</span>
    </span>
  );
}

function Prices({ product, className = '' }: { product: Product; className?: string }) {
  return (
    <p className={`mb-0 flex flex-wrap items-baseline justify-between gap-x-3 whitespace-nowrap ${className}`}>
      <span className="text-base leading-[1.875rem] font-semibold text-highlight sm:text-xl">
        <span className="sr-only">Giá: </span>
        {formatPrice(product.price)}
      </span>
      {product.oldPrice && (
        <del className="text-sm text-faint sm:text-base">
          <span className="sr-only">Giá gốc </span>
          {formatPrice(product.oldPrice)}
        </del>
      )}
    </p>
  );
}

export function ProductCard({ product, layout = 'grid' }: { product: Product; layout?: 'grid' | 'list' }) {
  const actions = useProductActions(product);
  const [open, setOpen] = React.useState(false);

  if (layout === 'list') return <ProductRow product={product} actions={actions} />;

  function onCardClick(event: React.MouseEvent) {
    if (window.matchMedia('(hover: hover)').matches) return;
    if ((event.target as HTMLElement).closest('button')) return;
    setOpen((o) => !o);
  }

  return (
    <article
      className="product-card relative h-full overflow-hidden bg-muted"
      data-open={open || undefined}
      onClick={onCardClick}
      onMouseLeave={() => setOpen(false)}
      aria-labelledby={`product-${product.id}`}
    >
      <div className="relative">
        <Image
          src={product.image}
          alt={product.name}
          width={285}
          height={301}
          sizes="(min-width: 1280px) 285px, (min-width: 1024px) 25vw, (min-width: 400px) 50vw, 100vw"
          className="aspect-[285/301] w-full object-cover"
        />
        <Badge product={product} />
      </div>

      <div className="px-3 pt-3 pb-5 sm:px-4 sm:pt-4 sm:pb-[1.875rem]">
        <h3
          id={`product-${product.id}`}
          className="mb-0 text-lg leading-[1.2] font-semibold text-highlight sm:text-2xl"
        >
          <Link href={`/product/${product.id}`} className="text-highlight no-underline hover:text-primary">
            {product.name}
          </Link>
        </h3>
        <p className="mt-1 mb-0 text-sm font-medium text-muted sm:mt-2 sm:text-base">{product.description}</p>
        <Prices product={product} className="mt-1 sm:mt-2" />
      </div>

      <div className="product-overlay absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#3a3a3a]/72 px-3 sm:gap-6 sm:px-4">
        <Link href={`/product/${product.id}`} className="absolute inset-0" tabIndex={-1} aria-hidden="true" />
        <button
          type="button"
          className="btn-light btn relative w-[12.625rem] max-w-full font-semibold"
          onClick={actions.add}
        >
          Thêm vào giỏ
        </button>
        <div className="relative flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-xs font-semibold text-white sm:gap-x-4 sm:text-sm">
          <button
            type="button"
            className="flex cursor-pointer items-center gap-1 hover:text-primary-light"
            onClick={actions.share}
          >
            <Share2 className="size-4" strokeWidth={2.5} aria-hidden="true" /> Chia sẻ
          </button>
          <button
            type="button"
            className="flex cursor-pointer items-center gap-1 hover:text-primary-light aria-pressed:text-primary-light"
            aria-pressed={actions.compared}
            onClick={actions.compare}
          >
            <ArrowRightLeft className="size-4" strokeWidth={2.5} aria-hidden="true" /> So sánh
          </button>
          <button
            type="button"
            className="flex cursor-pointer items-center gap-1 hover:text-primary-light aria-pressed:text-primary-light"
            aria-pressed={actions.liked}
            onClick={actions.like}
          >
            <Heart className={`size-4 ${actions.liked ? 'fill-current' : ''}`} strokeWidth={2.5} aria-hidden="true" />{' '}
            Thích
          </button>
        </div>
      </div>
    </article>
  );
}

function ProductRow({ product, actions }: { product: Product; actions: ReturnType<typeof useProductActions> }) {
  const category = categoryList.find((c) => c.id === product.category)?.label;
  const iconBtn =
    'grid size-12 cursor-pointer place-items-center border border-muted bg-white text-highlight transition-colors hover:border-primary hover:text-primary aria-pressed:border-primary aria-pressed:text-primary';

  return (
    <article
      className="grid overflow-hidden bg-muted sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] lg:grid-cols-[17.8125rem_minmax(0,1fr)]"
      aria-labelledby={`product-${product.id}`}
    >
      <div className="relative">
        <Image
          src={product.image}
          alt={product.name}
          width={285}
          height={301}
          sizes="(min-width: 640px) 285px, 100vw"
          className="aspect-[285/301] size-full object-cover sm:aspect-auto sm:min-h-60"
        />
        <Badge product={product} />
      </div>
      <div className="flex flex-col gap-6 p-5 sm:p-8 lg:flex-row lg:items-center lg:justify-between lg:px-10">
        <div>
          <p className="mb-0 text-sm font-medium tracking-wide text-muted uppercase">{category}</p>
          <h3 id={`product-${product.id}`} className="mt-1 mb-0 text-2xl leading-[1.2] font-semibold text-highlight">
            <Link href={`/product/${product.id}`} className="text-highlight no-underline hover:text-primary">
              {product.name}
            </Link>
          </h3>
          <p className="mt-2 mb-0 font-medium text-muted">{product.description}</p>
          <Prices product={product} className="mt-3 justify-start" />
        </div>
        <div className="flex flex-wrap items-center gap-3 lg:shrink-0">
          <button type="button" className="btn px-6 font-semibold btn-primary" onClick={actions.add}>
            <ShoppingCart className="size-5" aria-hidden="true" /> Thêm vào giỏ
          </button>
          <button type="button" className={iconBtn} onClick={actions.share} aria-label={`Chia sẻ ${product.name}`}>
            <Share2 className="size-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={iconBtn}
            onClick={actions.compare}
            aria-pressed={actions.compared}
            aria-label={`So sánh ${product.name}`}
          >
            <ArrowRightLeft className="size-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={iconBtn}
            onClick={actions.like}
            aria-pressed={actions.liked}
            aria-label={`Yêu thích ${product.name}`}
          >
            <Heart className={`size-5 ${actions.liked ? 'fill-current' : ''}`} aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Drawer } from '@hummingbirdui/react';
import { Heart, LogIn, Menu, Search, ShoppingCart, UserCheck, X } from 'lucide-react';
import { Logo } from './Logo';
import { MiniCart } from '@/components/cart/MiniCart';
import { SearchDrawer } from './SearchDrawer';
import { WishlistDrawer } from './WishlistDrawer';
import { UserAlertIcon } from './HeaderIcons';
import { nav } from '@/lib/data';
import { useStore } from '@/lib/cart';
import { useAuth } from '@/lib/auth-context';

function Count({ value, label }: { value: number; label: string }) {
  if (!value) return null;
  return (
    <span className="absolute -top-1.5 -right-2 grid h-[1.125rem] min-w-[1.125rem] place-items-center rounded-full bg-primary px-1 text-[0.6875rem] leading-none font-semibold text-white">
      {value > 99 ? '99+' : value}
      <span className="sr-only"> {label}</span>
    </span>
  );
}

const iconLink = 'relative grid cursor-pointer place-items-center text-black transition-colors hover:text-primary';

export function Header() {
  const pathname = usePathname();
  const { cartCount, wishlist, setCartOpen, setSearchOpen, setWishlistOpen } = useStore();
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="mx-auto flex h-[4.5rem] max-w-[90rem] items-center ps-5 pe-5 md:ps-10 md:pe-10 lg:h-[6.25rem] xl:ps-[3.375rem] xl:pe-[6.125rem]">
        <Logo className="[&_span]:text-[1.75rem] lg:[&_span]:text-[2.125rem]" />

        <nav className="ms-auto hidden lg:block" aria-label="Điều hướng chính">
          <ul className="mb-0 flex list-none items-center gap-8 ps-0 xl:gap-[3.5rem]">
            {nav.map((item) => {
              const active = item.href === pathname;
              return (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className="relative font-medium text-black no-underline transition-colors after:absolute after:inset-x-0 after:-bottom-1.5 after:h-0.5 after:origin-left after:scale-x-0 after:bg-primary after:transition-transform after:duration-300 hover:text-primary hover:after:scale-x-100 aria-[current=page]:after:scale-x-100"
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="ms-auto flex items-center gap-5 sm:gap-7 lg:ms-12 xl:ms-24 xl:gap-[2.25rem]">
          {user ? (
            <Link
              href="/account"
              className="hidden items-center gap-2 rounded-full bg-highlight py-1.5 ps-2 pe-3.5 text-sm font-medium text-black no-underline transition-colors hover:bg-primary hover:text-white sm:flex"
              aria-label="Tài khoản của tôi"
              title={`${user.fullName} (${user.email})`}
            >
              <span className="grid size-7 place-items-center rounded-full bg-primary text-xs font-bold text-white">
                {user.fullName.charAt(0).toUpperCase()}
              </span>
              <span className="max-w-[7rem] truncate">{user.fullName.split(' ').slice(-1)[0]}</span>
            </Link>
          ) : (
            <Link
              href="/login"
              className={`${iconLink} hidden sm:grid`}
              aria-label="Đăng nhập tài khoản"
              title="Đăng nhập / Đăng ký"
            >
              <UserAlertIcon className="size-6 lg:size-7" />
            </Link>
          )}

          <button
            type="button"
            className={iconLink}
            aria-label="Tìm kiếm sản phẩm"
            title="Tìm kiếm"
            onClick={() => setSearchOpen(true)}
          >
            <Search className="size-6 lg:size-7" strokeWidth={2} />
          </button>
          <button
            type="button"
            className={iconLink}
            aria-label="Danh sách yêu thích"
            title="Yêu thích"
            onClick={() => setWishlistOpen(true)}
          >
            <Heart className="size-6 lg:size-7" strokeWidth={2} />
            <Count value={wishlist.length} label="sản phẩm đã lưu" />
          </button>
          <button
            type="button"
            className={iconLink}
            aria-label="Giỏ hàng"
            title="Giỏ hàng"
            onClick={() => setCartOpen(true)}
          >
            <ShoppingCart className="size-6 lg:size-7" strokeWidth={2} />
            <Count value={cartCount} label="sản phẩm trong giỏ" />
          </button>

          <Drawer direction="right">
            <Drawer.Trigger className={`${iconLink} lg:hidden`} aria-label="Mở menu">
              <Menu className="size-6" strokeWidth={2} />
            </Drawer.Trigger>
            <Drawer.Content className="w-[min(20rem,85vw)]">
              <Drawer.Header className="px-6 pt-6">
                <Drawer.Title asChild>
                  <span>
                    <Logo className="[&_span]:text-[1.75rem]" />
                  </span>
                </Drawer.Title>
                <Drawer.Description className="sr-only">Menu điều hướng</Drawer.Description>
                <Drawer.Close
                  className="ms-auto grid size-10 place-items-center text-black hover:text-primary"
                  aria-label="Đóng menu"
                >
                  <X className="size-6" />
                </Drawer.Close>
              </Drawer.Header>
              <Drawer.Body className="px-6 pb-8">
                <ul className="mb-0 list-none ps-0">
                  {nav.map((item) => (
                    <li key={item.label} className="border-b border-subtle">
                      <Drawer.Close asChild>
                        <Link
                          href={item.href}
                          className="block py-4 text-lg font-medium text-black no-underline hover:text-primary"
                        >
                          {item.label}
                        </Link>
                      </Drawer.Close>
                    </li>
                  ))}
                </ul>
                <div className="mt-6">
                  <Drawer.Close asChild>
                    <Link
                      href={user ? '/account' : '/login'}
                      className="flex items-center gap-3 font-medium text-black no-underline hover:text-primary"
                    >
                      {user ? (
                        <>
                          <UserCheck className="size-5 text-primary" /> {user.fullName}
                        </>
                      ) : (
                        <>
                          <LogIn className="size-5 text-primary" /> Đăng nhập / Đăng ký
                        </>
                      )}
                    </Link>
                  </Drawer.Close>
                </div>
              </Drawer.Body>
            </Drawer.Content>
          </Drawer>
        </div>
      </div>
      <MiniCart />
      <SearchDrawer />
      <WishlistDrawer />
    </header>
  );
}

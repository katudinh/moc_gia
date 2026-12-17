'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Drawer, toast } from '@hummingbirdui/react';
import { Heart, LogIn, LogOut, Menu, Search, ShieldCheck, ShoppingCart, UserCheck, X } from 'lucide-react';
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
    <span className="absolute top-0 right-0 grid h-[1.125rem] min-w-[1.125rem] place-items-center rounded-full bg-primary px-1 text-[0.6875rem] leading-none font-semibold text-white">
      {value > 99 ? '99+' : value}
      <span className="sr-only"> {label}</span>
    </span>
  );
}

const iconLink =
  'relative grid size-9 cursor-pointer place-items-center rounded-full text-black transition-colors hover:bg-sand hover:text-primary';

export function Header() {
  const pathname = usePathname();
  const { cartCount, wishlist, setCartOpen, setSearchOpen, setWishlistOpen } = useStore();
  const { user, adminUser, logoutAdmin } = useAuth();

  async function handleAdminLogout() {
    await logoutAdmin();
    toast('Đã đăng xuất tài khoản quản trị.');
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[#efeae2]/80 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="mx-auto flex h-[4.5rem] max-w-[90rem] items-center justify-between gap-4 px-5 md:px-10 lg:h-[5.5rem] xl:px-14">
        <Logo className="shrink-0 [&_span]:text-[1.625rem] lg:[&_span]:text-[1.875rem]" />

        <nav className="hidden lg:block" aria-label="Điều hướng chính">
          <ul className="mb-0 flex list-none items-center gap-6 ps-0 xl:gap-9">
            {nav.map((item) => {
              const active = item.href === pathname;
              return (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className="relative whitespace-nowrap text-[0.9375rem] font-medium text-black no-underline transition-colors after:absolute after:inset-x-0 after:-bottom-1.5 after:h-0.5 after:origin-left after:scale-x-0 after:bg-primary after:transition-transform after:duration-300 hover:text-primary hover:after:scale-x-100 aria-[current=page]:text-primary aria-[current=page]:after:scale-x-100"
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
            {adminUser && (
              <li>
                <Link
                  href="/admin"
                  className="inline-flex h-8.5 items-center gap-1.5 rounded-full border border-primary/40 bg-primary-lighter/65 px-3.5 text-sm font-semibold whitespace-nowrap text-primary no-underline transition-all hover:border-primary hover:bg-primary hover:text-white"
                  title={`Vào Admin Dashboard (${adminUser.email})`}
                >
                  <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
                  <span>Quản trị</span>
                </Link>
              </li>
            )}
          </ul>
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3 lg:gap-3.5">
          {adminUser ? (
            <div className="hidden h-9 items-center overflow-hidden rounded-full border border-[#e6dfd3] bg-[#faf8f4] sm:inline-flex">
              <Link
                href="/admin"
                className="flex h-full items-center gap-2 ps-1.5 pe-3 text-sm font-medium whitespace-nowrap text-black no-underline transition-colors hover:text-primary"
                aria-label="Tài khoản Admin"
                title={`Đang đăng nhập Admin (${adminUser.email})`}
              >
                <span className="grid size-6 place-items-center rounded-full bg-black text-[11px] font-bold text-white">
                  A
                </span>
                <span>Admin</span>
              </Link>
              <span className="h-4 w-px bg-[#e2dbd0]" aria-hidden="true" />
              <button
                type="button"
                onClick={() => void handleAdminLogout()}
                className="grid h-full w-8 cursor-pointer place-items-center text-subtle transition-colors hover:bg-danger-lighter hover:text-danger"
                aria-label="Đăng xuất Admin"
                title="Đăng xuất tài khoản Admin"
              >
                <LogOut className="size-3.5" />
              </button>
            </div>
          ) : user ? (
            <Link
              href="/account"
              className="hidden h-9 items-center gap-2 rounded-full border border-[#e6dfd3] bg-[#faf8f4] ps-1.5 pe-3.5 text-sm font-medium whitespace-nowrap text-black no-underline transition-colors hover:border-primary hover:bg-primary hover:text-white sm:inline-flex"
              aria-label="Tài khoản của tôi"
              title={`${user.fullName} (${user.email})`}
            >
              <span className="grid size-6 place-items-center rounded-full bg-primary text-[11px] font-bold text-white">
                {user.fullName.charAt(0).toUpperCase()}
              </span>
              <span className="max-w-[6.5rem] truncate">{user.fullName.split(' ').slice(-1)[0]}</span>
            </Link>
          ) : (
            <Link
              href="/login"
              className={`${iconLink} hidden sm:grid`}
              aria-label="Đăng nhập tài khoản"
              title="Đăng nhập / Đăng ký"
            >
              <UserAlertIcon className="size-[1.375rem]" />
            </Link>
          )}

          <button
            type="button"
            className={iconLink}
            aria-label="Tìm kiếm sản phẩm"
            title="Tìm kiếm"
            onClick={() => setSearchOpen(true)}
          >
            <Search className="size-[1.375rem]" strokeWidth={1.9} />
          </button>
          <button
            type="button"
            className={iconLink}
            aria-label="Danh sách yêu thích"
            title="Yêu thích"
            onClick={() => setWishlistOpen(true)}
          >
            <Heart className="size-[1.375rem]" strokeWidth={1.9} />
            <Count value={wishlist.length} label="sản phẩm đã lưu" />
          </button>
          <button
            type="button"
            className={iconLink}
            aria-label="Giỏ hàng"
            title="Giỏ hàng"
            onClick={() => setCartOpen(true)}
          >
            <ShoppingCart className="size-[1.375rem]" strokeWidth={1.9} />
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
                  {adminUser && (
                    <li className="border-b border-subtle py-3">
                      <Drawer.Close asChild>
                        <Link
                          href="/admin"
                          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white no-underline hover:bg-primary-dark"
                        >
                          <ShieldCheck className="size-4 shrink-0" /> Quản trị Dashboard
                        </Link>
                      </Drawer.Close>
                    </li>
                  )}
                </ul>
                <div className="mt-6 space-y-4">
                  {adminUser ? (
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-primary-lighter px-3.5 py-2.5">
                      <span className="truncate text-sm font-semibold text-primary">
                        Admin ({adminUser.email})
                      </span>
                      <Drawer.Close asChild>
                        <button
                          type="button"
                          onClick={() => void handleAdminLogout()}
                          className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-danger hover:underline"
                        >
                          <LogOut className="size-3.5" /> Đăng xuất
                        </button>
                      </Drawer.Close>
                    </div>
                  ) : (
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
                  )}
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

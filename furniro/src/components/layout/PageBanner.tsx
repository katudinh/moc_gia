import Image from 'next/image';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { pageBannerImage } from '@/lib/data';
import logo from '@/assets/logo.svg';

/** Blurred photo banner with the page title and breadcrumb (Shop, Cart, Checkout, Contact, ...). */
export function PageBanner({
  title,
  crumbs,
  logo: showLogo = false,
}: {
  title: string;
  crumbs: { label: string; href?: string }[];
  /** the brand mark above the title (Cart and Checkout designs) */
  logo?: boolean;
}) {
  return (
    <section className="relative isolate grid h-56 place-items-center overflow-hidden text-center sm:h-[19.75rem]">
      <Image
        src={pageBannerImage}
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-1 scale-110 object-cover opacity-80"
      />
      <div className="px-5">
        {showLogo && <Image src={logo} alt="" width={50} height={32} className="mx-auto mb-1 h-8 w-[3.125rem]" />}
        <h1 className="mb-0 text-4xl leading-[1.5] font-medium text-black sm:text-5xl">{title}</h1>
        <nav aria-label="Breadcrumb" className="mt-1.5">
          <ol className="mb-0 flex list-none flex-wrap items-center justify-center gap-x-1.5 ps-0 text-base text-black">
            {crumbs.map((crumb, i) => (
              <li key={crumb.label} className="flex items-center gap-1.5">
                {i > 0 && <ChevronRight className="size-5" strokeWidth={2.25} aria-hidden="true" />}
                {crumb.href ? (
                  <Link href={crumb.href} className="font-medium text-black no-underline hover:text-primary">
                    {crumb.label}
                  </Link>
                ) : (
                  <span aria-current="page" className="font-light">
                    {crumb.label}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </section>
  );
}

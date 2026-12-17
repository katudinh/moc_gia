import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

/** The product page's breadcrumb bar: links in gray, a divider, then the current page. */
export function Breadcrumbs({ trail, current }: { trail: { label: string; href: string }[]; current: string }) {
  return (
    <nav aria-label="Breadcrumb" className="bg-highlight">
      <ol className="container-page mb-0 flex min-h-20 list-none flex-wrap items-center gap-x-3.5 gap-y-2 py-5 lg:h-[6.25rem] lg:gap-x-[1.375rem] lg:py-0">
        {trail.map((crumb) => (
          <li key={crumb.href} className="flex items-center gap-3.5 lg:gap-[1.375rem]">
            <Link href={crumb.href} className="text-[#9f9f9f] no-underline transition-colors hover:text-primary">
              {crumb.label}
            </Link>
            <ChevronRight className="size-5 text-black" strokeWidth={2.5} aria-hidden="true" />
          </li>
        ))}
        <li className="flex items-center gap-3.5 lg:gap-[2.0625rem]">
          <span className="h-[2.3125rem] w-0.5 bg-[#9f9f9f]" aria-hidden="true" />
          <span aria-current="page" className="text-black">
            {current}
          </span>
        </li>
      </ol>
    </nav>
  );
}

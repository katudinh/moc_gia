import Link from 'next/link';
import { footer, site } from '@/lib/data';
import { NewsletterForm } from './NewsletterForm';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer id="contact" className="scroll-mt-28 border-t border-black/[0.17]">
      <div className="container-page pt-12">
        <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)] xl:grid-cols-[minmax(0,26.4375rem)_13.1875rem_13.3125rem_minmax(0,1fr)] xl:gap-x-0">
          <div className="sm:col-span-2 md:col-span-3 xl:col-span-1 xl:pe-10">
            <p className="mb-0 text-2xl leading-9 font-bold text-black">{site.name}.</p>
            <address className="mt-6 text-base leading-6 text-gray not-italic xl:mt-[3.125rem]">
              {footer.address.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </address>
          </div>

          {footer.columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="mb-0 text-base leading-6 font-medium text-gray">{col.title}</h2>
              <ul className="mt-8 mb-0 list-none space-y-6 ps-0 xl:mt-[3.4375rem] xl:space-y-[2.25rem]">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="font-medium text-black no-underline transition-colors hover:text-primary"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="sm:col-span-2 md:col-span-1">
            <h2 className="mb-0 text-base leading-6 font-medium text-gray">Bản tin ưu đãi</h2>
            <div className="mt-8 xl:mt-[3.25rem]">
              <NewsletterForm />
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-muted py-8 lg:mt-12 lg:pt-[2.1875rem] lg:pb-[2.375rem]">
          <p className="mb-0 text-black">
            © {year} <span className="font-semibold">{site.name}</span>. Bảo lưu mọi quyền.
          </p>
          <p className="mb-0 text-sm text-gray">
            Nội thất thủ công &amp; đương đại — Showroom TP. Hồ Chí Minh &amp; Hà Nội
          </p>
        </div>
      </div>
    </footer>
  );
}

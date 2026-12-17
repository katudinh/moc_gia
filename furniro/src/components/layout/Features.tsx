import type { SVGProps } from 'react';
import { BadgeCheck, Headset, Trophy } from 'lucide-react';
import { features } from '@/lib/data';

/** Box in an open hand: the design's free-shipping icon (not in Lucide). */
function ShippingIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M4 14V3h16v11" />
      <path d="M10 3v4h4V3" />
      <path d="M4 7h16" />
      <path d="M2 14.5 6 14c1.2-.2 2.3.1 3.3.7l1.2.8h3a1.5 1.5 0 0 1 0 3H9" />
      <path d="M13.5 18.5 19 16a1.4 1.4 0 0 1 1.6 2.2l-4.6 3.3a4 4 0 0 1-2.6.5H2" />
      <rect x="20.5" y="13" width="2" height="9" rx="1" />
    </svg>
  );
}

const icons = {
  trophy: Trophy,
  warranty: BadgeCheck,
  shipping: ShippingIcon,
  support: Headset,
};

export function Features() {
  return (
    <section className="bg-highlight py-12 lg:py-0" aria-label="Cam kết dịch vụ Mộc Gia">
      <ul className="mx-auto mb-0 grid max-w-[90rem] list-none gap-x-6 gap-y-8 px-5 sm:grid-cols-2 md:px-10 lg:flex lg:h-[16.875rem] lg:items-center lg:justify-between xl:px-[3.3125rem]">
        {features.map((f) => {
          const Icon = icons[f.icon];
          return (
            <li key={f.title} className="flex items-center gap-2.5">
              <Icon className="size-12 shrink-0 text-[#242424] xl:size-[3.75rem]" strokeWidth={1.5} />
              <div>
                <h2 className="mb-0 text-xl leading-[1.5] font-semibold text-[#242424] xl:text-[1.5625rem]">
                  {f.title}
                </h2>
                <p className="mb-0 text-base leading-[1.5] font-medium text-muted xl:text-xl">{f.text}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

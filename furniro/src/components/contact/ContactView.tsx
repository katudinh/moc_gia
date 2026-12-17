import { Clock3, Mail, MapPin, Phone } from 'lucide-react';
import { contact } from '@/lib/data';

const icons = { address: MapPin, phone: Phone, email: Mail, hours: Clock3 } as const;

export function ContactView() {
  return (
    <section className="container-page pt-14 pb-16 lg:pt-[6.125rem] lg:pb-[4.5rem]" aria-labelledby="contact-title">
      <div className="text-center">
        <h2 id="contact-title" className="mb-0 text-[1.75rem] leading-[1.5] font-semibold text-black sm:text-4xl">
          Liên Hệ Với Mộc Gia
        </h2>
        <p className="mx-auto mt-2 mb-0 max-w-[42rem] text-base leading-[1.6] text-[#9f9f9f]">
          Để tìm hiểu thêm về sản phẩm, thiết kế nội thất theo yêu cầu hoặc chính sách bảo hành, vui lòng liên hệ trực
          tiếp với Mộc Gia qua các kênh dưới đây. Đội ngũ tư vấn luôn sẵn sàng hỗ trợ bạn!
        </p>
      </div>

      <ul className="mx-auto mt-12 mb-0 grid max-w-[54rem] list-none gap-6 ps-0 sm:grid-cols-2 lg:mt-16 lg:gap-8">
        {contact.map((item) => {
          const Icon = icons[item.icon];
          return (
            <li
              key={item.title}
              className="flex gap-5 rounded-2xl border border-[#ece7dd] bg-white p-6 shadow-xs transition-all hover:border-primary/50 hover:shadow-sm sm:p-7"
            >
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary-lighter text-primary">
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h3 className="mb-0 text-xl leading-[1.4] font-semibold text-black">{item.title}</h3>
                <div className="mt-2 space-y-1.5 text-base leading-[1.5] text-highlight">
                  {item.lines.map((line) => (
                    <p key={line} className="mb-0">
                      {item.href ? (
                        <a href={item.href(line)} className="text-black no-underline hover:text-primary">
                          {line}
                        </a>
                      ) : (
                        line
                      )}
                    </p>
                  ))}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

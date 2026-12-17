'use client';

import * as React from 'react';
import { CircleCheck, Clock3, MapPin, Phone } from 'lucide-react';
import { Field, TextareaField, email, required, validate } from '@/components/forms/Field';
import { apiFetch } from '@/lib/api';
import { contact } from '@/lib/data';

const icons = { address: MapPin, phone: Phone, hours: Clock3 } as const;

const rules = {
  name: required('họ tên của bạn'),
  email,
  message: (v: string) => (v.length >= 10 ? undefined : 'Vui lòng nhập nội dung tối thiểu 10 ký tự.'),
};

export function ContactView() {
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [sent, setSent] = React.useState<string | null>(null);
  const [apiError, setApiError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setApiError(null);
    const form = event.currentTarget;
    const { data, errors } = validate(form, rules);
    setErrors(errors);
    if (Object.keys(errors).length) return;

    setSubmitting(true);
    try {
      const res = await apiFetch('/api/contacts', {
        method: 'POST',
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          subject: data.subject,
          message: data.message,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setApiError(json.error || 'Không thể gửi tin nhắn, vui lòng thử lại.');
        return;
      }
      setSent(data.name);
      form.reset();
    } catch {
      setApiError('Lỗi kết nối máy chủ, vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="container-page pt-14 pb-16 lg:pt-[6.125rem] lg:pb-[3.9375rem]" aria-labelledby="contact-title">
      <div className="text-center">
        <h2 id="contact-title" className="mb-0 text-[1.75rem] leading-[1.5] font-semibold text-black sm:text-4xl">
          Liên Hệ Với Mộc Gia
        </h2>
        <p className="mx-auto mt-1.5 mb-0 max-w-[42rem] text-base leading-[1.6] text-[#9f9f9f]">
          Để tìm hiểu thêm về sản phẩm, thiết kế nội thất theo yêu cầu hoặc chính sách bảo hành, đừng ngần ngại gửi tin
          nhắn cho chúng tôi. Đội ngũ tư vấn luôn sẵn sàng hỗ trợ bạn!
        </p>
      </div>

      <div className="mx-auto mt-12 grid max-w-[59.5rem] gap-12 md:grid-cols-[minmax(0,18.5rem)_minmax(0,1fr)] md:gap-10 lg:mt-[5.625rem] lg:grid-cols-[minmax(0,1fr)_minmax(0,33.125rem)] lg:justify-between">
        <ul className="mb-0 flex list-none flex-col gap-8 ps-0 sm:gap-[2.625rem]">
          {contact.map((item) => {
            const Icon = icons[item.icon];
            return (
              <li key={item.title} className="flex gap-6">
                <Icon
                  className="-mt-0.5 size-7 shrink-0 text-black"
                  fill="currentColor"
                  stroke="white"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <div>
                  <h3 className="mb-0 text-2xl leading-[1.5] font-medium text-black">{item.title}</h3>
                  <div className="mt-1 max-w-[16rem] space-y-1 text-base leading-[1.5] text-black">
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

        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-8" aria-label="Biểu mẫu liên hệ">
          <Field label="Họ và tên" name="name" placeholder="Nguyễn Văn A" autoComplete="name" error={errors.name} />
          <Field
            label="Địa chỉ email"
            name="email"
            type="email"
            placeholder="email@example.vn"
            autoComplete="email"
            error={errors.email}
          />
          <Field label="Tiêu đề" name="subject" placeholder="Tư vấn sản phẩm / đặt lịch showroom (không bắt buộc)" />
          <TextareaField
            label="Nội dung tin nhắn"
            name="message"
            placeholder="Xin chào Mộc Gia, tôi muốn được tư vấn về..."
            rows={3}
            error={errors.message}
          />
          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="btn h-[3.4375rem] w-full rounded-[0.3125rem] text-base font-medium btn-primary disabled:opacity-50 sm:w-[14.8125rem]"
            >
              {submitting ? 'Đang gửi...' : 'Gửi tin nhắn'}
            </button>
            {apiError && <p className="mt-3 mb-0 text-sm text-danger">{apiError}</p>}
            <p role="status" aria-live="polite" className="mt-4 mb-0 min-h-6">
              {sent && (
                <span className="flex items-center gap-2 text-info">
                  <CircleCheck className="size-5 shrink-0" aria-hidden="true" /> Cảm ơn {sent}! Tin nhắn của bạn đã
                  được lưu, chúng tôi sẽ phản hồi trong 24 giờ làm việc.
                </span>
              )}
            </p>
          </div>
        </form>
      </div>
    </section>
  );
}

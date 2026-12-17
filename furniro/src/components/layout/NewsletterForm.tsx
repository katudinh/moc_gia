'use client';

import * as React from 'react';
import { apiFetch } from '@/lib/api';

export function NewsletterForm() {
  const [status, setStatus] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const input = form.elements.namedItem('email') as HTMLInputElement;
    if (!input.value.trim() || !input.checkValidity()) {
      setStatus({ ok: false, text: 'Vui lòng nhập địa chỉ email hợp lệ.' });
      input.focus();
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: input.value.trim() }),
      });
      const data = (await res.json()) as { alreadyExists?: boolean; error?: string };
      if (!res.ok) {
        setStatus({ ok: false, text: data.error || 'Có lỗi xảy ra, vui lòng thử lại.' });
      } else if (data.alreadyExists) {
        setStatus({ ok: true, text: 'Email này đã có trong danh sách nhận bản tin.' });
      } else {
        setStatus({ ok: true, text: 'Cảm ơn bạn đã đăng ký nhận ưu đãi từ Mộc Gia!' });
        form.reset();
      }
    } catch {
      setStatus({ ok: false, text: 'Không thể kết nối máy chủ, vui lòng thử lại.' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="flex items-end gap-3">
        <label htmlFor="newsletter-email" className="sr-only">
          Địa chỉ email
        </label>
        <input
          id="newsletter-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="Nhập địa chỉ email của bạn"
          aria-describedby="newsletter-status"
          className="w-full max-w-[13.5rem] min-w-0 border-0 border-b border-black bg-transparent px-0 pb-1 text-sm text-black placeholder:text-gray focus:border-primary focus:outline-none"
        />
        <button
          type="submit"
          disabled={submitting}
          className="shrink-0 cursor-pointer border-0 border-b border-black bg-transparent px-0 pb-1 text-sm font-medium text-black uppercase transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
        >
          {submitting ? 'Đang gửi...' : 'Đăng ký'}
        </button>
      </div>
      <p
        id="newsletter-status"
        role="status"
        aria-live="polite"
        className={`mt-2 mb-0 min-h-5 text-sm ${status?.ok ? 'text-primary' : 'text-danger'}`}
      >
        {status?.text}
      </p>
    </form>
  );
}

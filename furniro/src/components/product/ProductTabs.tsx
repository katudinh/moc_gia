'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Tabs, toast } from '@hummingbirdui/react';
import { Lock, MessageSquareReply } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import type { ProductDetails } from '@/lib/catalog';
import { sampleReviews } from '@/lib/catalog';
import type { ProductReview } from '@/lib/types';
import { Stars } from './Stars';

const trigger =
  'cursor-pointer border-0 bg-transparent p-0 text-lg text-[#9f9f9f] transition-colors hover:text-black data-[state=active]:text-black sm:text-2xl';

export function ProductTabs({
  productId,
  details,
  name,
  initialReviews = [],
}: {
  productId: string;
  details: ProductDetails;
  name: string;
  initialReviews?: ProductReview[];
}) {
  const { user } = useAuth();
  const [tab, setTab] = React.useState('description');
  const [dbReviews, setDbReviews] = React.useState<ProductReview[]>(initialReviews);
  const [eligibility, setEligibility] = React.useState<{ eligible: boolean; reason?: string } | null>(null);
  const [reviewerRating, setReviewerRating] = React.useState(5);
  const [reviewerText, setReviewerText] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const root = React.useRef<HTMLElement>(null);

  React.useEffect(() => {
    if (!user) {
      setEligibility(null);
      return;
    }
    apiFetch(`/api/products/${productId}/review-eligibility`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : { eligible: false }))
      .then((data: { eligible: boolean; reason?: string }) => setEligibility(data))
      .catch(() => setEligibility({ eligible: false }));
  }, [user, productId]);

  const visibleDbReviews = dbReviews.filter((r) => !r.hidden);
  const combinedReviews = visibleDbReviews.length
    ? visibleDbReviews.map((r) => ({
        name: r.name,
        rating: r.rating,
        date: r.date,
        text: r.text,
        reply: r.reply,
      }))
    : sampleReviews.slice(0, 3).map((r) => ({ ...r, reply: undefined }));

  const avgRating = combinedReviews.length
    ? combinedReviews.reduce((s, r) => s + r.rating, 0) / combinedReviews.length
    : details.rating;

  React.useEffect(() => {
    const open = () => {
      if (window.location.hash === '#reviews') {
        setTab('reviews');
        root.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };
    open();
    window.addEventListener('hashchange', open);
    return () => window.removeEventListener('hashchange', open);
  }, []);

  async function onReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (reviewerText.trim().length < 5) {
      toast.error('Vui lòng nhập nhận xét tối thiểu 5 ký tự.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch(`/api/products/${productId}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ name: user?.fullName, rating: reviewerRating, text: reviewerText }),
      });
      const json = (await res.json()) as { review?: ProductReview; error?: string };
      if (!res.ok || !json.review) {
        toast.error(json.error || 'Không thể gửi đánh giá.');
        return;
      }
      setDbReviews((prev) => [json.review!, ...prev]);
      setEligibility({ eligible: false, reason: 'Bạn đã gửi đánh giá cho sản phẩm này rồi.' });
      setReviewerText('');
      setReviewerRating(5);
      toast.success('Cảm ơn bạn đã gửi đánh giá sản phẩm!');
    } catch {
      toast.error('Lỗi kết nối máy chủ.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="reviews"
      ref={root}
      className="scroll-mt-24 border-t border-[#d9d9d9] lg:scroll-mt-28"
      aria-label="Thông tin chi tiết sản phẩm"
    >
      <Tabs value={tab} onValueChange={setTab} className="container-page pt-10 pb-14 lg:pt-12 lg:pb-[4.0625rem]">
        <Tabs.List
          variant={null}
          className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 sm:gap-x-[3.3125rem]"
        >
          <Tabs.Trigger value="description" className={trigger}>
            Mô tả sản phẩm
          </Tabs.Trigger>
          <Tabs.Trigger value="info" className={trigger}>
            Thông số kỹ thuật
          </Tabs.Trigger>
          <Tabs.Trigger value="reviews" className={trigger}>
            Đánh giá [{combinedReviews.length}]
          </Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="description" className="mt-9 focus-visible:outline-none">
          <div className="mx-auto flex max-w-[64.125rem] flex-col gap-[1.875rem] text-justify text-base leading-[1.6] text-[#666]">
            {details.description.map((p) => (
              <p key={p} className="mb-0">
                {p}
              </p>
            ))}
          </div>
          <div className="mt-9 grid gap-6 sm:grid-cols-2 lg:gap-[1.8125rem]">
            {details.gallery.slice(0, 2).map((img, i) => (
              <div key={i} className="relative aspect-[605/348] overflow-hidden rounded-[0.625rem] bg-highlight">
                <Image
                  src={img}
                  alt={i === 0 ? name : ''}
                  fill
                  sizes="(min-width: 1240px) 605px, (min-width: 640px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        </Tabs.Content>

        <Tabs.Content value="info" className="mt-9 focus-visible:outline-none">
          <table className="mx-auto w-full max-w-[40rem] text-base">
            <tbody>
              {details.specs.map((s) => (
                <tr key={s.label} className="border-b border-[#d9d9d9] last:border-0">
                  <th scope="row" className="w-2/5 py-4 pe-6 text-start font-medium text-black">
                    {s.label}
                  </th>
                  <td className="py-4 text-[#666]">{s.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Tabs.Content>

        <Tabs.Content value="reviews" className="mt-9 focus-visible:outline-none">
          <div className="mx-auto grid max-w-[64.125rem] gap-10 md:grid-cols-[17rem_minmax(0,1fr)]">
            <div className="text-center md:text-start">
              <p className="mb-0 text-5xl font-medium text-black">{avgRating.toFixed(1)}</p>
              <div className="mt-2 flex justify-center md:justify-start">
                <Stars value={avgRating} />
              </div>
              <p className="mt-2 mb-0 text-sm text-[#9f9f9f]">Dựa trên {combinedReviews.length} đánh giá</p>

              {!user ? (
                <div className="mt-6 rounded-[0.625rem] bg-highlight p-4 text-start text-xs text-subtle">
                  <p className="mb-2 flex items-center gap-1.5 font-semibold text-black">
                    <Lock className="size-3.5 text-primary" /> Đánh giá đã xác thực mua hàng
                  </p>
                  <p className="mb-3">Chỉ khách hàng đã mua và nhận hàng thành công mới có thể đánh giá sản phẩm.</p>
                  <Link
                    href={`/login?redirect=${encodeURIComponent(`/product/${productId}#reviews`)}`}
                    className="btn h-9 w-full text-xs font-semibold btn-primary"
                  >
                    Đăng nhập để kiểm tra
                  </Link>
                </div>
              ) : eligibility?.eligible ? (
                <form onSubmit={onReviewSubmit} className="mt-6 space-y-3 rounded-[0.625rem] bg-highlight p-4 text-start">
                  <p className="mb-0 text-sm font-semibold text-black">Viết đánh giá của bạn</p>
                  <p className="mb-0 text-xs text-subtle">Đánh giá bởi: {user.fullName}</p>
                  <select
                    value={reviewerRating}
                    onChange={(e) => setReviewerRating(Number(e.target.value))}
                    aria-label="Số sao"
                    className="h-10 w-full rounded-[0.375rem] border border-[#d9d9d9] bg-white px-3 text-sm text-black focus:border-primary focus:outline-none"
                  >
                    <option value={5}>5 sao – Tuyệt vời</option>
                    <option value={4}>4 sao – Rất tốt</option>
                    <option value={3}>3 sao – Khá hài lòng</option>
                    <option value={2}>2 sao – Chưa ưng ý</option>
                    <option value={1}>1 sao – Không hài lòng</option>
                  </select>
                  <textarea
                    value={reviewerText}
                    onChange={(e) => setReviewerText(e.target.value)}
                    rows={3}
                    placeholder="Chia sẻ trải nghiệm thực tế sau khi nhận hàng..."
                    className="w-full rounded-[0.375rem] border border-[#d9d9d9] bg-white p-3 text-sm text-black focus:border-primary focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn h-10 w-full text-sm font-semibold btn-primary disabled:opacity-50"
                  >
                    {submitting ? 'Đang gửi...' : 'Gửi đánh giá'}
                  </button>
                </form>
              ) : (
                <div className="mt-6 rounded-[0.625rem] bg-sand p-4 text-start text-xs text-subtle">
                  <p className="mb-1 font-semibold text-black">Quy định đánh giá</p>
                  <p className="mb-0">
                    {eligibility?.reason ||
                      'Chỉ khách hàng đã mua và nhận hàng thành công mới có thể đánh giá sản phẩm này.'}
                  </p>
                </div>
              )}
            </div>

            <ul className="mb-0 list-none divide-y divide-[#d9d9d9] ps-0">
              {combinedReviews.map((r, idx) => (
                <li key={`${r.name}-${idx}`} className="py-5 first:pt-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="mb-0 font-medium text-black">{r.name}</p>
                    <Stars value={r.rating} className="size-4" />
                  </div>
                  <p className="mt-0.5 mb-0 text-sm text-[#9f9f9f]">{r.date}</p>
                  <p className="mt-2 mb-0 text-[#666]">{r.text}</p>
                  {r.reply && (
                    <div className="mt-3 rounded-lg border-s-2 border-primary bg-sand px-4 py-2.5 text-sm">
                      <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-primary">
                        <MessageSquareReply className="size-3.5" /> Phản hồi từ Mộc Gia
                      </p>
                      <p className="mb-0 text-highlight">{r.reply}</p>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </Tabs.Content>
      </Tabs>
    </section>
  );
}

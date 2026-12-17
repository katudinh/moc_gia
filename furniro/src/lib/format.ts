const vnd = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });

/** Định dạng giá tiền theo VNĐ, ví dụ: "2.500.000 ₫" */
export const formatPrice = (value: number) => `${vnd.format(Math.round(value))} ₫`;

/** Định dạng ngày giờ kiểu Việt Nam */
export function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

/** Prefix a path in /public with the configured basePath (if any). */
export const url = (path = '/') => (process.env.NEXT_PUBLIC_BASE_PATH ?? '') + path;

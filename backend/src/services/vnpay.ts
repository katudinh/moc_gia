import crypto from 'node:crypto';

export function isVnpayConfigured() {
  return Boolean(process.env.VNPAY_TMN_CODE?.trim() && process.env.VNPAY_HASH_SECRET?.trim());
}

function formatVnpDate(date: Date) {
  // VNPAY expects yyyyMMddHHmmss in GMT+7 (Asia/Ho_Chi_Minh)
  const vn = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    vn.getUTCFullYear() +
    pad(vn.getUTCMonth() + 1) +
    pad(vn.getUTCDate()) +
    pad(vn.getUTCHours()) +
    pad(vn.getUTCMinutes()) +
    pad(vn.getUTCSeconds())
  );
}

function sortAndEncode(params: Record<string, string>) {
  const keys = Object.keys(params).sort();
  return keys
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(params[k]).replace(/%20/g, '+')}`)
    .join('&');
}

export function normalizeVnpayIp(rawIp?: string | string[]): string {
  const first = Array.isArray(rawIp) ? rawIp[0] : rawIp;
  const candidate = (first ?? '').split(',')[0].trim().replace(/^::ffff:/i, '');
  if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(candidate)) {
    return candidate;
  }
  return '127.0.0.1';
}

export function createVnpayPaymentUrl(opts: {
  txnRef: string;
  amount: number;
  orderInfo: string;
  returnUrl: string;
  ipAddr?: string;
}) {
  const tmnCode = process.env.VNPAY_TMN_CODE?.trim() || '';
  const secret = process.env.VNPAY_HASH_SECRET?.trim() || '';
  const paymentBase = process.env.VNPAY_URL?.trim() || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';

  const now = new Date();
  const expire = new Date(now.getTime() + 15 * 60 * 1000);

  const params: Record<string, string> = {
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: tmnCode,
    vnp_Locale: 'vn',
    vnp_CurrCode: 'VND',
    vnp_TxnRef: opts.txnRef,
    vnp_OrderInfo: opts.orderInfo,
    vnp_OrderType: 'other',
    vnp_Amount: String(Math.round(opts.amount) * 100),
    vnp_ReturnUrl: opts.returnUrl,
    vnp_IpAddr: normalizeVnpayIp(opts.ipAddr),
    vnp_CreateDate: formatVnpDate(now),
    vnp_ExpireDate: formatVnpDate(expire),
  };

  const signData = sortAndEncode(params);
  const secureHash = crypto.createHmac('sha512', secret).update(Buffer.from(signData, 'utf-8')).digest('hex');

  return `${paymentBase}?${signData}&vnp_SecureHash=${secureHash}`;
}

export function verifyVnpaySignature(query: Record<string, string>) {
  const secret = process.env.VNPAY_HASH_SECRET?.trim() || '';
  if (!secret) return false;

  const receivedHash = query.vnp_SecureHash || '';
  const filtered: Record<string, string> = {};
  for (const [k, v] of Object.entries(query)) {
    if (k.startsWith('vnp_') && k !== 'vnp_SecureHash' && k !== 'vnp_SecureHashType' && v != null && v !== '') {
      filtered[k] = String(v);
    }
  }
  const signData = sortAndEncode(filtered);
  const expected = crypto.createHmac('sha512', secret).update(Buffer.from(signData, 'utf-8')).digest('hex');
  return receivedHash.toLowerCase() === expected.toLowerCase();
}

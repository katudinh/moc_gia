import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { authRouter } from './routes/auth.js';
import { productsRouter } from './routes/products.js';
import { ordersRouter } from './routes/orders.js';
import { contactsRouter } from './routes/contacts.js';
import { newsletterRouter } from './routes/newsletter.js';
import { adminRouter } from './routes/admin.js';
import { couponsRouter } from './routes/coupons.js';
import { paymentsRouter } from './routes/payments.js';
import { isSmtpConfigured } from './services/mailer.js';
import { isVnpayConfigured } from './services/vnpay.js';

const app = express();
app.set('trust proxy', 1);

const PORT = Number(process.env.PORT || 4000);
const DEFAULT_VERCEL_ORIGINS = [
  'https://moc-gia-three.vercel.app',
  'https://moc-gia-katu4.vercel.app',
  'https://moc-gia-git-main-katu4.vercel.app',
];
const VERCEL_PREVIEW_RE = /^https:\/\/moc-[a-z0-9-]+-katu4\.vercel\.app$/i;

const RAW_FRONTEND_URLS = (process.env.FRONTEND_URL || 'http://localhost:3000')
  .split(',')
  .map((u) => u.trim().replace(/\/+$/, ''))
  .filter(Boolean);
const ALLOWED_ORIGINS = Array.from(
  new Set([...RAW_FRONTEND_URLS, ...DEFAULT_VERCEL_ORIGINS, 'http://127.0.0.1:3000', 'http://localhost:3000']),
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || ALLOWED_ORIGINS.includes(origin) || VERCEL_PREVIEW_RE.test(origin)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true,
  }),
);
app.use(cookieParser());
app.use(express.json({ limit: '6mb' }));

app.get('/', (_req, res) => {
  res.json({
    ok: true,
    service: 'mocgia-backend',
    message: 'Mộc Gia Backend API đang hoạt động.',
    endpoints: ['/api/health', '/api/products'],
  });
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'mocgia-backend',
    smtpConfigured: isSmtpConfigured(),
    googleOAuthConfigured: Boolean(process.env.GOOGLE_CLIENT_ID?.trim()),
    vnpayConfigured: isVnpayConfigured(),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRouter);
app.use('/api/products', productsRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/contacts', contactsRouter);
app.use('/api/newsletter', newsletterRouter);
app.use('/api/coupons', couponsRouter);
app.use('/api/admin', adminRouter);

app.use((_req, res) => {
  res.status(404).json({ error: 'API endpoint không tồn tại.' });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err && typeof err === 'object' && 'type' in err && (err as { type?: string }).type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Dữ liệu JSON gửi lên không hợp lệ.' });
    return;
  }
  if (err && typeof err === 'object' && 'type' in err && (err as { type?: string }).type === 'entity.too.large') {
    res.status(413).json({ error: 'Dữ liệu gửi lên vượt quá dung lượng cho phép (tối đa 6MB).' });
    return;
  }
  console.error('[Backend Error]', err);
  res.status(500).json({ error: 'Đã xảy ra lỗi nội bộ máy chủ. Vui lòng thử lại sau.' });
});

const server = app.listen(PORT, () => {
  console.log(`\n🚀 Mộc Gia Backend API đang chạy tại http://localhost:${PORT}`);
  console.log(`   - CORS Frontend: ${ALLOWED_ORIGINS.join(', ')}`);
  console.log(`   - Gmail SMTP:    ${isSmtpConfigured() ? 'Đã cấu hình (gửi mail thật)' : 'Chưa cấu hình (lưu Email Log nội bộ)'}`);
  console.log(`   - Google OAuth:  ${process.env.GOOGLE_CLIENT_ID ? 'Đã cấu hình Client ID' : 'Chế độ Gmail thử nghiệm'}`);
  console.log(`   - VNPAY:         ${isVnpayConfigured() ? 'VNPAY Sandbox thật' : 'Chế độ VNPAY Demo'}\n`);
});

server.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    console.error(
      `\n❌ Cổng ${PORT} đang bị tiến trình khác sử dụng (EADDRINUSE).` +
        `\n   Hãy tắt terminal npm run dev cũ hoặc chạy: docker compose down` +
        `\n   Hoặc PowerShell: Get-NetTCPConnection -LocalPort ${PORT} -State Listen | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }\n`,
    );
    process.exit(1);
  }
  console.error('[Backend Server Error]', err);
  process.exit(1);
});

function gracefulShutdown() {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
}

process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);

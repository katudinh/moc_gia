import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { authRouter } from './routes/auth.js';
import { productsRouter } from './routes/products.js';
import { ordersRouter } from './routes/orders.js';
import { contactsRouter } from './routes/contacts.js';
import { newsletterRouter } from './routes/newsletter.js';
import { adminRouter } from './routes/admin.js';
import { couponsRouter } from './routes/coupons.js';
import { isSmtpConfigured } from './services/mailer.js';

const app = express();
const PORT = Number(process.env.PORT || 4000);
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

app.use(
  cors({
    origin: [FRONTEND_URL, 'http://127.0.0.1:3000', 'http://localhost:3000'],
    credentials: true,
  }),
);
app.use(cookieParser());
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'mocgia-backend',
    smtpConfigured: isSmtpConfigured(),
    googleOAuthConfigured: Boolean(process.env.GOOGLE_CLIENT_ID?.trim()),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRouter);
app.use('/api/products', productsRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/contacts', contactsRouter);
app.use('/api/newsletter', newsletterRouter);
app.use('/api/coupons', couponsRouter);
app.use('/api/admin', adminRouter);

app.use((_req, res) => {
  res.status(404).json({ error: 'API endpoint không tồn tại.' });
});

app.listen(PORT, () => {
  console.log(`\n🚀 Mộc Gia Backend API đang chạy tại http://localhost:${PORT}`);
  console.log(`   - CORS Frontend: ${FRONTEND_URL}`);
  console.log(`   - Gmail SMTP:    ${isSmtpConfigured() ? 'Đã cấu hình (gửi mail thật)' : 'Chưa cấu hình (lưu Email Log nội bộ)'}`);
  console.log(`   - Google OAuth:  ${process.env.GOOGLE_CLIENT_ID ? 'Đã cấu hình Client ID' : 'Chế độ Gmail thử nghiệm'}\n`);
});

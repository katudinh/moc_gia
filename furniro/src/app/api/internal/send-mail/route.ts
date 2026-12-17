import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const expectedSecret = process.env.MAIL_RELAY_SECRET?.trim();
  const providedSecret = request.headers.get('x-mail-secret')?.trim();

  if (!expectedSecret || providedSecret !== expectedSecret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  if (!smtpUser || !smtpPass) {
    return NextResponse.json({ error: 'SMTP chưa được cấu hình trên Vercel.' }, { status: 500 });
  }

  let body: { to?: string; subject?: string; text?: string; html?: string };
  try {
    body = (await request.json()) as { to?: string; subject?: string; text?: string; html?: string };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const to = String(body.to ?? '').trim();
  const subject = String(body.subject ?? '').trim();
  const text = String(body.text ?? '');
  const html = String(body.html ?? '');

  if (!to || !subject) {
    return NextResponse.json({ error: 'Missing to or subject' }, { status: 400 });
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 465),
    secure: process.env.SMTP_SECURE !== 'false',
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 12000,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  try {
    const info = await transporter.sendMail({
      from: process.env.MAIL_FROM || `"Mộc Gia Nội Thất" <${smtpUser}>`,
      to,
      subject,
      text,
      html,
    });
    return NextResponse.json({ ok: true, messageId: info.messageId });
  } catch (err) {
    console.error('[Vercel Mail Relay Error]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'SMTP send failed' },
      { status: 502 },
    );
  }
}

import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { findUserById } from '../db.js';

export const USER_COOKIE_NAME = 'mocgia_user_token';
export const ADMIN_COOKIE_NAME = 'mocgia_admin_token';

export const getAdminEmail = () => (process.env.ADMIN_EMAIL || 'admin@mocgia.vn').trim();
export const getAdminPassword = () => process.env.ADMIN_PASSWORD || 'admin123';

const JWT_SECRET = process.env.JWT_SECRET || 'mocgia-jwt-super-secret-change-in-production-2026';

export type TokenPayload = {
  sub: string;
  email: string;
  role: 'customer' | 'admin';
  fullName?: string;
};

declare global {
  namespace Express {
    interface Request {
      authUser?: TokenPayload;
      adminUser?: TokenPayload;
    }
  }
}

export function signToken(payload: TokenPayload, expiresIn: jwt.SignOptions['expiresIn'] = '7d') {
  return jwt.sign(payload, JWT_SECRET, { expiresIn });
}

export function verifyToken(token?: string | null): TokenPayload | null {
  if (!token) return null;
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload;
  } catch {
    return null;
  }
}

function extractBearer(req: Request) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

export function getCookieOptions() {
  const secure =
    process.env.COOKIE_SECURE === 'true' ||
    (process.env.COOKIE_SECURE !== 'false' &&
      (process.env.RENDER === 'true' || process.env.NODE_ENV === 'production'));
  return {
    httpOnly: true,
    sameSite: (secure ? 'none' : 'lax') as 'none' | 'lax',
    secure,
    path: '/',
    maxAge: 1000 * 60 * 60 * 24 * 7,
  };
}

export function getClearCookieOptions() {
  const { httpOnly, sameSite, secure, path } = getCookieOptions();
  return { httpOnly, sameSite, secure, path };
}

export async function requireCustomer(req: Request, res: Response, next: NextFunction) {
  const token = (req.cookies?.[USER_COOKIE_NAME] as string | undefined) || extractBearer(req);
  const payload = verifyToken(token);
  if (!payload || payload.role !== 'customer') {
    res.status(401).json({ error: 'Vui lòng đăng nhập tài khoản khách hàng để tiếp tục.' });
    return;
  }
  const user = await findUserById(payload.sub);
  if (!user || !user.verified) {
    res.status(401).json({ error: 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.' });
    return;
  }
  if (user.disabled) {
    res.clearCookie(USER_COOKIE_NAME, getClearCookieOptions());
    res.status(403).json({ error: 'Tài khoản này đã bị tạm khóa. Vui lòng liên hệ bộ phận hỗ trợ.' });
    return;
  }
  req.authUser = { sub: user.id, email: user.email, role: user.role, fullName: user.fullName };
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const token = (req.cookies?.[ADMIN_COOKIE_NAME] as string | undefined) || extractBearer(req);
  const payload = verifyToken(token);
  if (!payload || payload.role !== 'admin') {
    res.status(401).json({ error: 'Vui lòng đăng nhập quản trị viên.' });
    return;
  }
  req.adminUser = payload;
  next();
}

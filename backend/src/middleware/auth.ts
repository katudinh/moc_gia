import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

export const USER_COOKIE_NAME = 'mocgia_user_token';
export const ADMIN_COOKIE_NAME = 'mocgia_admin_token';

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
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.COOKIE_SECURE === 'true',
    path: '/',
    maxAge: 1000 * 60 * 60 * 24 * 7,
  };
}

export function requireCustomer(req: Request, res: Response, next: NextFunction) {
  const token = (req.cookies?.[USER_COOKIE_NAME] as string | undefined) || extractBearer(req);
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Vui lòng đăng nhập tài khoản khách hàng để tiếp tục.' });
    return;
  }
  req.authUser = payload;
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

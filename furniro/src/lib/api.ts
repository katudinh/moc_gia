import { seedProducts } from './data';
import type { Product, ProductReview } from './types';

export const API_BASE = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000').replace(/\/+$/, '');
const SERVER_API_BASE = (process.env.INTERNAL_API_URL || API_BASE).replace(/\/+$/, '');

export function apiUrl(path: string) {
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

function serverApiUrl(path: string) {
  return `${SERVER_API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

const ADMIN_TOKEN_KEY = 'mocgia_admin_token';
const USER_TOKEN_KEY = 'mocgia_user_token';

export function getAdminToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAdminToken(token?: string | null) {
  if (typeof window === 'undefined' || !token) return;
  try {
    window.sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
  } catch {
    /* ignore storage restrictions */
  }
}

export function clearAdminToken() {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

export function getUserToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(USER_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setUserToken(token?: string | null) {
  if (typeof window === 'undefined' || !token) return;
  try {
    window.localStorage.setItem(USER_TOKEN_KEY, token);
  } catch {
    /* ignore storage restrictions */
  }
}

export function clearUserToken() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(USER_TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

/** Client-side fetch wrapper pointing at standalone Express Backend with credentials included. */
export function apiFetch(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const isAdminPath =
    path.startsWith('/api/admin') ||
    (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin'));
  if (!headers.has('Authorization')) {
    const token = isAdminPath ? getAdminToken() : getUserToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
  }
  return fetch(apiUrl(path), {
    credentials: 'include',
    ...init,
    headers,
  });
}

/** Server-side helper to fetch product catalog from backend (falls back gracefully to seedProducts). */
export async function fetchServerProducts(): Promise<Product[]> {
  try {
    const res = await fetch(serverApiUrl('/api/products'), { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as { products?: Product[] };
      if (Array.isArray(data.products)) return data.products;
    }
  } catch {
    /* Backend offline during build or cold start: fallback to seedProducts */
  }
  return seedProducts;
}

export async function fetchServerProduct(id: string): Promise<{ product: Product | null; reviews: ProductReview[] }> {
  try {
    const res = await fetch(serverApiUrl(`/api/products/${encodeURIComponent(id)}`), { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as { product?: Product; reviews?: ProductReview[] };
      return { product: data.product ?? null, reviews: data.reviews ?? [] };
    }
    if (res.status === 404) return { product: null, reviews: [] };
  } catch {
    /* fallback */
  }
  const fallback = seedProducts.find((p) => p.id === id) ?? null;
  return { product: fallback, reviews: [] };
}

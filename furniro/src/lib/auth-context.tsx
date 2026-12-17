'use client';

import * as React from 'react';
import { apiFetch, clearAdminToken, clearUserToken } from './api';
import type { PublicUser } from './types';

export type AuthConfig = {
  googleClientId: string;
  smtpConfigured: boolean;
};

export type AdminSession = {
  email: string;
};

type AuthContextValue = {
  user: PublicUser | null;
  adminUser: AdminSession | null;
  ready: boolean;
  config: AuthConfig;
  setUser: (user: PublicUser | null) => void;
  setAdminUser: (admin: AdminSession | null) => void;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  logoutAdmin: () => Promise<void>;
};

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<PublicUser | null>(null);
  const [adminUser, setAdminUser] = React.useState<AdminSession | null>(null);
  const [ready, setReady] = React.useState(false);
  const [config, setConfig] = React.useState<AuthConfig>({
    googleClientId: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '',
    smtpConfigured: false,
  });

  const refreshUser = React.useCallback(async () => {
    try {
      const [meRes, cfgRes, adminRes] = await Promise.all([
        apiFetch('/api/auth/me', { cache: 'no-store' }),
        apiFetch('/api/auth/config', { cache: 'no-store' }),
        apiFetch('/api/admin/auth', { cache: 'no-store' }),
      ]);
      if (meRes.ok) {
        const me = (await meRes.json()) as { authenticated?: boolean; user?: PublicUser | null };
        if (me.authenticated && me.user) {
          setUser(me.user);
        } else {
          clearUserToken();
          setUser(null);
        }
      }
      if (cfgRes.ok) {
        const cfg = (await cfgRes.json()) as AuthConfig;
        setConfig({
          googleClientId: cfg.googleClientId || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '',
          smtpConfigured: Boolean(cfg.smtpConfigured),
        });
      }
      if (adminRes.ok) {
        const adm = (await adminRes.json()) as { authenticated?: boolean; user?: AdminSession | null };
        if (adm.authenticated && adm.user) {
          setAdminUser(adm.user);
        } else {
          clearAdminToken();
          setAdminUser(null);
        }
      }
    } catch {
      /* backend unreachable */
    } finally {
      setReady(true);
    }
  }, []);

  React.useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const logout = React.useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      /* ignore */
    }
    clearUserToken();
    setUser(null);
  }, []);

  const logoutAdmin = React.useCallback(async () => {
    try {
      await apiFetch('/api/admin/auth', { method: 'DELETE' });
    } catch {
      /* ignore */
    }
    clearAdminToken();
    setAdminUser(null);
  }, []);

  const value = React.useMemo<AuthContextValue>(
    () => ({ user, adminUser, ready, config, setUser, setAdminUser, refreshUser, logout, logoutAdmin }),
    [user, adminUser, ready, config, refreshUser, logout, logoutAdmin],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

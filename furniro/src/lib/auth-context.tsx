'use client';

import * as React from 'react';
import { apiFetch } from './api';
import type { PublicUser } from './types';

export type AuthConfig = {
  googleClientId: string;
  smtpConfigured: boolean;
};

type AuthContextValue = {
  user: PublicUser | null;
  ready: boolean;
  config: AuthConfig;
  setUser: (user: PublicUser | null) => void;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<PublicUser | null>(null);
  const [ready, setReady] = React.useState(false);
  const [config, setConfig] = React.useState<AuthConfig>({
    googleClientId: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '',
    smtpConfigured: false,
  });

  const refreshUser = React.useCallback(async () => {
    try {
      const [meRes, cfgRes] = await Promise.all([
        apiFetch('/api/auth/me', { cache: 'no-store' }),
        apiFetch('/api/auth/config', { cache: 'no-store' }),
      ]);
      if (meRes.ok) {
        const me = (await meRes.json()) as { authenticated?: boolean; user?: PublicUser | null };
        setUser(me.authenticated && me.user ? me.user : null);
      }
      if (cfgRes.ok) {
        const cfg = (await cfgRes.json()) as AuthConfig;
        setConfig({
          googleClientId: cfg.googleClientId || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '',
          smtpConfigured: Boolean(cfg.smtpConfigured),
        });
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
    setUser(null);
  }, []);

  const value = React.useMemo<AuthContextValue>(
    () => ({ user, ready, config, setUser, refreshUser, logout }),
    [user, ready, config, refreshUser, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

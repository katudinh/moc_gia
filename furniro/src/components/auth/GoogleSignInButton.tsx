'use client';

import * as React from 'react';
import { toast } from '@hummingbirdui/react';
import { X } from 'lucide-react';
import { API_BASE, apiFetch, clearAdminToken, setUserToken } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import type { PublicUser } from '@/lib/types';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (cfg: {
            client_id: string;
            ux_mode?: 'popup' | 'redirect';
            callback: (res: { credential: string }) => void;
          }) => void;
          renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
        };
      };
    };
  }
}

function GmailLogo() {
  return (
    <svg className="size-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3.02h3.88c2.27-2.09 3.54-5.17 3.54-8.89Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.02c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.12A11.99 11.99 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.27A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.27V6.61H1.29A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.29 5.39l3.99-3.12Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A11.99 11.99 0 0 0 1.29 6.61l3.99 3.12c.95-2.85 3.6-4.98 6.72-4.98Z"
      />
    </svg>
  );
}

export function GoogleSignInButton({
  onSuccess,
  onRequireVerification,
}: {
  onSuccess: (user: PublicUser) => void;
  onRequireVerification?: (info: { email: string; message?: string; devOtp?: string }) => void;
}) {
  const { config, setUser, setAdminUser } = useAuth();
  const buttonRef = React.useRef<HTMLDivElement>(null);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [gmail, setGmail] = React.useState('khachhang.mocgia@gmail.com');
  const [fullName, setFullName] = React.useState('Nguyễn Minh Khang');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Real Google Identity Services when GOOGLE_CLIENT_ID is configured
  React.useEffect(() => {
    if (!config.googleClientId) return;

    const initGsi = () => {
      if (!window.google?.accounts?.id || !buttonRef.current) return;
      buttonRef.current.innerHTML = '';
      window.google.accounts.id.initialize({
        client_id: config.googleClientId,
        ux_mode: 'popup',
        callback: async ({ credential }) => {
          setError(null);
          setLoading(true);
          try {
            const res = await apiFetch('/api/auth/google', {
              method: 'POST',
              body: JSON.stringify({ credential }),
            });
            const json = (await res.json()) as {
              user?: PublicUser;
              token?: string;
              requiresVerification?: boolean;
              email?: string;
              message?: string;
              devOtp?: string;
              error?: string;
            };
            if (json.requiresVerification && json.email && onRequireVerification) {
              toast.success('Đã gửi mã xác nhận OTP về Gmail của bạn!');
              onRequireVerification({ email: json.email, message: json.message, devOtp: json.devOtp });
              return;
            }
            if (!res.ok || !json.user) {
              const msg = json.error || 'Đăng nhập bằng Gmail thất bại.';
              setError(msg);
              toast.error(msg);
              return;
            }
            clearAdminToken();
            setAdminUser(null);
            setUserToken(json.token);
            setUser(json.user);
            toast.success(`Chào mừng ${json.user.fullName}!`);
            onSuccess(json.user);
          } catch {
            const msg = `Không thể kết nối máy chủ xác thực Google (${API_BASE}).`;
            setError(msg);
            toast.error(msg);
          } finally {
            setLoading(false);
          }
        },
      });
      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: 'outline',
        size: 'large',
        width: 360,
        text: 'continue_with',
        locale: 'vi',
      });
    };

    if (window.google?.accounts?.id) {
      initGsi();
      return;
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]',
    );
    if (existingScript) {
      existingScript.addEventListener('load', initGsi);
      return () => existingScript.removeEventListener('load', initGsi);
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGsi;
    script.onerror = () => setError('Không thể tải Google Sign-In. Nếu bạn dùng Brave, hãy tắt Shields cho trang này.');
    document.head.appendChild(script);
  }, [config.googleClientId, onSuccess, onRequireVerification, setUser, setAdminUser]);

  async function handleDemoGmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/google', {
        method: 'POST',
        body: JSON.stringify({ demoGmail: { email: gmail, fullName } }),
      });
      const json = (await res.json()) as {
        user?: PublicUser;
        token?: string;
        requiresVerification?: boolean;
        email?: string;
        message?: string;
        devOtp?: string;
        error?: string;
      };
      if (json.requiresVerification && json.email && onRequireVerification) {
        setModalOpen(false);
        toast.success('Đã gửi mã xác nhận OTP về Gmail của bạn!');
        onRequireVerification({ email: json.email, message: json.message, devOtp: json.devOtp });
        return;
      }
      if (!res.ok || !json.user) {
        setError(json.error || 'Không thể đăng nhập bằng Gmail.');
        return;
      }
      clearAdminToken();
      setAdminUser(null);
      setUserToken(json.token);
      setUser(json.user);
      setModalOpen(false);
      toast.success(`Đăng nhập bằng Gmail (${json.user.email}) thành công!`);
      onSuccess(json.user);
    } catch {
      setError(`Không thể kết nối Backend API (${API_BASE}).`);
    } finally {
      setLoading(false);
    }
  }

  if (config.googleClientId) {
    return (
      <div className="flex flex-col items-center">
        <div ref={buttonRef} className="flex min-h-11 justify-center" />
        {loading && <p className="mt-2 mb-0 text-xs text-subtle">Đang xác thực tài khoản Google...</p>}
        {error && <p className="mt-2 mb-0 text-center text-xs text-danger">{error}</p>}
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        className="flex h-12 w-full cursor-pointer items-center justify-center gap-3 rounded-[0.625rem] border border-[#d9d9d9] bg-white px-4 text-sm font-semibold text-black transition-colors hover:border-primary hover:bg-sand"
      >
        <GmailLogo />
        Tiếp tục với Gmail (Google)
      </button>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gmail-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl sm:p-7">
            <div className="flex items-center justify-between border-b border-subtle pb-4">
              <div className="flex items-center gap-2.5">
                <GmailLogo />
                <h3 id="gmail-modal-title" className="mb-0 text-lg font-bold text-black">
                  Đăng nhập bằng Gmail
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="grid size-8 cursor-pointer place-items-center rounded-lg text-subtle hover:bg-muted hover:text-black"
                aria-label="Đóng"
              >
                <X className="size-5" />
              </button>
            </div>

            <p className="mt-4 mb-0 rounded-lg bg-highlight px-3.5 py-2.5 text-xs leading-relaxed text-subtle">
              Đang chạy chế độ Gmail thử nghiệm (vì chưa điền <code className="font-mono text-black">GOOGLE_CLIENT_ID</code> trong{' '}
              <code className="font-mono text-black">backend/.env</code>). Bạn có thể nhập địa chỉ Gmail bất kỳ để trải nghiệm đầy đủ.
            </p>

            <form onSubmit={handleDemoGmailSubmit} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-black">Địa chỉ Gmail *</label>
                <input
                  type="email"
                  required
                  value={gmail}
                  onChange={(e) => setGmail(e.target.value)}
                  placeholder="tenban@gmail.com"
                  className="h-11 w-full rounded-lg border border-[#d9d9d9] px-3.5 text-sm text-black focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-black">Tên hiển thị *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nguyễn Văn A"
                  className="h-11 w-full rounded-lg border border-[#d9d9d9] px-3.5 text-sm text-black focus:border-primary focus:outline-none"
                />
              </div>

              {error && <p className="mb-0 rounded-lg bg-danger-lighter px-3 py-2 text-xs text-danger">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="btn h-11 w-full rounded-lg font-semibold btn-primary disabled:opacity-50"
              >
                {loading ? 'Đang đăng nhập...' : 'Xác nhận đăng nhập bằng Gmail'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

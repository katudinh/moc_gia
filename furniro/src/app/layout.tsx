import type { Metadata, Viewport } from 'next';
import { Be_Vietnam_Pro, Montserrat } from 'next/font/google';
import { Toaster } from '@hummingbirdui/react';
import { SiteShell } from '@/components/layout/SiteShell';
import { AuthProvider } from '@/lib/auth-context';
import { StoreProvider } from '@/lib/cart';
import { site } from '@/lib/data';
import './globals.css';

const beVietnam = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-be-vietnam',
  display: 'swap',
});

const montserrat = Montserrat({
  subsets: ['latin', 'vietnamese'],
  weight: '700',
  variable: '--font-montserrat',
  display: 'swap',
});

export const metadata: Metadata = {
  title: { default: site.title, template: `%s – ${site.name}` },
  description: site.description,
};

export const viewport: Viewport = { themeColor: '#ffffff' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" className={`${beVietnam.variable} ${montserrat.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body className="font-sans" suppressHydrationWarning>
        <AuthProvider>
          <StoreProvider>
            <SiteShell>{children}</SiteShell>
            <Toaster position="bottom-right" />
          </StoreProvider>
        </AuthProvider>
      </body>
    </html>
  );
}

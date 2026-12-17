import type { NextConfig } from 'next';

/**
 * Full-stack Next.js configuration (API routes, dynamic pages, and Admin dashboard).
 */
const nextConfig: NextConfig = {
  output: 'standalone',
  env: { NEXT_PUBLIC_BASE_PATH: '' },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;

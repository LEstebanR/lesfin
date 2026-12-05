import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Inlined into the browser bundle so PostHog only reports from production,
  // without depending on Vercel's "expose system environment variables" setting.
  env: {
    NEXT_PUBLIC_VERCEL_ENV: process.env.VERCEL_ENV || '',
  },
  experimental: {
    optimizePackageImports: ['recharts', 'radix-ui'],
  },
}

export default nextConfig

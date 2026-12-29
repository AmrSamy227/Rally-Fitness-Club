import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  transpilePackages: ['@rally/shared'],
  images: {
    formats: ['image/avif', 'image/webp'],
    unoptimized: false,
  },
}

export default nextConfig

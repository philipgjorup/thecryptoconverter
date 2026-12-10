import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // The apex redirects to the www host with a trailing slash. Keep that URL.
  trailingSlash: true,
}

export default nextConfig

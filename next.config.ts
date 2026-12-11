import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // The apex redirects to the www host with a trailing slash. Keep that URL.
  trailingSlash: true,
  // Next's own slash redirect is a 308 and runs before the proxy, so /BTC-to-USD
  // would bounce to itself before the 301 to /btc-to-usd/. The proxy sends both.
  skipTrailingSlashRedirect: true,
  experimental: {
    // One pair page at a time, so the build shares one rates response instead of
    // asking CoinGecko once per page.
    staticGenerationMaxConcurrency: 1,
  },
}

export default nextConfig

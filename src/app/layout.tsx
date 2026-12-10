/* eslint-disable @next/next/no-sync-scripts -- theme.js must block so document.write sets the phone bar during parse */
import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { headers } from 'next/headers'
import { META_DESCRIPTION, PAGE_TITLE, SITE_ORIGIN } from '../seo'
import { VisitSlot } from '../visit-slot'
import '../styles.css'

// A nonce is unique per request, so the document cannot be a static file.
export const dynamic = 'force-dynamic'

const display = localFont({
  src: '../../node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-800-italic.woff2',
  weight: '800',
  style: 'italic',
  variable: '--font-display',
  display: 'swap',
})

const mono = localFont({
  src: [
    {
      path: '../../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2',
      weight: '500',
      style: 'normal',
    },
  ],
  variable: '--font-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: {
    default: PAGE_TITLE,
    template: '%s — Crypto Converter',
  },
  description: META_DESCRIPTION,
  applicationName: 'Crypto Converter',
  referrer: 'no-referrer',
  robots: { index: true, follow: true },
  openGraph: {
    title: PAGE_TITLE,
    description: META_DESCRIPTION,
    type: 'website',
    siteName: 'Crypto Converter',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: PAGE_TITLE,
    description: META_DESCRIPTION,
  },
  icons: {
    icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }],
    apple: [{ url: '/apple-touch-icon.png' }],
  },
  manifest: '/manifest.webmanifest?v=3',
  appleWebApp: {
    capable: true,
    title: 'Crypto Converter',
    statusBarStyle: 'black-translucent',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get('x-nonce') ?? undefined
  return (
    <html lang="en" className={`${display.variable} ${mono.variable}`} suppressHydrationWarning>
      <link rel="preload" as="image" href="/marks/rider.webp" fetchPriority="high" />
      <script src="/theme.js" nonce={nonce} />
      <style
        nonce={nonce}
        dangerouslySetInnerHTML={{
          __html:
            'html,body{background:#e8e6d8}html[data-theme="night"],html[data-theme="night"] body{background:#090a07}',
        }}
      />
      <body>
        {children}
        <VisitSlot />
      </body>
    </html>
  )
}

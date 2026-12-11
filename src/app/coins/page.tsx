import type { Metadata } from 'next'
import { HubView } from '../../hub-view'
import { SITE_ORIGIN } from '../../seo'

const title = 'Coins'
const description =
  'Every coin on Crypto Converter, with a page for each currency and the reverse page. Bitcoin, Monero, Zano, Bittensor and the rest. No account.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${SITE_ORIGIN}/coins/` },
  openGraph: {
    title: `${title} — Crypto Converter`,
    description,
    url: `${SITE_ORIGIN}/coins/`,
    type: 'website',
    siteName: 'Crypto Converter',
    locale: 'en_US',
  },
  twitter: { card: 'summary_large_image', title: `${title} — Crypto Converter`, description },
}

export default function CoinsPage() {
  return <HubView kind="coin" />
}

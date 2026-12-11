import type { Metadata } from 'next'
import { HubView } from '../../hub-view'
import { SITE_ORIGIN } from '../../seo'

const title = 'Currencies'
const description =
  'Every currency on Crypto Converter, with a page for each coin and the reverse page. Dollars, euro, colón, real, naira, rand, and the rest. No account.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${SITE_ORIGIN}/currencies/` },
  openGraph: {
    title: `${title} — Crypto Converter`,
    description,
    url: `${SITE_ORIGIN}/currencies/`,
    type: 'website',
    siteName: 'Crypto Converter',
    locale: 'en_US',
  },
  twitter: { card: 'summary_large_image', title: `${title} — Crypto Converter`, description },
}

export default function CurrenciesPage() {
  return <HubView kind="fiat" />
}

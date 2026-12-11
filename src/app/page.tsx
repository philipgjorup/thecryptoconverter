import type { Metadata } from 'next'
import { App } from '../App'
import { loadPublishedRates } from '../published'
import { META_DESCRIPTION, PAGE_TITLE, SITE_ORIGIN, pageJsonLd } from '../seo'

// The first paint follows the live sheet. Pair pages are cached on their own route.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  alternates: { canonical: `${SITE_ORIGIN}/` },
  openGraph: {
    title: PAGE_TITLE,
    description: META_DESCRIPTION,
    url: `${SITE_ORIGIN}/`,
    type: 'website',
    siteName: 'Crypto Converter',
    locale: 'en_US',
  },
}

export default async function Page() {
  const rates = await loadPublishedRates()
  const json = JSON.stringify(pageJsonLd()).replace(/</g, '\\u003c')
  return (
    <>
      <link rel="preload" as="image" href="/marks/rider.webp" fetchPriority="high" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
      <App initialRates={rates} />
    </>
  )
}

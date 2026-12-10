import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { App } from '../App'
import { loadPublishedRates } from '../published'
import { META_DESCRIPTION, PAGE_TITLE, SITE_ORIGIN, pageJsonLd } from '../seo'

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
  const nonce = (await headers()).get('x-nonce') ?? undefined
  const rates = await loadPublishedRates()
  const json = JSON.stringify(pageJsonLd()).replace(/</g, '\\u003c')
  return (
    <>
      <script type="application/ld+json" nonce={nonce} dangerouslySetInnerHTML={{ __html: json }} />
      <App initialRates={rates} />
    </>
  )
}

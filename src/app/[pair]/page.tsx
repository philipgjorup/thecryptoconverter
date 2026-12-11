import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import { App } from '../../App'
import { pairJsonLd, pairModel, viewRate } from '../../pair-copy'
import { PairExtra, PairLead } from '../../pair-view'
import { parsePairSlug, staticPairParams } from '../../pairs'
import { loadPairRates } from '../../published'
import { SITE_ORIGIN } from '../../seo'

export const revalidate = 600
export const dynamicParams = true

export function generateStaticParams() {
  return staticPairParams()
}

async function loadOptionalRates() {
  try {
    return await loadPairRates()
  } catch {
    return null
  }
}

async function loadModel(raw: string) {
  const pair = parsePairSlug(raw)
  if (!pair) return null
  const rates = await loadOptionalRates()
  return { pair, rates, model: pairModel(pair, viewRate(pair.from, pair.to, rates)) }
}

export async function generateMetadata({ params }: { params: Promise<{ pair: string }> }): Promise<Metadata> {
  const { pair: raw } = await params
  const loaded = await loadModel(raw)
  if (!loaded) return { title: { absolute: 'Page not found — Crypto Converter' }, robots: { index: false, follow: false } }
  if (raw !== loaded.pair.slug) permanentRedirect(loaded.pair.href)
  const { model } = loaded
  const canonical = `${SITE_ORIGIN}${model.href}`
  return {
    title: { absolute: model.title },
    description: model.description,
    alternates: { canonical },
    robots: { index: true, follow: true },
    openGraph: {
      title: model.title,
      description: model.description,
      url: canonical,
      type: 'website',
      siteName: 'Crypto Converter',
      locale: 'en_US',
    },
    twitter: {
      card: 'summary_large_image',
      title: model.title,
      description: model.description,
    },
  }
}

export default async function PairPage({ params }: { params: Promise<{ pair: string }> }) {
  const { pair: raw } = await params
  const loaded = await loadModel(raw)
  if (!loaded) notFound()
  if (raw !== loaded.pair.slug) permanentRedirect(loaded.pair.href)
  const { rates, model } = loaded
  const json = JSON.stringify(pairJsonLd(model)).replace(/</g, '\\u003c')
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
      <App
        initialRates={rates}
        seed={{ from: model.from.id, into: model.to.id }}
        lead={<PairLead model={model} />}
        extra={<PairExtra model={model} />}
      />
    </>
  )
}

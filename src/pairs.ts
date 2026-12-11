import { COINS, FIATS } from './market'
import { SITE_ORIGIN } from './seo'

/**
 * Pair pages are every coin crossed with every currency, both ways.
 * Add a coin or a currency in `src/market.ts`, then a note in `src/pair-copy.ts`.
 * That asset line is what adds the pages. This file is the list.
 *
 * Pages built at deploy are the cross of `STATIC_COIN_IDS` and `STATIC_FIAT_IDS`.
 * Every other listed pair is rendered on the first request and cached.
 * `revalidate` on the route is 600 seconds. Next requires that number as a literal.
 */
export const PAIR_COIN_IDS = COINS.map((coin) => coin.id)
export const PAIR_FIAT_IDS = FIATS.map((fiat) => fiat.id)

const COIN_SET = new Set(PAIR_COIN_IDS)
const FIAT_SET = new Set(PAIR_FIAT_IDS)

/** Pre-rendered at deploy. Includes the pairs people ask for by name. */
export const STATIC_COIN_IDS = ['btc', 'eth', 'sol', 'xmr', 'zano', 'tao', 'doge', 'ltc'] as const
export const STATIC_FIAT_IDS = ['usd', 'eur', 'gbp', 'crc', 'jpy'] as const

const STATIC_COINS = new Set<string>(STATIC_COIN_IDS)
const STATIC_FIATS = new Set<string>(STATIC_FIAT_IDS)

export const SITEMAP_PAGE_SIZE = 200

export type ListedPair = {
  from: string
  to: string
  slug: string
  href: string
}

export function isListedPair(from: string, to: string): boolean {
  const fromCoin = COIN_SET.has(from)
  const toCoin = COIN_SET.has(to)
  const fromFiat = FIAT_SET.has(from)
  const toFiat = FIAT_SET.has(to)
  return (fromCoin && toFiat) || (fromFiat && toCoin)
}

function listed(from: string, to: string): ListedPair {
  const slug = `${from}-to-${to}`
  return { from, to, slug, href: `/${slug}/` }
}

/** Both directions. Order is coin, then currency, coin-to-currency first. */
export function allPairs(): ListedPair[] {
  const pairs: ListedPair[] = []
  for (const coin of PAIR_COIN_IDS) {
    for (const fiat of PAIR_FIAT_IDS) {
      pairs.push(listed(coin, fiat))
      pairs.push(listed(fiat, coin))
    }
  }
  return pairs
}

export function staticPairParams(): { pair: string }[] {
  return allPairs()
    .filter((pair) => {
      const coin = COIN_SET.has(pair.from) ? pair.from : pair.to
      const fiat = FIAT_SET.has(pair.from) ? pair.from : pair.to
      return STATIC_COINS.has(coin) && STATIC_FIATS.has(fiat)
    })
    .map((pair) => ({ pair: pair.slug }))
}

export function parsePairSlug(raw: string): ListedPair | null {
  const slug = raw.toLowerCase()
  const match = /^([a-z0-9]+)-to-([a-z0-9]+)$/.exec(slug)
  if (!match || !isListedPair(match[1], match[2])) return null
  return listed(match[1], match[2])
}

function destination(fromRaw: string, toRaw: string): string | null {
  const from = fromRaw.toLowerCase()
  const to = toRaw.toLowerCase()
  if (!isListedPair(from, to)) return null
  return listed(from, to).href
}

/**
 * Odd spellings of a real pair, sent to the slash URL with a 301.
 * `/btc-to-usd/` is already canonical and returns null.
 * An unknown pair returns null so the route can answer 404.
 */
export function pairRedirectPath(pathname: string): string | null {
  const bare = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname
  const slash = bare.match(/^\/([A-Za-z0-9]+)\/([A-Za-z0-9]+)$/)
  if (slash) return destination(slash[1], slash[2])
  const withTo = bare.match(/^\/([A-Za-z0-9]+)-to-([A-Za-z0-9]+)$/)
  if (withTo) {
    const dest = destination(withTo[1], withTo[2])
    if (!dest || pathname === dest) return null
    return dest
  }
  const dashed = bare.match(/^\/([A-Za-z0-9]+)-([A-Za-z0-9]+)$/)
  if (dashed) return destination(dashed[1], dashed[2])
  return null
}

export function sitemapPaths(): string[] {
  return ['/', '/coins/', '/currencies/', ...allPairs().map((pair) => pair.href)]
}

export function sitemapChunkCount(): number {
  return Math.ceil(sitemapPaths().length / SITEMAP_PAGE_SIZE)
}

/** A path that is trying to name a pair, whether or not that pair exists. */
export function isPairSpelling(pathname: string): boolean {
  const bare = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname
  return (
    /^\/[A-Za-z0-9]+\/[A-Za-z0-9]+$/.test(bare) ||
    /^\/[A-Za-z0-9]+-to-[A-Za-z0-9]+$/.test(bare) ||
    /^\/[A-Za-z0-9]+-[A-Za-z0-9]+$/.test(bare)
  )
}

/**
 * Ordinary pages gain a trailing slash. A pair spelling is either sent to the
 * clean URL by `pairRedirectPath`, or left alone so the route can answer 404.
 * `/api/` keeps the path the client already calls.
 */
export function slashRedirectPath(pathname: string): string | null {
  if (pathname === '/' || pathname.endsWith('/') || pathname.startsWith('/api/')) return null
  if (isPairSpelling(pathname)) return null
  return `${pathname}/`
}

/** Index at `/sitemap.xml`. Each child is `/sitemap/0.xml` and so on. */
export function sitemapIndex(): string {
  const entries = Array.from(
    { length: sitemapChunkCount() },
    (_, id) => `  <sitemap><loc>${SITE_ORIGIN}/sitemap/${id}.xml</loc></sitemap>`,
  )
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</sitemapindex>',
    '',
  ].join('\n')
}

export function sitemapChunk(id: number): { url: string; changeFrequency: 'hourly' | 'weekly'; priority: number }[] {
  const paths = sitemapPaths().slice(id * SITEMAP_PAGE_SIZE, (id + 1) * SITEMAP_PAGE_SIZE)
  return paths.map((path) => {
    const hub = path === '/coins/' || path === '/currencies/'
    return {
      url: `${SITE_ORIGIN}${path}`,
      changeFrequency: hub ? 'weekly' : 'hourly',
      priority: path === '/' ? 1 : hub ? 0.6 : 0.7,
    }
  })
}

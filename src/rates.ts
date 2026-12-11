import { unstable_cache } from 'next/cache'
import { loadSheet, memoryStore, RatesUnavailable } from './rates-core'

async function readSheet() {
  return loadSheet({
    store: memoryStore,
    env: {
      COINGECKO_API_KEY: process.env.COINGECKO_API_KEY,
      COINGECKO_API_TIER: process.env.COINGECKO_API_TIER,
    },
  })
}

const cachedSheet = unstable_cache(readSheet, ['rate-sheet'], { revalidate: 60 })

/**
 * Pair pages. The 60 second sheet would pull those pages under the five-minute
 * cache the route asks for, because Next uses the shortest revalidate on the page.
 */
const cachedPairSheet = unstable_cache(readSheet, ['rate-sheet-page'], { revalidate: 600 })

/** The sheet for this site. A visitor's amount is never part of the request. */
export async function loadPublishedRates() {
  return cachedSheet()
}

/** Same sheet, held long enough that a pair page can stay cached for ten minutes. */
export async function loadPairRates() {
  return cachedPairSheet()
}

export { RatesUnavailable }

import { unstable_cache } from 'next/cache'
import { loadSheet, memoryStore, RatesUnavailable } from './rates-core'

const cachedSheet = unstable_cache(
  async () =>
    loadSheet({
      store: memoryStore,
      env: {
        COINGECKO_API_KEY: process.env.COINGECKO_API_KEY,
        COINGECKO_API_TIER: process.env.COINGECKO_API_TIER,
      },
    }),
  ['rate-sheet'],
  { revalidate: 60 },
)

/** The sheet for this site. A visitor's amount is never part of the request. */
export async function loadPublishedRates() {
  return cachedSheet()
}

export { RatesUnavailable }

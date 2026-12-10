import { unstable_cache } from 'next/cache'
import { fetchRates, type Rates } from './market'

const cachedRates = unstable_cache(
  async (): Promise<Rates> => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 8_000)
    try {
      return await fetchRates(controller.signal)
    } finally {
      clearTimeout(timer)
    }
  },
  ['published-rates'],
  { revalidate: 60 },
)

/** Public prices for the first paint. A visitor's amount is never part of this request. */
export async function loadPublishedRates(): Promise<Rates | null> {
  try {
    return await cachedRates()
  } catch {
    return null
  }
}

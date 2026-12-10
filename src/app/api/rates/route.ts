import { loadPublishedRates, RatesUnavailable } from '../../../rates'

// Filled on request. A build does not freeze a price, or an error, into the file.
export const dynamic = 'force-dynamic'

const CACHED = 'public, s-maxage=60, stale-while-revalidate=60'

/** Same-origin cache for the converter. Not a public price API. See docs/RATES.md. */
export async function GET() {
  try {
    const sheet = await loadPublishedRates()
    return Response.json(sheet, { headers: { 'cache-control': CACHED } })
  } catch (error) {
    const message = error instanceof RatesUnavailable ? error.message : 'Prices didn’t load'
    return Response.json({ error: message }, { status: 503, headers: { 'cache-control': 'no-store' } })
  }
}

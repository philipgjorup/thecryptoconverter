import { COINS, FIATS, convert, sanitizeRates, type Rates } from './market'

/** One price in the shared sheet. `stale` is true for anything that is not a live answer. */
export type RatePoint = {
  base: string
  quote: string
  price: number
  asOf: string
  source: Rates['source']
  stale: boolean
}

export type Sheet = Rates & { asOf: string; stale: boolean }

export class RatesUnavailable extends Error {
  constructor(message = 'Prices are older than a day, so they are not shown.') {
    super(message)
    this.name = 'RatesUnavailable'
  }
}

export type RateStore = {
  read(): Sheet | null
  write(sheet: Sheet): void
}

const memory: { sheet: Sheet | null } = { sheet: null }

/** Last good sheet on this server instance. A cold instance falls through to the daily backup. */
export const memoryStore: RateStore = {
  read: () => memory.sheet,
  write: (sheet) => {
    memory.sheet = sheet
  },
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>

export type RateDeps = {
  fetch?: FetchLike
  now?: () => number
  wait?: (ms: number) => Promise<void>
  random?: () => number
  store?: RateStore
  timeoutMs?: number
  env?: { COINGECKO_API_KEY?: string; COINGECKO_API_TIER?: string }
}

const DAY_MS = 24 * 60 * 60 * 1000
const DAILY_USD = 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json'

/** CoinLore slugs. CoinGecko’s ids differ for BNB and Toncoin. */
const COINLORE_SLUG: Record<string, string> = {
  btc: 'bitcoin',
  eth: 'ethereum',
  usdt: 'tether',
  bnb: 'binance-coin',
  usdc: 'usd-coin',
  sol: 'solana',
  trx: 'tron',
  zec: 'zcash',
  xmr: 'monero',
  doge: 'dogecoin',
  bch: 'bitcoin-cash',
  ltc: 'litecoin',
  ton: 'toncoin',
  tao: 'bittensor',
  dash: 'dash',
  zano: 'zano',
}

const FIAT_IDS = FIATS.map((fiat) => fiat.id)
const GECKO_IDS = COINS.flatMap((coin) => (coin.gecko ? [coin.gecko] : []))

class UpstreamError extends Error {
  constructor(readonly kind: number | 'timeout' | 'bad') {
    super(String(kind))
    this.name = 'UpstreamError'
  }
}

function retryable(error: unknown) {
  if (error instanceof UpstreamError) return error.kind === 429 || error.kind === 'timeout'
  if (error instanceof TypeError) return true
  return error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError')
}

async function requestJson(url: string, headers: Record<string, string>, deps: RateDeps, attempts: number) {
  const fetchImpl = deps.fetch ?? fetch
  const timeoutMs = deps.timeoutMs ?? 3_000
  const wait = deps.wait ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)))
  const random = deps.random ?? Math.random
  let last: unknown
  for (let attempt = 0; attempt < attempts; attempt++) {
    if (attempt > 0) await wait(100 + Math.floor(random() * 301))
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    try {
      const res = await fetchImpl(url, {
        signal: controller.signal,
        headers: { accept: 'application/json', ...headers },
        cache: 'no-store',
        redirect: 'follow',
      })
      if (res.status === 429) throw new UpstreamError(429)
      if (!res.ok) throw new UpstreamError(res.status)
      const type = res.headers.get('content-type') ?? ''
      if (!type.toLowerCase().includes('json')) throw new UpstreamError('bad')
      return await res.json()
    } catch (error) {
      if (error instanceof SyntaxError) throw new UpstreamError('bad')
      if (!retryable(error) || attempt === attempts - 1) throw error
      last = error
    } finally {
      clearTimeout(timer)
    }
  }
  throw last instanceof Error ? last : new UpstreamError('timeout')
}

function publish(sheet: { fetchedAt: number; source: Rates['source']; stale: boolean; coins: Rates['coins'] }, now: number): Sheet {
  const asOf = new Date(sheet.fetchedAt).toISOString()
  const clean = sanitizeRates({ ...sheet, asOf })
  if (!clean || now - clean.fetchedAt > DAY_MS) throw new UpstreamError('bad')
  return { ...clean, asOf, stale: sheet.stale }
}

function withSats(coins: Rates['coins']): Rates['coins'] {
  const btc = coins.btc
  if (!btc) return coins
  const sats: NonNullable<Rates['coins'][string]> = {}
  for (const id of FIAT_IDS) {
    const price = btc[id as keyof typeof btc]
    if (price != null) sats[id as keyof typeof sats] = price / 100_000_000
  }
  return { ...coins, sats }
}

function positive(value: unknown): number | null {
  const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN
  return Number.isFinite(n) && n > 0 && n <= 1e12 ? n : null
}

function fromCoinGecko(table: unknown, copPerUsd: number | null, now: number): Sheet {
  if (!table || typeof table !== 'object') throw new UpstreamError('bad')
  const rows = table as Record<string, Record<string, unknown>>
  const coins: Rates['coins'] = {}
  for (const coin of COINS) {
    if (!coin.gecko) continue
    const row = rows[coin.gecko]
    if (!row) continue
    const quote: NonNullable<Rates['coins'][string]> = {}
    for (const fiat of FIAT_IDS) {
      if (fiat === 'cop') continue
      const price = positive(row[fiat])
      if (price != null) quote[fiat as keyof typeof quote] = price
    }
    if (copPerUsd != null && quote.usd != null) {
      const peso = positive(quote.usd * copPerUsd)
      if (peso != null) quote.cop = peso
    }
    if (quote.usd != null) coins[coin.id] = quote
  }
  return publish({ fetchedAt: now, source: 'CoinGecko', stale: false, coins: withSats(coins) }, now)
}

function pesoPerUsd(data: unknown): number | null {
  if (!data || typeof data !== 'object') return null
  const usd = (data as { usd?: Record<string, unknown> }).usd
  return positive(usd?.cop)
}

async function liveCoinGecko(deps: RateDeps, now: number): Promise<Sheet> {
  const tier = deps.env?.COINGECKO_API_TIER
  const key = deps.env?.COINGECKO_API_KEY
  const host = tier === 'pro' ? 'https://pro-api.coingecko.com' : 'https://api.coingecko.com'
  const vs = FIAT_IDS.filter((id) => id !== 'cop').join(',')
  const url = `${host}/api/v3/simple/price?ids=${GECKO_IDS.join(',')}&vs_currencies=${vs}`
  const headers: Record<string, string> = {}
  if (key && tier === 'pro') headers['x-cg-pro-api-key'] = key
  else if (key) headers['x-cg-demo-api-key'] = key
  const [table, fx] = await Promise.all([
    requestJson(url, headers, deps, 2),
    requestJson(DAILY_USD, {}, deps, 1).catch(() => null),
  ])
  return fromCoinGecko(table, pesoPerUsd(fx), now)
}

function fromCoinLore(prices: unknown, currencies: unknown, now: number): Sheet {
  if (!prices || typeof prices !== 'object') throw new UpstreamError('bad')
  const body = prices as { data?: Record<string, { prices?: Record<string, unknown> }>; meta?: { synced_at?: string } }
  const perUsd: Record<string, number> = { usd: 1 }
  const list = currencies && typeof currencies === 'object' ? (currencies as { data?: unknown }).data : null
  if (!Array.isArray(list)) throw new UpstreamError('bad')
  for (const row of list) {
    if (!row || typeof row !== 'object') continue
    const code = String((row as { code?: unknown }).code ?? '').toLowerCase()
    const rate = positive((row as { rate_per_usd?: unknown }).rate_per_usd)
    if (FIAT_IDS.includes(code) && rate != null) perUsd[code] = rate
  }
  const coins: Rates['coins'] = {}
  for (const coin of COINS) {
    const slug = COINLORE_SLUG[coin.id]
    if (!slug) continue
    const usd = positive(body.data?.[slug]?.prices?.USD)
    if (usd == null) continue
    const quote: NonNullable<Rates['coins'][string]> = {}
    for (const fiat of FIAT_IDS) {
      const rate = perUsd[fiat]
      if (rate != null) quote[fiat as keyof typeof quote] = positive(usd * rate) ?? undefined
    }
    if (quote.usd != null) coins[coin.id] = quote
  }
  const synced = Date.parse(body.meta?.synced_at ?? '')
  const fetchedAt = Number.isFinite(synced) && synced <= now + 120_000 ? synced : now
  const stale = now - fetchedAt > 120_000
  return publish({ fetchedAt, source: 'CoinLore', stale, coins: withSats(coins) }, now)
}

async function liveCoinLore(deps: RateDeps, now: number): Promise<Sheet> {
  const slugs = COINS.flatMap((coin) => (COINLORE_SLUG[coin.id] ? [COINLORE_SLUG[coin.id]] : []))
  const priceUrl = `https://api.coinlore.net/api/v2/price/?ids=${slugs.join(',')}&vs=usd`
  const [prices, currencies] = await Promise.all([
    requestJson(priceUrl, {}, deps, 2),
    requestJson('https://api.coinlore.net/api/v2/currencies/', {}, deps, 2),
  ])
  return fromCoinLore(prices, currencies, now)
}

function fromBackup(data: unknown, now: number): Sheet {
  if (!data || typeof data !== 'object') throw new UpstreamError('bad')
  const body = data as { date?: unknown; usd?: Record<string, unknown> }
  const date = typeof body.date === 'string' ? body.date : ''
  const fetchedAt = Date.parse(`${date}T00:00:00Z`)
  if (!Number.isFinite(fetchedAt)) throw new UpstreamError('bad')
  const usd = body.usd
  if (!usd) throw new UpstreamError('bad')
  const perUsd: Record<string, number> = { usd: 1 }
  for (const id of [...Object.keys(COINLORE_SLUG), ...FIAT_IDS]) {
    const units = positive(usd[id])
    if (units != null) perUsd[id] = units
  }
  if (perUsd.btc == null) throw new UpstreamError('bad')
  const coins: Rates['coins'] = {}
  for (const id of Object.keys(COINLORE_SLUG)) {
    const units = perUsd[id]
    if (units == null) continue
    const quote: NonNullable<Rates['coins'][string]> = {}
    for (const fiat of FIAT_IDS) {
      const fiatPerUsd = perUsd[fiat]
      if (fiatPerUsd != null) {
        const price = positive(fiatPerUsd / units)
        if (price != null) quote[fiat as keyof typeof quote] = price
      }
    }
    if (quote.usd != null) coins[id] = quote
  }
  return publish({ fetchedAt, source: 'daily backup', stale: true, coins: withSats(coins) }, now)
}

function recall(store: RateStore | undefined, now: number): Sheet | null {
  const saved = store?.read() ?? null
  if (!saved) return null
  if (now - saved.fetchedAt > DAY_MS || saved.fetchedAt > now + 120_000) return null
  return { ...saved, stale: true }
}

/** The full sheet, through the live sources, the last good copy, then the daily backup. */
export async function loadSheet(deps: RateDeps = {}): Promise<Sheet> {
  const now = (deps.now ?? Date.now)()
  const store = deps.store
  try {
    const sheet = await liveCoinGecko(deps, now)
    store?.write(sheet)
    return sheet
  } catch {
    /* the next source */
  }
  try {
    const sheet = await liveCoinLore(deps, now)
    store?.write(sheet)
    return sheet
  } catch {
    /* the next source */
  }
  const saved = recall(store, now)
  if (saved) return saved
  try {
    const sheet = fromBackup(await requestJson(DAILY_USD, {}, deps, 2), now)
    store?.write(sheet)
    return sheet
  } catch {
    throw new RatesUnavailable()
  }
}

/** Prices for one base. Missing quotes are left out. An empty result is an error. */
export async function getRates(base: string, quotes: string[], deps: RateDeps = {}): Promise<RatePoint[]> {
  const sheet = await loadSheet(deps)
  const points: RatePoint[] = []
  for (const quote of quotes) {
    const price = convert(1, base, quote, sheet)
    if (price == null || !Number.isFinite(price) || price <= 0) continue
    points.push({
      base,
      quote,
      price,
      asOf: sheet.asOf,
      source: sheet.source,
      stale: sheet.stale,
    })
  }
  if (points.length === 0) throw new RatesUnavailable()
  return points
}

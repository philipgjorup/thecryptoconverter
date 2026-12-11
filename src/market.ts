export type Kind = 'coin' | 'fiat'

export type Asset = {
  id: string
  label: string
  name: string
  kind: Kind
  /** CoinGecko price id. Omit when the price is derived, as with satoshis. */
  gecko?: string
  /** CoinGecko page slug when it differs from the price id. */
  page?: string
  /** Logo shown on the right. A new coin with a mark appears there automatically. */
  mark?: string
}

/** Add a coin here, in market-cap order. `gecko` is its CoinGecko id and `mark` is its logo. The right column shows these logos, except satoshis, which share Bitcoin’s. The left side is these tickers. */
export const COINS: Asset[] = [
  { id: 'btc', label: 'BTC', name: 'Bitcoin', kind: 'coin', gecko: 'bitcoin', mark: '/marks/btc.svg' },
  { id: 'sats', label: 'SATS', name: 'Satoshis', kind: 'coin', page: 'bitcoin', mark: '/marks/btc.svg' },
  { id: 'eth', label: 'ETH', name: 'Ethereum', kind: 'coin', gecko: 'ethereum', mark: '/marks/eth.svg' },
  { id: 'usdt', label: 'USDT', name: 'Tether', kind: 'coin', gecko: 'tether', mark: '/marks/usdt.svg' },
  { id: 'bnb', label: 'BNB', name: 'BNB', kind: 'coin', gecko: 'binancecoin', mark: '/marks/bnb.svg' },
  { id: 'usdc', label: 'USDC', name: 'USD Coin', kind: 'coin', gecko: 'usd-coin', mark: '/marks/usdc.svg' },
  { id: 'sol', label: 'SOL', name: 'Solana', kind: 'coin', gecko: 'solana', mark: '/marks/sol.svg' },
  { id: 'trx', label: 'TRX', name: 'TRON', kind: 'coin', gecko: 'tron', mark: '/marks/trx.svg' },
  { id: 'zec', label: 'ZEC', name: 'Zcash', kind: 'coin', gecko: 'zcash', mark: '/marks/zec.svg' },
  { id: 'xmr', label: 'XMR', name: 'Monero', kind: 'coin', gecko: 'monero', mark: '/marks/xmr.svg' },
  { id: 'doge', label: 'DOGE', name: 'Dogecoin', kind: 'coin', gecko: 'dogecoin', mark: '/marks/doge.svg' },
  { id: 'bch', label: 'BCH', name: 'Bitcoin Cash', kind: 'coin', gecko: 'bitcoin-cash', mark: '/marks/top/bch.svg' },
  { id: 'ltc', label: 'LTC', name: 'Litecoin', kind: 'coin', gecko: 'litecoin', mark: '/marks/top/ltc.svg' },
  { id: 'ton', label: 'TON', name: 'Toncoin', kind: 'coin', gecko: 'the-open-network', mark: '/marks/top/gram.png' },
  { id: 'tao', label: 'TAO', name: 'Bittensor', kind: 'coin', gecko: 'bittensor', mark: '/marks/top/tao.svg' },
  { id: 'dash', label: 'DASH', name: 'Dash', kind: 'coin', gecko: 'dash', mark: '/marks/top/dash.svg' },
  { id: 'zano', label: 'ZANO', name: 'Zano', kind: 'coin', gecko: 'zano', mark: '/marks/zano.svg' },
]

export const FIATS: Asset[] = [
  { id: 'usd', label: 'USD', name: 'US dollar', kind: 'fiat' },
  { id: 'eur', label: 'EURO', name: 'Euro', kind: 'fiat' },
  { id: 'jpy', label: 'YEN', name: 'Yen', kind: 'fiat' },
  { id: 'cny', label: 'YUAN', name: 'Yuan', kind: 'fiat' },
  { id: 'gbp', label: 'GBP', name: 'British pound', kind: 'fiat' },
  { id: 'aud', label: 'AUD', name: 'Australian dollar', kind: 'fiat' },
  { id: 'cad', label: 'CAD', name: 'Canadian dollar', kind: 'fiat' },
  { id: 'crc', label: 'CRC', name: 'Colón', kind: 'fiat' },
  { id: 'dkk', label: 'DKK', name: 'Danish krone', kind: 'fiat' },
  { id: 'mxn', label: 'MXN', name: 'Mexican peso', kind: 'fiat' },
  { id: 'ars', label: 'ARS', name: 'Argentine peso', kind: 'fiat' },
  { id: 'cop', label: 'COP', name: 'Colombian peso', kind: 'fiat' },
  { id: 'krw', label: 'KRW', name: 'Won', kind: 'fiat' },
  { id: 'inr', label: 'INR', name: 'Rupee', kind: 'fiat' },
  { id: 'idr', label: 'IDR', name: 'Rupiah', kind: 'fiat' },
  { id: 'thb', label: 'THB', name: 'Baht', kind: 'fiat' },
  { id: 'vnd', label: 'VND', name: 'Dong', kind: 'fiat' },
  { id: 'php', label: 'PHP', name: 'Philippine peso', kind: 'fiat' },
  { id: 'myr', label: 'MYR', name: 'Ringgit', kind: 'fiat' },
  { id: 'sgd', label: 'SGD', name: 'Singapore dollar', kind: 'fiat' },
  { id: 'hkd', label: 'HKD', name: 'Hong Kong dollar', kind: 'fiat' },
  { id: 'twd', label: 'TWD', name: 'Taiwan dollar', kind: 'fiat' },
  { id: 'brl', label: 'BRL', name: 'Brazilian real', kind: 'fiat' },
  { id: 'try', label: 'TRY', name: 'Turkish lira', kind: 'fiat' },
  { id: 'ngn', label: 'NGN', name: 'Naira', kind: 'fiat' },
  { id: 'zar', label: 'ZAR', name: 'Rand', kind: 'fiat' },
  { id: 'uah', label: 'UAH', name: 'Hryvnia', kind: 'fiat' },
  { id: 'chf', label: 'CHF', name: 'Swiss franc', kind: 'fiat' },
]

export const ASSETS: Asset[] = [...COINS, ...FIATS]

export const ASSET_MAP: Record<string, Asset> = Object.fromEntries(
  ASSETS.map((asset) => [asset.id, asset]),
)

/** Same order as `FIATS`. A second hand-written list would drop a new currency at sanitize time. */
const FIAT_IDS = FIATS.map((fiat) => fiat.id)

const COINGECKO_IDS: Record<string, string> = Object.fromEntries(
  COINS.flatMap((coin) => (coin.gecko ? [[coin.id, coin.gecko]] : [])),
)

export type Quote = Partial<Record<(typeof FIAT_IDS)[number], number>>

export type RateSource = 'CoinGecko' | 'CoinLore' | 'daily backup'

export type Rates = {
  fetchedAt: number
  /** ISO time the figures were true. */
  asOf?: string
  source: RateSource
  /** A fallback. The sheet must say when, not only that it is fresh. */
  stale?: boolean
  coins: Partial<Record<string, Quote>>
}

const DAY_MS = 24 * 60 * 60 * 1000

const CACHE_KEY = 'rate:prices:v1'

export function parseAmount(raw: string): number {
  const s = raw.trim().replace(/[\s']/g, '')
  if (!s) return 0
  const dots = s.split('.').length - 1
  const commas = s.split(',').length - 1
  let n = s
  if (dots > 0 && commas > 0) {
    n =
      s.lastIndexOf(',') > s.lastIndexOf('.')
        ? s.replace(/\./g, '').replace(',', '.')
        : s.replace(/,/g, '')
  } else if (commas > 1) {
    const parts = s.split(',')
    const dec = parts.pop()
    n = `${parts.join('')}.${dec}`
  } else if (commas === 1) {
    n = s.replace(',', '.')
  } else if (dots > 1) {
    const parts = s.split('.')
    const dec = parts.pop()
    n = `${parts.join('')}.${dec}`
  }
  const v = Number(n)
  return Number.isFinite(v) ? v : 0
}

export function convert(amount: number, from: string, to: string, rates: Rates): number | null {
  if (!Number.isFinite(amount) || Math.abs(amount) > 1e15) return null
  if (from === to) return amount
  const fromAsset = ASSET_MAP[from]
  const toAsset = ASSET_MAP[to]
  if (!fromAsset || !toAsset) return null

  if (fromAsset.kind === 'coin' && toAsset.kind === 'fiat') {
    const price = rates.coins[from]?.[to as (typeof FIAT_IDS)[number]]
    return price == null ? null : amount * price
  }
  if (fromAsset.kind === 'fiat' && toAsset.kind === 'coin') {
    const price = rates.coins[to]?.[from as (typeof FIAT_IDS)[number]]
    return price == null || price === 0 ? null : amount / price
  }
  if (fromAsset.kind === 'coin' && toAsset.kind === 'coin') {
    const a = rates.coins[from]?.usd
    const b = rates.coins[to]?.usd
    if (a == null || b == null || b === 0) return null
    return (amount * a) / b
  }
  const a = rates.coins.btc?.[from as (typeof FIAT_IDS)[number]]
  const b = rates.coins.btc?.[to as (typeof FIAT_IDS)[number]]
  if (a == null || b == null || a === 0) return null
  return amount * (b / a)
}

export function formatQuote(n: number, assetId: string, locale?: string): string {
  if (!Number.isFinite(n) || Math.abs(n) > 1e15) return '—'
  if (assetId === 'sats') {
    return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(Math.round(n))
  }
  const abs = Math.abs(n)
  const asset = ASSET_MAP[assetId]
  let min = 2
  let max = 2
  if (asset?.kind === 'fiat') {
    if (assetId === 'jpy' || assetId === 'krw' || assetId === 'vnd') {
      if (abs >= 1) {
        min = 0
        max = 0
      } else {
        min = 2
        max = 4
      }
    } else if (abs > 0 && abs < 0.01) {
      min = 2
      max = 6
    }
  } else if (abs >= 1000) {
    min = 2
    max = 2
  } else if (abs >= 1) {
    min = 2
    max = 4
  } else if (abs >= 0.0001) {
    min = 2
    max = 6
  } else if (abs >= 0.00000001) {
    min = 2
    max = 8
  } else {
    min = 2
    max = 12
  }
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: min,
    maximumFractionDigits: max,
  }).format(n)
}

export function formatAge(at: number, now: number): string {
  const s = Math.max(0, Math.round((now - at) / 1000))
  if (s < 10) return 'just now'
  if (s < 60) return `${s}s ago`
  const m = Math.round(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.round(m / 60)
  if (h < 36) return `${h}h ago`
  return `${Math.round(h / 24)}d ago`
}

const BTC_USD_MIN = 1_000
const BTC_USD_MAX = 100_000_000
const PRICE_MAX = 1e12

function positive(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= PRICE_MAX ? value : null
}

/** Keep a price list only when it is a normal quote. Anything else is ignored. */
export function sanitizeRates(data: unknown): Rates | null {
  if (!data || typeof data !== 'object') return null
  const row = data as Record<string, unknown>
  if (row.source !== 'CoinGecko' && row.source !== 'CoinLore' && row.source !== 'daily backup') return null
  if (typeof row.fetchedAt !== 'number' || !Number.isFinite(row.fetchedAt)) return null
  if (row.fetchedAt > Date.now() + 120_000) return null
  if (Date.now() - row.fetchedAt > DAY_MS) return null
  if (!row.coins || typeof row.coins !== 'object') return null
  const incoming = row.coins as Record<string, unknown>
  const coins: Rates['coins'] = {}
  for (const id of [...Object.keys(COINGECKO_IDS), 'sats']) {
    const quote = quoteFrom(incoming[id])
    if (quote) coins[id] = quote
  }
  const btc = coins.btc?.usd
  if (btc == null || btc < BTC_USD_MIN || btc > BTC_USD_MAX) return null
  const asOf = typeof row.asOf === 'string' ? row.asOf : undefined
  return {
    fetchedAt: row.fetchedAt,
    ...(asOf ? { asOf } : {}),
    source: row.source as RateSource,
    stale: row.stale === true,
    coins,
  }
}

function quoteFrom(value: unknown): Quote | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Record<string, unknown>
  const quote: Quote = {}
  for (const fiat of FIAT_IDS) {
    const price = positive(row[fiat])
    if (price != null) quote[fiat] = price
  }
  return quote.usd == null ? null : quote
}

export function readCache(): Rates | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    return sanitizeRates(JSON.parse(raw))
  } catch {
    return null
  }
}

export function writeCache(rates: Rates) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(rates))
  } catch {
    /* private mode or a full disk — the sheet still works for this visit */
  }
}

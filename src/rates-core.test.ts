import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { COINS } from './market'
import { getRates, loadSheet, RatesUnavailable, type RateDeps, type RateStore, type Sheet } from './rates-core'

const geckoIds = COINS.flatMap((coin) => (coin.gecko ? [coin.gecko] : []))

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

function geckoBody() {
  return {
    bitcoin: { usd: 50000, eur: 46000 },
    ethereum: { usd: 2500, eur: 2300 },
  }
}

function fxBody(date: string) {
  return { date, usd: { cop: 4000, btc: 0.00002, eth: 0.4, usd: 1, eur: 0.92 } }
}

function coinLoreBody(synced: string) {
  return {
    data: {
      bitcoin: { prices: { USD: '51000' } },
      ethereum: { prices: { USD: '2600' } },
    },
    meta: { synced_at: synced, not_found: [] },
  }
}

function currenciesBody() {
  return {
    data: [
      { code: 'USD', rate_per_usd: '1' },
      { code: 'EUR', rate_per_usd: '0.9' },
      { code: 'COP', rate_per_usd: '4000' },
    ],
  }
}

function store(): RateStore & { saved: Sheet | null } {
  const box: { saved: Sheet | null } = { saved: null }
  return {
    get saved() {
      return box.saved
    },
    set saved(value) {
      box.saved = value
    },
    read: () => box.saved,
    write: (sheet) => {
      box.saved = sheet
    },
  }
}

function deps(fetch: RateDeps['fetch'], extra: RateDeps = {}): RateDeps & { waits: number[] } {
  const waits: number[] = []
  return {
    fetch,
    now: () => Date.now(),
    random: () => 0,
    wait: async (ms) => {
      waits.push(ms)
    },
    timeoutMs: 50,
    store: store(),
    ...extra,
    waits,
  }
}

describe('loadSheet', () => {
  it('batches every coin into one CoinGecko call and prices the peso from the daily dollar rate', async () => {
    const seen: string[] = []
    const harness = deps(async (url) => {
      seen.push(url)
      if (url.includes('api.coingecko.com')) return json(geckoBody())
      if (url.includes('currency-api')) return json(fxBody(new Date().toISOString().slice(0, 10)))
      throw new Error(url)
    })
    const sheet = await loadSheet(harness)
    assert.equal(sheet.source, 'CoinGecko')
    assert.equal(sheet.stale, false)
    assert.equal(sheet.coins.btc?.usd, 50000)
    assert.equal(sheet.coins.btc?.cop, 50000 * 4000)
    assert.equal(sheet.coins.sats?.usd, 50000 / 1e8)
    assert.equal(seen.filter((url) => url.includes('coingecko')).length, 1)
    const call = seen.find((url) => url.includes('coingecko')) ?? ''
    for (const id of geckoIds) assert.ok(call.includes(id), id)
    assert.equal(call.includes('cop'), false)
    assert.ok(sheet.asOf.endsWith('Z'))
  })

  it('sends a demo key, and a pro key to the pro host', async () => {
    const headers: string[] = []
    const urls: string[] = []
    const fetch: RateDeps['fetch'] = async (url, init) => {
      urls.push(url)
      headers.push(new Headers(init?.headers).get('x-cg-demo-api-key') ?? new Headers(init?.headers).get('x-cg-pro-api-key') ?? '')
      if (url.includes('coingecko')) return json(geckoBody())
      return json(fxBody(new Date().toISOString().slice(0, 10)))
    }
    await loadSheet(deps(fetch, { env: { COINGECKO_API_KEY: 'demo-key' } }))
    assert.equal(headers[0], 'demo-key')
    headers.length = 0
    urls.length = 0
    await loadSheet(deps(fetch, { env: { COINGECKO_API_KEY: 'pro-key', COINGECKO_API_TIER: 'pro' } }))
    assert.ok(urls[0]?.startsWith('https://pro-api.coingecko.com'))
    assert.equal(headers[0], 'pro-key')
  })

  it('retries a timeout once, then uses the second answer', async () => {
    let calls = 0
    const harness = deps(async (url) => {
      if (!url.includes('coingecko')) return json(fxBody(new Date().toISOString().slice(0, 10)))
      calls += 1
      if (calls === 1) {
        const error = new Error('aborted')
        error.name = 'AbortError'
        throw error
      }
      return json(geckoBody())
    })
    const sheet = await loadSheet(harness)
    assert.equal(sheet.source, 'CoinGecko')
    assert.equal(calls, 2)
    assert.deepEqual(harness.waits, [100])
  })

  it('retries a 429 once and does not retry a malformed body', async () => {
    let limited = 0
    const harness = deps(async (url) => {
      if (url.includes('currency-api')) return json(fxBody(new Date().toISOString().slice(0, 10)))
      limited += 1
      if (limited === 1) return new Response('slow down', { status: 429, headers: { 'content-type': 'text/plain' } })
      return json(geckoBody())
    })
    assert.equal((await loadSheet(harness)).source, 'CoinGecko')
    assert.equal(limited, 2)

    let bad = 0
    const broken = deps(async (url) => {
      if (url.includes('coingecko')) {
        bad += 1
        return json({ nope: true })
      }
      if (url.includes('coinlore') && url.includes('currencies')) return json(currenciesBody())
      if (url.includes('coinlore')) return json(coinLoreBody(new Date().toISOString()))
      throw new Error(url)
    })
    const sheet = await loadSheet(broken)
    assert.equal(bad, 1)
    assert.equal(sheet.source, 'CoinLore')
    assert.equal(sheet.coins.btc?.usd, 51000)
    assert.equal(sheet.coins.btc?.eur, 51000 * 0.9)
  })

  it('keeps a labelled last-known sheet when both live sources fail', async () => {
    const saved = store()
    const now = Date.now()
    saved.write({
      fetchedAt: now - 60_000,
      asOf: new Date(now - 60_000).toISOString(),
      source: 'CoinGecko',
      stale: false,
      coins: { btc: { usd: 48000 }, sats: { usd: 48000 / 1e8 } },
    })
    const sheet = await loadSheet({
      now: () => now,
      store: saved,
      fetch: async () => {
        throw new Error('down')
      },
    })
    assert.equal(sheet.stale, true)
    assert.equal(sheet.source, 'CoinGecko')
    assert.equal(sheet.coins.btc?.usd, 48000)
    assert.equal(sheet.asOf, new Date(now - 60_000).toISOString())
  })

  it('uses the daily backup when nothing newer is left, and refuses a backup older than a day', async () => {
    const today = new Date().toISOString().slice(0, 10)
    const fresh = await loadSheet({
      fetch: async (url) => {
        if (url.includes('currency-api')) return json(fxBody(today))
        throw new Error('down')
      },
    })
    assert.equal(fresh.source, 'daily backup')
    assert.equal(fresh.stale, true)
    assert.equal(fresh.coins.btc?.usd, 1 / 0.00002)

    const old = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    await assert.rejects(
      () =>
        loadSheet({
          fetch: async (url) => {
            if (url.includes('currency-api')) return json(fxBody(old))
            throw new Error('down')
          },
        }),
      (error: unknown) => error instanceof RatesUnavailable,
    )
  })
})

describe('getRates', () => {
  it('returns price, time, source and the stale flag for the quotes it was asked for', async () => {
    const points = await getRates('btc', ['usd', 'eur', 'missing'], {
      fetch: async (url) => {
        if (url.includes('coingecko')) return json(geckoBody())
        if (url.includes('currency-api')) return json(fxBody(new Date().toISOString().slice(0, 10)))
        throw new Error(url)
      },
    })
    assert.equal(points.length, 2)
    assert.equal(points[0]?.quote, 'usd')
    assert.equal(points[0]?.price, 50000)
    assert.equal(points[0]?.stale, false)
    assert.equal(points[0]?.source, 'CoinGecko')
    assert.match(points[0]?.asOf ?? '', /Z$/)
    const cross = await getRates('usd', ['eur'], {
      fetch: async (url) => {
        if (url.includes('coingecko')) return json(geckoBody())
        return json(fxBody(new Date().toISOString().slice(0, 10)))
      },
    })
    assert.equal(cross[0]?.price, 46000 / 50000)
  })
})

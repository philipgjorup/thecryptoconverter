import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { COINS, FIATS } from './market'
import { COIN_NOTES, FIAT_NOTES, noteFor, pairJsonLd, pairModel, viewRate, type RateView } from './pair-copy'
import {
  allPairs,
  isListedPair,
  pairRedirectPath,
  parsePairSlug,
  sitemapChunk,
  sitemapChunkCount,
  sitemapIndex,
  sitemapPaths,
  slashRedirectPath,
  staticPairParams,
  STATIC_COIN_IDS,
  STATIC_FIAT_IDS,
} from './pairs'
import { SITE_ORIGIN } from './seo'

const blank: RateView = { price: null, asOf: null, source: null, stale: false }
const live: RateView = {
  price: 64_151.2,
  asOf: '2026-12-10T23:41:00.000Z',
  source: 'CoinGecko',
  stale: false,
}

function bare(pairSlug: string, text: string) {
  const pair = parsePairSlug(pairSlug)
  assert.ok(pair)
  let s = text.toLowerCase()
  for (const id of [pair.from, pair.to]) {
    const note = noteFor(id)
    const asset = id === pair.from ? pairModel(pair, blank).from : pairModel(pair, blank).to
    for (const part of [id, asset.label, asset.name, note.titleName, note.proseName]) {
      s = s.split(part.toLowerCase()).join(' ')
    }
  }
  return s.replace(/[0-9]/g, '').replace(/\s+/g, ' ').trim()
}

describe('pair list', () => {
  it('follows the coins and currencies on the sheet, including Bittensor and the new currencies', () => {
    assert.deepEqual(
      allPairs().filter((pair) => pair.from === 'btc' && pair.to === 'tao'),
      [],
    )
    assert.equal(COINS.some((coin) => coin.id === 'tao' && coin.gecko === 'bittensor'), true)
    for (const id of ['brl', 'try', 'ngn', 'zar', 'uah', 'chf']) {
      assert.equal(FIATS.some((fiat) => fiat.id === id), true, id)
    }
    assert.equal(allPairs().length, COINS.length * FIATS.length * 2)
    assert.equal(isListedPair('btc', 'crc'), true)
    assert.equal(isListedPair('crc', 'btc'), true)
    assert.equal(isListedPair('btc', 'eth'), false)
    assert.equal(isListedPair('usd', 'eur'), false)
    assert.equal(isListedPair('btc', 'btc'), false)
    assert.equal(isListedPair('nope', 'usd'), false)
  })

  it('builds the named pairs ahead of the rest', () => {
    const slugs = new Set(staticPairParams().map((row) => row.pair))
    for (const slug of ['btc-to-usd', 'btc-to-crc', 'xmr-to-usd', 'zano-to-usd', 'tao-to-usd', 'usd-to-btc']) {
      assert.equal(slugs.has(slug), true, slug)
    }
    assert.ok(slugs.size < allPairs().length)
    for (const id of STATIC_COIN_IDS) assert.equal(COINS.some((coin) => coin.id === id), true)
    for (const id of STATIC_FIAT_IDS) assert.equal(FIATS.some((fiat) => fiat.id === id), true)
  })

  it('redirects odd spellings and leaves the canonical URL alone', () => {
    assert.equal(pairRedirectPath('/btc/usd'), '/btc-to-usd/')
    assert.equal(pairRedirectPath('/BTC/USD/'), '/btc-to-usd/')
    assert.equal(pairRedirectPath('/BTC-USD'), '/btc-to-usd/')
    assert.equal(pairRedirectPath('/btc-usd/'), '/btc-to-usd/')
    assert.equal(pairRedirectPath('/BTC-to-USD'), '/btc-to-usd/')
    assert.equal(pairRedirectPath('/btc-to-USD/'), '/btc-to-usd/')
    assert.equal(pairRedirectPath('/btc-to-usd/'), null)
    assert.equal(pairRedirectPath('/btc-to-usd'), '/btc-to-usd/')
    assert.equal(pairRedirectPath('/btc-to-eth/'), null)
    assert.equal(pairRedirectPath('/btc/eth'), null)
    assert.equal(pairRedirectPath('/coins/'), null)
    assert.equal(pairRedirectPath('/'), null)
    assert.equal(slashRedirectPath('/coins'), '/coins/')
    assert.equal(slashRedirectPath('/coins/'), null)
    assert.equal(slashRedirectPath('/api/rates'), null)
    assert.equal(slashRedirectPath('/btc-to-eth'), null)
    assert.equal(slashRedirectPath('/btc/eth'), null)
  })
})

describe('pair pages', () => {
  it('gives every pair its own title, a short description, and copy that is not just the numbers', () => {
    const seen = new Map<string, string>()
    const titles = new Set<string>()
    for (const pair of allPairs()) {
      assert.ok(COIN_NOTES[pair.from] || FIAT_NOTES[pair.from], pair.from)
      assert.ok(COIN_NOTES[pair.to] || FIAT_NOTES[pair.to], pair.to)
      const model = pairModel(pair, live)
      assert.equal(model.faq.length, 4)
      assert.equal(model.rows.length, 5)
      assert.ok(model.description.length <= 160, `${pair.slug} description is ${model.description.length}`)
      assert.equal(titles.has(model.title), false, model.title)
      titles.add(model.title)
      assert.equal(model.h1, `${model.from.label} to ${model.to.label}`)
      assert.match(model.answer, /1 .+ = .+ updated 23:41 UTC/)
      const fp = bare(pair.slug, `${model.explainer.join('\n')}\n${model.faq.map((item) => item.question + item.answer).join('\n')}`)
      const prev = seen.get(fp)
      assert.equal(prev, undefined, `${prev} and ${pair.slug} share the same words`)
      seen.set(fp, pair.slug)
    }
  })

  it('puts the rate, the time, and a breadcrumb on the canonical host', () => {
    const pair = parsePairSlug('btc-to-crc')
    assert.ok(pair)
    const model = pairModel(pair, live)
    assert.equal(model.answer, `1 BTC = ${model.answer.split(' = ')[1]}`)
    assert.match(model.answer, /^1 BTC = .+ CRC, updated 23:41 UTC$/)
    assert.equal(model.href, '/btc-to-crc/')
    const graph = JSON.stringify(pairJsonLd(model))
    assert.ok(graph.includes('BreadcrumbList'))
    assert.ok(graph.includes('FAQPage'))
    assert.ok(graph.includes(`${SITE_ORIGIN}/btc-to-crc/`))
    assert.ok(graph.includes(`${SITE_ORIGIN}/coins/`))
    const reverse = pairModel(parsePairSlug('crc-to-btc')!, live)
    assert.equal(reverse.hub.href, '/currencies/')
    assert.match(reverse.answer, /as of|updated/)
    const stale = pairModel(pair, { ...live, stale: true, source: 'daily backup' })
    assert.match(stale.answer, /as of 23:41 UTC/)
    const down = viewRate('btc', 'crc', null)
    assert.equal(down.price, null)
    assert.match(pairModel(pair, down).answer, /not on this sheet/)
  })
})

describe('sitemap', () => {
  it('lists every pair once, split into more than one file', () => {
    const paths = sitemapPaths()
    assert.equal(new Set(paths).size, paths.length)
    assert.equal(paths[0], '/')
    assert.ok(paths.includes('/coins/'))
    assert.ok(paths.includes('/currencies/'))
    assert.ok(paths.includes('/btc-to-crc/'))
    assert.ok(sitemapChunkCount() > 1)
    const joined: string[] = []
    for (let id = 0; id < sitemapChunkCount(); id++) joined.push(...sitemapChunk(id).map((row) => row.url))
    assert.deepEqual(
      joined,
      paths.map((path) => `${SITE_ORIGIN}${path}`),
    )
    const index = sitemapIndex()
    assert.match(index, /^<\?xml version="1.0" encoding="UTF-8"\?>\n<sitemapindex /)
    for (let id = 0; id < sitemapChunkCount(); id++) {
      assert.ok(index.includes(`${SITE_ORIGIN}/sitemap/${id}.xml`))
    }
  })
})

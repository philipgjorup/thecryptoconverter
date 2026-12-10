import esbuild from 'esbuild'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const outfile = path.join(os.tmpdir(), `rate-market-${process.pid}.mjs`)
await esbuild.build({
  entryPoints: ['src/market.ts'],
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile,
})

const { parseAmount, convert, formatQuote, sanitizeRates } = await import(pathToFileURL(outfile).href)

const rates = {
  fetchedAt: 0,
  source: 'CoinGecko',
  coins: {
    btc: { usd: 76028, eur: 67726, jpy: 12000032, cny: 507728, crc: 34473159, dkk: 506191 },
    eth: { usd: 2247.07, eur: 2001.72, jpy: 354673, cny: 15006.38, crc: 1018888, dkk: 14960.97 },
    usdt: { usd: 0.998876, eur: 0.889813, jpy: 157.66, cny: 6.67, crc: 452.92, dkk: 6.65 },
    sats: {
      usd: 76028 / 1e8,
      eur: 67726 / 1e8,
      jpy: 12000032 / 1e8,
      cny: 507728 / 1e8,
      crc: 34473159 / 1e8,
      dkk: 506191 / 1e8,
    },
  },
}

function assert(cond, message) {
  if (!cond) throw new Error(message)
}

function close(actual, expected, message) {
  const ok = Math.abs(actual - expected) / expected < 0.000001
  assert(ok, `${message}: got ${actual}, expected ${expected}`)
}

assert(parseAmount('1') === 1, 'plain')
assert(parseAmount('1,5') === 1.5, 'comma decimal')
assert(parseAmount('1.5') === 1.5, 'dot decimal')
assert(parseAmount('76.028,50') === 76028.5, 'eu thousands')
assert(parseAmount('76,028.50') === 76028.5, 'us thousands')
assert(parseAmount('') === 0, 'empty')
assert(parseAmount('  2 500,25 ') === 2500.25, 'spaces')

close(convert(1, 'btc', 'usd', rates), 76028, 'btc usd')
close(convert(1, 'btc', 'eur', rates), 67726, 'btc eur')
close(convert(100_000_000, 'sats', 'btc', rates), 1, 'sats to btc')
close(convert(1, 'btc', 'sats', rates), 100_000_000, 'btc to sats')
close(convert(2, 'eth', 'usd', rates), 4494.14, 'eth usd')
close(convert(100, 'usd', 'eur', rates), 100 * (67726 / 76028), 'usd eur')
close(convert(100, 'eur', 'btc', rates), 100 / 67726, 'eur btc')
close(convert(1, 'eth', 'btc', rates), 2247.07 / 76028, 'eth btc')
assert(convert(1, 'hype', 'usd', rates) === null, 'missing coin')
assert(formatQuote(100_000_000.4, 'sats') === '100,000,000' || formatQuote(100_000_000.4, 'sats').replace(/\D/g, '') === '100000000', 'sats format')
assert(!/^0\.0+$/.test(formatQuote(4.1e-9, 'btc').replace(/[^\d.]/g, '')), 'a peso of bitcoin does not display as zero')

const fresh = sanitizeRates({
  fetchedAt: Date.now(),
  source: 'CoinGecko',
  coins: { btc: { usd: 76028, eur: 67726 }, planted: { usd: 1 } },
})
assert(fresh?.coins.btc.usd === 76028 && fresh.coins.planted == null, 'drops an unknown coin')
assert(sanitizeRates({ fetchedAt: Date.now(), source: 'CoinGecko', coins: { btc: { usd: 1 } } }) === null, 'rejects a nonsense bitcoin price')
assert(sanitizeRates({ fetchedAt: Date.now() + 1e10, source: 'CoinGecko', coins: { btc: { usd: 76028 } } }) === null, 'rejects a future stamp')
assert(sanitizeRates({ fetchedAt: Date.now(), source: 'nope', coins: { btc: { usd: 76028 } } }) === null, 'rejects an unknown source')
assert(sanitizeRates({ fetchedAt: Date.now() - 25 * 60 * 60 * 1000, source: 'CoinGecko', coins: { btc: { usd: 76028 } } }) === null, 'rejects a price older than a day')
assert(sanitizeRates({ fetchedAt: Date.now(), source: 'CoinLore', coins: { btc: { usd: 76028 } } })?.source === 'CoinLore', 'keeps a CoinLore quote')

const policy = fs.readFileSync('src/proxy.ts', 'utf8')
for (const bit of ["script-src 'self'", "script-src-attr 'none'", "frame-ancestors 'none'", "object-src 'none'", "form-action 'none'"]) {
  assert(policy.includes(bit), `policy missing ${bit}`)
}
assert(!policy.includes("script-src 'unsafe-inline'"), 'scripts stay off unsafe-inline')
assert(policy.includes('style-src \'self\' \'unsafe-inline\''), 'styles keep the inline exception')
assert(policy.includes("connect-src 'self'"), 'prices stay on this origin')
assert(!policy.includes('api.coingecko.com') && !policy.includes('jsdelivr'), 'the browser is not allowed to call the price hosts')
assert(!fs.readFileSync('src/App.tsx', 'utf8').includes('api.coingecko.com'), 'the page does not call CoinGecko')
assert(!fs.readFileSync('src/market.ts', 'utf8').includes('coingecko.com'), 'coin math does not fetch prices')
const vercel = fs.readFileSync('vercel.json', 'utf8')
assert(!vercel.includes('index.html'), 'unknown urls are not rewritten to the home page')
assert(vercel.includes('sandbox'), 'logo files are sandboxed')
assert(vercel.includes('immutable'), 'hashed assets are cached')
assert(fs.existsSync('public/.well-known/security.txt'), 'security.txt')
assert(!fs.existsSync('index.html'), 'the hidden crawler copy is gone')
assert(!fs.existsSync('public/sitemap.xml') && !fs.existsSync('public/robots.txt'), 'sitemap and robots are generated')

const seoOut = path.join(os.tmpdir(), `rate-seo-${process.pid}.mjs`)
await esbuild.build({
  entryPoints: ['src/seo.ts'],
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: seoOut,
})
const { FAQ, PAGE_TITLE, PAGE_DESCRIPTION, META_DESCRIPTION, SITE_ORIGIN, pageJsonLd } = await import(pathToFileURL(seoOut).href)
assert(PAGE_TITLE.length < 60, `title is ${PAGE_TITLE.length} characters`)
assert(META_DESCRIPTION.length < 160, `description is ${META_DESCRIPTION.length} characters`)
assert(PAGE_DESCRIPTION.length > META_DESCRIPTION.length, 'the on-page lead stays the full paragraph')
assert(SITE_ORIGIN === 'https://www.thecryptoconverter.com', 'canonical host')
const app = fs.readFileSync('src/App.tsx', 'utf8')
const layout = fs.readFileSync('src/app/layout.tsx', 'utf8')
const page = fs.readFileSync('src/app/page.tsx', 'utf8')
assert(layout.includes('PAGE_TITLE') && layout.includes('META_DESCRIPTION'), 'title and description are in the layout')
assert(page.includes('canonical:') && page.includes('SITE_ORIGIN') && page.includes('pageJsonLd'), 'home page sets the canonical and the graph')
assert(app.includes('PAGE_DESCRIPTION') && app.includes('FAQ.map') && app.includes('<dt>'), 'the FAQ is on the page')
assert(!app.includes('id="about"') && !layout.includes('#about'), 'no hidden duplicate')
const graph = JSON.stringify(pageJsonLd())
for (const type of ['WebSite', 'WebApplication', 'BreadcrumbList', 'FAQPage']) {
  assert(graph.includes(`"${type}"`), `json-ld missing ${type}`)
}
assert(graph.includes(SITE_ORIGIN), 'json-ld uses the canonical host')
for (const item of FAQ) {
  assert(graph.includes(item.question), `question missing: ${item.question}`)
  assert(graph.includes(item.answer), `answer missing: ${item.question}`)
}
for (const file of ['src/app/robots.ts', 'src/app/sitemap.ts']) {
  assert(fs.readFileSync(file, 'utf8').includes('SITE_ORIGIN'), `${file} uses the canonical host`)
}
const robots = fs.readFileSync('src/app/robots.ts', 'utf8')
for (const bot of ['Googlebot', 'Bingbot', 'DuckDuckBot', 'BraveBot', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'ClaudeBot', 'Google-Extended']) {
  assert(robots.includes(bot), `robots missing ${bot}`)
}

console.log('check ok')

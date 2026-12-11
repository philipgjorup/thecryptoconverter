'use client'

import { memo, useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from 'react'
import Link from 'next/link'
import {
  ASSET_MAP,
  COINS,
  FIATS,
  type Asset,
  type Kind,
  type Rates,
  convert,
  formatAge,
  formatQuote,
  parseAmount,
  readCache,
  sanitizeRates,
  writeCache,
} from './market'
import { NIGHT_PLATE, SPINE_LINE, SPINE_MARKS } from './decor'
import { FAQ, PAGE_DESCRIPTION, SPONSOR } from './seo'

function readNight() {
  try {
    const stored = localStorage.getItem('rate:theme')
    if (stored === 'night') return true
    if (stored === 'day') return false
  } catch {
    /* ignore */
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

function readAmount() {
  try {
    const stored = localStorage.getItem('rate:amount')
    if (stored && /^[0-9.,\s']{1,24}$/.test(stored)) return stored
  } catch {
    /* ignore */
  }
  return '1'
}

function readFrom() {
  try {
    const stored = localStorage.getItem('rate:from')
    if (stored && ASSET_MAP[stored]) return stored
  } catch {
    /* ignore */
  }
  return 'btc'
}

function defaultInto(fromId: string) {
  return ASSET_MAP[fromId]?.kind === 'coin' ? 'usd' : 'btc'
}

type Prefs = { amount: string; from: string; into: string }
const SERVER_PREFS: Prefs = { amount: '1', from: 'btc', into: 'usd' }
let prefCache: Prefs | null = null
const prefListeners = new Set<() => void>()

function subscribePrefs(listener: () => void) {
  prefListeners.add(listener)
  return () => prefListeners.delete(listener)
}

function currentPrefs(): Prefs {
  if (!prefCache) {
    const from = readFrom()
    const next = { amount: readAmount(), from, into: readInto(from) }
    prefCache =
      next.amount === SERVER_PREFS.amount && next.from === SERVER_PREFS.from && next.into === SERVER_PREFS.into
        ? SERVER_PREFS
        : next
  }
  return prefCache
}

function savePrefs(next: Prefs) {
  prefCache = next
  try {
    localStorage.setItem('rate:amount', next.amount)
    localStorage.setItem('rate:from', next.from)
    localStorage.setItem('rate:into', next.into)
  } catch {
    /* ignore */
  }
  for (const listener of prefListeners) listener()
}

let nightMemory: boolean | null = null
const nightListeners = new Set<() => void>()

function subscribeNight(listener: () => void) {
  nightListeners.add(listener)
  return () => nightListeners.delete(listener)
}

function currentNight() {
  if (nightMemory != null) return nightMemory
  return readNight()
}

function saveNight(next: boolean) {
  nightMemory = next
  try {
    localStorage.setItem('rate:theme', next ? 'night' : 'day')
  } catch {
    /* the switch still works for this visit */
  }
  for (const listener of nightListeners) listener()
}

function subscribeNothing() {
  return () => {}
}

function subscribeQuery(onChange: () => void) {
  window.addEventListener('popstate', onChange)
  return () => window.removeEventListener('popstate', onChange)
}

function readQueryAmount() {
  const raw = new URLSearchParams(window.location.search).get('amount')
  return raw && /^[0-9.,\s']{1,24}$/.test(raw) ? raw : ''
}

function subscribeWide(onChange: () => void) {
  const query = window.matchMedia('(min-width: 980px)')
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

function readWide() {
  return window.matchMedia('(min-width: 980px)').matches
}

let clockNow = 0

function subscribeClock(onChange: () => void) {
  const tick = () => {
    clockNow = Date.now()
    onChange()
  }
  const kick = window.setTimeout(tick, 0)
  const id = window.setInterval(tick, 5000)
  return () => {
    window.clearTimeout(kick)
    window.clearInterval(id)
  }
}

function readClock() {
  return clockNow
}

function readInto(fromId: string) {
  try {
    const stored = localStorage.getItem('rate:into')
    const fromKind = ASSET_MAP[fromId]?.kind
    if (stored && ASSET_MAP[stored] && ASSET_MAP[stored].kind !== fromKind) return stored
  } catch {
    /* ignore */
  }
  return defaultInto(fromId)
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const area = document.createElement('textarea')
      area.value = text
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.left = '-999px'
      document.body.appendChild(area)
      area.select()
      const ok = document.execCommand('copy')
      area.remove()
      return ok
    } catch {
      return false
    }
  }
}

const Spine = memo(function Spine() {
  return (
    <>
      <div className="spine spine-l" aria-hidden="true">
        <p className="spine-run">
          {SPINE_LINE}
          {' · '}
          {SPINE_LINE}
        </p>
      </div>
      <div className="spine spine-r">
        <div className="mark-run">
          {[0, 1].map((copy) => (
            <div className="mark-set" key={copy} aria-hidden={copy === 1 ? true : undefined}>
              {[0, 1, 2].map((loop) =>
                SPINE_MARKS.map((mark) => (
                  <a
                    key={`${loop}-${mark.id}`}
                    href={`https://www.coingecko.com/en/coins/${mark.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={NIGHT_PLATE.has(mark.id) ? 'is-night-plate' : undefined}
                    tabIndex={copy === 0 && loop === 0 ? undefined : -1}
                    aria-label={`${mark.name} on CoinGecko`}
                  >
                    <img src={mark.src} alt="" width="28" height="28" loading="lazy" decoding="async" />
                  </a>
                )),
              )}
            </div>
          ))}
        </div>
      </div>
    </>
  )
})

const TOO_OLD = 'Prices are older than a day, so they are not shown.'

async function fetchSheet(signal: AbortSignal): Promise<Rates> {
  const res = await fetch('/api/rates', {
    signal,
    headers: { accept: 'application/json' },
    cache: 'no-store',
    credentials: 'same-origin',
  })
  const body: unknown = await res.json().catch(() => null)
  if (!res.ok) {
    const message =
      body && typeof body === 'object' && 'error' in body && typeof body.error === 'string'
        ? body.error
        : 'Prices didn’t load'
    throw new Error(message)
  }
  const clean = sanitizeRates(body)
  if (!clean) throw new Error(TOO_OLD)
  return clean
}

function PriceClock({
  fetchedAt,
  phase,
  source,
  stale,
  fault,
}: {
  fetchedAt: number | null
  phase: 'loading' | 'ready' | 'error'
  source: Rates['source'] | null
  stale: boolean
  fault: string | null
}) {
  const now = useSyncExternalStore(subscribeClock, readClock, () => 0)

  const backup = source === 'daily backup'
  const aged = backup || stale || phase === 'error'
  const age = fetchedAt == null || now === 0 ? null : formatAge(fetchedAt, now)
  const fresh = phase === 'ready' && !aged && fetchedAt != null && (now === 0 || now - fetchedAt < 120_000)
  const status = !fetchedAt
    ? phase === 'error'
      ? (fault ?? 'Prices didn’t load')
      : 'Fetching prices'
    : backup
      ? age
        ? `Daily backup, as of ${age}`
        : 'Daily backup'
      : aged
        ? age
          ? `As of ${age}`
          : 'As of'
        : age
          ? `Updated ${age}`
          : 'Updated'

  return (
    <>
      <p>
        <i className={fresh ? 'mark is-fresh' : aged ? 'mark is-stale' : 'mark'} aria-hidden="true" />
        <span>{status}</span>
      </p>
      {source && <p className={backup ? 'source-name is-backup' : 'source-name'}>{backup ? 'Prices can be a day old' : source}</p>}
    </>
  )
}

export function App({
  initialRates,
  seed,
  lead,
  extra,
}: {
  initialRates: Rates | null
  /** Pair pages start on this pair. The home page leaves it unset and keeps the saved choice. */
  seed?: { from: string; into: string }
  lead?: ReactNode
  extra?: ReactNode
}) {
  const stored = useSyncExternalStore(subscribePrefs, currentPrefs, () => SERVER_PREFS)
  const queryAmount = useSyncExternalStore(subscribeQuery, readQueryAmount, () => '')
  const pairKey = seed ? `${seed.from}:${seed.into}` : ''
  const [override, setOverride] = useState<{ key: string; prefs: Prefs } | null>(null)
  const seeded = !seed
    ? null
    : override?.key === pairKey
      ? override.prefs
      : { amount: queryAmount || '1', from: seed.from, into: seed.into }
  const prefs = seeded ?? stored
  const { amount, from, into } = prefs
  const night = useSyncExternalStore(subscribeNight, currentNight, () => false)
  const browser = useSyncExternalStore(subscribeNothing, () => true, () => false)
  const wide = useSyncExternalStore(subscribeWide, readWide, () => false)
  const [alsoChoice, setAlsoChoice] = useState<boolean | null>(null)
  const alsoOpen = alsoChoice ?? wide
  const wideReady = wide || alsoChoice !== null
  const [rates, setRates] = useState<Rates | null>(initialRates)
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>(initialRates ? 'ready' : 'loading')
  const [fault, setFault] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [hot, setHot] = useState<string | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const pickerRef = useRef<HTMLDivElement>(null)
  const noticeTimer = useRef(0)

  useEffect(() => {
    if (!browser) return
    const color = night ? '#090a07' : '#e8e6d8'
    const scheme = night ? 'dark' : 'light'
    document.documentElement.dataset.theme = night ? 'night' : 'day'
    document.documentElement.style.colorScheme = scheme
    const theme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (theme) theme.content = color
    const schemeMeta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')
    if (schemeMeta) schemeMeta.content = scheme
  }, [night, browser])

  useEffect(() => {
    if (!pickerOpen) return
    const list = pickerRef.current?.querySelector<HTMLElement>('.asset-list')
    const selected = list?.querySelector<HTMLButtonElement>('[aria-selected="true"]')
    if (!list || !selected) return
    const top = selected.offsetTop
    list.scrollTop = Math.max(0, top - list.clientHeight / 2 + selected.offsetHeight / 2)
    selected.focus()
  }, [pickerOpen])

  useEffect(() => {
    if (!pickerOpen) return
    function onPointerDown(event: PointerEvent) {
      if (!pickerRef.current?.contains(event.target as Node)) setPickerOpen(false)
    }
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') setPickerOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [pickerOpen])

  useEffect(() => {
    const controller = new AbortController()
    let generation = 0
    let timer = 0
    let stopped = false
    let lastOk = 0

    async function pull(force: boolean) {
      if (!force && lastOk && Date.now() - lastOk < 15_000) return
      const mine = ++generation
      try {
        const next = await fetchSheet(controller.signal)
        if (stopped || mine !== generation) return
        lastOk = Date.now()
        setFault(null)
        setRates(next)
        setPhase('ready')
        writeCache(next)
      } catch (error) {
        if (stopped || (error instanceof DOMException && error.name === 'AbortError')) return
        if (mine !== generation) return
        const message = error instanceof Error ? error.message : ''
        setFault(message === TOO_OLD ? message : null)
        if (initialRates) {
          setRates((current) => (current ? { ...current, stale: true } : current))
          setPhase('error')
          return
        }
        const cached = readCache()
        if (cached) {
          setRates({ ...cached, stale: true })
          setPhase('ready')
          return
        }
        setPhase('error')
      }
    }

    void pull(true)
    const loop = () => {
      timer = window.setTimeout(() => {
        if (document.visibilityState === 'visible') void pull(false)
        if (!stopped) loop()
      }, 60_000)
    }
    loop()
    const onVisible = () => {
      if (document.visibilityState === 'visible') void pull(false)
    }
    document.addEventListener('visibilitychange', onVisible)
    const refresh = () => void pull(true)
    window.addEventListener('rate:refresh', refresh)
    return () => {
      stopped = true
      controller.abort()
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('rate:refresh', refresh)
    }
  }, [initialRates])

  const parsed = parseAmount(amount)
  const quoteText = (value: number | null, id: string) =>
    value == null ? '—' : formatQuote(value, id, browser ? undefined : 'en-US')
  const source = ASSET_MAP[from]
  const targets = source.kind === 'coin' ? FIATS : COINS
  const featured = targets.find((asset) => asset.id === into) ?? targets[0]
  const sameKind = (source.kind === 'coin' ? COINS : FIATS).filter((asset) => asset.id !== from)
  const price = (asset: Asset) => (rates ? convert(parsed, from, asset.id, rates) : null)
  const featuredValue = price(featured)
  const intoWords = source.kind === 'coin' ? 'currency' : 'coins'
  const sameWords = source.kind === 'coin' ? 'other coins' : 'other currencies'

  function onPickerKey(event: KeyboardEvent<HTMLDivElement>) {
    const options = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]')]
    const index = options.findIndex((option) => option === document.activeElement)
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const next = event.key === 'ArrowDown' ? Math.min(options.length - 1, index + 1) : Math.max(0, index - 1)
      options[next]?.focus()
    } else if (event.key === 'Home') {
      event.preventDefault()
      options[0]?.focus()
    } else if (event.key === 'End') {
      event.preventDefault()
      options[options.length - 1]?.focus()
    }
  }

  function commit(next: Prefs) {
    if (seed) setOverride({ key: pairKey, prefs: next })
    savePrefs(next)
  }

  function chooseKind(kind: Kind) {
    if (source.kind === kind) return
    if (featured.kind === kind) {
      commit({ ...prefs, from: featured.id, into: from })
      setPickerOpen(false)
      return
    }
    const nextFrom = kind === 'coin' ? 'btc' : 'usd'
    commit({ ...prefs, from: nextFrom, into: defaultInto(nextFrom) })
    setPickerOpen(false)
  }

  function showNotice(text: string) {
    setNotice(text)
    window.clearTimeout(noticeTimer.current)
    noticeTimer.current = window.setTimeout(() => setNotice(null), 1600)
  }

  async function onQuote(asset: Asset, value: number | null) {
    if (value == null) return
    const formatted = formatQuote(value, asset.id)
    const line = `${formatQuote(parsed, from)} ${source.label} = ${formatted} ${asset.label}`
    const ok = await copyText(line)
    setHot(asset.id)
    window.setTimeout(() => setHot((current) => (current === asset.id ? null : current)), 1600)
    showNotice(ok ? `Copied ${formatted} ${asset.label}` : 'Couldn’t copy')
  }

  return (
    <div className="page">
      <Spine />

      <main className="sheet">
        <header className="top">
          {seed ? (
            <Link className="logo" href="/" prefetch={false}>
              <span>Crypto</span> <span>converter</span>
            </Link>
          ) : (
            <h1 className="logo">
              <span>Crypto</span> <span>converter</span>
            </h1>
          )}
          <div className={rates?.source === 'daily backup' ? 'status is-backup' : 'status'}>
            <PriceClock
              fetchedAt={rates?.fetchedAt ?? null}
              phase={phase}
              source={rates?.source ?? null}
              stale={rates?.stale === true}
              fault={fault}
            />
            <button type="button" onClick={() => window.dispatchEvent(new Event('rate:refresh'))}>
              Refresh
            </button>
            <button
              type="button"
              className="theme-toggle"
              aria-pressed={night}
              onClick={() => {
                saveNight(!night)
              }}
            >
              {night ? 'Day' : 'Night'}
            </button>
          </div>
        </header>
        {rates?.source === 'daily backup' && (
          <p className="backup-note" role="status">
            CoinGecko didn’t answer. These figures are from the daily backup and can be a day old.
          </p>
        )}
        {lead}

        <div className="workspace">
          <section className="controls" aria-label="Amount">
            <label className="amount-label" htmlFor="amount">
              You have
            </label>
            <input
              id="amount"
              ref={inputRef}
              className="amount"
              inputMode="decimal"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              value={amount}
              aria-describedby="convert-hint"
              onFocus={(event) => event.currentTarget.select()}
              onChange={(event) => {
                const next = event.target.value
                if (/^[0-9.,\s']*$/.test(next) && next.length <= 24) commit({ ...prefs, amount: next })
              }}
            />

            <div className="kind-switch" role="group" aria-label="Coin or currency">
              <button type="button" aria-pressed={source.kind === 'coin'} onClick={() => chooseKind('coin')}>
                Coin
              </button>
              <button
                type="button"
                aria-pressed={source.kind === 'fiat'}
                onClick={() => chooseKind('fiat')}
              >
                Currency
              </button>
            </div>
            <p id="convert-hint" className="convert-hint">
              {source.kind === 'coin'
                ? 'The sheet shows that amount in currency.'
                : 'The sheet shows that amount in coins.'}
            </p>
            <div className={pickerOpen ? 'picker is-open' : 'picker'} ref={pickerRef}>
              <button
                type="button"
                className="asset-name"
                aria-expanded={pickerOpen}
                aria-controls="asset-list"
                aria-haspopup="listbox"
                onClick={() => setPickerOpen((open) => !open)}
              >
                <span className="asset-title">
                  {source.name}
                  {source.id === 'sats' && <span> · 100,000,000 per bitcoin</span>}
                </span>
              </button>
              {pickerOpen && (
                <div
                  id="asset-list"
                  className="asset-list"
                  role="listbox"
                  aria-label={source.kind === 'coin' ? 'Coins' : 'Currencies'}
                  onKeyDown={onPickerKey}
                >
                  {(source.kind === 'coin' ? COINS : FIATS).map((asset) => (
                    <button
                      key={asset.id}
                      type="button"
                      role="option"
                      aria-selected={asset.id === from}
                      className="asset-option"
                      onClick={() => {
                        commit({ ...prefs, from: asset.id })
                        setPickerOpen(false)
                      }}
                    >
                      <span className="asset-code" translate="no">
                        {asset.label}
                      </span>
                      <span>{asset.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="field" aria-label={`In ${intoWords}`}>
            <img
              className="sheet-mark"
              src="/marks/rider.webp"
              alt=""
              width={560}
              height={715}
              decoding="sync"
              fetchPriority="high"
            />
            <div className="field-body">
              <div className="field-head">
                <h2>In {intoWords}</h2>
                <p translate="no">
                  {amount.trim() || '0'} {source.label}
                </p>
              </div>
              <div className="feature">
                <p className="feature-kicker" translate="no">
                  {amount.trim() || '0'} {source.label} =
                </p>
                <p className={`feature-value ${lengthClass(quoteText(featuredValue, featured.id))}`} translate="no">
                  {quoteText(featuredValue, featured.id)}
                </p>
                <p className="feature-name">
                  {featured.label} · {featured.name}
                </p>
                <button
                  type="button"
                  className="copy-btn"
                  onClick={() => onQuote(featured, featuredValue)}
                  disabled={featuredValue == null}
                >
                  {hot === featured.id ? 'Copied' : 'Copy'}
                </button>
              </div>
              <div className="board" role="radiogroup" aria-label={`Choose a ${source.kind === 'coin' ? 'currency' : 'coin'}`}>
                {targets.map((asset) => {
                  const value = price(asset)
                  const selected = asset.id === featured.id
                  return (
                    <button
                      key={asset.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      className="quote"
                      onClick={() => commit({ ...prefs, into: asset.id })}
                    >
                      <span className="quote-meta">
                        <span className="code" translate="no">
                          {asset.label}
                        </span>
                        <span className="name">{asset.name}</span>
                      </span>
                      <span className={`value ${lengthClass(quoteText(value, asset.id))}`} translate="no">
                        {quoteText(value, asset.id)}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </section>
        </div>

        <section
          className={`also${alsoOpen ? ' is-open' : ''}${wideReady ? ' is-ready' : ''}`}
          aria-label={`Same amount in ${sameWords}`}
        >
          <div className="also-head">
            <h2 id="also-title">Same amount in {sameWords}</h2>
            <button
              type="button"
              className="also-toggle"
              aria-expanded={alsoOpen}
              aria-controls="also-list"
              onClick={() => setAlsoChoice((open) => !(open ?? wide))}
            >
              {alsoOpen ? 'Hide' : 'Show'}
            </button>
          </div>
          <div className="minor" id="also-list">
              {sameKind.map((asset) => {
                const value = price(asset)
                return (
                  <button
                    key={asset.id}
                    type="button"
                    className="minor-quote"
                    onClick={() => commit({ ...prefs, from: asset.id })}
                    aria-label={`Convert ${asset.name} instead`}
                  >
                    <span className="code" translate="no">
                      {asset.label}
                    </span>
                    <span className={`value ${lengthClass(quoteText(value, asset.id))}`} translate="no">
                      {quoteText(value, asset.id)}
                    </span>
                    <span className="name">{asset.name}</span>
                  </button>
                )
              })}
            </div>
        </section>

        {extra ?? (
        <section className="guide" aria-label="About this crypto converter">
          <h2>Questions people ask</h2>
          <p className="guide-lead">{PAGE_DESCRIPTION}</p>
          <dl>
            {FAQ.map((item) => (
              <div key={item.question}>
                <dt>{item.question}</dt>
                <dd>{item.answer}</dd>
              </div>
            ))}
          </dl>
        </section>
        )}

        <footer>
          {SPONSOR && (
            <p className="sponsor">
              Sponsor:{' '}
              <a href={SPONSOR.url} rel="sponsored noopener noreferrer">
                {SPONSOR.name}
              </a>
              . {SPONSOR.line}
            </p>
          )}
          <p>
            {rates?.source === 'daily backup' ? (
              'CoinGecko didn’t answer, so these are backup prices and can be a day old. TON, TAO and ZANO may be missing.'
            ) : rates?.source === 'CoinLore' ? (
              <>
                Data provided by{' '}
                <a href="https://www.coinlore.com/" target="_blank" rel="noopener noreferrer">
                  CoinLore
                </a>
                .
              </>
            ) : (
              <>
                Powered by{' '}
                <a href="https://www.coingecko.com/" target="_blank" rel="noopener noreferrer">
                  CoinGecko
                </a>
                .
              </>
            )}{' '}
            The amount stays in this browser and is not part of that request. Vercel Analytics counts
            the visit and does not receive the amount.
          </p>
          <p>
            Built by{' '}
            <a href="https://x.com/0zkphilip" target="_blank" rel="noopener noreferrer">
              @0zkphilip
            </a>
            {'. '}
            <a
              href="https://github.com/philipgjorup/thecryptoconverter"
              target="_blank"
              rel="noopener noreferrer"
            >
              Open source on GitHub
            </a>.
          </p>
        </footer>
      </main>

      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </div>
  )
}

function lengthClass(text: string) {
  if (text.length > 18) return 'is-xs'
  if (text.length > 14) return 'is-sm'
  return ''
}

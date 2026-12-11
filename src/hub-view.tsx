import Link from 'next/link'
import { COINS, FIATS } from './market'
import { PAIR_COIN_IDS, PAIR_FIAT_IDS } from './pairs'
import { SITE_ORIGIN } from './seo'

function pairsFor(kind: 'coin' | 'fiat') {
  const coins = COINS.filter((coin) => PAIR_COIN_IDS.includes(coin.id))
  const fiats = FIATS.filter((fiat) => PAIR_FIAT_IDS.includes(fiat.id))
  if (kind === 'coin') {
    return coins.map((coin) => ({
      id: coin.id,
      name: coin.name,
      into: fiats.map((fiat) => ({ href: `/${coin.id}-to-${fiat.id}/`, label: `${coin.label} to ${fiat.label}` })),
      from: fiats.map((fiat) => ({ href: `/${fiat.id}-to-${coin.id}/`, label: `${fiat.label} to ${coin.label}` })),
    }))
  }
  return fiats.map((fiat) => ({
    id: fiat.id,
    name: fiat.name,
    into: coins.map((coin) => ({ href: `/${fiat.id}-to-${coin.id}/`, label: `${fiat.label} to ${coin.label}` })),
    from: coins.map((coin) => ({ href: `/${coin.id}-to-${fiat.id}/`, label: `${coin.label} to ${fiat.label}` })),
  }))
}

export function HubView({ kind }: { kind: 'coin' | 'fiat' }) {
  const title = kind === 'coin' ? 'Coins' : 'Currencies'
  const other = kind === 'coin' ? { href: '/currencies/', label: 'Currencies' } : { href: '/coins/', label: 'Coins' }
  const lead =
    kind === 'coin'
      ? 'Every coin on the converter has a page for each currency, and a page for the reverse. The amount you type on those pages stays in your browser.'
      : 'Every currency on the converter has a page for each coin, and a page for the reverse. The amount you type on those pages stays in your browser.'
  const groups = pairsFor(kind)
  const json = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Crypto Converter', item: `${SITE_ORIGIN}/` },
      { '@type': 'ListItem', position: 2, name: title, item: `${SITE_ORIGIN}${kind === 'coin' ? '/coins/' : '/currencies/'}` },
    ],
  }).replace(/</g, '\\u003c')

  return (
    <div className="page">
      <main className="sheet">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
        <p className="crumb">
          <Link href="/" prefetch={false}>
            Crypto Converter
          </Link>
          <span aria-hidden="true"> / </span>
          <span>{title}</span>
        </p>
        <h1 className="pair-title">{title}</h1>
        <p className="guide-lead">{lead}</p>
        <p className="guide-lead">
          <a href={other.href}>{other.label}</a>
        </p>
        {groups.map((group) => (
          <section className="guide" key={group.id} aria-label={group.name}>
            <h2>{group.name}</h2>
            <h3 className="pair-links-label">Into {kind === 'coin' ? 'a currency' : 'a coin'}</h3>
            <ul className="pair-links">
              {group.into.map((link) => (
                <li key={link.href}>
                  <a href={link.href}>{link.label}</a>
                </li>
              ))}
            </ul>
            <h3 className="pair-links-label">The other way</h3>
            <ul className="pair-links">
              {group.from.map((link) => (
                <li key={link.href}>
                  <a href={link.href}>{link.label}</a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </div>
  )
}

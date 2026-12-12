import { ASSET_MAP, convert, formatQuote, type Asset, type Rates } from './market'
import { PAIR_COIN_IDS, PAIR_FIAT_IDS, type ListedPair } from './pairs'
import { SITE_ORIGIN } from './seo'

export type AssetNote = {
  titleName: string
  proseName: string
  /** Two sentences that are only true of this asset. */
  fact: string
  faqQ: string
  faqA: string
}

export const COIN_NOTES: Record<string, AssetNote> = {
  btc: {
    titleName: 'Bitcoin',
    proseName: 'Bitcoin',
    fact: 'The issuance schedule ends at twenty-one million coins. This page prices one whole coin, not a share of a mining pool and not a wrapped token on another chain.',
    faqQ: 'Is this one bitcoin, or a fraction of the supply?',
    faqA: 'One BTC on this page is one bitcoin. The cap is twenty-one million coins. A smaller holding is just a smaller multiple of the same rate, which is what the table is for.',
  },
  sats: {
    titleName: 'Satoshis',
    proseName: 'satoshis',
    fact: 'A satoshi is one hundred-millionth of a bitcoin. There is no separate satoshi market, so the rate is the bitcoin price divided by 100,000,000.',
    faqQ: 'Why is there no satoshi order book?',
    faqA: 'Satoshis are a unit of bitcoin, the way cents are a unit of a dollar. Choosing SATS divides the bitcoin price by 100,000,000. It does not look up a second coin.',
  },
  eth: {
    titleName: 'Ethereum',
    proseName: 'Ethereum',
    fact: 'Ethereum is the chain people use for contracts and tokens, and the coin also pays the fee for those transactions. The rate here is for the coin itself, not for gas and not for a token built on top.',
    faqQ: 'Does this include the gas fee?',
    faqA: 'No. The figure is the price of one ETH. A transfer also costs gas, which changes with the network and is not added here.',
  },
  usdt: {
    titleName: 'Tether',
    proseName: 'Tether',
    fact: 'Tether is a token that aims to stay near one US dollar, with reserves claimed against the tokens in circulation. In another currency it mostly follows that currency’s dollar rate, not a separate local market in the token.',
    faqQ: 'Why does Tether sit near the cash rate?',
    faqA: 'Tether is meant to track one US dollar. Once the quote is a currency other than the dollar, the figure is that peg times the currency’s dollar rate, so it stays near cash rather than near Bitcoin.',
  },
  bnb: {
    titleName: 'BNB',
    proseName: 'BNB',
    fact: 'BNB pays fees on BNB Chain and is burned on a schedule. It is not a dollar token, so a price near the dollar would be a coincidence, not the design.',
    faqQ: 'Is BNB a stablecoin?',
    faqA: 'No. BNB is the fee coin of BNB Chain. It moves with its own market. A dollar stablecoin on this site is USDT or USDC.',
  },
  usdc: {
    titleName: 'USD Coin',
    proseName: 'USD Coin',
    fact: 'USD Coin is issued so it can be redeemed near one US dollar. Circle publishes the reserve breakdown. A price in another currency is that dollar peg converted, which is why it does not behave like Bitcoin.',
    faqQ: 'Who stands behind USD Coin?',
    faqA: 'Circle issues USD Coin and publishes what the reserves are held in. This page does not check those reserves. It only shows the aggregated market rate.',
  },
  sol: {
    titleName: 'Solana',
    proseName: 'Solana',
    fact: 'Solana is built for high throughput and low fees, and the coin is also the fee for transactions on that chain. Outages and restarts have happened. The rate does not say whether the network is healthy right now.',
    faqQ: 'Does the Solana price mean the network is up?',
    faqA: 'No. The figure is a market rate. Solana has halted and restarted before. A live price does not tell you that a transaction will land.',
  },
  trx: {
    titleName: 'TRON',
    proseName: 'TRON',
    fact: 'TRON is widely used to move dollar tokens, because the fee is low. TRX is the chain’s own coin, not the dollar token riding on it. A TRX price is not a USDT price.',
    faqQ: 'Is TRX the same as a dollar token on TRON?',
    faqA: 'No. USDT can move on TRON, and that token aims to track the dollar. TRX is a separate coin with its own market. This page is the TRX market.',
  },
  zec: {
    titleName: 'Zcash',
    proseName: 'Zcash',
    fact: 'Zcash lets a holder shield a payment or leave it public. The market rate is the same either way. This page cannot see shielded balances, and it does not try.',
    faqQ: 'Does a shielded Zcash balance change the rate?',
    faqA: 'No. Shielded and transparent coins share one market price. Privacy hides the balance. It does not create a second quote.',
  },
  xmr: {
    titleName: 'Monero',
    proseName: 'Monero',
    fact: 'Monero is private by default: amounts and counterparties are hidden on the public chain. The rate here is still a public market price. It says nothing about anyone’s balance.',
    faqQ: 'Can this page see a Monero balance?',
    faqA: 'No. Monero hides amounts and counterparties. The converter only has the public market rate, and the amount you type never leaves the browser.',
  },
  doge: {
    titleName: 'Dogecoin',
    proseName: 'Dogecoin',
    fact: 'Dogecoin has no hard cap. Miners are paid a fixed number of new coins each block, so the supply keeps growing. That is the opposite of Bitcoin’s twenty-one million limit.',
    faqQ: 'Is Dogecoin capped like Bitcoin?',
    faqA: 'No. Dogecoin adds a fixed block reward with no final supply. Bitcoin’s issuance ends. The two rates are independent.',
  },
  bch: {
    titleName: 'Bitcoin Cash',
    proseName: 'Bitcoin Cash',
    fact: 'Bitcoin Cash split from Bitcoin in 2017 over block size and has been a separate chain since. Coins on one chain are not spendable on the other. The tickers are easy to mix up, and the prices are not.',
    faqQ: 'Can I treat Bitcoin Cash as Bitcoin?',
    faqA: 'No. They have been separate chains since 2017. Sending BTC to a Bitcoin Cash address, or the reverse, is not what this converter does, and it can lose the coins.',
  },
  ltc: {
    titleName: 'Litecoin',
    proseName: 'Litecoin',
    fact: 'Litecoin’s blocks are meant to arrive about four times faster than Bitcoin’s, and it uses a different hashing algorithm. It is a payments coin with its own market, not a unit of bitcoin.',
    faqQ: 'Is Litecoin just faster Bitcoin?',
    faqA: 'It was designed with faster blocks and a different proof-of-work. The market treats it as its own coin. This rate is not a fraction of the bitcoin price.',
  },
  ton: {
    titleName: 'Toncoin',
    proseName: 'Toncoin',
    fact: 'Toncoin is the coin of The Open Network. The daily backup often has no row for it. If CoinGecko and CoinLore both fail, this pair can be blank while Bitcoin still shows a number.',
    faqQ: 'Why might Toncoin disappear when other coins do not?',
    faqA: 'The last-resort daily file often omits Toncoin. Live answers from CoinGecko or CoinLore still include it. A blank Toncoin line with a visible Bitcoin line means the page fell through to that file.',
  },
  tao: {
    titleName: 'Bittensor',
    proseName: 'Bittensor',
    fact: 'Bittensor pays miners for machine-learning work on an open network. The ticker is TAO. The daily backup has no TAO row, checked on 10 December 2026, so a total outage of the live sources leaves this pair empty.',
    faqQ: 'What does the TAO rate represent?',
    faqA: 'TAO is the coin of Bittensor, the network that pays for machine-learning work. The figure is the aggregated market price of that coin. It is not a wage quote for a particular model.',
  },
  dash: {
    titleName: 'Dash',
    proseName: 'Dash',
    fact: 'Dash is a separate payments chain with masternodes and an instant-send option. A Dash balance is not a Bitcoin balance, even though the names both start from the same era.',
    faqQ: 'Is Dash a Bitcoin balance with a different name?',
    faqA: 'No. Dash has its own chain and its own masternode layer. The converter will not turn a Dash amount into a Bitcoin transaction.',
  },
  zano: {
    titleName: 'Zano',
    proseName: 'Zano',
    fact: 'Zano is a small privacy coin. The daily backup often has no row for it, as with Toncoin and Bittensor. A missing Zano figure does not mean the other coins failed.',
    faqQ: 'Why is Zano more likely to be missing than Bitcoin?',
    faqA: 'The daily backup file is a long tail of dollar rates and often skips Zano. The live sources are asked first. Zano is blank only when those sources failed and the backup has no row.',
  },
}

export const FIAT_NOTES: Record<string, AssetNote> = {
  usd: {
    titleName: 'US Dollar',
    proseName: 'US dollars',
    fact: 'The dollar is the quote the other sources publish first. Every other currency on this sheet is that dollar price times a currency rate, except where a source already returned the currency directly.',
    faqQ: 'Why do the other currencies start from the dollar?',
    faqA: 'CoinGecko, CoinLore, and the daily file all publish a dollar price. Other currencies are converted from that, unless the live answer already included them. The dollar page is the one that does not need that extra step.',
  },
  eur: {
    titleName: 'Euro',
    proseName: 'euro',
    fact: 'The euro is the currency of the euro area. It is not a peg to the dollar, so a euro price moves both when the coin moves and when the euro’s dollar rate moves.',
    faqQ: 'Why did the euro figure move when the dollar figure did not?',
    faqA: 'The coin’s dollar price and the euro’s dollar rate are separate. Either one can change the euro result. A quiet dollar price does not mean the euro line stays still.',
  },
  jpy: {
    titleName: 'Japanese Yen',
    proseName: 'yen',
    fact: 'Yen amounts on this sheet are shown with no minor unit once they are at least 1. A fraction of a yen still shows decimals, because rounding a tiny amount to zero would hide it.',
    faqQ: 'Why does the yen figure have no decimals?',
    faqA: 'Once the yen amount is at least 1, the sheet rounds to a whole yen. Below that, decimals stay so a small conversion does not display as zero.',
  },
  cny: {
    titleName: 'Chinese Yuan',
    proseName: 'yuan',
    fact: 'The yuan figure is an aggregated offshore-style market rate, not a cash desk in mainland China and not a promise that a bank will exchange at this number.',
    faqQ: 'Is this the rate a bank in China will use?',
    faqA: 'No. It is the aggregated market rate the price sources publish. A bank, a card, or an exchange desk can differ, and this site does not place the trade.',
  },
  gbp: {
    titleName: 'British Pound',
    proseName: 'pounds',
    fact: 'The pound here is sterling. It is not the euro, and it is not pegged to the dollar, so the pound line has its own currency move on top of the coin.',
    faqQ: 'Which pound is this?',
    faqA: 'Sterling, the British pound (GBP). It is not the Egyptian pound or any other pound, and it is not the euro.',
  },
  aud: {
    titleName: 'Australian Dollar',
    proseName: 'Australian dollars',
    fact: 'The Australian dollar is a commodity-linked currency. It can move against the US dollar on a day when the coin’s dollar price is flat, and this page will show that.',
    faqQ: 'Why is the Australian dollar line not a fixed offset from the US dollar?',
    faqA: 'Australia’s dollar floats. The page multiplies the coin’s dollar price by the current Australian dollar rate. That rate is not a fixed markup.',
  },
  cad: {
    titleName: 'Canadian Dollar',
    proseName: 'Canadian dollars',
    fact: 'The Canadian dollar floats against the US dollar. A coin priced in Canadian dollars moves with both the coin and that exchange rate.',
    faqQ: 'Is the Canadian dollar figure just the US dollar with tax added?',
    faqA: 'No. There is no tax and no fee in the figure. It is the coin’s dollar price converted at the Canadian dollar’s market rate.',
  },
  crc: {
    titleName: 'Costa Rican Colón',
    proseName: 'Costa Rican colón',
    fact: 'The colón is the currency of Costa Rica. Coin prices in colón are large whole numbers because one US dollar is several hundred colón, so one bitcoin is tens of millions of them.',
    faqQ: 'Why is a bitcoin so many colón?',
    faqA: 'One US dollar is a few hundred colón, and a bitcoin is tens of thousands of dollars. Multiplying those is why the colón figure runs to the tens of millions. The unit is still one coin.',
  },
  dkk: {
    titleName: 'Danish Krone',
    proseName: 'Danish krone',
    fact: 'Denmark keeps the krone in a band around the euro. It is not the euro, and a krone price is not a euro price with a different symbol.',
    faqQ: 'Is the krone just the euro renamed?',
    faqA: 'No. Denmark maintains a tight band against the euro, so the two rates are close and usually move together. They are still different currencies, and this page quotes the krone.',
  },
  mxn: {
    titleName: 'Mexican Peso',
    proseName: 'Mexican pesos',
    fact: 'The Mexican peso floats. A peso price of a coin is the dollar price times the peso’s dollar rate, and that rate moves on its own news.',
    faqQ: 'Does this peso figure include a Mexican exchange-house fee?',
    faqA: 'No. It is the aggregated market rate with no fee added. A casa de cambio can quote a worse number. This site does not sell the coins.',
  },
  ars: {
    titleName: 'Argentine Peso',
    proseName: 'Argentine pesos',
    fact: 'The Argentine peso’s dollar rate moves more than the dollar rates of the euro or the pound. A backup that is a day old can be further off in pesos than it is in dollars, even when the coin’s dollar price was fine.',
    faqQ: 'Why can the peso figure look stale sooner?',
    faqA: 'The peso’s dollar rate can move a lot in a day. The daily backup is allowed to be that old. A live CoinGecko answer is still about a minute old, and the page says which source you are looking at.',
  },
  cop: {
    titleName: 'Colombian Peso',
    proseName: 'Colombian pesos',
    fact: 'CoinGecko’s minute-by-minute list has no Colombian peso. The peso line is the coin’s dollar price times the daily dollar rate for the peso, even on minutes when CoinGecko answered for every other currency.',
    faqQ: 'Why does the Colombian peso use a daily rate?',
    faqA: 'The minute list has no peso, so the peso is filled from the daily dollar file. Other currencies on the same page can be a minute old while the peso conversion uses that daily rate. The sheet says which source supplied the coins.',
  },
  krw: {
    titleName: 'Korean Won',
    proseName: 'won',
    fact: 'Won amounts of at least 1 are shown with no minor unit. One dollar is well over a thousand won, so coin prices in won are large whole numbers.',
    faqQ: 'Why is the won figure a whole number?',
    faqA: 'At one won or more, the sheet does not show a fraction of a won. Smaller results keep decimals so they do not collapse to zero.',
  },
  inr: {
    titleName: 'Indian Rupee',
    proseName: 'rupees',
    fact: 'The rupee figure is the aggregated market conversion. It is not an Indian exchange’s retail rate, and it is not a statement about whether a particular coin trades on a local venue.',
    faqQ: 'Is this the rate on an Indian exchange?',
    faqA: 'No. It is the global aggregated price converted into rupees. A local book can differ. This site does not connect to an exchange account.',
  },
  idr: {
    titleName: 'Indonesian Rupiah',
    proseName: 'rupiah',
    fact: 'The rupiah is a small unit, so one dollar is many thousands of rupiah and one bitcoin is a very wide number. The size is the currency, not a different coin.',
    faqQ: 'Why is the rupiah number so wide?',
    faqA: 'One US dollar is on the order of tens of thousands of rupiah. A coin worth thousands of dollars becomes hundreds of millions of rupiah. The table uses the same rate at smaller amounts.',
  },
  thb: {
    titleName: 'Thai Baht',
    proseName: 'baht',
    fact: 'The baht floats against the dollar. This page converts the coin at that market rate and does not add the spread a Thai exchange booth would charge.',
    faqQ: 'Does this match a Bangkok exchange booth?',
    faqA: 'Usually not exactly. A booth sells cash at a spread. This figure is the aggregated mid-market conversion, with no fee added.',
  },
  vnd: {
    titleName: 'Vietnamese Dong',
    proseName: 'dong',
    fact: 'The dong is shown with no minor unit once the amount is at least 1, and one dollar is tens of thousands of dong. Coin prices in dong are among the widest numbers on the sheet.',
    faqQ: 'Why does the dong figure drop the decimals?',
    faqA: 'From 1 dong upward the sheet shows a whole number. The unit is small enough that a fraction of a dong is not how people count it. Amounts below 1 keep decimals.',
  },
  php: {
    titleName: 'Philippine Peso',
    proseName: 'Philippine pesos',
    fact: 'The Philippine peso here is PHP, not the Mexican or Argentine peso. Those are separate markets and separate pages.',
    faqQ: 'Which peso is PHP?',
    faqA: 'The Philippine peso. Mexican pesos are MXN, Argentine pesos are ARS, and Colombian pesos are COP. Each has its own page because the rates are not the same.',
  },
  myr: {
    titleName: 'Malaysian Ringgit',
    proseName: 'ringgit',
    fact: 'The ringgit is Malaysia’s currency. The figure is the aggregated conversion, not a rate from a Malaysian bank counter.',
    faqQ: 'Is the ringgit rate a bank counter rate?',
    faqA: 'No. Banks and apps add their own spread. This number is the market conversion the price sources publish, with nothing added on top.',
  },
  sgd: {
    titleName: 'Singapore Dollar',
    proseName: 'Singapore dollars',
    fact: 'The Singapore dollar is managed against a basket, not pegged to the US dollar. It will not sit at a fixed distance from the dollar line.',
    faqQ: 'Is the Singapore dollar pegged to the US dollar?',
    faqA: 'No. The Monetary Authority of Singapore manages it against a basket. The coin’s Singapore dollar price can move even when the US dollar price does not.',
  },
  hkd: {
    titleName: 'Hong Kong Dollar',
    proseName: 'Hong Kong dollars',
    fact: 'The Hong Kong dollar is held in a band near the US dollar. It tracks the dollar more tightly than the euro or the pound does, which is why the two lines usually move together.',
    faqQ: 'Why does the Hong Kong dollar line follow the US dollar so closely?',
    faqA: 'The Hong Kong dollar trades in a narrow band against the US dollar. A coin’s HKD price is close to its USD price times that band, not an independent free float like the euro.',
  },
  twd: {
    titleName: 'Taiwan Dollar',
    proseName: 'Taiwan dollars',
    fact: 'The Taiwan dollar is its own market, not the Hong Kong dollar and not the yuan. The ticker is TWD.',
    faqQ: 'Is the Taiwan dollar the same as the Hong Kong dollar?',
    faqA: 'No. TWD and HKD are different currencies with different rates. The yuan (CNY) is a third one. Each page quotes only the currency in its address.',
  },
  brl: {
    titleName: 'Brazilian Real',
    proseName: 'Brazilian reais',
    fact: 'The real floats, and one dollar is several reais, so coin prices in reais sit well above the dollar figure. The page does not add Brazilian tax.',
    faqQ: 'Does the real figure include IOF or a local fee?',
    faqA: 'No. Fees and taxes depend on how you trade and are not part of this rate. The number is the aggregated market conversion only.',
  },
  try: {
    titleName: 'Turkish Lira',
    proseName: 'Turkish lira',
    fact: 'The lira’s dollar rate moves more than the dollar rates of the euro or the pound. A day-old backup can be visibly wrong in lira even when the coin’s dollar price in that file was acceptable.',
    faqQ: 'Why might the lira page look off by more than the dollar page?',
    faqA: 'The backup is allowed to be a day old, and the lira can move a lot in a day. A live source is about a minute old. The line under the converter names which one you are seeing.',
  },
  ngn: {
    titleName: 'Nigerian Naira',
    proseName: 'naira',
    fact: 'One dollar is a large number of naira, so a single coin is a wide naira figure. The width is the currency unit. It is not a sign that the coin is priced differently in kind.',
    faqQ: 'Why is the naira figure so much larger than the dollar figure?',
    faqA: 'The naira’s unit is small relative to the dollar. Multiplying a coin’s dollar price by the naira rate produces a wide number. The table’s 0.001 row is the same rate on a smaller amount.',
  },
  zar: {
    titleName: 'South African Rand',
    proseName: 'rand',
    fact: 'The rand floats and often moves more in a week than the euro does. The coin’s rand price combines that currency move with the coin’s own move.',
    faqQ: 'Is the rand a peg to the dollar?',
    faqA: 'No. The rand floats. A rand total can change because the rand moved, because the coin moved, or both. The page does not split those two causes into separate numbers.',
  },
  uah: {
    titleName: 'Ukrainian Hryvnia',
    proseName: 'hryvnia',
    fact: 'The hryvnia is Ukraine’s currency. The figure is the aggregated market conversion the price sources publish, not an official cash rate at a Ukrainian bank.',
    faqQ: 'Is this the official hryvnia cash rate?',
    faqA: 'No. It is the market conversion from the same sources as the other currencies. A bank or exchange desk can quote something else, and this site does not place the trade.',
  },
  chf: {
    titleName: 'Swiss Franc',
    proseName: 'Swiss francs',
    fact: 'The Swiss franc is not the euro. It often trades a bit stronger than a casual “Europe” price would suggest, which is why a franc page is not a duplicate of the euro page.',
    faqQ: 'Can I use the euro page for Swiss francs?',
    faqA: 'No. The franc and the euro are different currencies and the rates differ. Use the CHF page for francs. The euro page will not match a Swiss quote.',
  },
}

const AMOUNT_ROWS = [
  { n: 0.001, label: '0.001' },
  { n: 0.01, label: '0.01' },
  { n: 0.1, label: '0.1' },
  { n: 1, label: '1' },
  { n: 10, label: '10' },
] as const

const BACKUP_GAP = new Set(['ton', 'tao', 'zano'])

export type RateView = {
  price: number | null
  asOf: string | null
  source: Rates['source'] | null
  stale: boolean
}

export type PairLink = { href: string; label: string }

export type PairModel = {
  href: string
  slug: string
  from: Asset
  to: Asset
  fromNote: AssetNote
  toNote: AssetNote
  title: string
  description: string
  h1: string
  answer: string
  explainer: string[]
  faq: { question: string; answer: string }[]
  rows: { amount: string; value: string }[]
  reverse: PairLink
  sameCoin: PairLink[]
  sameCurrency: PairLink[]
  hub: { href: '/coins/' | '/currencies/'; label: 'Coins' | 'Currencies' }
}

export function noteFor(id: string): AssetNote {
  const note = COIN_NOTES[id] ?? FIAT_NOTES[id]
  if (!note) throw new Error(`missing pair note for ${id}`)
  return note
}

function asset(id: string): Asset {
  const found = ASSET_MAP[id]
  if (!found) throw new Error(`unknown asset ${id}`)
  return found
}

export function utcClock(iso: string): string | null {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  const hh = String(date.getUTCHours()).padStart(2, '0')
  const mm = String(date.getUTCMinutes()).padStart(2, '0')
  return `${hh}:${mm}`
}

export function viewRate(from: string, to: string, rates: Rates | null): RateView {
  if (!rates) return { price: null, asOf: null, source: null, stale: false }
  const price = convert(1, from, to, rates)
  return {
    price: price != null && price > 0 ? price : null,
    asOf: rates.asOf ?? new Date(rates.fetchedAt).toISOString(),
    source: rates.source,
    stale: rates.stale === true || rates.source === 'daily backup',
  }
}

function answerLine(from: Asset, to: Asset, rate: RateView): string {
  if (rate.price == null) {
    return `The ${from.label} to ${to.label} rate is not on this sheet right now.`
  }
  const formatted = formatQuote(rate.price, to.id, 'en-US')
  const clock = rate.asOf ? utcClock(rate.asOf) : null
  if (!clock) return `1 ${from.label} = ${formatted} ${to.label}`
  const verb = rate.stale ? 'as of' : 'updated'
  return `1 ${from.label} = ${formatted} ${to.label}, ${verb} ${clock} UTC`
}

function pairDescription(from: Asset, to: Asset, fromNote: AssetNote, toNote: AssetNote, rate: RateView): string {
  const base = `${from.label} to ${to.label}: live ${fromNote.titleName} to ${toNote.titleName} converter. No account. The amount stays in your browser.`
  if (base.length > 160 || rate.price == null) return base.slice(0, 160)
  const withRate = `1 ${from.label} = ${formatQuote(rate.price, to.id, 'en-US')} ${to.label}. ${base}`
  return withRate.length <= 160 ? withRate : base
}

function directionParagraph(from: Asset, to: Asset, fromNote: AssetNote, toNote: AssetNote): string {
  if (from.kind === 'coin') {
    return `${fromNote.proseName} is priced here in ${toNote.proseName}. The line at the top is one ${from.label} in ${to.label}. The table multiplies that same unit so a smaller or larger holding can be read without retyping.`
  }
  return `One ${fromNote.proseName} converts to a quantity of ${toNote.proseName}, not to another banknote. The line at the top is that quantity of ${to.label} for a single ${from.label}. The table repeats the division for the smaller and larger amounts.`
}

function cadenceParagraph(from: Asset, to: Asset, rate: RateView): string {
  const coin = from.kind === 'coin' ? from : to
  const fiat = from.kind === 'fiat' ? from : to
  const privacy = 'The amount you type stays in this browser and is not part of the price request.'
  const gap = BACKUP_GAP.has(coin.id)
    ? ` The daily backup often has no ${coin.label} row, so this pair can be empty while Bitcoin still has a figure.`
    : ''
  const peso =
    fiat.id === 'cop'
      ? ' The Colombian peso is not on CoinGecko’s minute list. It is the dollar price times the daily peso rate, including when CoinGecko priced the coin.'
      : ''
  const sats =
    coin.id === 'sats'
      ? ' Satoshis are the bitcoin price divided by 100,000,000. There is no second request for them.'
      : ''
  if (!rate.source || rate.price == null) {
    return `No ${from.label} to ${to.label} figure came back. The server tries CoinGecko, then CoinLore, then a daily backup, and it drops anything older than a day.${gap}${peso}${sats} ${privacy}`
  }
  const clock = rate.asOf ? utcClock(rate.asOf) : null
  const when = clock ? ` The figure is marked ${clock} UTC.` : ''
  if (rate.source === 'CoinGecko') {
    return `CoinGecko supplied this ${from.label} to ${to.label} rate.${when} The server reuses a CoinGecko answer for about a minute, and this page is regenerated within ten minutes. With the page open, the converter asks again about once a minute.${gap}${peso}${sats} ${privacy}`
  }
  if (rate.source === 'CoinLore') {
    return `CoinGecko did not answer, so this ${from.label} to ${to.label} rate is from CoinLore.${when} CoinLore’s dollar price is converted into the other currencies. The page is regenerated within ten minutes, and the open converter still refreshes about once a minute.${gap}${peso}${sats} ${privacy}`
  }
  return `Neither live source answered, so this ${from.label} to ${to.label} rate is the daily backup.${when} That file can be a day old. Anything older than a day is not shown. The page still regenerates within ten minutes and will switch back when a live source answers.${gap}${peso}${sats} ${privacy}`
}

function sourceFaq(from: Asset, to: Asset, rate: RateView): { question: string; answer: string } {
  const coin = from.kind === 'coin' ? from : to
  const fiat = from.kind === 'fiat' ? from : to
  if (coin.id === 'sats') {
    return {
      question: `How is a satoshi priced in ${fiat.label}?`,
      answer: `One bitcoin is 100,000,000 satoshis, and there is no separate order book. The ${fiat.label} figure is the bitcoin price divided by that number. The amount you type stays in this browser.`,
    }
  }
  if (fiat.id === 'cop') {
    return {
      question: 'Why is the Colombian peso not from the same minute list?',
      answer: `CoinGecko’s minute list has no peso. ${coin.label} in COP is the dollar price times the daily peso rate, even when CoinGecko priced the other currencies. The amount you type stays in this browser and is not sent with that request.`,
    }
  }
  if (coin.id === 'usdt' || coin.id === 'usdc') {
    return {
      question: `Does this page add a fee to the ${coin.label} rate?`,
      answer: `No fee is added to the ${coin.label} figure. ${noteFor(coin.id).fact} The amount you type stays in this browser and is not part of the price request.`,
    }
  }
  const clock = rate.asOf ? utcClock(rate.asOf) : null
  const named = rate.source ?? 'no source'
  const when = clock ? ` The time on this answer is ${clock} UTC.` : ''
  return {
    question: `How often does the ${from.label} to ${to.label} rate update?`,
    answer: `The server asks CoinGecko first and keeps a good answer for about a minute. This page is cached and regenerated within ten minutes. While it is open, the converter asks this site again about once a minute. Right now the figure is from ${named}.${when} The amount you type stays in this browser.`,
  }
}

function tickerLink(from: string, to: string): PairLink {
  return { href: `/${from}-to-${to}/`, label: `${asset(from).label} to ${asset(to).label}` }
}

export function pairModel(pair: ListedPair, rate: RateView): PairModel {
  const from = asset(pair.from)
  const to = asset(pair.to)
  const fromNote = noteFor(pair.from)
  const toNote = noteFor(pair.to)
  const title = `${from.label} to ${to.label}: ${fromNote.titleName} to ${toNote.titleName} converter, live rate`
  const coinId = from.kind === 'coin' ? from.id : to.id
  const fiatId = from.kind === 'fiat' ? from.id : to.id
  const coinFirst = from.kind === 'coin'
  const sameCoin = PAIR_FIAT_IDS.filter((id) => id !== fiatId).map((id) =>
    tickerLink(coinFirst ? coinId : id, coinFirst ? id : coinId),
  )
  const sameCurrency = PAIR_COIN_IDS.filter((id) => id !== coinId).map((id) =>
    tickerLink(coinFirst ? id : fiatId, coinFirst ? fiatId : id),
  )
  return {
    href: pair.href,
    slug: pair.slug,
    from,
    to,
    fromNote,
    toNote,
    title,
    description: pairDescription(from, to, fromNote, toNote, rate),
    h1: `${from.label} to ${to.label}`,
    answer: answerLine(from, to, rate),
    explainer: [
      directionParagraph(from, to, fromNote, toNote),
      fromNote.fact,
      toNote.fact,
      cadenceParagraph(from, to, rate),
    ],
    faq: [
      {
        question: `What is 1 ${from.label} in ${to.label} right now?`,
        answer:
          rate.price == null
            ? `There is no ${from.label} to ${to.label} figure on this sheet right now. The converter below fills in when this site has a price. The amount you type still stays in the browser.`
            : `${answerLine(from, to, rate)}. This is an aggregated market price, not the last trade on one exchange, and not a promise of what an order will fill at.`,
      },
      { question: fromNote.faqQ, answer: fromNote.faqA },
      { question: toNote.faqQ, answer: toNote.faqA },
      sourceFaq(from, to, rate),
    ],
    rows: AMOUNT_ROWS.map((row) => ({
      amount: row.label,
      value: rate.price == null ? '—' : formatQuote(row.n * rate.price, to.id, 'en-US'),
    })),
    reverse: {
      href: `/${to.id}-to-${from.id}/`,
      label: `${toNote.proseName} to ${fromNote.proseName}`,
    },
    sameCoin,
    sameCurrency,
    hub: coinFirst ? { href: '/coins/', label: 'Coins' } : { href: '/currencies/', label: 'Currencies' },
  }
}

export function pairJsonLd(model: PairModel) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Crypto Converter', item: `${SITE_ORIGIN}/` },
          {
            '@type': 'ListItem',
            position: 2,
            name: model.hub.label,
            item: `${SITE_ORIGIN}${model.hub.href}`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: `${model.from.label} to ${model.to.label}`,
            item: `${SITE_ORIGIN}${model.href}`,
          },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: model.faq.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer },
        })),
      },
    ],
  }
}

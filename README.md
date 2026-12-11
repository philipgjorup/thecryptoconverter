# Crypto Converter

An open-source converter for coins you can spend, priced in US dollars, euro, yen, yuan, British pounds, Australian and Canadian dollars, Costa Rican colón, Danish krone, Mexican, Argentine, and Colombian pesos, the main Asian currencies, and the real, lira, naira, rand, hryvnia, and Swiss franc.

The live page is [www.thecryptoconverter.com](https://www.thecryptoconverter.com). The source is MIT licensed. The first view is rendered on the server as 1 BTC in US dollars, from the same public price list. The amount a visitor types is applied in the browser after that and is still not sent anywhere.

## Coins

Listed by market cap: Bitcoin, satoshis, Ethereum, Tether, BNB, USD Coin, Solana, TRON, Zcash, Monero, Dogecoin, Bitcoin Cash, Litecoin, Toncoin, Bittensor, Dash, and Zano.

Satoshis are bitcoin divided by 100,000,000. There is no separate satoshi market.

## Private by default

There is no account and no wallet connection. The amount you type stays in this browser. The price request does not include that amount.

Two things do leave the browser:

- A request to this site for the public price list (`/api/rates`). The server then asks CoinGecko, or a fallback if CoinGecko does not answer. That request does not include the amount, and the visitor’s browser does not call CoinGecko.
- A visit count from Vercel Analytics. That count does not include the amount.

## Harder to tamper with

The live site will not load inside another page. Only this site’s own scripts can run, and a logo file is served so opening it cannot run code. A saved price list is shown only when it is a normal quote. A Bitcoin figure outside a very wide range is dropped, and the page asks for prices again. Nothing here is a wallet, and the amount you type is not part of the price request.

To report a problem: [security.txt](https://www.thecryptoconverter.com/.well-known/security.txt).

## Prices

The server uses CoinGecko’s public `simple/price` API. A key is optional (`COINGECKO_API_KEY`). The page asks this site again about once a minute while it is open, and it skips a repeat if the last good answer was under 15 seconds ago. Where the prices come from, and what the terms allow, is written in `docs/RATES.md`.

The number is an aggregated price, not the last trade on one exchange. A small difference against Binance, Kraken, or another book is normal. The sheet shows the source and how long ago it was fetched. **CoinGecko** means that API answered. **CoinLore** means CoinGecko did not and the second source did. **Daily backup** means neither live source answered: a note across the sheet says the figures can be a day old, and Toncoin, Bittensor, and Zano can be missing. The Colombian peso uses that same daily dollar rate even when CoinGecko answers, because the minute-by-minute list has no peso. A saved figure older than a day is not shown.

To check a price, open the coin’s logo on a wide screen. It goes to that coin’s CoinGecko page. Satoshis open the Bitcoin page.

## Add a coin

Add one entry to `COINS` in `src/market.ts`, in market-cap order, with its CoinGecko id in `gecko` and a logo file in `public/marks`. On a wide screen the right column is those logos, each the same size and linked to that coin’s CoinGecko page. Satoshis are left out so Bitcoin appears once. The left side repeats the same tickers.

## License

MIT. See [LICENSE](LICENSE).

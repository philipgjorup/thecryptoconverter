# Rates

The converter reads prices through one server function, `getRates(base, quotes)` in `src/rates-core.ts`. The page, and later the widget and the MCP route, should call that function (or `loadSheet`, which is the same fetch). The browser asks this site for `/api/rates`. It does not call a price host itself.

Every figure has a price, an `asOf` time, a `source`, and a `stale` flag. A stale figure is shown with an “as of” label. Anything older than 24 hours is dropped, and the sheet shows an error instead of a number.

## Order

1. **CoinGecko** `simple/price`, one call for every coin and every fiat except the Colombian peso. The peso is filled from the daily dollar rate below, because that list has no peso. If `COINGECKO_API_KEY` is set, the request sends `x-cg-demo-api-key`. If `COINGECKO_API_TIER` is `pro`, the host is `pro-api.coingecko.com` and the header is `x-cg-pro-api-key`. With no key, the call is the public one this site already used.
2. **CoinLore** `https://api.coinlore.net/api/v2/price/` for the coin prices in dollars, plus their currencies list for the fiat rates, including the peso. Two calls, not one call per coin. CoinLore’s own page says the API is free for personal and commercial projects, with no key, and asks for a visible “Data provided by CoinLore” link. That line is on the page when this source is showing. Their slugs differ for BNB (`binance-coin`) and Toncoin (`toncoin`).
3. **Last known good** sheet kept in memory on that server instance, if it is under 24 hours old. Marked stale. A new instance has no memory; there is no KV database on this project, and none was added.
4. **Daily backup**, the CC0 feed `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json`. The maintainer has said it may be used in a paid app. The file’s date is the time we show. Toncoin, Bittensor, and Zano are often missing. If that date is older than 24 hours, it is not used.

Each upstream call waits 3 seconds. A timeout or an HTTP 429 is tried once more, after a short random pause. A malformed body is not tried again. The home page and `/api/rates` cache the sheet for about 60 seconds (`unstable_cache`, and `Cache-Control: public, s-maxage=60, stale-while-revalidate=60` on `/api/rates`). Pair pages keep a separate copy for 10 minutes, so those pages can stay cached that long.

Exchanges were not used as the second source. Coinbase’s market-data terms (7 August 2026) limit use to personal or research purposes inside the organisation and forbid displaying the data to anyone else. Kraken’s terms allow their content for your own benefit and require permission before other uses. Those terms do not cover a public converter.

## CoinGecko, read on 10 December 2026

Sources: [API Terms of Service](https://www.coingecko.com/en/api_terms) (version dated 5 September 2025), the [pricing page](https://www.coingecko.com/en/api/pricing), the [commercial vs custom licence note](https://support.coingecko.com/articles/1043089972-what-are-the-differences-between-commercial-and-custom-licenses) (updated about 17 days before this note), and the [attribution guide](https://brand.coingecko.com/resources/attribution-guide).

What the terms say, in short:

- The licence depends on the plan. This repo does not set an API key, so the call is the keyless public endpoint unless you add `COINGECKO_API_KEY`.
- CoinGecko’s own help center says the free Demo plan does **not** include commercial rights, and that attribution does not add them. A paid self-serve plan (Basic and above) includes commercial rights for a product that displays the data.
- Public display has to credit them. The API terms ask for the words “Powered by Coingecko”, legible, at least about 10px. The attribution guide also accepts “Data provided by Coingecko”. The footer uses “Powered by CoinGecko” and links to https://www.coingecko.com when that source is on screen.
- You may charge for your own product. You may **not** sell, rent, sublicense, redistribute, or syndicate access to the API or the data, unless a separate executed agreement says so. A standard paid plan does not include that. Redistribution and resale are custom Enterprise licences.
- Caching is discouraged. If data is cached, they ask that it be refreshed at least every 24 hours. The home page and the API refresh in about 60 seconds. Pair pages refresh every 10 minutes.
- Their help center also says: if someone can lift reusable data out of your product, ask CoinGecko which rights you need.

## What was not built

`/api/rates` is the cache for this website. Responses are same-origin. There is no `Access-Control-Allow-Origin: *`, no third-party key, and no paid tier.

A public API, or a paid one, would let other people take the prices. On the keyless and Demo plans that is not clearly allowed, and even a paid self-serve plan does not include redistribution. **Do not open `/api/rates` to other sites, and do not sell access, until CoinGecko confirms the plan in writing.** The Demo plan’s commercial-rights line is also unresolved for this site, which is a free side business that already displayed these prices. That needs your decision; it is not something the code can settle.

This is a reading of the public pages, not legal advice.

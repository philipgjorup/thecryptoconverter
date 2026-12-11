import { NextResponse, type NextRequest } from 'next/server'
import { pairRedirectPath, parsePairSlug, sitemapIndex, slashRedirectPath } from './pairs'

/**
 * Document policy.
 *
 * The home page is rendered per request, so its scripts can carry a nonce.
 * strict-dynamic is not used: it ignores 'self', and theme.js is a same-origin
 * file that has to run before paint. Putting the nonce read in the root layout
 * would make every page dynamic, including the cached pair pages.
 *
 * Pair, hub, and other cached pages cannot use a nonce. Next still inlines the
 * flight payload, and a cached nonce would not match the next request's header.
 * Those pages allow inline scripts from this origin only. They do not allow
 * another host, and onclick handlers stay blocked. Visitor text is not rendered
 * as HTML.
 *
 * style-src allows 'unsafe-inline' because the theme background is an inline
 * style (so the page is paper, not white, before the stylesheet) and Next emits
 * font styles. A style nonce would make that HTML uncacheable.
 * connect-src is only this origin. Prices are fetched on the server, and the
 * amount is not in that request. CoinGecko and the backup feed are not
 * browser connections.
 * upgrade-insecure-requests is only added on https, so local http still loads.
 */
function documentPolicy(nonce: string, https: boolean, cached: boolean) {
  const isDev = process.env.NODE_ENV === 'development'
  // Cached pages keep inline flight data. The home page does not: it gets a nonce.
  const script = cached
    ? "script-src 'self' 'unsafe-inline'"
    : `script-src 'self' 'nonce-${nonce}'${isDev ? " 'unsafe-eval'" : ''}`
  const rules = [
    "default-src 'self'",
    script,
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "frame-src 'none'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
    "worker-src 'none'",
    "manifest-src 'self'",
  ]
  if (https) rules.push('upgrade-insecure-requests')
  return rules.join('; ')
}

/** Production pages other than the home page are cached. Dev renders every page per request. */
function cachedDocument(pathname: string) {
  return process.env.NODE_ENV === 'production' && pathname !== '/'
}

function isPairDocument(pathname: string) {
  if (!pathname.endsWith('/') || pathname.length < 3) return false
  const pair = parsePairSlug(pathname.slice(1, -1))
  return pair !== null && pair.href === pathname
}

function redirectTo(request: NextRequest, pathname: string) {
  // A cloned NextURL remembers whether the incoming path had a slash, and drops
  // the slash on the way out. A plain URL keeps the path this function sets.
  const url = new URL(request.url)
  url.pathname = pathname
  return NextResponse.redirect(url, 301)
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  // Next does not emit a sitemap index for generateSitemaps, and [pair] would
  // otherwise answer /sitemap.xml with a 404.
  if (pathname === '/sitemap.xml') {
    const response = new NextResponse(sitemapIndex(), {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    })
    return stamp(response, request, true, '')
  }
  const dest = pairRedirectPath(pathname) ?? slashRedirectPath(pathname)
  if (dest) return redirectTo(request, dest)
  const https = request.nextUrl.protocol === 'https:'
  const cached = cachedDocument(pathname)
  const nonce = cached ? '' : Buffer.from(crypto.randomUUID()).toString('base64')
  // A logo opened on its own cannot run script. The page policy is not applied here.
  const csp = pathname.startsWith('/marks/')
    ? "default-src 'none'; style-src 'unsafe-inline'; sandbox"
    : documentPolicy(nonce, https, cached)

  const requestHeaders = new Headers(request.headers)
  if (nonce) requestHeaders.set('x-nonce', nonce)
  requestHeaders.set('Content-Security-Policy', csp)

  const response = NextResponse.next({ request: { headers: requestHeaders } })
  stamp(response, request, cached, nonce)
  response.headers.set('Content-Security-Policy', csp)
  // ?amount= and any other query are the same document as the clean URL.
  if (request.nextUrl.search && !pathname.startsWith('/api')) {
    response.headers.set('X-Robots-Tag', 'noindex, follow')
  }
  // The sheet print is the largest paint. A response Link header starts it at high
  // priority before the parser reaches the image, which an HTML preload was not doing.
  // Pair pages carry the same print. Without this header its decode landed after
  // first paint and blocked the main thread.
  if (pathname === '/' || isPairDocument(pathname)) {
    response.headers.set('Link', '</marks/rider.webp>; rel=preload; as=image; fetchpriority=high')
  }
  return response
}

function stamp(response: NextResponse, request: NextRequest, cached: boolean, nonce: string) {
  const https = request.nextUrl.protocol === 'https:'
  if (!response.headers.has('Content-Security-Policy')) {
    response.headers.set('Content-Security-Policy', documentPolicy(nonce, https, cached))
  }
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('Referrer-Policy', 'no-referrer')
  response.headers.set('X-DNS-Prefetch-Control', 'off')
  response.headers.set('X-Permitted-Cross-Domain-Policies', 'none')
  response.headers.set('Cross-Origin-Opener-Policy', 'same-origin')
  response.headers.set('Cross-Origin-Resource-Policy', 'same-origin')
  response.headers.set(
    'Permissions-Policy',
    'accelerometer=(), autoplay=(), camera=(), clipboard-read=(), display-capture=(), encrypted-media=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), midi=(), payment=(), usb=(), bluetooth=(), hid=(), serial=(), interest-cohort=(), browsing-topics=()',
  )
  if (https) response.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains')
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|.*\\..*).*)', '/marks/:path*', '/sitemap.xml'],
}

import { NextResponse, type NextRequest } from 'next/server'

/**
 * Document policy. Kept as strict as the old static header.
 *
 * script-src uses a per-request nonce plus strict-dynamic so Next can run its
 * hydration script and the JSON-LD block. Inline scripts are not allowed.
 * style-src still allows 'unsafe-inline' because the theme background is an
 * inline style (so the page is paper, not white, before the stylesheet) and
 * Next emits small style tags. Same exception the previous page needed.
 * connect-src is only this origin. Prices are fetched on the server, and the
 * amount is not in that request. CoinGecko and the backup feed are not
 * browser connections.
 * upgrade-insecure-requests is only added on https, so local http still loads.
 */
function documentPolicy(nonce: string, https: boolean) {
  const isDev = process.env.NODE_ENV === 'development'
  const rules = [
    "default-src 'self'",
    // unsafe-eval is the React dev runtime only. Production does not include it.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ''}`,
    "script-src-attr 'none'",
    // Dev injects styles with no nonce. Production uses a nonce, so unsafe-inline stays off the live site.
    isDev ? "style-src 'self' 'unsafe-inline'" : `style-src 'self' 'nonce-${nonce}'`,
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

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64')
  const https = request.nextUrl.protocol === 'https:'
  // A logo opened on its own cannot run script. The page policy is not applied here.
  const csp = pathname.startsWith('/marks/')
    ? "default-src 'none'; style-src 'unsafe-inline'; sandbox"
    : documentPolicy(nonce, https)

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-nonce', nonce)
  requestHeaders.set('Content-Security-Policy', csp)

  const response = NextResponse.next({ request: { headers: requestHeaders } })
  response.headers.set('Content-Security-Policy', csp)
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
  // The sheet print is the largest paint. A response Link header starts it at high
  // priority before the parser reaches the image, which an HTML preload was not doing.
  if (pathname === '/') {
    response.headers.set('Link', '</marks/rider.webp>; rel=preload; as=image; fetchpriority=high')
  }
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|.*\\..*).*)', '/marks/:path*'],
}

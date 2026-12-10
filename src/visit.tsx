'use client'

import { Analytics } from '@vercel/analytics/react'

/** Counts the visit. The amount is never on the URL, and the path is all that is kept. */
export function Visit() {
  return (
    <Analytics
      beforeSend={(event) => {
        const url = new URL(event.url)
        return { ...event, url: `${url.origin}${url.pathname}` }
      }}
    />
  )
}

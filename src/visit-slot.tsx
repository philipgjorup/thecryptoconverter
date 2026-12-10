'use client'

import dynamic from 'next/dynamic'

const Visit = dynamic(() => import('./visit').then((mod) => mod.Visit), { ssr: false })

/** Loaded after the converter. The visit count is not part of the first paint. */
export function VisitSlot() {
  return <Visit />
}

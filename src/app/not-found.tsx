import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Page not found',
  description: 'That address is not a page on Crypto Converter. The converter is on the home page.',
  robots: { index: false, follow: true },
  openGraph: {
    title: 'Page not found — Crypto Converter',
    description: 'That address is not a page on Crypto Converter. The converter is on the home page.',
    type: 'website',
  },
}

export default function NotFound() {
  return (
    <div className="page">
      <main className="sheet">
        <h1 className="logo">
          <span>Crypto</span> <span>converter</span>
        </h1>
        <section className="guide">
          <h2>This page is not here</h2>
          <p className="guide-lead">
            That address is not a page on Crypto Converter. The converter is on the home page.
          </p>
          <p className="guide-lead">
            <Link href="/">Open the converter</Link>
          </p>
        </section>
      </main>
    </div>
  )
}

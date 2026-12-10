import { ImageResponse } from 'next/og'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

export const alt = 'Crypto Converter. No account. The amount stays in your browser.'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function Image() {
  const [display, mono] = await Promise.all([
    readFile(
      join(process.cwd(), 'node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-800-italic.woff'),
    ),
    readFile(join(process.cwd(), 'node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff')),
  ])

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#E8E6D8',
          padding: '72px 80px',
        }}
      >
        <div
          style={{
            display: 'flex',
            fontSize: 28,
            letterSpacing: 4,
            color: '#0C0C0C',
            fontFamily: 'IBM Plex Mono',
          }}
        >
          THE CRYPTO CONVERTER
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            color: '#0000F0',
            fontFamily: 'Barlow Condensed',
            fontStyle: 'italic',
            fontWeight: 800,
            fontSize: 148,
            lineHeight: 0.82,
            letterSpacing: -3,
          }}
        >
          <div style={{ display: 'flex' }}>CRYPTO</div>
          <div style={{ display: 'flex' }}>CONVERTER</div>
        </div>
        <div
          style={{
            display: 'flex',
            fontSize: 32,
            color: '#0C0C0C',
            fontFamily: 'IBM Plex Mono',
          }}
        >
          No account. The amount stays in your browser.
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'Barlow Condensed', data: display, style: 'italic', weight: 800 },
        { name: 'IBM Plex Mono', data: mono, style: 'normal', weight: 400 },
      ],
    },
  )
}

import type { MetadataRoute } from 'next'
import { sitemapChunk, sitemapChunkCount } from '../pairs'
import { SITE_ORIGIN } from '../seo'

export async function generateSitemaps() {
  return Array.from({ length: sitemapChunkCount() }, (_, id) => ({ id }))
}

export default async function sitemap(props: { id: Promise<string> }): Promise<MetadataRoute.Sitemap> {
  const id = Number(await props.id)
  return sitemapChunk(id).map((row) => ({
    url: row.url.startsWith(SITE_ORIGIN) ? row.url : `${SITE_ORIGIN}${row.url}`,
    lastModified: new Date(),
    changeFrequency: row.changeFrequency,
    priority: row.priority,
  }))
}

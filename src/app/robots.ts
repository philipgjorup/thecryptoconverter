import type { MetadataRoute } from 'next'
import { SITE_ORIGIN } from '../seo'

const allow = { allow: '/' } as const

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', ...allow },
      { userAgent: 'Googlebot', ...allow },
      { userAgent: 'Bingbot', ...allow },
      { userAgent: 'DuckDuckBot', ...allow },
      { userAgent: 'BraveBot', ...allow },
      { userAgent: 'GPTBot', ...allow },
      { userAgent: 'OAI-SearchBot', ...allow },
      { userAgent: 'ChatGPT-User', ...allow },
      { userAgent: 'PerplexityBot', ...allow },
      { userAgent: 'ClaudeBot', ...allow },
      { userAgent: 'Google-Extended', ...allow },
    ],
    sitemap: `${SITE_ORIGIN}/sitemap.xml`,
  }
}

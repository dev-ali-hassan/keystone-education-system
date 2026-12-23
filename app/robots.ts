import type { MetadataRoute } from 'next'

// Keep crawlers out until a separate, verified launch.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', disallow: '/' } }
}

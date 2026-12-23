import type { MetadataRoute } from 'next'
export const dynamic='force-static'

// Keep crawlers out until a separate, verified launch.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', disallow: '/' } }
}

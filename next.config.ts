import type { NextConfig } from 'next'
const staticExport=process.env.KEYSTONE_STATIC_EXPORT==='1'
const config: NextConfig = {
  ...(staticExport?{output:'export' as const,images:{unoptimized:true}}:{}),
  devIndicators: false,
  poweredByHeader: false,
  async headers() {
    if(staticExport)return []
    return [{ source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
    ] }]
  },
}
export default config

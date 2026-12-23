import type { Metadata } from "next"
import '@fontsource-variable/manrope/wght.css'
import '@fontsource-variable/dm-sans/wght.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import "./globals.css"
import { identity } from '@/content/academy'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || 'http://localhost:3000'),
  title: identity.name,
  description: identity.description,
  robots: { index: false, follow: false },
  openGraph: { images: [{url:'/scene/desktop.webp', width:1920, height:1200, alt:'Keystone’s blue hardcover with its gold shield'}], type: 'website', siteName: identity.name, title: identity.name, description: identity.description }
}

export default function RootLayout({children}: {children: React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>
}


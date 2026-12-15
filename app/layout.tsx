import { DM_Sans, Newsreader, Noto_Sans_Devanagari } from 'next/font/google'
import type { Metadata, Viewport } from 'next'
import './globals.css'

const dmSans = DM_Sans({ subsets: ['latin'], variable: '--font-dm-sans' })
// DM Sans has no Devanagari subset; Noto covers Marathi glyphs via fallback.
const notoDevanagari = Noto_Sans_Devanagari({ subsets: ['devanagari'], variable: '--font-devanagari' })
const newsreader = Newsreader({ subsets: ['latin'], variable: '--font-newsreader' })

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://campusscope.vercel.app'),
  title: 'CampusScope — Make a better college shortlist',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'CampusScope', statusBarStyle: 'default' },
  description: 'Research Indian engineering colleges with clear fees, programs, placements, reviews, comparison, and an explainable shortlist predictor.',
  openGraph: {
    type: 'website',
    siteName: 'CampusScope',
    locale: 'en_IN',
    title: 'CampusScope — Make a better college shortlist',
    description:
      'Sourced cutoffs, explainable predictions, and a shortlist you can defend for Maharashtra engineering admissions.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CampusScope — Make a better college shortlist',
    description:
      'Sourced cutoffs, explainable predictions, and a shortlist you can defend.',
  },
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7f3ec' },
    { media: '(prefers-color-scheme: dark)', color: '#211710' },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
      <html lang="en" className="bg-background">
        <body className={`${dmSans.variable} ${notoDevanagari.variable} ${newsreader.variable} font-sans antialiased`}>
        {children}
      </body>
    </html>
  )
}

import type { Metadata } from 'next'
import type { ReactNode } from 'react'

// Client pages can't export metadata; the segment layout carries it (IMP3.0 Wave 7).
export const metadata: Metadata = {
  title: 'Spot rounds — CampusScope',
  description: 'Live spot-round and institute-level vacancy feed for Maharashtra admissions.',
  alternates: { canonical: '/spot-rounds' },
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}

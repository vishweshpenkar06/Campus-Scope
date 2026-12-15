import type { Metadata } from 'next'
import type { ReactNode } from 'react'

// Client pages can't export metadata; the segment layout carries it (IMP3.0 Wave 7).
export const metadata: Metadata = {
  title: 'Compare colleges — CampusScope',
  description: 'Compare Maharashtra engineering colleges side by side: fees, placements, cutoffs and ROI.',
  alternates: { canonical: '/compare' },
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}

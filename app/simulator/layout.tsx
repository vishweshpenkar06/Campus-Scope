import type { Metadata } from 'next'
import type { ReactNode } from 'react'

// Client pages can't export metadata; the segment layout carries it (IMP3.0 Wave 7).
export const metadata: Metadata = {
  title: 'Option form simulator — CampusScope',
  description: 'Mock CAP allotment simulation: drag your preferences and see probable allotments.',
  alternates: { canonical: '/simulator' },
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}

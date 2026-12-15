import type { Metadata } from 'next'
import type { ReactNode } from 'react'

// Client pages can't export metadata; the segment layout carries it (IMP3.0 Wave 7).
export const metadata: Metadata = {
  title: 'Option form generator — CampusScope',
  description: 'Build your CAP preference list from your percentile and export it for the official portal.',
  alternates: { canonical: '/option-form' },
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}

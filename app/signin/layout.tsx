import type { Metadata } from 'next'
import type { ReactNode } from 'react'

// Client pages can't export metadata; the segment layout carries it (IMP3.0 Wave 7).
export const metadata: Metadata = {
  title: 'Sign in — CampusScope',
  description: 'Sign in to sync your shortlist, alerts and applications across devices.',
  alternates: { canonical: '/signin' },
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}

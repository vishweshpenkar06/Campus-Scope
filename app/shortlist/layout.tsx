import type { Metadata } from 'next'
import type { ReactNode } from 'react'

// Client pages can't export metadata; the segment layout carries it (IMP3.0 Wave 7).
export const metadata: Metadata = {
  title: 'My shortlist — CampusScope',
  description: 'Your saved Maharashtra engineering colleges, synced to your account.',
  alternates: { canonical: '/shortlist' },
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}

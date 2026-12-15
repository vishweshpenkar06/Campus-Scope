import type { Metadata } from 'next'
import type { ReactNode } from 'react'

// Client pages can't export metadata; the segment layout carries it (IMP3.0 Wave 7).
export const metadata: Metadata = {
  title: 'Document checklist — CampusScope',
  description: 'Check which admission documents you still need before CAP scrutiny and reporting.',
  alternates: { canonical: '/documents' },
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}

'use client'

import type { ReactNode } from 'react'
import { Reveal, RevealItem } from './motion/reveal'

// The one page-title treatment (IMP3.0 Wave 0.4): eyebrow + serif H1 + lede,
// revealed on scroll. Replaces the sans-bold h1 copies on tool pages.
export function PageHeader({
  eyebrow,
  title,
  lede,
  actions,
}: {
  eyebrow: string
  title: ReactNode
  lede?: ReactNode
  actions?: ReactNode
}) {
  return (
    <Reveal>
      <RevealItem>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
            {lede ? <p className="mt-3 max-w-2xl leading-7 text-muted-foreground">{lede}</p> : null}
          </div>
          {actions}
        </div>
      </RevealItem>
    </Reveal>
  )
}

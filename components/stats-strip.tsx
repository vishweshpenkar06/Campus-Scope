'use client'

import { useEffect, useState } from 'react'
import { Database, FileCheck2, GraduationCap, ShieldCheck } from 'lucide-react'
import { AnimatedNumber } from './motion/animated-number'

type Stats = { cutoffs: number; colleges: number; sources: number; years: number }

export function StatsStrip() {
  const [stats, setStats] = useState<Stats | null>(null)

  useEffect(() => {
    fetch('/api/stats')
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((body) => setStats(body))
      .catch(() => setStats(null))
  }, [])

  if (!stats)
    return (
      <section aria-label="Data coverage" className="border-b border-foreground/10 bg-card/60">
        <div aria-hidden="true" className="mx-auto grid max-w-7xl grid-cols-2 gap-px bg-border/60 px-5 sm:grid-cols-4 lg:px-8">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="flex items-center gap-3 bg-background px-4 py-4">
              <div className="h-8 w-20 animate-pulse rounded bg-muted" />
            </div>
          ))}
        </div>
      </section>
    )

  const items = [
    { label: 'Official cutoff rows', count: stats.cutoffs, icon: Database },
    { label: 'DTE institutes', count: stats.colleges, icon: GraduationCap },
    { label: 'Admission years', count: stats.years, icon: FileCheck2 },
    { label: 'Source PDFs', count: stats.sources, icon: ShieldCheck },
  ]

  return (
    <section aria-label="Data coverage" className="border-b border-foreground/10 bg-card/60">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-px bg-border/60 px-5 sm:grid-cols-4 lg:px-8">
        {items.map((item) => (
          <div key={item.label} className="flex items-center gap-3 bg-background px-4 py-4">
            <item.icon className="size-4 text-primary" />
            <div>
              <p className="font-serif text-xl font-semibold tabular-nums">
                <AnimatedNumber value={item.count} />
              </p>
              <p className="text-[11px] text-muted-foreground">{item.label}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

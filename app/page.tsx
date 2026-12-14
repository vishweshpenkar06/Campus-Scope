'use client'

import Link from 'next/link'
import Image from 'next/image'
import dynamic from 'next/dynamic'
import { ArrowDown, ArrowRight, Database } from 'lucide-react'
import { useState, useEffect } from 'react'
import { AppShell } from '@/components/app-shell'
import { CollegeExplorer } from '@/components/college-explorer'
import { Predictor } from '@/components/predictor'
import { OnboardingModal, getOnboardingState } from '@/components/onboarding-modal'
import { FilterBanner } from '@/components/filter-banner'
import { AutoAllotment } from '@/components/auto-allotment'
import { DeadlineBanner } from '@/components/deadline-banner'
import { AskBox } from '@/components/ask/AskBox'
import { StatsStrip } from '@/components/stats-strip'
import { Reveal, RevealItem, WordReveal } from '@/components/motion/reveal'
import { AnimatedNumber } from '@/components/motion/animated-number'
import { Fireflies } from '@/components/motion/ambient-background'
import { PhotoMarquee } from '@/components/photo-marquee'
import { useLanguage } from '@/components/i18n/use-language'
import type { OnboardingState } from '@/lib/types'

const DataOrb = dynamic(() => import('@/components/data-orb').then((module) => module.DataOrb), {
  ssr: false,
  loading: () => (
    <div className="mx-auto aspect-square w-full max-w-[560px] rounded-full border border-white/10" aria-hidden="true" />
  ),
})

export default function Page() {
  const { t } = useLanguage()
  const [onboarding, setOnboarding] = useState<OnboardingState | null>(null)
  const [showModal, setShowModal] = useState(false)

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- localStorage is only readable after mount */
    const existing = getOnboardingState()
    if (existing?.exam && existing?.percentile) {
      setOnboarding(existing)
    } else {
      setShowModal(true)
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [])

  function handleOnboardingComplete(state: OnboardingState) {
    setOnboarding(state)
    setShowModal(false)
    if (state.exam && state.percentile) {
      setTimeout(() => {
        document.getElementById('recommendations')?.scrollIntoView({ behavior: 'smooth' })
      }, 100)
    }
  }

  function handleEditExam() {
    setShowModal(true)
  }

  const hasResults = onboarding?.exam && onboarding?.percentile

  return (
    <AppShell>
      <DeadlineBanner />
      {showModal && <OnboardingModal onComplete={handleOnboardingComplete} />}
      {hasResults && <FilterBanner onboarding={onboarding!} onEdit={handleEditExam} />}
      <main>
        <section className="relative overflow-hidden border-b border-foreground/10 px-5 pb-20 pt-16 lg:px-8 lg:pb-28 lg:pt-24">
          {/* COEP Pune campus (Wikimedia Commons, verified local photo) under a
              theme-aware wash so hero text stays readable in light + dark. */}
          <div aria-hidden="true" className="absolute inset-0">
            <Image
              src="/colleges/16006.jpg"
              alt=""
              fill
              priority
              sizes="100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-background via-background/85 to-background/35" />
            <div className="absolute inset-0 bg-gradient-to-t from-background/75 via-transparent to-background/25" />
          </div>
          <p className="absolute bottom-3 right-4 z-10 text-[10px] font-medium uppercase tracking-[.14em] text-foreground/55">
            COEP Pune campus · Wikimedia Commons
          </p>
          <div className="relative z-10 mx-auto grid max-w-7xl gap-16 lg:grid-cols-[1.15fr_.85fr] lg:items-end">
            <Reveal>
              <RevealItem>
                <p className="eyebrow">A research desk for your next decision</p>
              </RevealItem>
              <RevealItem>
                <h1 className="mt-5 max-w-4xl font-serif text-6xl font-semibold leading-[.98] tracking-[-.04em] sm:text-8xl">
                  <WordReveal text={t('heroTitle')} />
                </h1>
              </RevealItem>
              <RevealItem>
                <p className="mt-7 max-w-2xl text-lg leading-8 text-muted-foreground">
                  {t('heroText')}
                </p>
              </RevealItem>
              <RevealItem>
                <div className="mt-9 flex flex-wrap gap-3">
                  <Link
                    href={hasResults ? '#recommendations' : '#explore'}
                    className="inline-flex items-center gap-2 bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-transform duration-300 hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0"
                  >
                    {hasResults ? t('explore') : t('browseDirectory')}{' '}
                    <ArrowDown className="size-4 animate-bounce" />
                  </Link>
                  <Link
                    href="#predictor"
                    className="group inline-flex items-center gap-2 border border-foreground/25 bg-background/70 px-5 py-3 text-sm font-semibold text-foreground backdrop-blur-sm transition hover:border-primary hover:text-primary"
                  >
                    {t('startingPoint')} <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </Link>
                </div>
              </RevealItem>
            </Reveal>
            <Reveal delay={0.15}>
            <aside className="border-l-2 border-primary pl-6">
              <p className="font-serif text-2xl leading-tight">
                Not a ranking. A clearer way to make a shortlist.
              </p>
              <p className="mt-4 text-sm leading-6 text-muted-foreground">
                Use the directory to gather options, read the context behind the numbers, then compare
                only the colleges that still feel right.
              </p>
              <div className="mt-7 flex items-center gap-3 border-t border-foreground/10 pt-4 text-xs font-semibold uppercase tracking-[.16em] text-muted-foreground">
                <Database className="size-4 text-primary" /> Live catalog · Neon backed
              </div>
            </aside>
            </Reveal>
          </div>
        </section>

        <section className="relative overflow-hidden border-b border-foreground/10 bg-[#211710] text-[#f3efe4]">
          <Fireflies />
          <div className="relative mx-auto grid max-w-7xl gap-8 px-5 py-12 lg:grid-cols-[.9fr_1.1fr] lg:items-center lg:px-8 lg:py-16">
            <Reveal>
              <RevealItem>
              <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#e8b07a]">The dataset, in motion</p>
              <h2 className="mt-3 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">
                <AnimatedNumber value={353853} duration={1.8} /> rows. One calm surface.
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-7 text-[#cfc0a8]">
                Every point here is an official cutoff row, linked to the DTE PDF and page it came
                from. Rotate the constellation, then open the methodology to see exactly how the
                data is parsed, verified, and kept honest.
              </p>
              <dl className="mt-7 grid max-w-lg grid-cols-3 gap-3">
                {[
                  ['4 years', 'coverage'],
                  ['R1–R4', 'CAP rounds'],
                  ['0', 'unsourced rows'],
                ].map(([value, label]) => (
                  <div key={label} className="border border-white/15 px-3 py-3">
                    <dt className="font-serif text-2xl font-semibold">{value}</dt>
                    <dd className="mt-0.5 text-[11px] uppercase tracking-[.12em] text-[#e8b07a]">{label}</dd>
                  </div>
                ))}
              </dl>
              <Link
                href="/methodology"
                className="mt-7 inline-flex items-center gap-2 border border-white/25 px-4 py-2.5 text-sm font-semibold text-[#f7f3ec] transition hover:border-[#f2b35c] hover:text-[#f2b35c]"
              >
                See the data methodology
              </Link>
              </RevealItem>
            </Reveal>
            <DataOrb />
          </div>
        </section>

        <StatsStrip />

        <PhotoMarquee />

        <section id="ask" className="border-b border-foreground/10 px-5 py-16 lg:px-8">
          <div className="mx-auto max-w-4xl">
            <Reveal>
              <RevealItem>
            <p className="eyebrow">Ask in your own words</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
              A cited answer, not a guess.
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
              Percentile, category, branch, city, budget, dates — ask naturally. Slots stay editable,
              and every number is attached to the cutoff row it came from.
            </p>
              </RevealItem>
            </Reveal>
            <div className="mt-6">
              <AskBox />
            </div>
          </div>
        </section>

        {hasResults && (
          <section id="recommendations" className="scroll-mt-8 px-5 py-20 lg:px-8">
            <div className="mx-auto max-w-7xl">
              <div className="mb-10 flex flex-col gap-4 border-b border-foreground/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="eyebrow">01 · Your Matches</p>
                  <h2 className="mt-3 font-serif text-4xl font-semibold tracking-tight">
                    Colleges for you
                  </h2>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Based on {onboarding!.exam === 'JEE' ? 'JEE Main' : 'MHT-CET'}{' '}
                    {onboarding!.percentile}% · {onboarding!.category} ·{' '}
                    {onboarding!.branch === 'All Branches' ? 'All Branches' : onboarding!.branch}
                  </p>
                </div>
              </div>
              <AutoAllotment onboarding={onboarding!} />
            </div>
          </section>
        )}

        <section id="explore" className="scroll-mt-8 px-5 py-20 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <Reveal>
              <RevealItem>
            <div className="mb-10 flex flex-col gap-4 border-b border-foreground/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow">{hasResults ? '02' : '01'} · Directory</p>
                <h2 className="mt-3 font-serif text-4xl font-semibold tracking-tight">
                  Find the right set of options
                </h2>
              </div>
              <p className="max-w-sm text-sm leading-6 text-muted-foreground">
                Search by place, budget, and signal. Start broad, then let the details narrow the
                field.
              </p>
            </div>
              </RevealItem>
            </Reveal>
            <CollegeExplorer />
          </div>
        </section>

        <section
          id="predictor"
          className="relative scroll-mt-8 overflow-hidden border-y border-foreground/10 bg-primary px-5 py-20 text-primary-foreground lg:px-8"
        >
          {/* VIT Pune campus photo under a terracotta wash (hero-style treatment). */}
          <div aria-hidden="true" className="absolute inset-0">
            <Image src="/colleges/06273.jpg" alt="" fill sizes="100vw" className="object-cover" />
            <div className="absolute inset-0 bg-primary/80" />
            <div className="absolute inset-0 bg-gradient-to-r from-primary via-primary/55 to-transparent" />
          </div>
          <div className="relative z-10 mx-auto grid max-w-7xl gap-12 lg:grid-cols-[.8fr_1.2fr] lg:items-start">
            <Reveal>
              <RevealItem>
              <p className="text-xs font-bold uppercase tracking-[.2em] text-primary-foreground/65">
                {hasResults ? '03' : '02'} · Shortlist check
              </p>
              <h2 className="mt-4 font-serif text-5xl font-semibold leading-none tracking-tight">
                A useful first read, not a promise.
              </h2>
              <p className="mt-6 max-w-md text-sm leading-7 text-primary-foreground/75">
                Enter your percentile and preferences to see how your starting point lines up with the
                catalog. The result is directional—use it to begin research, never as an admissions
                guarantee.
              </p>
              </RevealItem>
            </Reveal>
            <Predictor />
          </div>
        </section>

        <footer className="px-5 py-10 lg:px-8">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <span className="font-serif text-lg font-semibold text-foreground">CampusScope</span>
            <span>Built for thoughtful college research · Track A</span>
          </div>
        </footer>
      </main>
    </AppShell>
  )
}

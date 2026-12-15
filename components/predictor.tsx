'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowRight, CircleHelp, RotateCcw, Shield, Target, TrendingUp } from 'lucide-react'
import type { PredictorResult } from '@/lib/types'
import { SourceBadge } from '@/components/data/SourceBadge'
import { useLanguage } from '@/components/i18n/use-language'
import { BRANCHES } from '@/lib/branches'
import { clearChance } from '@/lib/probability'
import { loadProfile, saveProfile } from '@/lib/profile'
import { CATEGORIES } from '@/lib/categories'
import { rankToPercentileApprox } from '@/lib/rank'

export function Predictor({ defaultExam }: { defaultExam?: 'JEE' | 'CET' }) {
  const { t } = useLanguage()
  const [percentile, setPercentile] = useState('')
  const [scoreMode, setScoreMode] = useState<'percentile' | 'rank'>('percentile')
  const [rank, setRank] = useState('')
  const [category, setCategory] = useState('OPEN')
  const [branch, setBranch] = useState('Computer Engineering')
  const [exam, setExam] = useState<'JEE' | 'CET'>(defaultExam || 'CET')
  const [budget, setBudget] = useState('')
  const [location, setLocation] = useState('')
  const [result, setResult] = useState<PredictorResult | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Shared profile (IMP3.0 Wave 2.2): prefill from onboarding, remember edits —
  // percentile is typed once, not per tool.
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- localStorage is only readable after mount */
    const profile = loadProfile()
    if (profile.percentile !== undefined) setPercentile(String(profile.percentile))
    if (profile.category) setCategory(profile.category)
    if (profile.branch && profile.branch !== 'All Branches') setBranch(profile.branch)
    if (profile.exam && !defaultExam) setExam(profile.exam)
    /* eslint-enable react-hooks/set-state-in-effect */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    saveProfile({ category, branch, exam })
  }, [category, branch, exam])

  const effectivePercentile =
    scoreMode === 'rank' && rank ? rankToPercentileApprox(Number(rank), exam) : Number(percentile)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError('')
    setResult(null)
    try {
      saveProfile({ percentile: effectivePercentile, category, branch, exam })
      const response = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          percentile: effectivePercentile,
          category,
          branch,
          exam,
          budget: budget ? Number(budget) : undefined,
          location,
        }),
      })
      const body = await response.json()
      if (!response.ok) setError(body.error)
      else setResult(body.data)
    } catch {
      setError('The predictor is unavailable. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_0.8fr]">
      <form onSubmit={submit} className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-2 text-sm font-semibold">
            {t('exam')}
            <select
              value={exam}
              onChange={(e) => setExam(e.target.value as 'JEE' | 'CET')}
              className="h-11 rounded-lg border border-input bg-background px-3 text-sm font-normal text-foreground outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="JEE">JEE Main</option>
              <option value="CET">MHT-CET</option>
            </select>
          </label>
          <label className="grid gap-2 text-sm font-semibold">
            {t('category')}
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-11 rounded-lg border border-input bg-background px-3 text-sm font-normal text-foreground outline-none focus:ring-2 focus:ring-ring"
            >
              {CATEGORIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid gap-2">
          <span className="text-sm font-semibold">Score type</span>
          <div className="flex gap-2" role="group" aria-label="Score type">
            <button
              type="button"
              aria-pressed={scoreMode === 'percentile'}
              onClick={() => setScoreMode('percentile')}
              className={`h-9 rounded-lg border px-4 text-sm font-semibold transition ${
                scoreMode === 'percentile'
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-background text-foreground hover:border-primary hover:text-primary'
              }`}
            >
              Percentile
            </button>
            <button
              type="button"
              aria-pressed={scoreMode === 'rank'}
              onClick={() => setScoreMode('rank')}
              className={`h-9 rounded-lg border px-4 text-sm font-semibold transition ${
                scoreMode === 'rank'
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-background text-foreground hover:border-primary hover:text-primary'
              }`}
            >
              Rank
            </button>
          </div>
        </div>

        {scoreMode === 'percentile' ? (
          <label className="grid gap-2 text-sm font-semibold">
            {t('percentile')}
            <input
              required
              value={percentile}
              onChange={(e) => setPercentile(e.target.value)}
              type="number"
              min="0"
              max="100"
              step="0.01"
              placeholder="e.g. 92.5"
              className="h-11 rounded-lg border border-input bg-background px-3 text-sm font-normal text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
            />
          </label>
        ) : (
          <label className="grid gap-2 text-sm font-semibold">
            Your Rank
            <input
              required
              value={rank}
              onChange={(e) => setRank(e.target.value)}
              type="number"
              min="1"
              step="1"
              placeholder="e.g. 15000"
              className="h-11 rounded-lg border border-input bg-background px-3 text-sm font-normal text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
            />
            {rank && Number(rank) > 0 && (
              <span className="text-xs font-normal text-muted-foreground">
                ≈ {rankToPercentileApprox(Number(rank), exam).toFixed(2)} percentile (estimate from candidate
                volumes) — directional estimate, not official data.
              </span>
            )}
          </label>
        )}

        <label className="grid gap-2 text-sm font-semibold">
          {t('branch')}
          <select
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            className="h-11 rounded-lg border border-input bg-background px-3 text-sm font-normal text-foreground outline-none focus:ring-2 focus:ring-ring"
          >
            {BRANCHES.map((branchName) => (
              <option key={branchName}>{branchName}</option>
            ))}
          </select>
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-2 text-sm font-semibold">
            Annual Budget (₹ lakhs)
            <input
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              type="number"
              min="0"
              placeholder="Optional"
              className="h-11 rounded-lg border border-input bg-background px-3 text-sm font-normal text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
            />
          </label>
          <label className="grid gap-2 text-sm font-semibold">
            Preferred City
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Optional"
              className="h-11 rounded-lg border border-input bg-background px-3 text-sm font-normal text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
            />
          </label>
        </div>

        <button
          disabled={loading}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60 sm:w-fit"
        >
          {loading ? 'Calculating…' : t('findMatches')}
          <ArrowRight className="size-4" />
        </button>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </form>

      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center justify-between text-sm font-semibold">
          <span>{t('readout')}</span>
          <CircleHelp className="size-4 opacity-70" />
        </div>

        {result ? (
          <motion.div
            key={`${result.score}-${result.matchingColleges.length}-${result.matchingColleges[0]?.id ?? 'none'}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
          >
            <div className="mt-6 flex items-baseline gap-2">
              <p className="font-serif text-5xl font-semibold">{result.score}</p>
              <span className="text-lg text-muted-foreground">/100</span>
            </div>
            <p className="mt-1 text-lg font-semibold">{result.band}</p>

            <div className="mt-5 flex gap-3">
              <div className="flex items-center gap-1.5 rounded-lg bg-success/10 px-3 py-1.5 text-sm font-medium text-success">
                <Shield className="size-3.5" />
                {result.summary.safe} Safe
              </div>
              <div className="flex items-center gap-1.5 rounded-lg bg-warning/10 px-3 py-1.5 text-sm font-medium text-warning">
                <Target className="size-3.5" />
                {result.summary.target} Target
              </div>
              <div className="flex items-center gap-1.5 rounded-lg bg-reach/10 px-3 py-1.5 text-sm font-medium text-reach">
                <TrendingUp className="size-3.5" />
                {result.summary.reach} Reach
              </div>
            </div>

            {result.matchingColleges.length > 0 && (
              <div className="mt-5 max-h-48 overflow-y-auto">
                {result.matchingColleges.slice(0, 8).map((c, index) => (
                  <motion.div
                    key={`${c.id}-${c.branch}-${c.capRound}-${c.percentile}`}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.05, ease: 'easeOut' }}
                  >
                  <Link
                    href={`/college/${c.id}`}
                    className="flex items-center justify-between border-b border-border py-2 text-sm last:border-0 transition hover:bg-muted/50 -mx-2 px-2 rounded"
                  >
                    <div>
                      <div className="font-medium">{c.name}</div>
                      <div className="text-xs text-muted-foreground">{c.branch}</div>
                      <div className="mt-1">
                        <SourceBadge
                          sourceName={c.sourceName}
                          sourceUrl={c.sourceUrl}
                          sourceDate={c.sourceDate}
                          verifiedAt={c.verifiedAt}
                        />
                      </div>
                    </div>
                    <span className="flex flex-col items-end gap-1">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          c.classification === 'Safe'
                            ? 'bg-success/15 text-success'
                            : c.classification === 'Target'
                              ? 'bg-warning/15 text-warning'
                              : 'bg-reach/15 text-reach'
                        }`}
                      >
                        {c.classification}
                      </span>
                      <span className="text-[11px] font-medium tabular-nums text-muted-foreground">
                        ~{Math.round(clearChance(effectivePercentile || 0, c.percentile) * 100)}% chance
                      </span>
                    </span>
                  </Link>
                  </motion.div>
                ))}
              </div>
            )}

            <ul className="mt-4 grid gap-1 text-xs leading-5 text-muted-foreground">
              {result.assumptions.map((item) => (
                <li key={item}>— {item}</li>
              ))}
            </ul>
          </motion.div>
        ) : (
          <div className="flex min-h-36 flex-col justify-center">
            <p className="text-lg font-semibold">No prediction yet.</p>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Enter your percentile and preferences to see Safe / Target / Reach colleges.
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            setPercentile('')
            setRank('')
            setScoreMode('percentile')
            setBudget('')
            setLocation('')
            setResult(null)
            setError('')
          }}
          className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground underline-offset-4 hover:underline"
        >
          <RotateCcw className="size-4" /> Reset
        </button>
      </div>
    </div>
  )
}

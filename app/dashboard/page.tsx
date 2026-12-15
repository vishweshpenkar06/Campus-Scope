'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { AppShell } from '@/components/app-shell'
import { PageHeader } from '@/components/page-header'
import { AuthButton } from '@/components/auth-button'
import { BookmarkCheck, CalendarClock, ClipboardList, Loader2 } from 'lucide-react'

type Application = {
  id: string
  collegeId: number | null
  label: string
  round: string
  status: string
  notes: string
  updatedAt: string
}

type Deadline = {
  id: number
  title: string
  description: string
  eventDate: string
  category: string
  officialLink: string
}

const STATUSES = ['Pending', 'Applied', 'Allotted', 'Waitlisted', 'Rejected', 'Withdrawn'] as const

export default function DashboardPage() {
  const [applications, setApplications] = useState<Application[] | null>(null)
  const [unauthorized, setUnauthorized] = useState(false)
  const [error, setError] = useState('')
  const [deadlines, setDeadlines] = useState<Deadline[]>([])
  const [savedCount, setSavedCount] = useState<number | null>(null)
  const [label, setLabel] = useState('')
  const [round, setRound] = useState('')
  const [adding, setAdding] = useState(false)

  const loadApplications = useCallback(() => {
    fetch('/api/user/applications')
      .then(async (r) => {
        if (r.status === 401) throw new Error('unauthorized')
        if (!r.ok) throw new Error('load-failed')
        return r.json()
      })
      .then((body) => setApplications(body.data))
      .catch((e) => {
        if (e.message === 'unauthorized') setUnauthorized(true)
        else setError('Could not load your applications.')
      })
  }, [])

  useEffect(loadApplications, [loadApplications])

  useEffect(() => {
    fetch('/api/deadlines')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((body) => setDeadlines(body.data ?? []))
      .catch(() => setDeadlines([]))

    fetch('/api/user/shortlist')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((body) => setSavedCount(Array.isArray(body.data) ? body.data.length : 0))
      .catch(() => setSavedCount(null))
  }, [])

  async function updateStatus(id: string, status: string) {
    setApplications((cur) => cur?.map((a) => (a.id === id ? { ...a, status } : a)) ?? cur)
    const res = await fetch('/api/user/applications', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id, status }),
    }).catch(() => null)
    if (!res?.ok) loadApplications()
  }

  async function addApplication(event: React.FormEvent) {
    event.preventDefault()
    setAdding(true)
    try {
      const res = await fetch('/api/user/applications', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ label, round }),
      })
      if (res.ok) {
        setLabel('')
        setRound('')
        loadApplications()
      } else {
        setError('Could not add that application.')
      }
    } catch {
      setError('Could not add that application.')
    } finally {
      setAdding(false)
    }
  }

  return (
    <AppShell>
      <main className="mx-auto max-w-7xl px-5 py-10 pb-28 lg:px-8">
        <PageHeader
          eyebrow="Candidate portal"
          title="My Dashboard"
          lede="Track your applications, upcoming deadlines, and saved colleges in one place."
        />

        <div className="mt-6">
          <Link
            href="/shortlist"
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm font-semibold transition hover:border-primary hover:text-primary"
          >
            <BookmarkCheck className="size-4 text-primary" />
            Saved colleges{savedCount !== null ? `: ${savedCount}` : ''} — view shortlist
          </Link>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_0.8fr]">
          <section aria-label="My applications" className="grid content-start gap-4">
            <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold">
              <ClipboardList className="size-5 text-primary" /> My applications
            </h2>

            {unauthorized ? (
              <div className="rounded-xl border border-warning/40 bg-warning/10 p-5">
                <p className="font-semibold text-warning">Sign in to track applications</p>
                <p className="mt-1 text-sm leading-6 text-warning">
                  Your application tracker lives on your account, so it syncs across devices.
                </p>
                <div className="mt-3">
                  <AuthButton />
                </div>
              </div>
            ) : error ? (
              <p role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 p-6 text-center text-sm">
                {error}
              </p>
            ) : applications === null ? (
              <div className="flex justify-center py-16">
                <Loader2 className="size-6 animate-spin text-primary" />
              </div>
            ) : (
              <>
                {applications.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border p-10 text-center">
                    <p className="font-semibold">No applications tracked yet</p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Add an application below, or start by exploring colleges.
                    </p>
                    <Link href="/explore" className="mt-3 inline-block text-sm font-semibold text-primary underline-offset-4 hover:underline">
                      Browse colleges →
                    </Link>
                  </div>
                ) : (
                  <div className="grid gap-3">
                    {applications.map((app) => (
                      <article key={app.id} className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-card p-4">
                        <div className="min-w-0 flex-1">
                          {app.collegeId ? (
                            <Link href={`/college/${app.collegeId}`} className="font-serif text-lg font-semibold hover:text-primary">
                              {app.label}
                            </Link>
                          ) : (
                            <p className="font-serif text-lg font-semibold">{app.label}</p>
                          )}
                          <p className="mt-0.5 text-sm text-muted-foreground">{app.round}</p>
                          {app.notes && <p className="mt-1 text-sm text-muted-foreground">{app.notes}</p>}
                        </div>
                        <select
                          value={STATUSES.includes(app.status as (typeof STATUSES)[number]) ? app.status : 'Pending'}
                          onChange={(e) => updateStatus(app.id, e.target.value)}
                          aria-label={`Application status for ${app.label}`}
                          className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
                        >
                          {STATUSES.map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </article>
                    ))}
                  </div>
                )}

                <form onSubmit={addApplication} className="flex flex-wrap gap-2 rounded-xl border border-border bg-card p-4">
                  <label className="grid flex-1 gap-1 text-xs font-semibold">
                    College / application label
                    <input
                      required
                      value={label}
                      onChange={(e) => setLabel(e.target.value)}
                      placeholder="e.g. COEP Tech — Computer Engineering"
                      className="h-10 rounded-lg border border-input bg-background px-3 text-sm font-normal outline-none focus:ring-2 focus:ring-ring"
                    />
                  </label>
                  <label className="grid gap-1 text-xs font-semibold">
                    Round
                    <input
                      required
                      value={round}
                      onChange={(e) => setRound(e.target.value)}
                      placeholder="CAP Round 1"
                      className="h-10 rounded-lg border border-input bg-background px-3 text-sm font-normal outline-none focus:ring-2 focus:ring-ring"
                    />
                  </label>
                  <button
                    disabled={adding}
                    className="mt-auto h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
                  >
                    {adding ? 'Adding…' : 'Add application'}
                  </button>
                </form>
              </>
            )}
          </section>

          <section aria-label="Upcoming deadlines" className="grid content-start gap-4">
            <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold">
              <CalendarClock className="size-5 text-primary" /> Upcoming deadlines
            </h2>
            {deadlines.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-10 text-center">
                <p className="font-semibold">No upcoming deadlines</p>
                <p className="mt-2 text-sm text-muted-foreground">New admission dates will appear here as they are published.</p>
              </div>
            ) : (
              <ol className="grid gap-3">
                {deadlines.map((d) => (
                  <li key={d.id} className="rounded-xl border border-border bg-card p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                      {new Date(d.eventDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      {d.category ? ` · ${d.category}` : ''}
                    </p>
                    <p className="mt-1 font-semibold">
                      {d.officialLink ? (
                        <a href={d.officialLink} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">
                          {d.title}
                        </a>
                      ) : (
                        d.title
                      )}
                    </p>
                    {d.description && <p className="mt-1 text-sm text-muted-foreground">{d.description}</p>}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </main>
    </AppShell>
  )
}

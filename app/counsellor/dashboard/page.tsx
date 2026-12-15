'use client'

import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { AppShell } from '@/components/app-shell'
import { PageHeader } from '@/components/page-header'
import { AuthButton } from '@/components/auth-button'

type Lead = {
  id: string
  name: string
  phone: string
  percentile: number | null
  category: string | null
  message: string
  status: string
  createdAt: string
}

type Profile = { verified: boolean }

const STATUSES = ['new', 'contacted', 'converted', 'lost'] as const

async function readError(res: Response, fallback: string) {
  const body = (await res.json().catch(() => null)) as { error?: string } | null
  return body?.error ?? fallback
}

export default function CounsellorDashboardPage() {
  const [leads, setLeads] = useState<Lead[] | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [unauthorized, setUnauthorized] = useState(false)
  const [noProfile, setNoProfile] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([fetch('/api/counsellors/me/leads'), fetch('/api/counsellors/me')])
      .then(async ([leadsRes, meRes]) => {
        if (!active) return
        if (leadsRes.status === 401 || meRes.status === 401) {
          setUnauthorized(true)
          return
        }
        if (leadsRes.status === 404 || meRes.status === 404) {
          setNoProfile(true)
          return
        }
        if (!leadsRes.ok) {
          setError(await readError(leadsRes, 'Could not load your leads.'))
          return
        }
        const leadsBody = (await leadsRes.json().catch(() => null)) as { data?: Lead[] } | null
        if (!active) return
        setLeads(leadsBody?.data ?? [])
        if (meRes.ok) {
          const meBody = (await meRes.json().catch(() => null)) as { data?: Profile } | null
          if (active) setProfile(meBody?.data ?? null)
        }
      })
      .catch(() => {
        if (active) setError('Could not load your leads.')
      })
    return () => {
      active = false
    }
  }, [])

  async function updateStatus(id: string, status: string) {
    setError('')
    const res = await fetch('/api/counsellors/me/leads', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id, status }),
    }).catch(() => null)
    if (!res?.ok) {
      setError(res ? await readError(res, 'Could not update that lead.') : 'Could not update that lead.')
      return
    }
    setLeads((cur) => cur?.map((lead) => (lead.id === id ? { ...lead, status } : lead)) ?? cur)
  }

  return (
    <AppShell>
      <main className="mx-auto max-w-4xl px-5 py-12 pb-28">
        <PageHeader
          eyebrow="Counsellor portal"
          title="Your leads"
          lede="Students who contacted you through CampusScope. Update each lead as you follow up."
        />

        {profile && !profile.verified ? (
          <p className="mt-6 rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm font-semibold text-warning">
            Profile is not verified yet
          </p>
        ) : null}

        {unauthorized ? (
          <div className="mt-8 rounded-xl border border-border bg-card p-8 text-center">
            <p className="font-semibold">Sign in to view your leads</p>
            <div className="mt-4 flex justify-center"><AuthButton /></div>
          </div>
        ) : noProfile ? (
          <div className="mt-8 rounded-xl border border-dashed border-border p-12 text-center">
            <p className="font-semibold">No counsellor profile yet</p>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
              Create a counsellor profile before leads can be routed to you.
            </p>
          </div>
        ) : error && leads === null ? (
          <p role="alert" className="mt-8 rounded-xl border border-destructive/20 bg-destructive/5 p-6 text-center text-sm">{error}</p>
        ) : leads === null ? (
          <div className="mt-10 flex justify-center py-16"><Loader2 className="size-6 animate-spin text-primary" /></div>
        ) : (
          <>
            {error ? (
              <p role="alert" className="mt-6 rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm">{error}</p>
            ) : null}
            {leads.length === 0 ? (
              <div className="mt-8 rounded-xl border border-dashed border-border p-12 text-center">
                <p className="font-semibold">No leads yet</p>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                  When a student contacts you, their request will appear here.
                </p>
              </div>
            ) : (
              <div className="mt-8 grid gap-3">
                {leads.map((lead) => (
                  <article key={lead.id} className="rounded-xl border border-border bg-card p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="font-serif text-lg font-semibold">{lead.name}</h2>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {new Date(lead.createdAt).toLocaleDateString('en-IN')}
                          {lead.percentile != null ? ` · ${lead.percentile} percentile` : ''}
                          {lead.category ? ` · ${lead.category}` : ''}
                        </p>
                      </div>
                      <select
                        value={lead.status}
                        onChange={(event) => updateStatus(lead.id, event.target.value)}
                        aria-label={`Status for lead from ${lead.name}`}
                        className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
                      >
                        {STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                      </select>
                    </div>
                    <p className="mt-3 text-sm leading-6 text-muted-foreground">
                      <a href={`tel:${lead.phone}`} className="font-semibold text-primary hover:underline">{lead.phone}</a>
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{lead.message}</p>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </AppShell>
  )
}

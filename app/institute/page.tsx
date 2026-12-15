'use client'

import { useState, type FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { AppShell } from '@/components/app-shell'
import { PageHeader } from '@/components/page-header'

export default function InstitutePage() {
  const [instituteCode, setInstituteCode] = useState('')
  const [email, setEmail] = useState('')
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    setSuccess('')
    setError('')
    try {
      const res = await fetch('/api/institute/claim', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          instituteCode: instituteCode.trim() || undefined,
          email: email.trim() || undefined,
          note: note.trim() || undefined,
        }),
      })
      const body = (await res.json().catch(() => null)) as { error?: string } | null
      if (!res.ok) {
        setError(body?.error ?? 'Could not submit your claim.')
        return
      }
      setSuccess('Claim submitted. Our team will review it and get back to you.')
      setInstituteCode('')
      setEmail('')
      setNote('')
    } catch {
      setError('Could not submit your claim. Try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const inputClass =
    'h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-primary'

  return (
    <AppShell>
      <main className="mx-auto max-w-3xl px-5 py-12 pb-28">
        <PageHeader
          eyebrow="For institutes"
          title="Claim your institute"
          lede="Represent your college on CampusScope? Submit a claim with your institute code and an official email. Every claim is reviewed manually before anything changes — claiming does not edit your listing by itself."
        />

        <div className="mt-8 grid gap-3 text-sm leading-6 text-muted-foreground sm:grid-cols-3">
          <p className="rounded-xl border border-border bg-card p-4"><strong className="text-foreground">1. Find your code</strong><br />Use the institute code shown on your CampusScope college page.</p>
          <p className="rounded-xl border border-border bg-card p-4"><strong className="text-foreground">2. Submit a claim</strong><br />Sign in with an official institute email if you can.</p>
          <p className="rounded-xl border border-border bg-card p-4"><strong className="text-foreground">3. Manual review</strong><br />We verify the claim before granting any institute access.</p>
        </div>

        <form onSubmit={onSubmit} className="mt-8 grid gap-4 rounded-xl border border-border bg-card p-6">
          <div>
            <label htmlFor="institute-code" className="mb-1.5 block text-sm font-semibold">Institute code</label>
            <input
              id="institute-code"
              value={instituteCode}
              onChange={(event) => setInstituteCode(event.target.value)}
              required
              maxLength={64}
              placeholder="e.g. EN1234"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="claim-email" className="mb-1.5 block text-sm font-semibold">Email</label>
            <input
              id="claim-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              maxLength={254}
              placeholder="you@institute.example"
              className={inputClass}
            />
            <p className="mt-1.5 text-xs text-muted-foreground">Leave blank to use your signed-in email.</p>
          </div>
          <div>
            <label htmlFor="claim-note" className="mb-1.5 block text-sm font-semibold">Note <span className="font-normal text-muted-foreground">(optional)</span></label>
            <textarea
              id="claim-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={1000}
              rows={4}
              placeholder="Your role at the institute, or anything that helps verification."
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          {error ? (
            <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm">{error}</p>
          ) : null}
          {success ? (
            <p role="status" className="rounded-lg border border-success/40 bg-success/10 p-3 text-sm">{success}</p>
          ) : null}
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {submitting ? <Loader2 className="size-4 animate-spin" /> : null}
            Submit claim
          </button>
        </form>
      </main>
    </AppShell>
  )
}

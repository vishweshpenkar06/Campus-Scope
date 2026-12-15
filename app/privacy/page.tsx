import type { Metadata } from 'next'
import { AppShell } from '@/components/app-shell'

export const metadata: Metadata = { title: 'Privacy — CampusScope', description: 'What CampusScope stores, why, and how long.' }

const ROWS: Array<[string, string, string]> = [
  ['Account (Google sign-in)', 'Name, email, avatar; saved shortlist, alerts, spot-round applications', 'To run your account and sync your shortlist'],
  ['Counsellor requests (leads)', 'Name, phone, percentile, category, message', 'To pass your request to the counsellor you chose (verified profiles only)'],
  ['Alert subscriptions', 'Email or phone, channels and topics you picked', 'Deadline/cutoff digests you opted into; unsubscribe anytime via the signed link in each email'],
  ['Feedback & corrections', 'Rating, message, optional email; correction reports', 'Product quality and data corrections'],
  ['Product analytics', 'Event type + short label only (no free-text queries, no phone numbers)', 'Understanding which tools students use'],
  ['On-device storage', 'Onboarding answers, anonymous shortlist, language, referral code (localStorage)', 'Works without an account; stays on your device'],
]

export default function PrivacyPage() {
  return (
    <AppShell>
      <main className="mx-auto max-w-3xl px-5 py-12 pb-28 lg:px-8">
        <p className="eyebrow">Privacy</p>
        <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">Privacy, in plain language.</h1>
        <div className="mt-6 grid gap-5 text-sm leading-7 text-muted-foreground">
          <p><strong className="text-foreground">What we store and why.</strong></p>
          <ul className="grid gap-2">
            {ROWS.map(([what, data, why]) => (
              <li key={what} className="rounded-lg border border-border bg-card p-4">
                <p className="font-semibold text-foreground">{what}</p>
                <p className="mt-1">{data}.</p>
                <p className="mt-1 text-xs">Purpose: {why}.</p>
              </li>
            ))}
          </ul>
          <p><strong className="text-foreground">What we do not do.</strong> We do not sell personal data, run behavioural advertising or targeted ads, train AI models on your questions, or ask for Aadhaar, passwords, OTPs, or payment credentials. Ask queries are used only to extract the slots needed to answer, and numbers in answers always come from sourced cutoff rows.</p>
          <p><strong className="text-foreground">Processors.</strong> Hosting and database (Vercel, Neon), sign-in email (Resend), optional error tracking (Sentry), and — only when you type a question into Ask — the configured AI provider receives your question text to parse it. Providers may process data outside India; we keep contracts/current terms with each processor.</p>
          <p><strong className="text-foreground">Retention.</strong> Resolved counsellor requests are deleted after 90 days and feedback after 1 year by an automated weekly sweep. Alert subscriptions live until you unsubscribe. Account data lives until you delete your account.</p>
          <p><strong className="text-foreground">Your controls.</strong> Signed in? Download everything we hold about you at <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-foreground">GET /api/user/export</code> and erase your account at <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-foreground">DELETE /api/user/delete</code>. You can also unsubscribe from alerts with the signed link in any alert email, no sign-in needed.</p>
          <p><strong className="text-foreground">Children.</strong> CampusScope is not directed at children under 18 without a parent or guardian. If you are under 18, please use CampusScope with a parent/guardian involved, and contact us (below) about any data concern — a verifiable parental-consent flow is on the roadmap before commercial launch.</p>
          <p><strong className="text-foreground">Grievance contact.</strong> For privacy questions or requests, reach the maintainer via the feedback button on any page or the repository owner on GitHub — please do not include sensitive data (full phone numbers, OTPs) in the message.</p>
          <p><strong className="text-foreground">Data sources.</strong> Cutoff data comes from public official Maharashtra CAP PDFs. Personal data is not part of the cutoff dataset.</p>
          <p className="rounded-lg border border-warning/40 bg-warning/10 p-4 text-xs leading-5 text-warning">
            Beta notice: this page describes the current implementation honestly. A fully
            DPDP-reviewed notice with a named grievance officer will be published before
            commercial launch.
          </p>
        </div>
      </main>
    </AppShell>
  )
}

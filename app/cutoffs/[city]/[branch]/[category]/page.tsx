import type { Metadata } from 'next'
import Link from 'next/link'
import { AppShell } from '@/components/app-shell'
import { PageHeader } from '@/components/page-header'
import { SourceBadge } from '@/components/data/SourceBadge'
import { prisma } from '@/lib/prisma'
import { publishedWhere } from '@/lib/data/provenance'
import { SITE_URL, collegeSlug } from '@/lib/seo'

export const dynamic = 'force-dynamic'

type HubParams = { city: string; branch: string; category: string }

function decodeSegment(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function hubPath(city: string, branch: string, category: string): string {
  return `${SITE_URL}/cutoffs/${encodeURIComponent(city)}/${encodeURIComponent(branch)}/${encodeURIComponent(category)}`
}

export async function generateMetadata({ params }: { params: Promise<HubParams> }): Promise<Metadata> {
  const raw = await params
  const city = decodeSegment(raw.city)
  const branch = decodeSegment(raw.branch)
  const category = decodeSegment(raw.category)
  const title = `${city} ${branch} ${category} cutoffs`
  const description = `Latest verified Maharashtra CAP ${branch} cutoffs for ${category} category colleges in ${city}, with percentile, year and round for each college.`
  return {
    title: `${title} — CampusScope`,
    description,
    alternates: { canonical: hubPath(city, branch, category) },
    openGraph: { title, description, type: 'website' },
  }
}

async function loadHubRows(city: string, branch: string, category: string) {
  try {
    const rows = await prisma.cutoff.findMany({
      where: {
        category,
        branch: { contains: branch, mode: 'insensitive' },
        college: { location: { contains: city, mode: 'insensitive' } },
        verifiedAt: { not: null },
        ...publishedWhere(),
      },
      orderBy: { percentile: 'desc' },
      take: 200,
      include: { college: { select: { id: true, name: true, location: true } } },
    })

    // Latest round per college+branch: keep the newest year, then highest capRound.
    const latestByKey = new Map<string, (typeof rows)[number]>()
    for (const row of rows) {
      const key = `${row.collegeId}:${row.branch}`
      const current = latestByKey.get(key)
      if (
        !current ||
        row.year > current.year ||
        (row.year === current.year && row.capRound > current.capRound)
      ) {
        latestByKey.set(key, row)
      }
    }
    return [...latestByKey.values()].sort((a, b) => b.percentile - a.percentile)
  } catch {
    return []
  }
}

export default async function CutoffHubPage({ params }: { params: Promise<HubParams> }) {
  const raw = await params
  const city = decodeSegment(raw.city)
  const branch = decodeSegment(raw.branch)
  const category = decodeSegment(raw.category)
  const rows = await loadHubRows(city, branch, category)
  const title = `${city} ${branch} ${category} cutoffs`

  return (
    <AppShell>
      <main className="mx-auto max-w-5xl px-5 py-12 pb-28">
        <PageHeader
          eyebrow="Cutoff hub"
          title={title}
          lede={`Verified Maharashtra CAP ${branch} closing percentiles for the ${category} category in ${city}. Each college shows its latest round — use the predictor to see where your percentile lands.`}
        />

        <div className="mt-6 flex flex-wrap gap-4 text-sm font-semibold">
          <Link href="/predictor" className="text-primary hover:underline">
            Check your matches in the predictor →
          </Link>
          <Link href="/explore" className="text-primary hover:underline">
            Browse all colleges →
          </Link>
        </div>

        {rows.length ? (
          <div className="mt-10 overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs tracking-wide text-muted-foreground uppercase">
                  <th className="px-4 py-3 font-medium">College</th>
                  <th className="px-4 py-3 font-medium">Branch</th>
                  <th className="px-4 py-3 font-medium">Cutoff percentile</th>
                  <th className="px-4 py-3 font-medium">Year</th>
                  <th className="px-4 py-3 font-medium">Round</th>
                  <th className="px-4 py-3 font-medium">Source</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-b border-border/60 last:border-0">
                    <td className="px-4 py-3">
                      <Link
                        href={`/colleges/${collegeSlug(row.college.id, row.college.name)}`}
                        className="font-medium text-primary hover:underline"
                      >
                        {row.college.name}
                      </Link>
                      <span className="block text-xs text-muted-foreground">{row.college.location}</span>
                    </td>
                    <td className="px-4 py-3">{row.branch}</td>
                    <td className="px-4 py-3 font-semibold">{row.percentile.toFixed(2)}</td>
                    <td className="px-4 py-3">{row.year}</td>
                    <td className="px-4 py-3">CAP {row.capRound}</td>
                    <td className="px-4 py-3">
                      <SourceBadge
                        sourceName={row.sourceName}
                        sourceUrl={row.sourceUrl}
                        sourceDate={row.sourceDate}
                        verifiedAt={row.verifiedAt}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <section className="mt-10 rounded-xl border border-border bg-card p-6">
            <h2 className="font-serif text-xl font-semibold">No verified cutoffs yet for this combination</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              We have no verified {branch} cutoffs for the {category} category in {city} to show right now.
              Verified rows appear here as official sources are checked — in the meantime, the predictor can
              show indicative matches from the wider catalogue.
            </p>
            <Link href="/predictor" className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">
              Open the predictor →
            </Link>
          </section>
        )}

        <p className="mt-8 text-xs leading-5 text-muted-foreground">
          Cutoffs are the latest verified round per college and branch. Always verify rules, dates, and seat
          data on the official CET Cell portal. CampusScope is an independent research tool, not the admission
          authority.
        </p>
      </main>
    </AppShell>
  )
}

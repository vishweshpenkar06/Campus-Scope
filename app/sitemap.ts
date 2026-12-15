import type { MetadataRoute } from 'next'
import { prisma } from '@/lib/prisma'
import { demoColleges } from '@/lib/demo-data'
import { SITE_URL, collegeSlug } from '@/lib/seo'
import { GUIDES } from '@/lib/content/guides'
import { publishedWhere } from '@/lib/data/provenance'

// IMP3.0 Wave 7: honest sitemap — canonical college pages only (no
// branch×category query spam), real lastModified from each college's newest
// source document. Empty-state routes (/compare, /shortlist) excluded.
const STATIC_PATHS = [
  '',
  '/explore',
  '/predictor',
  '/simulator',
  '/documents',
  '/option-form',
  '/spot-rounds',
  '/counsellors',
  '/alerts',
  '/guides',
  '/model',
  '/methodology',
  '/about',
  '/privacy',
  '/terms',
]

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let colleges: Array<{ id: number; name: string }> = []
  const freshness = new Map<number, Date>()
  try {
    if (!process.env.DATABASE_URL) throw new Error('no database configured')
    colleges = await prisma.college.findMany({
      select: { id: true, name: true },
      orderBy: { id: 'asc' },
    })
    const latest = await prisma.cutoff.groupBy({
      by: ['collegeId'],
      _max: { sourceDate: true },
      where: { verifiedAt: { not: null } },
    })
    for (const row of latest) {
      if (row._max.sourceDate) freshness.set(row.collegeId, row._max.sourceDate)
    }
  } catch {
    colleges = demoColleges.map((college) => ({ id: college.id, name: college.name }))
  }
  if (!colleges.length) {
    colleges = demoColleges.map((college) => ({ id: college.id, name: college.name }))
  }

  const now = new Date()

  // Cutoff hub pages (Wave 7): fixed city×branch×category combos that have a
  // real destination page, lastModified from the newest matching sourceDate.
  const HUB_CITIES = ['Pune', 'Mumbai', 'Nagpur', 'Nashik', 'Aurangabad']
  const HUB_BRANCHES = ['Computer Engineering', 'Information Technology']
  const HUB_CATEGORIES = ['OPEN', 'OBC', 'SC', 'ST']
  const hubEntries: MetadataRoute.Sitemap = []
  for (const city of HUB_CITIES) {
    for (const branch of HUB_BRANCHES) {
      for (const category of HUB_CATEGORIES) {
        let lastModified = now
        try {
          if (!process.env.DATABASE_URL) throw new Error('no database configured')
          const agg = await prisma.cutoff.aggregate({
            _max: { sourceDate: true },
            where: {
              category,
              branch: { contains: branch, mode: 'insensitive' },
              college: { location: { contains: city, mode: 'insensitive' } },
              verifiedAt: { not: null },
              ...publishedWhere(),
            },
          })
          if (agg._max.sourceDate) lastModified = agg._max.sourceDate
        } catch {
          // keep `now` — hub URL is still valid, freshness just unknown
        }
        hubEntries.push({
          url: `${SITE_URL}/cutoffs/${encodeURIComponent(city)}/${encodeURIComponent(branch)}/${encodeURIComponent(category)}`,
          lastModified,
          changeFrequency: 'monthly' as const,
          priority: 0.6,
        })
      }
    }
  }

  return [
    ...GUIDES.map((guide) => ({
      url: `${SITE_URL}/guides/${guide.slug}`,
      lastModified: new Date(guide.updated),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
    ...STATIC_PATHS.map((path) => ({
      url: `${SITE_URL}${path}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: path === '' ? 1 : 0.7,
    })),
    ...colleges.map((college) => ({
      url: `${SITE_URL}/colleges/${collegeSlug(college.id, college.name)}`,
      lastModified: freshness.get(college.id) ?? now,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...hubEntries,
  ]
}

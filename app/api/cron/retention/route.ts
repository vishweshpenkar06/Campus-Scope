import { prisma } from '@/lib/prisma'
import { isCronAuthorized } from '@/lib/cron-auth'
import { logEvent } from '@/lib/telemetry'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const DAY_MS = 86_400_000

// Retention sweeps (IMP3.0 Wave 9): resolved leads older than 90 days and
// feedback older than 1 year are deleted weekly. Open/active records and
// user accounts are never touched by this job.
export async function GET(request: Request) {
  if (!isCronAuthorized(request)) {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }
  try {
    const leadCutoff = new Date(Date.now() - 90 * DAY_MS)
    const feedbackCutoff = new Date(Date.now() - 365 * DAY_MS)
    const [leads, feedback] = await Promise.all([
      prisma.lead.deleteMany({
        where: {
          OR: [{ status: 'contacted' }, { status: 'converted' }, { status: 'lost' }],
          createdAt: { lt: leadCutoff },
        },
      }),
      prisma.feedback.deleteMany({ where: { createdAt: { lt: feedbackCutoff } } }),
    ])
    logEvent('cron', 'retention', leads.count + feedback.count)
    return Response.json({
      data: { leadsDeleted: leads.count, feedbackDeleted: feedback.count, ranAt: new Date().toISOString() },
    })
  } catch {
    return Response.json({ error: 'Retention sweep failed' }, { status: 500 })
  }
}

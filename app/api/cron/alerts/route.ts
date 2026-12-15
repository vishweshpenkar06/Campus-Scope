import { prisma } from '@/lib/prisma'
import { alertTokenFor } from '@/lib/alert-token'
import { isCronAuthorized } from '@/lib/cron-auth'
import { logEvent } from '@/lib/telemetry'
import { sendAlertEmail } from '@/lib/notifications/email'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function GET(request: Request) {
  if (!isCronAuthorized(request)) {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const [prefs, deadlines, recentCutoffs] = await Promise.all([
      prisma.alertPreference.findMany({
        where: { active: true },
        select: { id: true, channel: true, identifier: true, types: true },
        orderBy: { createdAt: 'asc' },
        take: 500,
      }),
      prisma.admissionDeadline.count({ where: { eventDate: { gte: new Date() } } }),
      prisma.cutoff.count({ where: { verifiedAt: { gte: new Date(Date.now() - 86_400_000) } } }),
    ])

    if (!prefs.length || (!deadlines && !recentCutoffs)) {
      return Response.json({ data: { sent: 0, reasons: 0, ranAt: new Date().toISOString() } })
    }

    const emailPrefs = prefs.filter((pref) => pref.channel === 'email')
    // WhatsApp delivery is not wired to a provider yet — count separately as
    // pending instead of inflating "queued" (previously fake-sent accounting).
    const whatsappPending = prefs.length - emailPrefs.length
    const origin = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://campusscope.vercel.app'
    // Honor each preference's types: only send lines the user asked for, and
    // skip prefs whose requested data has nothing new.
    const deliveries = emailPrefs
      .map((pref) => {
        const wanted = pref.types.split(',').map((t) => t.trim())
        const lines: string[] = []
        if (wanted.includes('deadline') && deadlines > 0) lines.push(`${deadlines} upcoming admission deadline(s) on record.`)
        if (wanted.includes('cutoff') && recentCutoffs > 0) lines.push(`${recentCutoffs} cutoff row(s) verified in the last 24 hours.`)
        if (wanted.includes('spot')) lines.push('Spot-round vacancies may have been published — check the live feed.')
        if (!lines.length) return null
        lines.push('Open CampusScope to check your shortlist and the official CET Cell portal.')
        const unsubscribeUrl = `${origin}/api/alerts?identifier=${encodeURIComponent(pref.identifier)}&token=${alertTokenFor(pref.identifier)}`
        return { pref, lines, unsubscribeUrl }
      })
      .filter((d): d is NonNullable<typeof d> => d !== null)
    const results = await Promise.all(
      deliveries.map((d) => sendAlertEmail(d.pref.identifier, 'CampusScope admissions update', d.lines, d.unsubscribeUrl))
    )
    const sent = results.filter((result) => result === 'sent').length
    const failed = results.filter((result) => result === 'failed').length
    const queued = results.filter((result) => result === 'queued').length
    logEvent('alerts', 'digest', sent + queued)

    return Response.json({
      data: {
        recipients: prefs.length,
        sent,
        queued,
        failed,
        whatsappPending,
        deadlines,
        recentCutoffs,
        ranAt: new Date().toISOString(),
      },
    })
  } catch {
    return Response.json({ error: 'Alert digest failed' }, { status: 500 })
  }
}

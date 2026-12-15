import { prisma } from '@/lib/prisma'
import { isCronAuthorized } from '@/lib/cron-auth'
import { sendPush } from '@/lib/push'
import { logEvent } from '@/lib/telemetry'
import { errorResponse } from '@/lib/validation'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

type NotificationRow = { userId: string; title: string; message: string; type: string; dedupeKey: string }

// Daily digest rows (not pushes): cutoff updates for saved colleges + 7-day deadlines.
// Bounded to 1000 users with saved colleges; dedupeKey + skipDuplicates make reruns idempotent.
export async function GET(request: Request) {
  if (!isCronAuthorized(request)) return errorResponse('Forbidden', 403)

  try {
    const now = new Date()
    const since = new Date(now.getTime() - 86_400_000)
    const weekOut = new Date(now.getTime() + 7 * 86_400_000)

    const users = await prisma.user.findMany({
      where: { savedColleges: { some: {} } },
      select: { id: true, exam: true, category: true, savedColleges: { select: { collegeId: true } } },
      take: 1000,
    })
    const collegeIds = [...new Set(users.flatMap((u) => u.savedColleges.map((s) => s.collegeId)))]

    const [cutoffs, deadlines] = await Promise.all([
      collegeIds.length
        ? prisma.cutoff.findMany({
            where: { collegeId: { in: collegeIds }, verifiedAt: { gte: since } },
            select: { collegeId: true, exam: true, category: true, categoryCode: true, branch: true, percentile: true, verifiedAt: true },
            orderBy: { verifiedAt: 'desc' },
          })
        : Promise.resolve([]),
      prisma.admissionDeadline.findMany({
        where: { eventDate: { gte: now, lte: weekOut } },
        select: { id: true, title: true, description: true, eventDate: true },
      }),
    ])

    const cutoffRows: NotificationRow[] = []
    const deadlineRows: NotificationRow[] = []

    for (const user of users) {
      if (!user.savedColleges.length) continue
      const saved = new Set(user.savedColleges.map((s) => s.collegeId))
      const matched = new Map<number, (typeof cutoffs)[number]>()
      if (user.exam) {
        for (const cutoff of cutoffs) {
          if (!saved.has(cutoff.collegeId) || cutoff.exam !== user.exam) continue
          if (cutoff.category !== user.category && cutoff.categoryCode !== user.category) continue
          if (!matched.has(cutoff.collegeId)) matched.set(cutoff.collegeId, cutoff)
        }
      }
      for (const [collegeId, cutoff] of matched) {
        const date = (cutoff.verifiedAt ?? now).toISOString().slice(0, 10)
        cutoffRows.push({
          userId: user.id,
          title: 'New cutoff update for a saved college',
          message: `${cutoff.branch} (${user.exam}/${user.category}) cutoff at ${cutoff.percentile} percentile was verified on ${date}.`,
          type: 'cutoff',
          dedupeKey: `cutoff:${user.id}:${collegeId}:${date}`,
        })
      }
      for (const deadline of deadlines) {
        const days = Math.max(0, Math.ceil((deadline.eventDate.getTime() - now.getTime()) / 86_400_000))
        deadlineRows.push({
          userId: user.id,
          title: `Deadline in ${days} day${days === 1 ? '' : 's'}: ${deadline.title}`,
          message: `${deadline.description} Due ${deadline.eventDate.toISOString().slice(0, 10)}.`,
          type: 'deadline',
          dedupeKey: `deadline:${user.id}:${deadline.id}:t7`,
        })
      }
    }

    const [cutoffResult, deadlineResult] = await Promise.all([
      cutoffRows.length ? prisma.notification.createMany({ data: cutoffRows, skipDuplicates: true }) : Promise.resolve({ count: 0 }),
      deadlineRows.length ? prisma.notification.createMany({ data: deadlineRows, skipDuplicates: true }) : Promise.resolve({ count: 0 }),
    ])
    logEvent('notifications-cron', 'cutoff', cutoffResult.count)
    logEvent('notifications-cron', 'deadline', deadlineResult.count)

    // Web Push fan-out for users with subscriptions (no-op 'not-configured'
    // until VAPID keys + web-push are set — DB rows above are the source of truth).
    let pushed = 0
    if (cutoffResult.count + deadlineResult.count > 0) {
      const subs = await prisma.pushSubscription.findMany({
        where: { userId: { in: users.map((u) => u.id) } },
        take: 200,
      }).catch(() => [])
      for (const sub of subs) {
        const row = [...cutoffRows, ...deadlineRows].find((r) => r.userId === sub.userId)
        if (!row) continue
        const result = await sendPush(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          { title: row.title, body: row.message, url: '/shortlist' }
        ).catch(() => 'failed' as const)
        if (result === 'sent') pushed++
      }
    }

    return Response.json({
      data: { users: users.length, cutoffCreated: cutoffResult.count, deadlineCreated: deadlineResult.count, pushed, ranAt: now.toISOString() },
    })
  } catch {
    return errorResponse('Notification generation failed', 500)
  }
}

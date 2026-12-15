import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { errorResponse } from '@/lib/validation'

export const dynamic = 'force-dynamic'

// Data-principal access (IMP3.0 Wave 9): everything CampusScope holds about
// the signed-in user, as JSON. Auth-required; never cached.
export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return errorResponse('Sign in to export your data', 401)

  const userId = session.user.id
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true, name: true, email: true, emailVerified: true, image: true,
      exam: true, percentile: true, category: true,
    },
  }).catch(() => null)
  if (!user) return errorResponse('Account not found', 404)

  const [savedColleges, applications, spotApplications, notifications, leads, alertPreferences] =
    await Promise.all([
      prisma.savedCollege.findMany({ where: { userId } }).catch(() => []),
      prisma.applicationTracker.findMany({ where: { userId } }).catch(() => []),
      prisma.spotApplication.findMany({ where: { userId } }).catch(() => []),
      prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 200 }).catch(() => []),
      prisma.lead.findMany({ where: { studentId: userId } }).catch(() => []),
      user.email
        ? prisma.alertPreference.findMany({ where: { identifier: user.email } }).catch(() => [])
        : Promise.resolve([]),
    ])

  return Response.json(
    { exportedAt: new Date().toISOString(), user, savedColleges, applications, spotApplications, notifications, leads, alertPreferences },
    { headers: { 'Cache-Control': 'private, no-store' } }
  )
}

import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { errorResponse } from '@/lib/validation'

export const dynamic = 'force-dynamic'

// Account erasure (IMP3.0 Wave 9): signed-in user deletes their account and
// all child rows (Prisma cascades), plus alert preferences keyed by email.
// Auth-required; irreversible by design.
export async function DELETE() {
  const session = await auth()
  if (!session?.user?.id) return errorResponse('Sign in to delete your account', 401)

  const userId = session.user.id
  try {
    await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: userId }, select: { email: true } })
      if (user?.email) {
        await tx.alertPreference.deleteMany({ where: { identifier: user.email } })
      }
      // Lead.studentId has no cascade — detach history before removing the user.
      await tx.lead.updateMany({ where: { studentId: userId }, data: { studentId: null } })
      await tx.user.delete({ where: { id: userId } })
    })
  } catch {
    return errorResponse('Could not delete your account right now. Please try again.', 503)
  }
  return Response.json({ ok: true, status: 'deleted' }, { headers: { 'Cache-Control': 'private, no-store' } })
}

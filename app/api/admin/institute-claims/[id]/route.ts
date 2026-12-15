import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/admin'
import { errorResponse } from '@/lib/validation'

export const dynamic = 'force-dynamic'

const schema = z.object({
  status: z.enum(['approved', 'rejected']),
  note: z.string().trim().max(1000).optional(),
})

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin()
  if (!admin) return errorResponse('Forbidden', 403)

  const { id } = await params
  if (!id?.trim()) return errorResponse('Invalid claim', 400)

  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message ?? 'Invalid status', 400)
  }

  const existing = await prisma.instituteClaim.findUnique({ where: { id }, select: { id: true } }).catch(() => null)
  if (!existing) return errorResponse('Claim not found', 404)

  try {
    const claim = await prisma.instituteClaim.update({
      where: { id },
      data: {
        status: parsed.data.status,
        ...(parsed.data.note !== undefined ? { note: parsed.data.note || null } : {}),
      },
      select: { id: true, collegeId: true, userId: true, email: true, status: true, note: true, updatedAt: true },
    })
    return Response.json({ data: claim })
  } catch {
    return errorResponse('Could not update that claim', 500)
  }
}

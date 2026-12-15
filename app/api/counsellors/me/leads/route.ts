import { z } from 'zod'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { allow, clientIp } from '@/lib/rate-limit'
import { errorResponse } from '@/lib/validation'

export const dynamic = 'force-dynamic'

const patchSchema = z.object({
  id: z.string().trim().min(1).max(64),
  status: z.enum(['new', 'contacted', 'converted', 'lost']),
})

const leadSelect = {
  id: true,
  name: true,
  phone: true,
  percentile: true,
  category: true,
  message: true,
  status: true,
  createdAt: true,
} as const

async function ownProfile(userId: string) {
  return prisma.counsellorProfile
    .findUnique({ where: { userId }, select: { id: true } })
    .catch(() => null)
}

export async function GET(request: Request) {
  const session = await auth().catch(() => null)
  if (!session?.user?.id) return errorResponse('Sign in to view your leads', 401)
  if (!(await allow(`counsellor-leads:${session.user.id}:${clientIp(request)}`, 30))) {
    return errorResponse('Too many requests — try again in a minute.', 429)
  }
  const profile = await ownProfile(session.user.id)
  if (!profile) return errorResponse('No counsellor profile yet', 404)

  const leads = await prisma.lead.findMany({
    where: { counsellorId: profile.id },
    orderBy: { createdAt: 'desc' },
    select: leadSelect,
  })
  return Response.json({ data: leads })
}

export async function PATCH(request: Request) {
  const session = await auth().catch(() => null)
  if (!session?.user?.id) return errorResponse('Sign in to update leads', 401)
  if (!(await allow(`counsellor-leads:${session.user.id}:${clientIp(request)}`, 30))) {
    return errorResponse('Too many requests — try again in a minute.', 429)
  }

  const parsed = patchSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message ?? 'Invalid lead status', 400)
  }
  const profile = await ownProfile(session.user.id)
  if (!profile) return errorResponse('No counsellor profile yet', 404)

  const lead = await prisma.lead
    .findFirst({ where: { id: parsed.data.id, counsellorId: profile.id }, select: { id: true } })
    .catch(() => null)
  if (!lead) return errorResponse('Lead not found', 404)

  try {
    const updated = await prisma.lead.update({
      where: { id: lead.id },
      data: { status: parsed.data.status },
      select: leadSelect,
    })
    return Response.json({ data: updated })
  } catch {
    return errorResponse('Could not update that lead', 500)
  }
}

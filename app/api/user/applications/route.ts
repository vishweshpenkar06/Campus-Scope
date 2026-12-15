import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { auth } from '@/lib/auth'
import { errorResponse } from '@/lib/validation'
import { allow, clientIp } from '@/lib/rate-limit'

const createSchema = z.object({
  collegeId: z.coerce.number().int().positive().nullable().optional(),
  label: z.string().trim().min(1).max(200),
  round: z.string().trim().min(1).max(120),
  status: z.string().trim().min(1).max(60).default('Pending'),
  notes: z.string().trim().max(1000).default(''),
})

const patchSchema = z.object({
  id: z.string().trim().min(1),
  status: z.string().trim().min(1).max(60),
})

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return errorResponse('Sign in to view your applications', 401)

  try {
    const items = await prisma.applicationTracker.findMany({
      where: { userId: session.user.id },
      orderBy: [{ updatedAt: 'desc' }],
    })
    return Response.json({ data: items })
  } catch {
    return errorResponse('Could not load your applications', 500)
  }
}

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return errorResponse('Sign in to track applications', 401)
  if (!(await allow(`applications:${clientIp(request)}`, 20))) {
    return errorResponse('Too many requests — try again in a minute.', 429)
  }

  const parsed = createSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return errorResponse('Invalid application entry', 400, parsed.error.flatten())

  try {
    const item = await prisma.applicationTracker.create({
      data: { ...parsed.data, userId: session.user.id },
    })
    return Response.json({ data: item }, { status: 201 })
  } catch {
    return errorResponse('Could not add that application', 500)
  }
}

export async function PATCH(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return errorResponse('Sign in required', 401)
  if (!(await allow(`applications:${clientIp(request)}`, 20))) {
    return errorResponse('Too many requests — try again in a minute.', 429)
  }

  const parsed = patchSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return errorResponse('Invalid update', 400, parsed.error.flatten())

  try {
    const existing = await prisma.applicationTracker.findFirst({
      where: { id: parsed.data.id, userId: session.user.id },
    })
    if (!existing) return errorResponse('Application not found', 404)

    const item = await prisma.applicationTracker.update({
      where: { id: parsed.data.id },
      data: { status: parsed.data.status },
    })
    return Response.json({ data: item })
  } catch {
    return errorResponse('Could not update that application', 500)
  }
}

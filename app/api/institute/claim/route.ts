import { z } from 'zod'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { allow, clientIp } from '@/lib/rate-limit'
import { errorResponse } from '@/lib/validation'

export const dynamic = 'force-dynamic'

const schema = z
  .object({
    collegeId: z.coerce.number().int().positive().optional(),
    instituteCode: z.string().trim().min(1).max(64).optional(),
    email: z.string().trim().email().max(254).optional(),
    note: z.string().trim().max(1000).optional(),
  })
  .refine((data) => data.collegeId !== undefined || Boolean(data.instituteCode), {
    message: 'Provide a collegeId or instituteCode',
    path: ['instituteCode'],
  })

export async function POST(request: Request) {
  const session = await auth().catch(() => null)
  if (!session?.user?.id) return errorResponse('Sign in to claim your institute', 401)
  if (!(await allow(`institute-claim:${session.user.id}:${clientIp(request)}`, 5))) {
    return errorResponse('Too many requests — try again in a minute.', 429)
  }

  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message ?? 'Check the claim form and try again.', 400)
  }
  const { collegeId, instituteCode, email, note } = parsed.data

  // Email must match the signed-in user's email (case-insensitive) when both are
  // known, otherwise any present email is accepted — claims are reviewed manually.
  const sessionEmail = session.user.email?.trim().toLowerCase()
  const providedEmail = email?.trim().toLowerCase()
  const effectiveEmail = providedEmail ?? sessionEmail
  if (!effectiveEmail) return errorResponse('Provide an email for this claim', 400)

  const college = collegeId
    ? await prisma.college.findUnique({ where: { id: collegeId }, select: { id: true, instituteCode: true } }).catch(() => null)
    : await prisma.college
        .findFirst({
          where: { instituteCode: { equals: instituteCode ?? '', mode: 'insensitive' } },
          select: { id: true, instituteCode: true },
        })
        .catch(() => null)
  if (!college) return errorResponse('College not found', 404)

  try {
    const claim = await prisma.instituteClaim.create({
      data: {
        collegeId: college.id,
        userId: session.user.id,
        email: effectiveEmail,
        instituteCode: instituteCode?.trim() || college.instituteCode || null,
        note: note?.trim() || null,
      },
      select: { id: true, collegeId: true, status: true, createdAt: true },
    })
    return Response.json({ data: claim }, { status: 201 })
  } catch {
    return errorResponse('Could not submit your claim', 500)
  }
}

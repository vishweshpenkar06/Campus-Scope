import { z } from 'zod'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { allow, clientIp } from '@/lib/rate-limit'
import { errorResponse } from '@/lib/validation'

export const dynamic = 'force-dynamic'

const schema = z.object({
  displayName: z.string().trim().min(1).max(120).optional(),
  city: z.string().trim().min(1).max(120).optional(),
  languages: z.array(z.string().trim().min(1).max(40)).max(10).optional(),
  bio: z.string().trim().min(1).max(2000).optional(),
  priceRange: z.string().trim().max(120).nullable().optional(),
})

const select = {
  id: true,
  userId: true,
  displayName: true,
  city: true,
  languages: true,
  verified: true,
  verifiedAt: true,
  verifiedBy: true,
  verificationMethod: true,
  expiresAt: true,
  bio: true,
  priceRange: true,
  createdAt: true,
} as const

async function rateLimited(request: Request, userId: string) {
  return !(await allow(`counsellor-me:${userId}:${clientIp(request)}`, 20))
}

export async function GET(request: Request) {
  const session = await auth().catch(() => null)
  if (!session?.user?.id) return errorResponse('Sign in to view your counsellor profile', 401)
  if (await rateLimited(request, session.user.id)) return errorResponse('Too many requests — try again in a minute.', 429)

  const profile = await prisma.counsellorProfile
    .findUnique({ where: { userId: session.user.id }, select })
    .catch(() => null)
  if (!profile) return errorResponse('No counsellor profile yet', 404)
  return Response.json({ data: profile })
}

export async function PUT(request: Request) {
  const session = await auth().catch(() => null)
  if (!session?.user?.id) return errorResponse('Sign in to update your counsellor profile', 401)
  if (await rateLimited(request, session.user.id)) return errorResponse('Too many requests — try again in a minute.', 429)

  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message ?? 'Check the profile fields and try again.', 400)
  }
  const data = parsed.data
  // verified/verifiedAt/verifiedBy/verificationMethod/expiresAt are admin-only — never accepted here.
  const existing = await prisma.counsellorProfile
    .findUnique({ where: { userId: session.user.id }, select: { id: true } })
    .catch(() => null)
  if (!existing && (!data.displayName || !data.city || !data.bio)) {
    return errorResponse('displayName, city and bio are required to create a profile', 400)
  }

  try {
    const profile = await prisma.counsellorProfile.upsert({
      where: { userId: session.user.id },
      create: {
        userId: session.user.id,
        displayName: data.displayName ?? '',
        city: data.city ?? '',
        languages: data.languages ?? [],
        bio: data.bio ?? '',
        priceRange: data.priceRange ?? null,
      },
      update: {
        ...(data.displayName !== undefined ? { displayName: data.displayName } : {}),
        ...(data.city !== undefined ? { city: data.city } : {}),
        ...(data.languages !== undefined ? { languages: data.languages } : {}),
        ...(data.bio !== undefined ? { bio: data.bio } : {}),
        ...(data.priceRange !== undefined ? { priceRange: data.priceRange } : {}),
      },
      select,
    })
    return Response.json({ data: profile })
  } catch {
    return errorResponse('Could not save your counsellor profile', 500)
  }
}

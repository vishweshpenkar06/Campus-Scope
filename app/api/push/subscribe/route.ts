import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { auth } from '@/lib/auth'
import { errorResponse } from '@/lib/validation'
import { allow, clientIp } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

const endpointSchema = z.string().trim().startsWith('https://').max(2048)
const subscribeSchema = z.object({
  subscription: z.object({
    endpoint: endpointSchema,
    keys: z.object({ p256dh: z.string().min(1).max(512), auth: z.string().min(1).max(512) }),
  }),
})
const deleteSchema = z.object({ endpoint: endpointSchema })

async function rateLimited(request: Request) {
  return !(await allow(`push-subscribe:${clientIp(request)}`, 10, 60_000))
}

// Auth is optional: anonymous subscriptions (userId null) are allowed so the
// SW can subscribe before sign-in; link to the user when a session exists.
export async function POST(request: Request) {
  if (await rateLimited(request)) return errorResponse('Too many requests', 429)
  const parsed = subscribeSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return errorResponse('Invalid subscription', 400, parsed.error.issues)

  const session = await auth().catch(() => null)
  const userId = session?.user?.id ?? null
  const { endpoint, keys } = parsed.data.subscription
  await prisma.pushSubscription.upsert({
    where: { endpoint },
    create: { endpoint, p256dh: keys.p256dh, auth: keys.auth, userId },
    update: { p256dh: keys.p256dh, auth: keys.auth, ...(userId ? { userId } : {}) },
  })
  return Response.json({ data: { subscribed: true } })
}

export async function DELETE(request: Request) {
  if (await rateLimited(request)) return errorResponse('Too many requests', 429)
  const parsed = deleteSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return errorResponse('Invalid endpoint', 400, parsed.error.issues)

  const result = await prisma.pushSubscription.deleteMany({ where: { endpoint: parsed.data.endpoint } })
  return Response.json({ data: { removed: result.count } })
}

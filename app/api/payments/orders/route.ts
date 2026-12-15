import { z } from 'zod'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { allow, clientIp } from '@/lib/rate-limit'
import { errorResponse } from '@/lib/validation'
import { getPaymentProvider, isPaymentConfigured } from '@/lib/payments/provider'

export const dynamic = 'force-dynamic'

const schema = z.object({
  amountPaisa: z.number().int().min(100).max(10_000_000),
  purpose: z.enum(['lead_credits', 'subscription', 'mentor_session']),
  currency: z.string().trim().length(3).transform((v) => v.toUpperCase()).default('INR'),
})

export async function POST(request: Request) {
  const session = await auth().catch(() => null)
  if (!session?.user?.id) return errorResponse('Sign in to pay', 401)
  if (!(await allow(`payments-orders:${session.user.id}:${clientIp(request)}`, 10))) {
    return errorResponse('Too many requests — try again in a minute.', 429)
  }

  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message ?? 'Invalid payment request', 400)
  }
  const { amountPaisa, purpose, currency } = parsed.data

  // Check configuration before writing a Payment row, so unconfigured deploys
  // do not accumulate orphaned 'created' orders.
  if (!isPaymentConfigured()) return errorResponse('Payments are not configured yet', 503)

  let payment
  try {
    payment = await prisma.payment.create({
      data: { userId: session.user.id, amountPaisa, currency, purpose, status: 'created' },
      select: { id: true },
    })
  } catch {
    return errorResponse('Could not start checkout', 500)
  }

  try {
    const provider = getPaymentProvider()
    const order = await provider.createOrder({ amountPaisa, currency, purpose })
    const updated = await prisma.payment.update({
      where: { id: payment.id },
      data: { providerOrderId: order.providerOrderId },
      select: {
        id: true,
        amountPaisa: true,
        currency: true,
        purpose: true,
        status: true,
        providerOrderId: true,
      },
    })
    return Response.json({ data: updated }, { status: 201 })
  } catch {
    await prisma.payment
      .update({ where: { id: payment.id }, data: { status: 'failed' } })
      .catch(() => null)
    return errorResponse('Could not create payment order', 502)
  }
}

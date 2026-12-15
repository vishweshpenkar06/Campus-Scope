import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { alertTokenFor, verifyAlertToken } from '@/lib/alert-token'
import { allow, clientIp } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

const schema = z
  .object({
    identifier: z.string().trim().min(5).max(160),
    channel: z.enum(['email', 'whatsapp']),
    types: z.array(z.enum(['deadline', 'cutoff', 'spot'])).min(1).max(3),
    consent: z.boolean().optional(),
    token: z.string().trim().max(128).optional(),
    action: z.enum(['subscribe', 'unsubscribe']).default('subscribe'),
  })
  .superRefine((value, context) => {
    if (value.action === 'subscribe' && value.consent !== true) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: 'Please confirm you agree to receive alerts.' })
    }
    if (value.action === 'subscribe' && value.channel === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.identifier)) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: 'Enter a valid email address.' })
    }
    if (value.action === 'subscribe' && value.channel === 'whatsapp' && !/^\+?[0-9\s-]{10,18}$/.test(value.identifier)) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: 'Enter a valid phone number.' })
    }
  })

export async function POST(request: Request) {
  if (!(await allow(`alerts:${clientIp(request)}`, 5))) {
    return Response.json({ error: 'Too many requests — try again in a minute.' }, { status: 429 })
  }
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? 'Check the form.' }, { status: 400 })
  }

  const { identifier, channel, types, action } = parsed.data
  try {
    if (action === 'unsubscribe') {
      // Signed token required: knowing an identifier must not let a third
      // party unsubscribe someone else (IMP3.0 Wave 5).
      if (!verifyAlertToken(identifier, parsed.data.token)) {
        return Response.json({ error: 'Unsubscribe link is invalid or expired. Use the link from your alert email.' }, { status: 403 })
      }
      await prisma.alertPreference.deleteMany({ where: { identifier } })
      return Response.json({ ok: true, status: 'unsubscribed' })
    }
    await prisma.alertPreference.upsert({
      where: { identifier },
      update: { channel, types: types.join(','), active: true },
      create: { identifier, channel, types: types.join(',') },
    })
    return Response.json({ ok: true, status: 'subscribed', unsubscribeToken: alertTokenFor(identifier) })
  } catch {
    return Response.json({ error: 'Alert preferences are unavailable right now.' }, { status: 503 })
  }
}

// GET /api/alerts/unsubscribe?identifier=...&token=... — signed-link target
// from alert emails. Verifies the HMAC token before deleting anything.
export async function GET(request: Request) {
  const url = new URL(request.url)
  const identifier = url.searchParams.get('identifier') ?? ''
  const token = url.searchParams.get('token')
  if (!identifier || !verifyAlertToken(identifier, token)) {
    return new Response('This unsubscribe link is invalid or expired.', { status: 403, headers: { 'content-type': 'text/plain' } })
  }
  try {
    await prisma.alertPreference.deleteMany({ where: { identifier } })
    return new Response('You have been unsubscribed from CampusScope alerts.', { headers: { 'content-type': 'text/plain' } })
  } catch {
    return new Response('Unsubscribe failed — please try again later.', { status: 503, headers: { 'content-type': 'text/plain' } })
  }
}

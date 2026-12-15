import { createHmac, timingSafeEqual } from 'node:crypto'

// Signed unsubscribe tokens (IMP3.0 Wave 5): unsubscribe must prove possession
// of the identifier's inbox/phone — knowing someone's email is not enough.
// Token = HMAC(identifier) under the app secret; no DB storage needed.
function secret(): string {
  const configured = process.env.AUTH_SECRET ?? process.env.CRON_SECRET
  if (configured) return configured
  if (process.env.NODE_ENV === 'production') {
    throw new Error('AUTH_SECRET or CRON_SECRET must be set to sign alert tokens.')
  }
  return 'campusscope-dev-secret-change-in-production'
}

export function alertTokenFor(identifier: string): string {
  return createHmac('sha256', secret()).update(identifier.trim().toLowerCase()).digest('hex')
}

export function verifyAlertToken(identifier: string, token: string | null | undefined): boolean {
  if (!token) return false
  const expected = Buffer.from(alertTokenFor(identifier))
  const presented = Buffer.from(token)
  if (expected.length !== presented.length) return false
  return timingSafeEqual(expected, presented)
}

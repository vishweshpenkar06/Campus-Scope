import { timingSafeEqual } from 'node:crypto'

// Single cron auth check (IMP2.0 Phase 0.6): constant-time bearer comparison,
// fail-closed when CRON_SECRET is unset. Replaces `!==` string compares
// duplicated across the three cron routes.
export function isCronAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET
  if (!secret) return false
  const presented = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  const a = Buffer.from(presented)
  const b = Buffer.from(secret)
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

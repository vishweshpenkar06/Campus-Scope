import { after } from 'next/server'
import { prisma } from '@/lib/prisma'

// ponytail: best-effort telemetry — analytics must never break the request it rides on
export function logEvent(type: string, label: string, value = 0): void {
  const create = () => prisma.analyticsEvent.create({ data: { type, label, value } }).catch(() => {})
  try {
    // `after` keeps the write alive past the response so serverless freeze
    // can't drop it; outside a request scope it throws and we fall back.
    after(create)
  } catch {
    void create()
  }
}

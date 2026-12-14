import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { isCronAuthorized } from '@/lib/cron-auth'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const deep = new URL(request.url).searchParams.get('deep') === '1'
  const base = { status: 'ok', database: process.env.DATABASE_URL ? 'configured' : 'missing' }

  // Deep check runs a live DB query — in production require cron auth so the
  // endpoint can't be used as an unauthenticated DB-ping amplifier (IMP2.0 0.6).
  const deepAllowed = deep && (process.env.NODE_ENV !== 'production' || isCronAuthorized(request))
  if (!deepAllowed || !process.env.DATABASE_URL) {
    return NextResponse.json(base, { headers: { 'Cache-Control': 'no-store' } })
  }

  try {
    await prisma.$queryRaw`SELECT 1`
    return NextResponse.json({ ...base, database: 'reachable' }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json(
      { status: 'degraded', database: 'unreachable' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    )
  }
}

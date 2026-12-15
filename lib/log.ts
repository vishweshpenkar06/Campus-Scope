// Structured logger: one JSON object per line so log drains can parse/filter.
export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export function withRequestId<T extends Record<string, unknown>>(
  fields: T = {} as T,
): T & { requestId: string } {
  return {
    ...fields,
    requestId: typeof fields.requestId === 'string' ? fields.requestId : crypto.randomUUID(),
  }
}

export function log(level: LogLevel, msg: string, fields: Record<string, unknown> = {}): void {
  const line = JSON.stringify({ ts: new Date().toISOString(), level, msg, ...fields })
  if (level === 'error') console.error(line)
  else if (level === 'warn') console.warn(line)
  else console.log(line)
}

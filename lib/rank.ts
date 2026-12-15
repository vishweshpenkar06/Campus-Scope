// Directional percentile <-> rank estimates from published candidate volumes.
// These are NOT official data: official rank lists / tie-breaking differ, so
// treat every conversion as a rough guide only.

export const CET_TOTAL = 290000
export const JEE_TOTAL = 2400000

function totalFor(exam: string): number {
  return exam.toUpperCase().includes('JEE') ? JEE_TOTAL : CET_TOTAL
}

/** Approximate rank for a percentile: rank = (1 - p/100) * total, clamped >= 1. */
export function percentileToRankApprox(percentile: number, exam: string): number {
  const p = Math.min(100, Math.max(0, Number.isFinite(percentile) ? percentile : 0))
  return Math.max(1, Math.round((1 - p / 100) * totalFor(exam)))
}

/** Inverse estimate: percentile = (1 - rank/total) * 100, clamped to [0, 100]. */
export function rankToPercentileApprox(rank: number, exam: string): number {
  const total = totalFor(exam)
  const r = Math.max(1, Number.isFinite(rank) ? rank : total)
  return Math.min(100, Math.max(0, (1 - r / total) * 100))
}

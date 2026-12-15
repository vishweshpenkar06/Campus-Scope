// Canonical admission category taxonomy. Codes mirror lib/data/normalize.ts
// (the ingestion pipeline's CATEGORIES) so UI and data never drift apart.

import type { Category } from './data/normalize'

export const CATEGORIES = [
  { code: 'OPEN', label: 'OPEN (General)' },
  { code: 'OBC', label: 'OBC' },
  { code: 'SC', label: 'SC' },
  { code: 'ST', label: 'ST' },
  { code: 'EWS', label: 'EWS' },
  { code: 'TFWS', label: 'TFWS (Tuition Fee Waiver)' },
  { code: 'VJ/NT', label: 'VJ/NT' },
  { code: 'SEBC', label: 'SEBC' },
  { code: 'PWD', label: 'PWD' },
  { code: 'DEF', label: 'DEF' },
  { code: 'ORPHAN', label: 'Orphan' },
  { code: 'MINORITY', label: 'Minority' },
  { code: 'JKM', label: 'J&K Migrant' },
] as const satisfies readonly { code: Category; label: string }[]

export type CategoryCode = (typeof CATEGORIES)[number]['code']

export const CATEGORY_CODES: readonly CategoryCode[] = CATEGORIES.map(
  (category) => category.code,
)

const CODE_SET: ReadonlySet<string> = new Set(CATEGORY_CODES)

const LABEL_BY_CODE: Readonly<Record<CategoryCode, string>> = Object.fromEntries(
  CATEGORIES.map((category) => [category.code, category.label]),
) as Record<CategoryCode, string>

export function isCategoryCode(value: unknown): value is CategoryCode {
  return typeof value === 'string' && CODE_SET.has(value)
}

export function categoryLabel(code: string | CategoryCode | null | undefined): string {
  if (code == null || code === '') return ''
  return isCategoryCode(code) ? LABEL_BY_CODE[code] : code
}

// Shared student profile, backed by the same localStorage entry the
// onboarding modal writes (components/onboarding-modal.tsx), so a profile
// saved here and one saved during onboarding are the same record.

export type StudentProfile = {
  exam?: 'CET' | 'JEE'
  percentile?: number
  category?: string
  branch?: string
  homeUniversity?: boolean
}

type ProfileListener = (profile: StudentProfile) => void

const STORAGE_KEY = 'campusscope-onboarding'

const listeners = new Set<ProfileListener>()

function notify(profile: StudentProfile): void {
  for (const listener of [...listeners]) {
    try {
      listener({ ...profile })
    } catch {
      // A broken listener must not break saving for the others.
    }
  }
}

// Keep only well-typed profile fields. Onboarding writes nulls for unset
// values (see OnboardingState in lib/types.ts); those become absent here.
function pickProfile(raw: Record<string, unknown>): StudentProfile {
  const profile: StudentProfile = {}
  if (raw.exam === 'CET' || raw.exam === 'JEE') profile.exam = raw.exam
  if (typeof raw.percentile === 'number' && Number.isFinite(raw.percentile)) {
    profile.percentile = raw.percentile
  }
  if (typeof raw.category === 'string') profile.category = raw.category
  if (typeof raw.branch === 'string') profile.branch = raw.branch
  if (typeof raw.homeUniversity === 'boolean') {
    profile.homeUniversity = raw.homeUniversity
  }
  return profile
}

function readRaw(): Record<string, unknown> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed: unknown = JSON.parse(raw)
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {}
  } catch {
    return {}
  }
}

export function loadProfile(): StudentProfile {
  if (typeof window === 'undefined') return {}
  return pickProfile(readRaw())
}

export function saveProfile(partial: StudentProfile): StudentProfile {
  const merged: StudentProfile = { ...loadProfile(), ...pickProfile(partial) }
  if (typeof window === 'undefined') return merged
  try {
    // Spread the existing record first so fields this module doesn't own
    // (e.g. onboarding's `stream`) survive the write.
    const record = { ...readRaw(), ...merged }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record))
  } catch {
    return merged
  }
  notify(merged)
  return merged
}

export function clearProfile(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    return
  }
  notify({})
}

export function subscribeProfile(listener: ProfileListener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

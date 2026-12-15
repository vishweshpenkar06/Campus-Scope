'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { BookmarkPlus, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react'
import { CollegeCard } from './college-card'
import { Reveal, RevealItem } from './motion/reveal'
import type { CollegeListResponse } from '@/lib/types'
import { BRANCHES } from '@/lib/branches'

type Sort = 'rating' | 'feesAsc' | 'feesDesc'

type Filters = {
  q: string
  location: string
  minFee: string
  maxFee: string
  minRating: string
  branch: string
  hostelOnly: boolean
  sort: Sort
  page: number
}

type SavedSearch = Omit<Filters, 'page'>

const emptyFilters: Filters = {
  q: '',
  location: '',
  minFee: '',
  maxFee: '',
  minRating: '',
  branch: '',
  hostelOnly: false,
  sort: 'rating',
  page: 1,
}

const SAVED_SEARCHES_KEY = 'campusscope-saved-searches'

function parseSortParam(value: string | null): Sort {
  if (value === 'feesAsc' || value === 'fesAsc') return 'feesAsc'
  if (value === 'feesDesc') return 'feesDesc'
  return 'rating'
}

function loadSavedSearches(): SavedSearch[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(SAVED_SEARCHES_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function readFilters(): Filters {
  if (typeof window === 'undefined') return emptyFilters
  const params = new URLSearchParams(window.location.search)
  return {
    q: params.get('q') ?? '',
    location: params.get('location') ?? '',
    minFee: params.get('minFee') ? String(Number(params.get('minFee')) / 100000) : '',
    maxFee: params.get('maxFee') ? String(Number(params.get('maxFee')) / 100000) : '',
    minRating: params.get('minRating') ?? '',
    branch: params.get('branch') ?? '',
    hostelOnly: params.get('hostelOnly') === 'true' || params.get('hostelOnly') === '1',
    sort: parseSortParam(params.get('sort')),
    page: Math.max(1, Number(params.get('page') ?? 1) || 1),
  }
}

export function CollegeExplorer() {
  const [filters, setFilters] = useState<Filters>(readFilters)
  const [data, setData] = useState<CollegeListResponse | null>(null)
  const [locations, setLocations] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([])

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- localStorage is only readable after mount */
    setSavedSearches(loadSavedSearches())
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [])

  useEffect(() => {
    fetch('/api/locations')
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((body) => setLocations(body.data))
      .catch(() => setLocations([]))
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    setError(false)
    const params = new URLSearchParams({ page: String(filters.page), pageSize: '12' })
    if (filters.q) params.set('q', filters.q)
    if (filters.location) params.set('location', filters.location)
    if (filters.minFee) params.set('minFee', String(Number(filters.minFee) * 100000))
    if (filters.maxFee) params.set('maxFee', String(Number(filters.maxFee) * 100000))
    if (filters.minRating) params.set('minRating', filters.minRating)
    if (filters.branch) params.set('branch', filters.branch)
    if (filters.hostelOnly) params.set('hostelOnly', 'true')
    if (filters.sort === 'feesAsc' || filters.sort === 'feesDesc') params.set('sort', filters.sort)
    window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`)
    try {
      const response = await fetch(`/api/colleges?${params}`)
      if (!response.ok) throw new Error()
      setData(await response.json())
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    // Debounce keystrokes; selects also settle before the request fires.
    const timer = setTimeout(load, 250)
    return () => clearTimeout(timer)
  }, [load])

  const activeCount = useMemo(
    () =>
      [
        filters.q,
        filters.location,
        filters.minFee,
        filters.maxFee,
        filters.minRating,
        filters.branch,
        filters.hostelOnly ? 'hostel' : '',
        filters.sort !== 'rating' ? filters.sort : '',
      ].filter(Boolean).length,
    [filters]
  )

  const update = (patch: Partial<Filters>) =>
    setFilters((current) => ({
      ...current,
      ...patch,
      ...(patch.page === undefined ? { page: 1 } : {}),
    }))

  const reset = () => setFilters(emptyFilters)

  const saveSearch = () => {
    const { page: _page, ...search } = filters
    const next = [...savedSearches, search].filter(
      (item, index, arr) => arr.findIndex((other) => JSON.stringify(other) === JSON.stringify(item)) === index
    )
    setSavedSearches(next)
    try {
      window.localStorage.setItem(SAVED_SEARCHES_KEY, JSON.stringify(next))
    } catch {
      // storage unavailable (private mode) — keep the in-memory list
    }
  }

  const removeSavedSearch = (index: number) => {
    const next = savedSearches.filter((_, i) => i !== index)
    setSavedSearches(next)
    try {
      window.localStorage.setItem(SAVED_SEARCHES_KEY, JSON.stringify(next))
    } catch {
      // ignore
    }
  }

  const savedLabel = (search: SavedSearch) =>
    [search.q, search.location, search.branch, search.maxFee ? `up to ₹${search.maxFee}L` : '', search.hostelOnly ? 'Hostel' : '']
      .filter(Boolean)
      .join(' · ') || 'Saved search'

  return (
    <section>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          load()
        }}
        className="rounded-xl border border-border bg-card p-4 shadow-sm"
      >
        <div className="flex items-center gap-2 text-sm font-semibold">
          <SlidersHorizontal className="size-4 text-primary" /> Refine your shortlist{' '}
          {activeCount > 0 && (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
              {activeCount} active
            </span>
          )}
        </div>
        <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_180px_130px_110px_110px_130px_auto]">
          <label className="relative">
            <span className="sr-only">Search colleges</span>
            <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" />
            <input
              value={filters.q}
              onChange={(event) => update({ q: event.target.value })}
              placeholder="Search by name or city"
              className="h-11 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
          <label>
            <span className="sr-only">Filter by location</span>
            <select
              value={filters.location}
              onChange={(event) => update({ location: event.target.value })}
              className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">All locations</option>
              {locations.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Filter by branch</span>
            <select
              value={filters.branch}
              onChange={(event) => update({ branch: event.target.value })}
              className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">All branches</option>
              {BRANCHES.map((branch) => (
                <option key={branch}>{branch}</option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Minimum fee in lakhs</span>
            <input
              value={filters.minFee}
              onChange={(event) => update({ minFee: event.target.value })}
              type="number"
              min="0"
              placeholder="Min ₹L"
              className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
          <label>
            <span className="sr-only">Maximum fee in lakhs</span>
            <input
              value={filters.maxFee}
              onChange={(event) => update({ maxFee: event.target.value })}
              type="number"
              min="0"
              placeholder="Max ₹L"
              className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
          <label>
            <span className="sr-only">Minimum rating</span>
            <select
              value={filters.minRating}
              onChange={(event) => update({ minRating: event.target.value })}
              className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">Any rating</option>
              <option value="4.5">4.5+ rated</option>
              <option value="4">4.0+ rated</option>
              <option value="3.5">3.5+ rated</option>
            </select>
          </label>
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-border px-3 text-sm font-semibold hover:border-primary hover:text-primary"
          >
            <RotateCcw className="size-4" /> Reset
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <label className="inline-flex h-11 items-center gap-2 rounded-lg border border-input bg-background px-3 text-sm font-semibold">
            <input
              type="checkbox"
              checked={filters.hostelOnly}
              onChange={(event) => update({ hostelOnly: event.target.checked })}
              className="size-4 accent-primary"
            />
            Hostel only
          </label>
          <label>
            <span className="sr-only">Sort colleges</span>
            <select
              value={filters.sort}
              onChange={(event) => update({ sort: parseSortParam(event.target.value) })}
              className="h-11 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="rating">Sort: Top rated</option>
              <option value="feesAsc">Sort: Fees — low to high</option>
              <option value="feesDesc">Sort: Fees — high to low</option>
            </select>
          </label>
          <button
            type="button"
            onClick={saveSearch}
            className="inline-flex h-11 items-center gap-2 rounded-lg border border-border px-3 text-sm font-semibold hover:border-primary hover:text-primary"
          >
            <BookmarkPlus className="size-4" /> Save search
          </button>
        </div>
        {savedSearches.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-muted-foreground">Saved searches:</span>
            {savedSearches.map((search, index) => (
              <span
                key={`${savedLabel(search)}-${index}`}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2 py-1 text-xs font-medium"
              >
                <button
                  type="button"
                  onClick={() => setFilters({ ...search, page: 1 })}
                  className="hover:text-primary"
                >
                  {savedLabel(search)}
                </button>
                <button
                  type="button"
                  onClick={() => removeSavedSearch(index)}
                  aria-label={`Remove saved search ${savedLabel(search)}`}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </form>

      <div className="mt-8 flex items-end justify-between">
        <div>
          <p className="eyebrow">Explore the shortlist</p>
          <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight">Find your next campus</h2>
        </div>
        {data && (
          <div className="text-right">
            <p className="text-sm text-muted-foreground">{data.meta.total} colleges</p>
            {(data as CollegeListResponse & { source?: string }).source === 'preview-demo' && (
              <p className="mt-1 text-xs text-warning">Preview dataset</p>
            )}
          </div>
        )}
      </div>

      {error ? (
        <div className="mt-8 rounded-xl border border-destructive/20 bg-destructive/5 p-10 text-center">
          <p className="font-semibold">We couldn&apos;t load colleges.</p>
          <button
            type="button"
            onClick={load}
            className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            Try again
          </button>
        </div>
      ) : loading ? (
        <div aria-busy="true" aria-label="Loading colleges" className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-64 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : data?.data.length ? (
        <>
          <Reveal>
            <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {data.data.map((college) => (
                <RevealItem key={college.id}>
                  <CollegeCard college={college} />
                </RevealItem>
              ))}
            </div>
          </Reveal>
          <div className="mt-8 flex items-center justify-center gap-3">
            <button
              disabled={filters.page <= 1}
              onClick={() => setFilters((current) => ({ ...current, page: current.page - 1 }))}
              className="rounded-lg border border-border px-4 py-2 text-sm disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-sm text-muted-foreground">
              Page {data.meta.page} of {Math.max(1, data.meta.totalPages)}
            </span>
            <button
              disabled={filters.page >= data.meta.totalPages}
              onClick={() => setFilters((current) => ({ ...current, page: current.page + 1 }))}
              className="rounded-lg border border-border px-4 py-2 text-sm disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </>
      ) : (
        <div className="mt-8 rounded-xl border border-dashed border-border p-14 text-center">
          <h2 className="font-semibold">No colleges match those filters</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Try widening your fee range or clearing a filter.
          </p>
        </div>
      )}
    </section>
  )
}

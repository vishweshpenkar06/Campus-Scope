# CampusScope improvement log

One entry per phase. Every phase ends with `pnpm verify` and `pnpm build` green.

## Phase 0 — Baseline

- Added `docs/BASELINE.md`.
- Verified `pnpm install`, `pnpm verify` (4 selfcheck suites + Vitest), and `pnpm build` (34 routes).
- Recorded trust gaps: simulated cron drift, no provenance, no staging, no citations, no CI/E2E.

## Phase 1 — Provenance

- Added `DataSource` and `StagingRecord`; provenance fields on `College`, `Cutoff`,
  `CapRoundTrend`, `SeatMatrix`, and `Placement`.
- Added `lib/data/provenance.ts` (`isVerified`, `freshnessDays`, `isStale`,
  `assertPublishable`, `citationFor`, `canApprove`) with tests.
- Added `SourceBadge` and `FreshnessWarning` to the profile cutoff tab and predictor results.
- Predictor responses now include per-row provenance and de-duplicated citations.
- Added `scripts/backfill-provenance.ts` and `pnpm backfill:provenance`.
- Seed rows are explicitly `legacy`, `confidence: 0.5`, `verifiedAt: null`.

Acceptance note: a full initial SQL migration was generated at
`prisma/migrations/20261101000000_init/migration.sql` for a fresh database; existing databases
created with `db push` use `pnpm backfill:provenance`. A live DB was not available in the build
environment, so the migration and backfill were not executed against Postgres here.

## Phase 2 — Ingestion

- Added `scripts/ingest/{fetch,extract,ocr,run,sources,report}.ts`; pure normalization/matching/staging
  live in `lib/data/{normalize,match,staging}.ts` so they are testable without a DB.
- PDF text extraction uses `unpdf`; scanned PDFs use an optional `tesseract.js` +
  `@napi-rs/canvas` adapter that fails with install instructions when absent.
- Normalization covers categories, branch synonyms, rounds, exams, percentiles, and college-name
  noise; matching uses token Jaccard + edit distance (threshold 0.72).
- Staging is idempotent via `UNIQUE(sourceId, externalId)`. Every staged row records match score and
  a reason when unmatched.
- Admin review UI at `/admin/ingest` with approve/reject and an incoming-vs-existing diff.
- Admin API at `PATCH /api/admin/staging/[id]`; cron staging at `GET /api/cron/ingest`.
- Fixture result: **100 parsed, 100 valid, 95 matched (95.0%), 5 unmatched**, zero published.
- Approve/reject behavior is unit-tested with a fake Prisma transaction: approval writes a verified
  row with the registry URL; rejection only touches the staging row.

Acceptance note: no official DTE PDF was available offline. The committed 100-row fixture is
synthetic and labelled `fixture`; it must never be published. Approving a row writes provenance and
creating a row is idempotent, but the approve path was not exercised against a live database here.

## Phase 3 — Remove simulated sync

- Deleted `Math.random()` drift, random spot notices, and synthetic notification generation from
  `lib/cron-sync.ts`.
- Sync now selects an active `DataSource`, respects a 6-hour cooldown, fetches official bytes, and
  stages rows. No source → `{ staged: 0 }`.
- Added a Vitest guard that fails if `Math.random` appears in `lib/cron-sync.ts` or `lib/data/**`.

## Phase 4 — Probability + backtest

- `PROBABILITY_MODEL_VERSION = "logistic-1.1.0"`, exported `clearChance`, configurable spread/quota
  penalty, and `modelMetadata` / `probabilityAssumptions`.
- `/api/predict/probability` now returns `modelVersion`, `sampleSize`, per-row `citation`, and
  `verified`.
- Added 12 probability tests (boundary, monotonicity, missing spot, OTH penalty, ranges, metadata).
- Added `scripts/backtest.ts`; report at `docs/BACKTEST.md` + JSON.

Backtest proxy fixture: 272 rows, 1,761 observations, Brier **0.0694**, log loss **0.2657**.
This is a **synthetic proxy**, not official allotment data. Rerun `pnpm backtest --db` for the real
report.

## Phase 5 — Ask engine

- Added `lib/ai/{query,prompts,rules-parser}.ts` and `/api/ask`.
- Provider chain: CampusLM → Gemini → deterministic rules. LLMs only extract slots; deterministic
  code computes cutoffs/chances.
- Response includes `understood`, `answer`, `results`, `citations`, `assumptions`, `disclaimer`.
  Every result carries a citation; no catalog → cited degraded answer, no invented numbers.
- Added `AskBox`, editable `UnderstoodChips`, and `CitationCard` to `/` and `/predictor`.
- 100-query eval at `eval/ask/queries.jsonl`; results in `docs/ASK_EVAL.md`.
  Slot accuracy **1.0**, citation validity **1.0**, hallucinated cutoffs **0**.
- Caveat: the eval fixture was authored alongside the rules parser, so it over-represents the
  parser's supported phrasings. Expand it with real student paraphrases during the pilot.

## Phase 6 — Growth loop

- Added `CounsellorProfile`, `Lead`, and `Feedback` models.
- `/counsellors` directory + `/counsellors/[id]` profile and lead form.
- `/api/leads` rate-limits, stores the lead, and sends Resend email (console fallback, no PII logged).
- `/admin/leads` pipeline with status changes.
- `GET /api/share-card/[collegeId]` renders a 1080×1350 PNG via `next/og`; `ChanceCard` adds
  download + WhatsApp share to the profile cutoff tab.
- Seeded three demo counsellors.

Acceptance note: lead email and PNG were not verified against live Resend/DB; the console fallback
and image route compile and run. Admin status changes require `ADMIN_EMAILS` + auth.

## Phase 7 — Production quality

- Added `.github/workflows/ci.yml` with verify/build and a Postgres-backed Playwright job.
- Added `playwright.config.ts` and three specs: search/profile/predictor, ask/citations, option form.
- Added `app/sitemap.ts`, `app/robots.ts`, and `/colleges/[slug]` programmatic pages with JSON-LD.
- Added composite indexes on `Cutoff(collegeId, branch, exam, year, category)` and
  `CapRoundTrend(collegeId, branch, year)`.
- Added `docs/PERFORMANCE.md` with the query plan and EXPLAIN commands.
- Added optional Sentry server instrumentation (`instrumentation.ts`); enabled only when
  `SENTRY_DSN` is set. PII is disabled.

Acceptance note: Playwright was not run locally because no Postgres/`.env` was available. CI is set
up to create a Postgres service, push the schema, seed, and run the specs. Lighthouse was not run;
see `docs/PERFORMANCE.md`.

## Phase 8 — Pilot

- Added `FeedbackButton` in the app shell and `POST /api/feedback`.
- Added aggregate telemetry for `ask`, `lead`, `feedback`, and `share-card`.
- Added `docs/PILOT.md` with the target metrics, instrumentation, and a results template.

Acceptance note: 50 students / 20 shortlists / 100 asks / 5 leads require a deployed pilot and real
users; the instrumentation is in place but the numbers cannot be produced in this environment.

## Polish pass

- Fixed the preview-directory bug: `/api/colleges` returned `{}` because the demo fallback wrapped an
  existing `Response` in `Response.json`. Explore now renders demo cards instead of skeletons.
- Preview/no-DB mode is quiet: college list/detail/locations skip Prisma, mentors slots return an
  empty feed, Auth.js returns `null` session / `{}` providers, and admin auth fails closed. A crawl of
  every page returns no 500s and no auth console errors.
- Mobile navigation added (hamburger + full link list + Compare); desktop nav moved to `xl` so it
  never crowds a tablet. Home CTA now targets `#explore` when no recommendations exist.
- Accessibility: skip link, single `h1` per page, `aria-expanded`/`aria-controls` on the menu,
  `aria-live` Ask results, labelled feedback dialog with Escape close, reduced-motion CSS and
  reduced-motion-aware scrolling.
- Feedback launcher becomes icon-only on mobile; footer added with trust language and official CET
  Cell link.
- Centralized canonical `BRANCHES`, removing duplicate options in the explorer/onboarding.
- Fixed placement units: `Placement.avgPackage` is lakhs, demo data now matches seed, ROI callers
  convert to INR, and the SEO page no longer prints `₹3600000L/yr`.
- Explore search debounced 250 ms; dead `h1` in the explorer changed to `h2`.
- Migrated `middleware.ts` to Next 16 `proxy.ts`; global API limit raised to 120/min, auth exempt,
  and 429s return JSON with `Retry-After`.
- Replaced the removed `next lint` command with ESLint 9 flat config; `pnpm lint` now passes with
  0 errors and 0 warnings. Dynamic Google Places photos use `next/image`.
- Removed a redundant `Cache-Control` header for `/_next/static` that triggered a Next.js build
  warning; Next already ships immutable caching for hashed assets.

## Official data milestone

Replaced the seeded demo cutoffs with a real DTE Maharashtra pipeline:

- Downloaded 14 official CAP cutoff PDFs (2023–2026, rounds 1–4 where published).
- Built a flexible parser for 2023/2024/2025/2026 PDF layouts, including `I-Non PWD`, `I-Non Defence`,
  minority `MH` rows, gender (`G`/`L`), level (`H`/`O`/`S`), wrapped headers, and special categories.
- Imported **353,853 cutoff rows**, **402 DTE institutes**, **28 source documents**, and **61,123
  derived trend rows** with source URL, page, document hash, and verification timestamp.
- Added `SourceDocument`, `instituteCode`, `branchCode`, `categoryCode`, `rank`, `stage`, `level`,
  and `seatType`; removed fuzzy college matching in favor of official institute codes.
- Added `pnpm ingest:dte`, `--dry-run`, `--source`, `--skip-download`, and `docs/OFFICIAL-DATA.md`.
- Data QA: 0 rows missing source/out of range; duplicates down to 134 after level/section fixes.
- Added a 2026 seat-matrix parser: 2,262 branch rows with OPEN/OBC/SC/ST/TFWS and All-India seats.
- Added a lazy-loaded Three.js data constellation to the home page; it pauses offscreen, disposes WebGL
  resources, and renders a static frame for reduced-motion users.
- Added `/methodology` trust center, `/about`, `/privacy`, `/terms`, and a visible "Official DTE data"
  banner. Fees/placements/reviews are hidden or marked unverified until sourced.
- Predictor now returns a balanced Safe/Target/Reach mix; Ask does the same and no longer claims a
  reach is the "strongest" option.
- Added a public correction workflow: "Report an error" on the cutoff table, `/api/corrections`,
  and `/admin/corrections` with a review status queue.
- Added Upstash-backed rate limiting with an in-memory fallback and tests.
- Added live coverage stats (rows, institutes, years, PDFs) to the homepage and `/methodology`; the
  home page now presents 353,853 rows across 4 years and 28 source PDFs.
- Added `/about`, `/privacy`, and `/terms` beta pages, plus a trust banner on official profiles.
- Official profiles hide unverified fees/placements/reviews instead of showing ₹0 / 0.0.
- Search now matches DTE institute codes; branch filters use official cutoff branches.
- Rebuilt the backtest against the official dataset; added a year-over-year cutoff carry-forward
  metric (MAE/RMSE/bias/coverage) alongside Brier/log-loss calibration.

## QA and CI hardening

- Added axe-core E2E scans for six key pages; fixed low-contrast text and accessible-name mismatches.
- Server-rendered college profile data and localized Wikimedia thumbnails; Lighthouse college profile
  reached 91 performance / 98 accessibility / 100 best practices / 100 SEO (CLS 0).
- Added live college photos with attribution and clearly labelled illustrative fallbacks.
- Fixed CI: made `eslint` a direct dependency, moved unused `shadcn` CLI to devDependencies, bumped
  Next.js to 16.4.6 and Zod to 4.6.7 to clear critical advisories, and moved Actions to Node 22.
- Review fixes: dynamic college id in a11y tests, stable remount on route change, deduplicated Google
  Places fetching, and an SSRF host guard in the photo localizer.

## Final production readiness

- Added optional client-side Sentry instrumentation via `NEXT_PUBLIC_SENTRY_DSN`.
- Alert digest now sends real email through Resend when configured, with a queue-safe fallback and tests.
- Added `pnpm preflight` to report environment and database readiness; CI runs it after seed.

## Data operations

- Added `/admin/data` with live source-document registry, coverage by year/category, freshness, duplicate groups, correction backlog, and photo coverage.
- Linked all admin tools from the analytics dashboard.

## Localization

- Added English/Marathi core UI toggle for navigation, hero, predictor, and Ask labels.
- Language choice persists in localStorage and updates the document language attribute.
- Added `e2e/i18n.spec.ts`.

## AI model card and eval

- Added a versioned public model card with the logistic formula, assumptions, and limitations.
- Expanded the committed Ask eval to 120 queries, including a JEE slice; slot accuracy remains 100%.
- Added `e2e/model.spec.ts`.

## PWA foundation

- Replaced the corrupted static manifest with a Next.js manifest route and added metadata links.
- Added a versioned service worker that caches the app shell and static assets, keeps API/admin responses uncached, and serves cached pages offline.
- Added an offline status badge and `e2e/pwa.spec.ts`.

## SEO and content

- Added five educational guides: CAP rounds, option forms, home-university quota, cutoffs, and categories/documents.
- Added FAQPage + Article JSON-LD, metadata/canonical URLs, guide index, sitemap entries, and internal links from predictor/footer.
- Added `e2e/seo.spec.ts` for structured data and sitemap coverage.

## Growth loop

- Added an anonymous local shortlist: students can save colleges without an account and sign in later to sync.
- Added free alert opt-ins for deadlines, cutoffs, and spot rounds via email or WhatsApp, with explicit consent and unsubscribe.
- Added a daily authenticated alert-digest cron and aggregate analytics for opt-ins/referrals.
- Added referral codes in share-card WhatsApp links and `e2e/growth.spec.ts`.
- Added `/admin/feedback` inbox and alert/referral panels in admin analytics.

## Deployment readiness

Verified against a real local PostgreSQL 16 instance (podman), not just fixtures:

- `prisma migrate deploy` applied the initial migration to a fresh DB; `prisma migrate status` reports
  up to date and `migrate diff` against the schema is empty.
- `pnpm seed` created 34 colleges, 2,700 cutoff rows, 1,010 trends, seat matrices, placements,
  mentors/forum, and 3 counsellors. Legacy provenance is `legacy` / `0.5` / unverified.
- Ingestion staged 100 fixture rows; a matched row was approved through `applyStagingRecord` and
  wrote a verified cutoff with provenance; a rejected row only changed its staging status.
- `/api/predict`, `/api/predict/probability`, `/api/ask`, `/api/leads`, `/api/feedback`, `/api/health`,
  and the share-card PNG were exercised against the seeded DB.
- `pnpm backtest --db` completed against 1,010 trend rows (fixture report kept in docs).
- Production `next build` + `next start` passed all 4 Playwright specs against the seeded DB.

Hardening added:

- CSP widened for Google images/maps/Sentry, HSTS, `object-src 'none'`, base/form restrictions;
  `unsafe-eval` is development-only.
- Auth.js `trustHost`; `/api/health?deep=1` checks DB reachability.
- Removed the blanket public `Cache-Control` on all APIs. Authenticated/admin/auth/ask/predict routes
  are `private, no-store`; public read routes opt in to 60s s-maxage explicitly.
- Rate limits on predict/share-card; ingestion refuses private hosts/SSRF targets and the cron route
  no longer accepts a caller-supplied URL.
- `postinstall: prisma generate`, seed refuses production unless explicitly overridden.
- CI now runs lint, verify, fixture ingestion, ask eval, backtest, build, `migrate deploy`, seed, and
  Playwright against a production build.
- Added OG image, predictor/explore metadata, and `docs/DEPLOY-CHECKLIST.md`.

## IMP 2.0 — Phase 0: Truth & Safety

Roadmap: `IMP2.0.md`. Decisions: compressed-MVP-first sequencing; community code
delete-or-gate (child safety); core stays free, monetization sequenced counselors →
institutes → parent WhatsApp → reviews.

- Fixed two dead rate limiters: `app/api/alerts/route.ts` and
  `app/api/analytics/event/route.ts` called async `allow()` without `await`, so the
  429 branches never fired. `clientIp` now prefers `x-real-ip`, else the *last*
  `x-forwarded-for` hop (first hop is client-spoofable); test updated.
- Verified-only serving (production): new `publishedWhere()` in
  `lib/data/provenance.ts` gates cutoff/trend reads in predict, probability, Ask
  (predict + compare intents), simulator, and college detail (also bounded with
  `take`). Dev/test still serve the labelled demo seed; responses disclose
  unverified counts. Official rows are verified either way.
- Fees sentinel: `fees === 0` ("not recorded" for official institutes) is now
  excluded from budget-filtered predict/Ask answers and from `answerFees` ordering,
  instead of passing every budget / headlining as cheapest tuition.
- Placement trust surface: Placements tab now shows a `SourceBadge` with the
  row's provenance (type extended in `lib/types.ts`); SEO description no longer
  claims "verified fees and placement data."
- Atomic ingest: `ingestOfficialRows` delete+insert now runs in one
  `$transaction` (180s timeout); `rebuildTrends` swap is transactional too — a
  mid-run failure can no longer leave a document or trend table half-replaced.
- Admin staging edits re-validated at publish (`assertValidStagedPayload`):
  percentile/round cutoffs 0–100, year 2000–2100, capRound 1–4, exam enum,
  non-empty category/branch, positive collegeId.
- Cron auth unified in `lib/cron-auth.ts` (constant-time `timingSafeEqual`,
  fail-closed) across sync-cutoffs/alerts/ingest; `/api/health?deep=1` requires
  cron auth in production.
- Ingest fetch bounded: 50MB streamed size cap (content-length pre-check +
  reader abort) so a hostile/misconfigured source can't exhaust memory.

- Motion polish: shared `Reveal`/`WordReveal`/`AnimatedNumber` system
  (`components/motion/`) — hero word-mask stagger, scroll reveals on home
  sections, count-up stats, predictor result stagger, header scroll-progress
  bar, nav underlines, card lift/zoom. All gated by `prefers-reduced-motion`
  (`MotionConfig reducedMotion="user"` + existing global CSS kill-switch).

- Retheme + living background: paper white kept; ink/primary moved navy/blue →
  pine/emerald → **espresso/terracotta** (green rejected as too cold). Ambient
  layer (`components/motion/ambient-background.tsx`): drifting gradient blobs,
  birds crossing the sky, wandering butterflies, fireflies in the dark dataset
  section. Hero now sits on a COEP Pune campus photo (Wikimedia, verified local
  file) under a theme-aware wash; Predictor section on a VIT Pune photo under a
  terracotta wash; auto-scrolling campus photo marquee band added
  (`components/photo-marquee.tsx`, pauses on hover, off under reduced-motion).

## IMP 3.0 — Waves 0–2 (design system, elevation, coherence)

Roadmap: `IMP3.0.md` (approved). Decisions: refine terracotta/espresso; community
revive-gated-or-delete at its gate; monetization after pilot.

- **Semantic status tokens** (`--success/--warning/--reach`, light+dark) mapped in
  `@theme`; ~180 raw emerald/green/amber/red pastel classes across 37 files swept to
  tokens (dark-mode coherent). Global `:focus-visible` ring backstop for all controls;
  `themeColor` → paper/espresso.
- **`PageHeader`** (eyebrow + serif H1 + lede, scroll-revealed): documents, simulator,
  compare, shortlist, spot-rounds, option-form unified on Generation-A headers.
- **Explorer fixes**: double-padding removed (hosts own the container), form radius
  `2xl→xl`, serif internal heading, card grid stagger via shared Reveal.
- **PDP**: serif H1 + eyebrow, `lg:px-8` gutter, real tab semantics
  (`tablist/tab/tabpanel`, arrow-key/Home/End navigation).
- **Predictor**: full category taxonomy via new `lib/categories.ts` (13 codes, was 5 —
  EWS/SEBC/VJ-NT/PWD/DEF users no longer silently scored as OPEN), per-row chance %
  (`clearChance`), shared profile prefill+persist via new `lib/profile.ts`
  (percentile typed once across tools).
- **A11y (agent-assisted)**: documents checkbox `peer-focus-visible` ring + `has-[:focus-visible]`
  fallback; onboarding + scholarship dialogs get `role/aria-modal`, initial focus,
  Escape-close, focus restore.
- **Motion parity**: `AnimatedNumber` sr-only final value; StatsStrip skeleton (no CLS).

Verification: `pnpm verify` green, `pnpm build` green, browser-checked light+dark.

## IMP 3.0 — Waves 3, 5–9 (data, notifications, SEO, ops, privacy)

- **Schema v2 (partial)**: `confidence` defaults 1.0→0.5 on College/Placement/Cutoff/
  Trend/SeatMatrix; `Cutoff.hiddenAt/hiddenReason` + `@@unique` over the full identity
  key with a dedupe migration (`20261215000000_imp3_schema_v2`); `publishedWhere()`
  excludes hidden rows; `rebuildTrends` includes MINORITY and skips hidden rows.
- **Probability honesty**: spot chance is now `null` when spot data is missing or
  non-monotonic (was fabricated as `round3 × 1.05`); probability API returns
  `spot: null`; tests updated to the new contract.
- **Alerts honesty**: signed HMAC unsubscribe tokens (`lib/alert-token.ts`) — unsubscribe
  requires possession proof via POST token or the emailed GET link; invalid links 403.
  Cron digest honors each subscription's `types`, caps fan-out at 500, and reports
  WhatsApp as `whatsappPending` instead of fake "queued"; UI copy admits WhatsApp
  sending is not live yet and gains a working unsubscribe button.
- **Counsellor gating**: directory and profiles list verified counsellors only;
  leads to unverified counsellors are rejected 403.
- **Community gate**: forum/mentor/peer-connect write routes return 403 until
  verified-senior onboarding and moderation ship (reads unaffected).
- **SEO**: sitemap pruned from ~20.5k spam URLs to canonical pages only
  (empty-state `/compare`/`/shortlist` dropped), real `lastModified` from each
  college's newest verified source date; metadata layouts added for the 7 client
  tool pages; JSON-LD `<` escape fixed on the colleges page.
- **Perf**: PDP page query bounded + verified-only (mirrors API), per-card Google
  Places fetches deleted (12/page → 0), CommuteChecker/CampusMap lazy-loaded,
  image formats avif/webp + cache TTL.
- **i18n**: Noto Sans Devanagari fallback font wired into the sans stack
  (DM Sans has no Devanagari subset).
- **Ops**: real Dependabot config (previous file was a workflow — never opened PRs),
  `.nvmrc` → 22 (matches CI), `cron/ingest` + `cron/retention` scheduled,
  deploy-checklist 402→403 drift fixed, `docs/SECURITY.md` expanded to a real policy.
- **Privacy/DPDP core**: `GET /api/user/export` + `DELETE /api/user/delete`
  (signed-in, no-store), weekly retention cron (resolved leads 90d, feedback 1y),
  privacy page rewritten from the actual data map (purposes, processors, retention,
  children, grievance contact) without overclaiming compliance.

Verification: `pnpm verify` green, `pnpm build` green, browser-checked.

## Final verification

- `pnpm verify`: 63 tests + 4 selfcheck suites, green.
- `pnpm e2e`: 4/4 against a production build with a seeded PostgreSQL.
- `pnpm lint`: 0 errors, 0 warnings.
- `pnpm build`: green, including the new admin, ask, leads, feedback, share-card, counsellor,
  programmatic-college, sitemap, and robots routes.
- `pnpm ingest --dry-run`: 100 parsed / 95 matched.
- `pnpm backtest`: green; proxy report committed.
- `pnpm eval:ask`: targets met; reports committed.

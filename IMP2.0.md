# CampusScope IMP 2.0 — Massive Improvement Roadmap

**Thesis:** CampusScope's data-trust core is genuinely strong — 353,853 sourced cutoffs, cited Ask,
versioned model, correction pipeline. IMP 2.0 is **not** "more features." It is coherence +
enforcement: make every trust claim literally true in code, collapse duplicate surfaces into one
canonical flow, then grow. Research consensus (admissions-AI guidance, Next.js production
checklist, DPDP edtech rules): *cited answers, humans decide, no training on applicant data,
full audit log, source-linked numbers, disclose AI use, protect minors first.*

## Invariants (every phase)

1. No number without a source. Legacy/unverified rows never rank into Safe/Target/Reach.
2. LLM extracts slots only; deterministic code computes. Every answer shows citations + assumptions + provider/model.
3. `confidence` default drops from `1.0` → `0.5`. Bare inserts must never look trusted.
4. Every phase ends: `pnpm verify` green, `pnpm build` green, e2e green, `docs/CHANGELOG-IMPROVE.md` updated, no invented data.
5. Core cutoffs/predictor stay free forever. That *is* the brand.

Decisions taken (2026-12-14, "go with recommendations"): compressed MVP first (Phases 0,
1-core, 4.1–4.4, 9-core), then iterate; community code deleted-or-gated until verified mentors
exist (child safety first); monetization sequenced counselors → institutes → parent WhatsApp →
reviews, core free; free keys in `docs/FREE-KEYS.md` to unblock pilot; i18n routing in Phase 7.

---

## Phase 0 — Truth & Safety Sprint (P0 bugs)

Fix contradictions between site claims and code behavior.

| # | Fix | Files |
|---|---|---|
| 0.1 | Missing `await` kills two rate limiters (alerts + analytics 429 branches dead) | `app/api/alerts/route.ts`, `app/api/analytics/event/route.ts` + regression tests |
| 0.2 | Verified-only serving: `VERIFIED_CUTOFF_WHERE` applied to predict/probability/ask/simulator/compare/college detail | `lib/data/provenance.ts`, `app/api/**`, `app/model/page.tsx` |
| 0.3 | `fees: 0`/`rating: 0` sentinels → nullable + `feesVerifiedAt`; exclude null-fee from budget filters; drop meaningless rating sort | `prisma/schema.prisma`, `lib/data/official-ingest.ts`, `app/api/**`, `lib/predict-core.ts` |
| 0.4 | Source badges on every money/placement surface; fix SEO metadata overclaim | `components/college-detail.tsx`, `app/colleges/[slug]/page.tsx`, `lib/scholarships.ts` |
| 0.5 | Atomic re-ingest + trend rebuild (`$transaction`); re-validate admin staging edits via `normalizeCutoff` | `lib/data/official-ingest.ts`, `lib/data/staging.ts`, `app/api/admin/staging/[id]/route.ts` |
| 0.6 | Constant-time cron auth; trustworthy `clientIp`; gate `?deep=1` health; fail-closed limiter for writes | `lib/cron-auth.ts` (new), `lib/rate-limit.ts`, `app/api/health/route.ts` |
| 0.7 | Bound + time-out external fetches (Places/distance/photo): timeouts, max-bytes, limits, cache headers, SSRF redirect re-validation | `lib/google-places.ts`, `app/api/google-places/*`, `app/api/distance/route.ts`, `scripts/ingest/fetch.ts` |
| 0.8 | Alerts honesty: double-opt-in tokens, unsubscribe UI, stop counting WhatsApp as queued, honor types/channel | `prisma/schema.prisma`, `app/api/alerts/route.ts`, `app/api/cron/alerts/route.ts` |
| 0.9 | Counsellor directory verified-only; leads only to verified; senior badge from real verification | `app/counsellors/page.tsx`, `app/api/leads/route.ts`, `app/api/forum/route.ts` |
| 0.10 | Honeypot on anonymous writes; per-route limits on forum/mentors/peer/Places | `app/api/forum/**`, `app/api/mentors/**`, `app/api/peer-connect/route.ts` |

**Gate:** predictors/Ask provably verified-only; zero dead limiters; model copy == code.

## Phase 1 — Schema v2: Provenance, Audit, Lifecycle

- `Cutoff @@unique(...)` + `hiddenAt/hiddenReason` (kills 252 dup groups at DB).
- `SeatMatrix` gains `year + exam`; backfill 2023–2025.
- `CapRoundTrend` unique key gains `level, stage, seatType, categoryCode`.
- `SourceDocument`: `exam`, `parserVersion`, `status`, `warnings Json`.
- Per-field provenance for fees/hostel/accreditation/NIRF; provenance blocks on
  `Course/Review/CampusInsight/AdmissionDeadline/SpotRoundNotice`.
- `CorrectionRequest` structured (`expectedValue`, `evidenceUrl`, `reviewedBy/At`,
  `resolutionNote`); PATCH gains `hide_row|apply_fix`.
- `AuditLog`; `StagingRecord.reviewedBy` + immutable approval snapshot.
- Moderation: `ForumPost/Comment.status`, `Report`, `Review.userId`; `User.role/bannedAt/deletedAt`;
  `CounsellorProfile.verifiedAt/By/Method/expiresAt`.
- PII lifecycle: `consentAt` on Lead/Alert/Feedback.

**Gate:** migrations reversible; `dataQualityReport` clean (0 dup groups).

## Phase 2 — Ingest QA Pipeline: One Pipeline, Gated

Today staging says "human approval required" while official ingest auto-stamps parser output
`confidence 0.98`, and `rebuildTrends` invents round-1 from round-2/3 and takes `MAX(percentile)`
across HU/State/PWD sub-rows.

- Reconcile pipelines: staging flow **or** parser-verified with persisted warnings, publish block
  on thresholds, 0.5% sampled human QA before trend rebuild.
- Fix `rebuildTrends`: group by level/stage/seatType; never backfill earlier rounds; transactional.
- QA gates per source (row-count delta, percentile shift → `quarantined`).
- Serverless extraction via `unpdf`; unify source registries; delete dead empty-URL source.
- Stop collapsing categories (`NT1/2/3S`, `PWD*`, gender) or carry `categoryCode` end-to-end;
  `MINORITY` consistent everywhere.
- New staging kinds: `fee` (FRA) + `placement` (brochures/NIRF) with per-field provenance.

**Gate:** corrupted test PDF lands in quarantine, never in production tables.

## Phase 3 — Probability v2: Honest Calibration

Backtest is circular (Round-3 vs Round-3), spot cutoffs fabricated (`round3*1.05`), ±2pt bands
imply precision the YoY MAE (~11.9 pts) refutes.

- Temporal backtest: train ≤2024, test 2025; MAE/coverage by category + level.
- Fit spread/OTH per level; remove spot fabrication (return `null`).
- Surface MAE/coverage beside every chance; bump `logistic-2.0.0`.
- Canonical taxonomy (`lib/categories.ts`) everywhere — today EWS/SEBC/VJ-NT scored as OPEN.
- Probability % in predictor UI (endpoint currently has no consumer).

**Gate:** model card reproducible from committed backtest; no fabricated inputs.

## Phase 4 — Product Coherence: One URL, One Profile, One Tool

Two PDPs, two preference tools, six `localStorage` silos, percentile retyped 3–4×/session.

- One canonical college URL (308 the other); metadata + JSON-LD + per-college OG on canonical page.
- Shared profile module; predictor reads `?college=`, writes shareable params, gains
  Save-all / Send-to-option-form / Compare actions.
- Merge anonymous shortlist → account on sign-in.
- Merge Simulator + Option-Form into one tool; delete duplicate.
- Community: wire Forum/Mentors into PDP **or** delete + fix README claims (decision: delete/gate).
- Remove per-card Places fetches; lazy tabs; virtualize cutoff tables.

**Design:** restraint, trust signals adjacent to numbers, 44px targets, visible focus,
reduced-motion, orb never blocks LCP/first task.

**Gate:** onboarding → predict → save → option-form → share without retyping.

## Phase 5 — Ask/AI Hardening

Sound design (slots-only, Zod, temp 0, deterministic, degraded-honest). Harden edges:

- Enum-tight `category` incl. `MINORITY`; log `providerModel` + redaction flag; surface `fallbackReason`.
- PII redaction before LLM calls; AI disclosure + consent in AskBox.
- Prompt-injection regressions; held-out paraphrase eval (authored without the rules parser).
- Marathi/Hinglish parser + eval; multi-turn context; counsellor handoff.
- Fix intents (fees branch/city, compare acronym matching); chips can add missing slots.

**Gate:** held-out eval (slot accuracy, citation validity, hallucinated cutoffs = 0) in CI.

## Phase 6 — SEO, Content & Growth

- Sitemap: canonical hubs + colleges only, real `lastModified`; drop empty-state URLs (~20k → ~1k).
- City × branch × category hubs ("Pune CS OBC cutoff 2026") wired to predictor defaults.
- Metadata on all tool pages; `Dataset/Event/Breadcrumb/Person` schema; per-college OG.
- Expand guides; indexable deadline/spot pages; seasonal result-day content.
- Run pilot with funnel events + server-side referral attribution + drill-through analytics.
- PWA push + offline shortlist.

**Gate:** pilot funnel shows real numbers; sitemap honest.

## Phase 7 — Real Localization

- `[lang]` routing, Devanagari font subsets, `hreflang`, localized metadata/dates/numbers.
- Marathi guides/methodology/Ask answers/mobile nav; Marathi eval in CI.

## Phase 8 — Reliability, Observability, CI

- SQL-bounded queries; `EXPLAIN ANALYZE` on Neon recorded; batched pipelines; capped caches.
- Finish Sentry (`withSentryConfig`, remove hacks/double-capture, `sendDefaultPii:false`);
  telemetry via `waitUntil`; structured logging + request-id.
- Notifications off GET; schedule all crons in `vercel.json`.
- Fix Dependabot (currently a workflow file); `pnpm audit` + CodeQL; SHA-pin actions;
  Playwright artifacts; Firefox/WebKit/mobile; Lighthouse CI job ≥90.
- A11y: fail on moderate axe; keyboard-flow tests; focus trap; reduced-motion.
- Align Node versions; fix doc drift; expand `docs/SECURITY.md`; bundle/CSP tuning.

## Phase 9 — Privacy, DPDP & Child Safety

Assume DPDP s.9 applies in full to a direct-to-family platform (education exemption is
purpose-bound; get written legal view — engineering guidance, not legal advice).

- Age gate; verifiable parental consent (Rule 10) for under-18; parent ≠ child account.
- No tracking/behavioural monitoring/targeted ads to children; marketing to parents only, separate consent.
- Data map + purpose register; retention jobs; export/delete endpoints (tested).
- Plain notice; grievance contact; breach plan (~72h); processor contracts incl. no-training terms.
- Rewrite `/privacy` + `/terms` from the real data map.

**Gate:** privacy page == system; legal sign-off before pilot expansion.

## Phase 10 — Monetization (after trust holds)

Core stays free. Paid value on existing rails:

1. Counsellor verified listings + lead credits (`Subscription/Entitlement`, pricing, Razorpay/UPI).
2. Institute-claimed verified profiles (paid trust badge; fixes fee/placement hole).
3. Parent WhatsApp alert tier (real provider; separate consent).
4. Counsellor option-form review add-on.

## Phase 11 — Launch: Pilot, Metrics, Ops

- Real pilot + stage-conversion dashboards; weekly data-quality review; monthly model-card regen.
- Error/uptime budgets; portfolio docs (`CASE-STUDY`, `RESUME`, README) reconciled to reality.

---

## Timeline

| Track | Phases | Estimate |
|---|---|---|
| Compressed MVP (beta-safe) | 0 → 1-core → 4.1–4.4 → 9-core | ~8–10 working days |
| Full IMP 2.0 | All | ~5–6 weeks @ 6h/day |

Order is load-bearing: **0 truth → 1–2 data → 3 model → 4 coherence → 5–6 AI/growth →
7 i18n → 8 ops → 9 legal (parallel from 4) → 10 money → 11 scale.**

## Risks

- **Legal (DPDP minors):** severe penalties; no public pilot with minor data before Phase 9 gates.
- **Accuracy harm:** ±2pt bands steer irreversible choices → Phase 3 calibration + MAE surfacing.
- **Scope creep:** 25 models / 47 components already; Phase 4.5 delete-or-ship discipline.
- **Trust-brand cost:** Phase 0 removes some visible numbers — short-term emptiness is the price of the brand working.

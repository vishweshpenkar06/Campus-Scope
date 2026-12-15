# CampusScope IMP 3.0 — The "200%" Mega-Plan

**Thesis:** the trust core (353,853 sourced rows, cited Ask, versioned model) is already
top-decile. IMP 3.0 fixes everything around it: one design system, one profile, one PDP,
one preference tool, verified fees/placements, real notifications, parents/counsellors/
institutes, real i18n, measured performance — then monetization.

**Invariants:** no number without a source · LLM extracts slots, code computes ·
core stays free · every wave ends `pnpm verify` + `pnpm build` green, changelog updated,
screenshot-reviewed light+dark.

**Decisions (approved 2026-12-14):** keep terracotta/espresso and refine it (user rejected
green); community revive-gated-or-delete decided at Wave 2 gate; monetization after pilot;
full sequence, showcase-first ordering inside waves.

---

## Wave 0 — Design-system unification (quick wins)

Design audit found two dialects (sharp editorial home vs soft rounded inner pages),
two heading styles (serif vs sans-bold), ~120 raw pastel status classes bypassing tokens.

- **0.1 Semantic tokens** `--success/--warning/--reach` (+dark) mapped in `@theme inline`;
  replace emerald/green/amber/red pastels site-wide; tokenize home hexes + ambient blobs;
  DataOrb mint → warm gold; `themeColor` → paper/espresso. `app/globals.css`
- **0.2 Focus backstop**: global `:focus-visible` ring for buttons/links/selects/inputs
  (covers all hand-rolled controls); Button sizes raised ≥40px where adopted.
- **0.3 A11y spot fixes**: documents checkbox `peer-focus-visible` ring (keyboard focus was
  invisible); touch targets ≥44px (option-form move/remove, compare chip, Ask chips);
  modal focus management (initial focus, Escape, return-focus) in onboarding/scholarship/correction dialogs.
- **0.4 `PageHeader` component** (eyebrow + serif H1 + lede, motion-wrapped): applied to
  documents/simulator/compare/shortlist/spot-rounds/option-form/PDP headers. Fix
  explorer double-padding (`college-explorer.tsx:102`), PDP missing `lg:px-8`.
  Radius rule codified: sharp = hero/shell, `lg` = controls, `xl` = cards, `full` = badges.
- **0.5 Color refinement**: AA pairs verified (eyebrow-on-paper, white-on-terracotta),
  dark-mode parity pass.

**Gate:** zero raw pastel classes; every control keyboard-visible; one heading style.

## Wave 1 — Design elevation + motion parity

- **1.1 PDP redesign pass**: serif H1, photo hero treatment, unified chips, tab semantics
  (`tablist/tab/tabpanel`, arrow keys) + panel fade, modal focus trap.
- **1.2 Predictor page parity**: bordered/photo treatment matching home band; animated score;
  `aria-live` results; per-row chance % via `clearChance` + MAE disclosure.
- **1.3 Plain-page elevation**: compare (photos in column headers, sticky metric column),
  spot-rounds (photo cards), shortlist (photo cards), documents (progress ring),
  legal pages (stat cards), `not-found`/`error` inside AppShell chrome.
- **1.4 Motion parity**: Reveal on methodology/guides/counsellors/PDP/tool headers;
  explorer card stagger + filter layout animation; one easing curve (replace ad-hoc
  `easeOut` in predictor/simulator); marquee duplicate half `aria-hidden`;
  `AnimatedNumber` sr-only final value; StatsStrip skeleton (no CLS).
- **1.5 Bundle discipline**: `next/dynamic` PDP tabs + home below-fold; image formats
  (avif/webp) + compress `public/colleges` (10MB→~2MB); bundle budget in CI.

**Gate:** Lighthouse home ≥95/100/100; axe clean at moderate.

## Wave 2 — Product coherence

- Canonical PDP (308 one of `/college/[id]` vs `/colleges/[slug]`), metadata/JSON-LD/OG on survivor.
- Shared profile (`lib/profile.ts` + `User` persistence): percentile typed once across
  onboarding/predictor/simulator/option-form; predictor `?college=` deep links + shareable params.
- Merge Simulator + Option-Form into one Preference Hub; delete duplicate.
- Anonymous→account shortlist merge on sign-in.
- Community decision executed (wire gated or delete — no live orphan APIs).
- Probability UI consumer (endpoint currently has none).

## Wave 3 — Data & model v2 (IMP 2.0 Phases 1–3)

Schema v2 (confidence default 0.5, nullable fees/rating + per-field provenance,
`Cutoff @@unique` + `hiddenAt`, `SeatMatrix` year+exam, `SourceDocument` exam/parser/status,
structured `CorrectionRequest`, `AuditLog`, moderation fields) · ingest QA gates +
quarantine + serverless `unpdf` · `rebuildTrends` level-aware, no round backfill,
MINORITY consistent · probability v2 (temporal backtest, per-level fit, spot fabrication
deleted, `lib/categories.ts` full taxonomy — EWS/SEBC/VJ-NT/PWD/DEF currently scored as OPEN) ·
FRA fees + NIRF placements staging kinds · deadlines admin CRUD + calendar ingest.

## Wave 4 — New student features

Rank predictor (percentile↔rank) · total-cost calculator (hostel/mess/deposits/escalation/EMI) ·
scholarship finder · application journey (account-synced tracker, document vault, personalized
timeline) · saved searches/alerts-on-match · richer explorer filters · Ask v2 (PII redaction,
held-out eval, multi-turn, Marathi/Hinglish, counsellor handoff).

## Wave 5 — Notifications engine

Cron-generated triggers (cutoff published, spot match, T-7/T-1, mentor/counsellor events) ·
double-opt-in + signed unsubscribe · real WhatsApp (Meta API) or removed from UI ·
Web Push (VAPID + SW handlers) · personalized digests · schedule `cron/ingest`.

## Wave 6 — Parents, counsellors, institutes, community

Parent linked view + consent + Marathi WhatsApp · counsellor verification workflow,
dashboard/CRM, sessions+pricing, Razorpay lead credits · institute claim/profile,
verified badge, self-update→staging, spot publishing, analytics · community revival
gated on verified enrolment + moderation.

## Wave 7 — SEO, i18n, content

Sitemap 20,524 → ~1,000 honest URLs (real `lastModified`) · city×branch×category hubs ·
metadata on all pages · Dataset/Event/Breadcrumb/Person schema · per-college OG ·
guides 5→20+ · `[lang]` routing + hreflang + Devanagari fonts + full string extraction.

## Wave 8 — Performance, reliability, CI

SQL-bound queries + `pg_trgm` · `EXPLAIN ANALYZE` on Neon recorded · Sentry proper
(`withSentryConfig`, scrubbing, single capture) · structured logging + request-id ·
telemetry via `after()` · Dependabot fix · SHA-pin actions · audit/CodeQL/Lighthouse CI ·
Playwright Firefox/WebKit/mobile + artifacts · axe fails on moderate · Node version alignment.

## Wave 9 — Privacy/DPDP (parallel from Wave 2)

Age gate + verifiable parental consent · no child tracking/ads · data map + purpose register ·
export/delete endpoints · retention jobs · grievance contact · breach plan · privacy/terms
rewrite · CSP nonce strategy.

## Wave 10 — Mobile + monetization + growth

PWA depth (512 maskable, push, offline sync, install prompt) → Capacitor Android ·
money sequence: counsellor credits → institute profiles → parent WhatsApp tier → paid review ·
measured pilot funnel + referral attribution.

---

## Sequencing

**0 design-system → 1 elevation → 2 coherence → 3 data/model → 4–5 features/notifications →
6 sides → 7 SEO/i18n → 8 ops → 9 legal (parallel) → 10 money/mobile.** ~10–12 weeks @6h/day;
showcase path (Waves 0–2) ~3 weeks.

## Success metrics

Lighthouse ≥95/100/100 · axe moderate-clean · sitemap <1,500 URLs · temporal MAE per
category×level published · every number source-badged · pilot funnel measured ·
JS bundle budget enforced in CI.

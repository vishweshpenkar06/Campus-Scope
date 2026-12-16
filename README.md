# CampusScope

CampusScope is a college shortlisting tool that turns official MHT-CET/JEE cutoff data into percentile-matched recommendations, CAP simulations, and cited Ask answers.

![CampusScope home](docs/screenshots/home.png)

**Live link:** _add production URL_ (deploy with Vercel; see Deploy below).

## Results

| Metric | Value |
|---|---:|
| Official cutoff rows imported | 353,853 (2023–2026, CAP rounds 1–4) |
| Source documents | 28 DTE / State CET Cell PDFs |
| Institutes in catalog | 402 |
| Ask slot accuracy (rules fallback) | 515/515 slots (1.000) |
| Ask citation validity | 1.000 (40 fixture rows) |
| Hallucinated cutoffs | 0 |

The Ask eval scores the deterministic rules parser; provider-backed extraction uses the same slot schema. See [`docs/ASK_EVAL.md`](docs/ASK_EVAL.md) and [`docs/OFFICIAL-DATA.md`](docs/OFFICIAL-DATA.md).

## Architecture

```mermaid
flowchart LR
  PDF[DTE / CET Cell PDFs] --> ING[Ingestion<br/>pdftotext + import]
  ING --> DB[(PostgreSQL via Prisma)]
  DB --> API[Next.js API<br/>predict, compare, ask]
  API --> UI[Next.js UI<br/>explore, predictor, simulator]
  ASK[AskBox] --> API
```

## Run it

Prerequisites: Node.js 20+, pnpm, PostgreSQL (Neon free tier works), `poppler-utils` (`pdftotext`, `pdfinfo`) for official ingestion.

```bash
git clone https://github.com/vishweshpenkar06/Campus-Scope.git
cd Campus-Scope
pnpm install
# create .env with DATABASE_URL (minimum)
pnpm exec prisma migrate deploy
pnpm ingest:dte   # official 2023-2026 data; or `pnpm seed` for demo data
pnpm dev
```

Open `http://localhost:3000`.

See [`docs/HOW_IT_WORKS.md`](docs/HOW_IT_WORKS.md) for design decisions and tradeoffs.

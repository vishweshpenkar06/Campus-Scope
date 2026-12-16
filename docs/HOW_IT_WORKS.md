# How CampusScope Works

## Design decisions

1. **Source-backed data only for cutoffs.** Official DTE/State CET Cell PDFs are ingested into PostgreSQL with source documents and dates. The catalog holds 353,853 cutoff rows across 2023–2026, CAP rounds 1–4, categories, and stages. Demo seed data is explicitly separate.
2. **Ask answers must cite.** The Ask flow parses a question into slots (intent, percentile, category, etc.), retrieves matching rows, and attaches citations via `citationFor`. On the committed rules-fallback eval, slot accuracy is 515/515 and citation validity is 1.000; the parser never emits a percentage or cutoff number, so hallucinated cutoffs are structurally 0.
3. **Deterministic rules first, LLM second.** The rules parser is the measured baseline. Provider-backed extraction (Gemini) shares the same slot schema and is expected to match or beat it, but that is not claimed as measured. Run `pnpm eval:ask` with `GEMINI_API_KEY` to measure the provider path.
4. **Prediction is tabular, not vibes.** Predictor/simulator/compare views read cutoff history, seat matrices, fees, and trends from the database. Where a probability-like output is shown, it is derived from historical round data — see `lib/` predictor logic before quoting an exact model.
5. **Freshness is a product feature.** Every cutoff row carries source metadata; methodology and freshness UI exist because stale data is the main failure mode for this domain.

## Tradeoffs and limits

- PDF ingestion depends on `pdftotext` layout; malformed/source-changed PDFs need re-ingestion and correction flows (admin corrections UI exists).
- Rules parsing is precise but brittle on novel phrasing; LLM extraction helps coverage but needs its own eval.
- Seat matrices and fees change annually; correctness depends on ingestion cadence, not just code.

## Uncertain

- The exact allotment-probability model weights/formula are **uncertain** from README alone; verify in `lib/` predictor code before quoting methodology.
- Provider-backed Ask accuracy is **not measured** in the committed eval (rules fallback only).

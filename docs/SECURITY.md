# Security policy

## Reporting a vulnerability

Please report security issues directly to the maintainer by email (see the
repository owner profile on GitHub). **Do not open public issues** for security
vulnerabilities, and do not include student personal data in reports.

We aim to acknowledge reports within 3 business days and to ship a fix or a
mitigation plan within 14 days for confirmed issues. Please allow reasonable
time for a fix before any public disclosure.

## Scope

In scope:

- Authentication and session handling (`lib/auth.ts`, `app/api/auth/**`)
- Authorization on admin, counsellor, mentor, and user-data routes
- Signed alert unsubscribe tokens (`lib/alert-token.ts`) and cron auth (`lib/cron-auth.ts`)
- Ingestion SSRF guards and fetch bounds (`scripts/ingest/**`, `lib/data/**`)
- Published-data integrity: verified-only serving (`lib/data/provenance.ts`)
- XSS surfaces: CSP headers (`next.config.mjs`), JSON-LD escaping, share-card rendering

Out of scope:

- Social engineering of maintainers or counsellors
- Denial of service against third-party services (Google Places, Resend, Gemini)
- Reports against demo/seed data content (use the in-app correction flow instead)

## Supported versions

Only the latest `main` branch is supported. Fixes land on `main` and deploy
with the next release.

## Hardening baseline

- Constant-time secret comparisons; fail-closed cron/admin auth
- Rate limiting on write routes (Upstash in production, in-memory fallback in dev)
- Content-Security-Policy, HSTS, and `private, no-store` caching on sensitive APIs
- Secrets only via environment variables; never committed (`.env.example` documents names only)
- PII is never written to application logs (lead phone/message, alert identifiers)

# CareerOS AI

An India-first career intelligence workspace that combines the strongest product patterns from four reviewed open-source projects into one modular application.

## What is implemented

### Application foundation
- Next.js App Router, TypeScript, Tailwind CSS
- PostgreSQL + Prisma domain model for users, workspaces, candidate facts, jobs, requirements, matches, documents, applications, interviews, AI usage, background tasks, and audit events
- Docker Compose PostgreSQL service
- GitHub Actions CI workflow

### Integrated career engines
- **Job matching:** unified explainable scoring with skill alias normalization, must-have caps, experience range, seniority, location compatibility, confidence and evidence reporting.
- **Job URL normalization:** conservative canonicalization that removes known tracking parameters but retains functional requisition parameters.
- **Job deduplication:** groups by canonical posting URL, requisition ID, or conservative company/title/location identity.
- **Posting trust inspection:** flags instruction-like content, requests for personal data, payment pressure, and credential requests.
- **Resume intelligence:** weighted ATS diagnostics, advisory job-phrase coverage, hidden-character/placeholder checks, and candidate-evidence claim auditing that flags unsupported metrics.
- **Application lifecycle:** validated application status transitions.
- **AI provider adapter:** server-side OpenAI-compatible provider with response validation and HTTPS checks.
- **Job discovery:** public Greenhouse, Lever and Ashby board connectors, followed by normalization and deduplication.
- **Pipeline orchestration:** composable discovery → normalize → deduplicate → assess → tailor → verify → export stages.
- **Interactive tools:** `/match` for role-fit preview and `/tools` for ATS and posting checks.
- **Local CLI:** ATS analysis, job-posting inspection and match scoring without uploading candidate files.

## Four-repository synthesis

See [the integration map](docs/architecture-integration.md) and [third-party review](THIRD_PARTY_NOTICES.md).

- ApplyPilot: pipeline stages, provider abstraction, profile-driven checks.
- Dossier: candidate/profile/job/application/document domain model.
- Career Ops: URL identity, conservative deduplication, ATS structure and factuality validation.
- AI Job Search: source-of-truth facts, guarded posting handling, human-review workflow.

The implementation currently synthesizes audited methods and interfaces; it does not vendor complete upstream source files. No separately licensed employer-registry dataset was imported. See `THIRD_PARTY_NOTICES.md` for source attribution and integration notes.

## Local setup

Requirements: Node.js 22+, npm, Docker Desktop (or PostgreSQL 15+).

1. Copy `.env.example` to `.env`.
2. Start PostgreSQL: `docker compose up -d postgres`.
3. Install packages: `npm install`.
4. Generate Prisma client: `npm run db:generate`.
5. Create/apply migrations: `npm run db:migrate`.
6. Start development server: `npm run dev`.

Open http://localhost:3000.

## Local CLI

See [CLI usage](docs/CLI.md). Examples: `npm run careeros -- ats ./resume.txt`, `npm run careeros -- inspect-job ./posting.txt`, and `npm run careeros -- match ./profile.json ./job.json`.

## Preview APIs

- `POST /api/match/preview`
- `POST /api/jobs/deduplicate`
- `POST /api/jobs/inspect`
- `POST /api/resume/check`
- `POST /api/resume/ats-check`
- `GET /api/health`

These preview endpoints are stateless and do not save personal information. The ATS engine scores pasted text only; it cannot inspect original PDF/DOCX layout or guarantee any employer ATS result. Keyword coverage is advisory and never changes the structural score. See `docs/BEST-OF-FOUR-ATS.md` and `docs/BEST-OF-FOUR-MATCHING.md`.

## Important limitations

This is an active foundation build, not production-ready software. Secure authentication and authorization, persistent user-facing CRUD flows, job-source connector management UI, resume PDF/DOCX generation, queue workers, broader end-to-end tests, and production deployment configuration remain unfinished. The local CLI and core engines are early implementation stages, not a finished product. The Prisma schema is a model foundation; create and review migrations locally before use.

Do not deploy with real candidate data until authentication, per-user ownership checks, secure session handling, database migrations, and a security review are complete. AI output must be validated and grounded in candidate facts. Job descriptions are untrusted input. External applications must remain user-approved.

## Licensing

No project license is declared yet. Do not redistribute or commercialize a combined build without first reviewing the relevant licenses and getting appropriate guidance.

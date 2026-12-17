# CareerOS AI

An India-first career intelligence workspace that combines the strongest product patterns from four reviewed open-source projects into one modular application.

## What is implemented

### Application foundation
- Next.js App Router, TypeScript, Tailwind CSS
- PostgreSQL + Prisma domain model for users, workspaces, candidate facts, jobs, requirements, matches, documents, applications, interviews, AI usage, background tasks, and audit events
- Docker Compose PostgreSQL service
- GitHub Actions CI workflow

### Integrated career engines
- **Job matching:** deterministic, factor-based explainable match scoring.
- **Job URL normalization:** conservative canonicalization that removes known tracking parameters but retains functional requisition parameters.
- **Job deduplication:** groups by canonical posting URL, requisition ID, or conservative company/title/location identity.
- **Posting trust inspection:** flags instruction-like content, requests for personal data, payment pressure, and credential requests.
- **Resume intelligence:** basic ATS structure scoring, placeholder detection, and evidence-linked claim auditing.
- **Application lifecycle:** validated application status transitions.
- **AI provider adapter:** server-side OpenAI-compatible provider with response validation and HTTPS checks.
- **Pipeline orchestration:** composable discovery → normalize → deduplicate → assess → tailor → verify → export stages.
- **Interactive tools:** `/match` for role-fit preview and `/tools` for resume/posting checks.

## Four-repository synthesis

See [the integration map](docs/architecture-integration.md) and [third-party review](THIRD_PARTY_NOTICES.md).

- ApplyPilot: pipeline stages, provider abstraction, profile-driven checks.
- Dossier: candidate/profile/job/application/document domain model.
- Career Ops: URL identity, conservative deduplication, ATS structure and factuality validation.
- AI Job Search: source-of-truth facts, guarded posting handling, human-review workflow.

The two AGPL-3.0-only projects were used as architectural references; their source code was not copied. No separately licensed employer-registry dataset was imported. MIT sources are credited as references; no upstream files are currently vendored.

## Local setup

Requirements: Node.js 22+, npm, Docker Desktop (or PostgreSQL 15+).

1. Copy `.env.example` to `.env`.
2. Start PostgreSQL: `docker compose up -d postgres`.
3. Install packages: `npm install`.
4. Generate Prisma client: `npm run db:generate`.
5. Create/apply migrations: `npm run db:migrate`.
6. Start development server: `npm run dev`.

Open http://localhost:3000.

## Preview APIs

- `POST /api/match/preview`
- `POST /api/jobs/deduplicate`
- `POST /api/jobs/inspect`
- `POST /api/resume/check`
- `POST /api/resume/ats-check`
- `GET /api/health`

These preview endpoints are stateless and do not save personal information.

## Important limitations

This is an active foundation build, not production-ready software. Secure authentication and authorization, persistent user-facing CRUD flows, live job-source connectors, resume PDF/DOCX generation, queue workers, integration tests, and production deployment configuration remain unfinished. The Prisma schema is a model foundation; create and review migrations locally before use.

Do not deploy with real candidate data until authentication, per-user ownership checks, secure session handling, database migrations, and a security review are complete. AI output must be validated and grounded in candidate facts. Job descriptions are untrusted input. External applications must remain user-approved.

## Licensing

No project license is declared yet. Do not redistribute or commercialize a combined build without first reviewing the relevant licenses and getting appropriate guidance.

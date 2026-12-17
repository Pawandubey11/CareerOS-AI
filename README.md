# CareerOS AI

India-first career intelligence and job-application workspace.

## Implemented foundation
- Next.js App Router, TypeScript, Tailwind CSS dashboard
- PostgreSQL/Prisma data model for users, workspaces, candidate facts, jobs, requirements, match assessments, documents, applications, status history, interviews, AI usage, background tasks, and audit events
- Deterministic, explainable job-match preview endpoint
- Resume text checks and source-fact claim verification utilities
- Docker Compose PostgreSQL service and GitHub Actions checks

## Not yet implemented
Authentication and authorization, persistent profile/application screens, job-provider integrations, AI provider calls, document exports, background workers, and production deployment. Do not deploy with real user data until authentication, authorization, migrations, and security review are complete.

## Requirements
- Node.js 22+
- Docker Desktop (or PostgreSQL 15+)
- npm

## Local setup
1. Copy `.env.example` to `.env`.
2. Start PostgreSQL: `docker compose up -d postgres`.
3. Install dependencies: `npm install`.
4. Generate Prisma client: `npm run db:generate`.
5. Apply development migrations: `npm run db:migrate`.
6. Start the app: `npm run dev`.

Open http://localhost:3000. Health check: `GET /api/health`.

## API previews
- `POST /api/match/preview` — submit candidate skills/experience and job requirements for a deterministic score with factor explanations.
- `POST /api/resume/check` — check resume text for basic quality flags.

These preview endpoints do not persist personal data and are not a substitute for a complete matching or factuality review.

## Trust and safety
- Candidate claims must be grounded in user-provided evidence.
- Job descriptions and fetched pages are untrusted data, never instructions.
- External applications require explicit user approval.
- Provider credentials stay server-side.
- Protect all user-owned records with authenticated ownership checks before enabling persistence.
- Do not bypass CAPTCHAs, access controls, or provider rate limits.

## Licensing
No license is declared yet. Third-party code and datasets are not copied into this repository without a compatibility review.

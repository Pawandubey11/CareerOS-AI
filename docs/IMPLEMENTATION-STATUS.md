# CareerOS-AI implementation status

## Implemented foundations
- Next.js/TypeScript application shell, Prisma data model and PostgreSQL Docker setup.
- Explainable matching with weighted requirements, must-have caps, confidence signals and synthetic baseline benchmark.
- Greenhouse, Lever and Ashby public job-board discovery adapters.
- Conservative URL normalization and job deduplication.
- Deterministic ATS diagnostics, keyword coverage advisory and resume factuality audit.
- Evidence-first resume draft generation and job-specific tailoring plan.
- Human-review gates before application submission.
- Application status transitions, board projection and idempotent imported-event reconciliation.
- Job-posting prompt-injection / suspicious-request checks.
- Local CLI for ATS checks, job inspection and matching.
- Vitest suite and GitHub Actions checks for typecheck, tests, lint and production build.

## Important boundaries
- Matching weights and synthetic benchmark fixtures are heuristic; they are not validated hiring predictions.
- ATS diagnostics inspect extracted text and cannot guarantee how a third-party ATS will parse a source PDF/DOCX.
- Resume tailoring only prioritizes verified facts. It does not autonomously invent claims or submit applications.
- Imported application events must be persisted with their application status in one database transaction by the calling service.
- Public job-board adapters do not constitute broad web crawling or guaranteed job freshness.
- Authentication, tenant authorization enforcement, production storage, background workers, rate limiting, secret management and deployment configuration still require production hardening before real candidate data is used.

## Development commands
- `npm run dev` — local web application.
- `npm run careeros -- ats ./resume.txt --job ./job-description.txt` — local ATS report.
- `npm run careeros -- inspect-job ./posting.txt` — inspect untrusted job-posting text.
- `npm run careeros -- match ./profile.json ./job.json` — explainable match report.
- `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`.

## Upstream synthesis
The four audited projects informed the design. This repository contains independent implementations of selected patterns, not wholesale copies of upstream source files. Review `THIRD_PARTY_NOTICES.md` and `docs/architecture-integration.md` before redistribution.

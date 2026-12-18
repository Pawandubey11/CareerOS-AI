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
- **Resume workspace:** structured resume builder with live text-first preview, six configurable themes (Modern, Classic, Compact, Executive, Minimal, Creative) applied to PDF/DOCX exports, saved drafts, and private PDF/DOCX original uploads with malware scanning integration.
- **Resume intelligence:** weighted ATS diagnostics, advisory job-phrase coverage, hidden-character/placeholder checks, and candidate-evidence claim auditing that flags unsupported metrics.
- **Application lifecycle:** validated status transitions, user-scoped persistent application CRUD, transactional status history, interview planning, and an application tracker UI.
- **Career workspace:** private CRUD for professional contacts, career tasks, notes, and STAR-format interview stories at `/workspace`.
- **Calendar export:** authenticated iCalendar export of interview schedules and open task deadlines at `/api/calendar`.
- **Session management:** view active sessions and revoke other sessions at `/security/sessions`.
- **Account recovery:** one-time email verification and password-reset links with hashed token storage, expiry, SMTP delivery and session revocation after reset. See `docs/ACCOUNT-RECOVERY.md`.
- **Database operations:** operator-run PostgreSQL custom-format backup/restore scripts; see `docs/BACKUP-AND-RESTORE.md`.
- **AI provider adapter:** server-side OpenAI-compatible provider with response validation and HTTPS checks.
- **Job discovery and enrichment:** authenticated Greenhouse, Lever and Ashby board discovery plus public Remote OK and Arbeitnow feeds, single-source and batch multi-board discovery, saved per-user source subscriptions, six-hour scheduled refresh, workspace persistence, idempotent source-key upserts, HTML cleanup, and structured skill/experience/education/responsibility/qualification/benefit/salary extraction. Use `/jobs` to configure up to ten sources per batch and save them for recurring discovery.
- **Application preparation:** creates a review-first planning record, queues idempotent preparation tasks, builds evidence-grounded resume/cover-letter preparation packets, and exposes task status in the application tracker. External employer submission is still candidate-confirmed.
- **Playwright browser assist:** local CLI opens an exact allowlisted HTTPS employer host in a temporary browser context, inventories visible fields, and can fill only explicitly approved, uniquely matched visible text fields from a local mapping file. It never touches passwords/files/hidden controls or submits forms. See `docs/BROWSER-ASSISTED-APPLICATIONS.md`.
- **Pipeline orchestration:** composable discovery → normalize → deduplicate → assess → tailor → verify → export stages.
- **Interactive tools:** `/match` for role-fit preview, `/tools` for ATS and posting checks, `/profile` for candidate facts, `/jobs` for job discovery, `/resume-builder` for structured resume editing and live preview, `/applications` for application tracking, `/interviews` for interview planning, and `/documents` for private resume drafts and exports, `/workspace` for contacts/tasks/notes/STAR stories, `/integrations` for Gmail and Google Calendar, and `/security/sessions` for session review.
- **Authentication foundation:** signup/login/logout, hashed sessions in HttpOnly cookies, email-keyed rate limits, optional trusted-proxy IP throttling, strict same-origin mutation checks, and protected analysis/profile/application/interview APIs.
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
5. Apply the committed migrations to a fresh database: `npm run db:deploy`.
6. Start development server: `npm run dev`.

Open http://localhost:3000.

## Local browser assist

Install Chromium with `npx playwright install chromium`, set `BROWSER_ASSIST_ALLOWED_HOSTS` to exact comma-separated employer hostnames, then run `npm run browser:assist -- https://jobs.example.com/application` to inspect. To fill explicitly approved text fields, create a local JSON file containing exact `{ "label": "...", "value": "..." }` entries and run `npm run browser:assist:fill -- https://jobs.example.com/application ./approved-fields.json --confirm-fill`. A separate candidate-confirmed mode can click one unique final submit button only after exact terminal confirmation and validation checks; it never bypasses CAPTCHA or records an application as submitted.

## Local CLI

See [CLI usage](docs/CLI.md). Examples: `npm run careeros -- ats ./resume.txt`, `npm run careeros -- inspect-job ./posting.txt`, and `npm run careeros -- match ./profile.json ./job.json`.

## Authenticated workspace APIs

- `GET/PATCH /api/profile`
- `GET/POST /api/facts` and `PATCH/DELETE /api/facts/:id`
- `GET/POST /api/applications` and `PATCH/DELETE /api/applications/:id`\n- `GET/POST /api/documents` and `PATCH/DELETE /api/documents/:id`
- Auth: `/api/auth/signup`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`

See `docs/API-REFERENCE.md` and `docs/AUTH-IMPLEMENTATION.md`.

## Preview APIs

- `POST /api/match/preview`
- `POST /api/jobs/deduplicate`
- `POST /api/jobs/inspect`
- `POST /api/resume/check`
- `POST /api/resume/ats-check`
- `GET /api/health`

These preview endpoints are stateless and do not save personal information. The ATS engine scores pasted text only; it cannot inspect original PDF/DOCX layout or guarantee any employer ATS result. Keyword coverage is advisory and never changes the structural score. See `docs/BEST-OF-FOUR-ATS.md` and `docs/BEST-OF-FOUR-MATCHING.md`.

## Important limitations

This is an active foundation build, not production-ready software. Authentication and basic profile/fact/application CRUD now exist, but MFA, full tenant-isolation audit, interview reminders/notifications, hosted browser-assisted application review, Gmail sending, Google Calendar two-way sync, an MCP server, hosted queue scheduling/monitoring, off-site encrypted automated backups, broader end-to-end tests, and production deployment configuration remain unfinished. The application-preparation queue is a protected pull worker scheduled every five minutes by GitHub Actions; recurring discovery runs every six hours for saved sources. Both workflows require GitHub repository secrets and a deployed app URL. The queue does not submit employer forms. Google OAuth, Gmail read-only message classification and draft creation (no send), Google Calendar event read/create, six resume themes, opt-in AI tailoring and local browser field assistance are implemented but still require configuration and end-to-end validation. Resume uploads and text-draft PDF/DOCX exports are implemented but require private object storage and ClamAV configuration. CI validates and applies the committed migrations against a disposable PostgreSQL database; production migrations still require a reviewed backup and deployment plan.

Do not deploy with real candidate data until remaining authorization checks, account recovery, CSRF/rate-limit controls, secure document storage, database operations, and an independent security review are complete. AI output must be validated and grounded in candidate facts. Job descriptions are untrusted input. External applications must remain user-approved.

## Licensing

No project license is declared yet. Do not redistribute or commercialize a combined build without first reviewing the relevant licenses and getting appropriate guidance.

# CareerOS-AI — Product roadmap and engineering assessment

Last reviewed: 18 December 2026  
Repository: `Pawandubey11/CareerOS-AI`

## 1. Product goal

Build one India-first career workspace that takes a candidate from profile evidence to job discovery, explainable role matching, truthful resume tailoring, application tracking, interview preparation and career development.

The product should not be a thin merger of four repositories. The intended approach is to select the strongest ideas from each, implement consistent domain contracts, and make the modules work together through shared candidate facts, job records and application history.

## 2. Four-project analysis and what we adopted

| Upstream project | Strong patterns identified | CareerOS implementation direction |
| --- | --- | --- |
| ApplyPilot | Staged pipeline, provider abstraction, profile-driven resume checks | Modular pipeline stages, server-side AI provider boundary, local CLI |
| Dossier | Candidate/profile/job/application/document domain model, weighted matching | Prisma domain foundation, explainable matching factors and must-have caps |
| Career Ops | Conservative URL identity, deduplication, ATS diagnostics, factuality checks, reconciliation patterns | URL normalization, duplicate grouping, ATS analysis, fact audit, idempotent event reconciliation |
| AI Job Search | Source-of-truth candidate facts, prompt-injection awareness, human reviewer workflow | Verified-fact resume drafting/tailoring, posting inspection, human approval gates |

The codebase contains independent implementations of selected patterns. It does not contain wholesale copies of upstream repositories. License and attribution notes are in `THIRD_PARTY_NOTICES.md` and `docs/architecture-integration.md`.

## 3. Current implementation status

Status definitions:
- **Implemented (engine):** a domain utility or API exists and has tests or CI coverage.
- **Foundation:** schema, shell, or interface exists, but the end-user workflow is incomplete.
- **Not implemented:** no production-ready module exists yet.

### Implemented engines and APIs
- Next.js App Router + TypeScript app foundation, dashboard and interactive match/tools pages.
- Prisma schema for users, workspaces, memberships, candidate facts, jobs, requirements, match assessments, career documents, applications, events, interviews, AI usage, background tasks and audit events.
- PostgreSQL Docker Compose setup and Prisma client generation/validation in CI.
- Explainable match engine: skill aliases, requirement weights, must-have caps, experience range, location, seniority, profile completeness, evidence signals and confidence.
- Synthetic matching benchmark against a simple keyword baseline. This is a demonstration fixture, not a real-world accuracy study.
- Greenhouse, Lever and Ashby public board discovery adapters.
- Conservative job URL normalization and duplicate grouping.
- Job-posting safety inspection for suspicious instructions, data requests, credential requests and payment pressure.
- Resume ATS text diagnostics and optional advisory keyword coverage, including a job-specific endpoint that compares the latest saved resume text with the selected job description.
- PDF/DOCX resume text extraction with file-signature checks, bounded DOCX archive validation, PDF page limits, and explicit scanned-PDF/OCR limitation.
- Best-effort extraction of contact details and common resume sections into editable Resume Studio fields; the original uploaded binary is discarded after text extraction.
- Resume Studio base-resume editing, PDF/DOCX export, saved-document loading, and unverified candidate-fact import with a review-before-verification gate.
- Resume claim audit against candidate fact IDs, including numeric/date checks and lexical-overlap warnings.
- Verified-fact resume draft structure and job-specific fact-prioritization/tailoring plan.
- Application status transition rules, board grouping and imported-event reconciliation with duplicate/conflict reporting.
- Human review checklist before application submission.
- Server-side OpenAI-compatible provider adapter with structured response validation.
- Local CLI for ATS analysis, job-posting inspection and match preview. Candidate files are read locally by the CLI.
- Stateless preview APIs for matching, deduplication, posting inspection, resume checks, ATS analysis, resume tailoring and application reconciliation.
- Vitest tests, TypeScript checks, ESLint and production-build CI workflow.
- Setup docs, integration analysis, third-party notices, CLI docs and API reference.

### Foundation only — not yet a complete user-facing workflow
- Secure sign-up/sign-in, scrypt password hashing, database-backed sessions, email verification/password-reset endpoints and session listing/revocation exist. MFA, independent security review, complete route-by-route authorization verification and authenticated cross-user E2E tests remain outstanding.
- Candidate facts, job, application, document, interview and career-workspace CRUD flows have authenticated pages and persistence. Remaining work is broader cross-user integration testing and a full product-level E2E pass.
- AI adapter exists, but provider management, secure credential vault, usage controls and production-safe generation workflows need work.
- Job discovery connectors exist, but scheduled ingestion, refresh, source-health tracking and a user-facing connector manager are incomplete.
- Application reconciliation is currently a pure preview/domain operation; a database transaction service and authenticated API integration are still required.
- Resume Studio supports editable base-resume sections, PDF/DOCX export, AI suggestions sourced from verified facts, and saving a separate role-specific resume document without overwriting the base. Full side-by-side version comparison, per-job version linking and a richer review/audit history remain.
- Browser assistance is a planned controlled workflow, not an implemented autonomous browser agent.

### Not yet implemented / production gaps
- Complete secure authentication, password/session lifecycle, email verification and account recovery.
- Per-user/per-workspace authorization checks on every read and write.
- Persistent application services and API routes for candidate profile, jobs, documents, interviews and application CRUD.
- OCR for scanned/image-only resumes, binary-original retention in private object storage, malware scanning, robust layout-aware parsing, and a polished multi-template visual editor. Current import validates file signatures and DOCX structure, extracts selectable text, saves only extracted text, and discards the source binary.
- Full AI drafting/review loop with structured schemas, provider retries, budgets, redaction and audit trail.
- Background workers, scheduling, retries, dead-letter handling and job freshness monitoring.
- More job-source connectors and employer/source reliability controls.
- Interview preparation and career-learning-plan user journeys.
- Browser assistant with explicit user approval at each consequential step; no CAPTCHA bypass and no unattended application submission.
- Rate limits, CSRF/origin protections as appropriate, secure headers, secret management, observability, backup/restore and incident procedures.
- End-to-end tests, accessibility checks, load tests and security review.
- Production deployment, migrations strategy, staging environment and operational runbooks.
- Empirical matching evaluation using a consented, representative, privacy-protected dataset and human-reviewed relevance labels.

## 4. Recommended execution roadmap

### Phase 0 — Stabilize current foundation (next)
Priority: P0. Do this before adding more AI features.
1. Run and verify CI on the latest API commits; fix any typecheck, lint, test or build failures.
2. Add a single aggregate CI run per push or use batching to avoid redundant concurrent runs.
3. Add API contract tests for every route: valid payload, malformed JSON, schema boundary, oversized payload and expected response.
4. Validate Prisma schema and create a reviewed initial migration; test clean database setup and migration from an empty database.
5. Add consistent error handling, request IDs and safe logging (never log resume contents, tokens or secrets).
6. Decide and document the deployment environment and supported Node/PostgreSQL versions.

Exit criteria: clean install, database migration, typecheck, tests, lint and production build all pass on the same commit.

### Phase 1 — Security and multi-tenant core
Priority: P0. Required before real candidate data.
1. Implement authentication using a maintained auth library; secure cookies, session rotation, logout and account recovery.
2. Add server-side workspace membership and role checks. Every query must be scoped to the authenticated user/workspace.
3. Add ownership tests proving one user cannot read or mutate another user's facts, documents, jobs or applications.
4. Protect state-changing routes with origin/CSRF protections, rate limits and payload limits.
5. Store AI credentials only server-side using encrypted secrets; never expose provider keys to the browser.
6. Add SSRF-safe URL fetching: allowlisted schemes, DNS/IP validation, redirect revalidation, private/link-local address blocking and strict time/size limits.
7. Add privacy controls: data export, deletion, retention rules and safe audit events.

Exit criteria: security tests demonstrate tenant isolation; no unauthenticated route can access or mutate private records; independent security review completed.

### Phase 2 — Real candidate workspace and persistent CRUD
Priority: P0/P1.
1. Implement profile/fact CRUD with evidence source, verification state and edit history.
2. Implement job save/import, normalized identity, source metadata and freshness timestamps.
3. Implement application CRUD, status history, reminders and notes.
4. Implement document versioning and interview records.
5. Use Prisma transactions for status + event writes and event reconciliation.
6. Add pagination, filtering, search and ownership-aware indexes.

Exit criteria: candidate can manage profile, saved jobs, applications and interview records across sessions, with automated integration tests.

### Phase 3 — Resume studio and document pipeline
Priority: P1.
1. Import text-based PDF/DOCX into normalized text. Current flow deliberately discards the source binary after extraction; add private original-file storage and malware scanning only with configured infrastructure and tested retention controls.
2. Map recognizable parsed fields into editable sections and import candidate facts as unverified; require candidate review before marking facts verified.
3. Create structured resume sections and versions.
4. Add AI tailoring using only verified facts, with every generated claim linked to evidence IDs.
5. Run factuality audit and ATS diagnostics after every draft; require human review of warnings.
6. Generate accessible PDF/DOCX exports and preserve document versions.
7. Add cover-letter drafting using the same evidence and review contract.

Exit criteria: a user can upload, review, tailor, fact-check, revise and export a resume without invented claims or data leakage.

### Phase 4 — Reliable job discovery and enrichment
Priority: P1.
1. Turn Greenhouse/Lever/Ashby connectors into scheduled ingestion jobs.
2. Add connector configuration, company/board registry, source health and rate-limit handling.
3. Normalize descriptions, requirements, location, seniority, salary where available and posting dates.
4. Add duplicate resolution with explainable match reasons and reversible merges.
5. Track last-seen time, closure status and freshness; never imply a stale post is live.
6. Add safe external fetch policy and quarantine suspicious postings.

Exit criteria: repeatable ingestion with retries, deduplication, freshness indicators and measurable connector reliability.

### Phase 5 — Matching quality and explainability
Priority: P1.
1. Expand synonym/skill taxonomy with versioned aliases and occupation-specific mappings.
2. Separate explicit evidence, inferred transferable skills and unknown data. Do not silently convert inference into a match.
3. Add tests for seniority, location, experience, must-have blockers, missing data and contradictory profile data.
4. Build a labeled evaluation set with consent and human review; report precision/recall and calibration by role family.
5. Tune weights only against evaluation data; retain explanations and confidence intervals/uncertainty.
6. Make user preferences adjustable and show why a role was recommended.

Exit criteria: documented evaluation results by role family; no claim that a heuristic score predicts hiring outcomes.

### Phase 6 — Application workflow and interview preparation
Priority: P1/P2.
1. Build application board and detail page on persistent data.
2. Add reminders, follow-up tasks, interview schedules and event timeline.
3. Add interview prep from job description and verified candidate facts.
4. Generate practice questions, answer outlines and feedback; never invent candidate experience.
5. Add user-controlled application packet review and export.
6. If browser assistance is added, require explicit confirmation before external submission and keep an audit trail.

Exit criteria: end-to-end application lifecycle from saved job to interview/offer/rejection with user-controlled actions.

### Phase 7 — Career development and learning plans
Priority: P2.
1. Identify skill gaps from target-role requirements and verified candidate evidence.
2. Recommend learning resources with source, cost and time commitment.
3. Generate realistic weekly plans with user-adjustable workload.
4. Track completed projects/certifications as candidate evidence.
5. Recalculate match insights as verified skills change.

Exit criteria: learning plan updates from actual candidate progress and does not claim unearned skills.

### Phase 8 — Production readiness and launch
Priority: P0 before public launch; can run in parallel after Phase 1.
1. Staging and production environments, CI/CD approvals and rollback plan.
2. Managed PostgreSQL, private object storage, Redis/worker infrastructure and encrypted backups.
3. Monitoring, error reporting, uptime checks, structured logs and alerting.
4. Dependency/license scanning, secret scanning, SBOM and vulnerability response.
5. Accessibility, browser/device compatibility, load testing and disaster recovery drills.
6. Privacy policy, terms, data retention and user support processes.
7. Final penetration test and production-readiness review.

Exit criteria: documented operations, tested restore/rollback, security sign-off and privacy controls.

## 5. Architecture approach

Use a modular monolith first; avoid premature microservices.
- UI: Next.js App Router, server components and accessible form components.
- API: route handlers with Zod contracts; shared service layer owns business rules.
- Domain modules: identity, candidate, jobs, matching, resume, applications, interviews, learning, AI and audit.
- Data: PostgreSQL + Prisma; migrations are version-controlled.
- Async: Redis + BullMQ only when ingestion, parsing or AI jobs need durable background execution.
- Files: private object storage with short-lived signed access; never public resume URLs.
- AI: provider-independent adapter, strict JSON schemas, timeout/retry/budget controls, redaction and evidence references.
- Observability: request IDs, metrics and redacted logs.
- Testing: unit tests for pure engines, integration tests with a real test database, API contract tests and Playwright end-to-end flows.

Keep core matching, deduplication, ATS and fact-audit logic deterministic and testable. Use AI for language generation and assistance, not as the authority for candidate truth or application submission.

## 6. Critical risks and mitigations

| Risk | Why it matters | Mitigation |
| --- | --- | --- |
| No complete auth/tenant enforcement | Cross-user exposure of resumes and personal data | P0 auth + ownership checks + isolation tests |
| Heuristic match scores | Could mislead candidates | Clear explanations, uncertainty, labeled evaluation |
| Resume hallucination | False qualifications damage trust | Fact IDs per claim, numeric/date checks, human review |
| Prompt injection in job posts | Untrusted text may manipulate AI workflows | Treat postings as data, isolate prompts, tool allowlists |
| Unsafe URL fetching | SSRF and private network access | Strict URL/IP/redirect policy |
| Stale job listings | Wasted candidate time | Freshness timestamps, source health and closure checks |
| Unreviewed automated applications | Consequential action without user intent | Explicit candidate approval and audit trail |
| Public repository | Accidental exposure of secrets/data | No real candidate data or keys in commits; secret scanning |

## 7. Definition of done

A module is not "complete" merely because a helper function exists. Mark it complete only when it has:
1. Domain contract and validation.
2. Persistent service integration where applicable.
3. Authentication and tenant authorization.
4. User-facing workflow.
5. Unit and integration tests.
6. Error, retry and observability behavior.
7. Documentation and operational notes.
8. Verified CI on the same commit.

## 8. Immediate next sprint

Recommended order:
1. Verify latest API commits' CI.
2. Add route-level tests for matching, resume tailoring and application reconciliation.
3. Add auth and tenant isolation before exposing persisted candidate data.
4. Add Prisma migration and database-backed profile/application services.
5. Connect the dashboard to those authenticated services.
6. Start secure resume upload/parse only after auth and private storage are ready.

This order reduces the largest risk first: the product currently has useful deterministic engines and preview APIs, but not yet the complete secure multi-user application around them.


## 9. Implementation update — 18 December 2026

The authentication foundation has now moved beyond schema-only work:
- Signup/login/logout/current-user routes and a user-facing login/signup screen exist.
- Sessions are stored as token digests and delivered in HttpOnly cookies.
- Signup creates a private workspace and owner membership.
- Email-keyed database rate limits protect signup/login attempts.
- `/match` and `/tools` pages and the existing analysis API routes require authentication.
- Candidate profile GET/PATCH and candidate fact GET/POST/PATCH/DELETE APIs are implemented with per-user predicates.
- A profile page supports editing a display name, recording career facts, and marking/unmarking facts as user-verified.
- Dashboard navigation exposes the profile workspace to signed-in users.

This is a meaningful Phase 1/2 increment, not completion of those phases. Remaining P0 work includes per-IP abuse protection designed for the actual proxy topology, password recovery and email verification, robust CSRF protection, tenant-isolation audits for every persistent data route, automated cross-user access tests, and independent security review. Job/application/document persistence workflows, secure file storage, and full resume export remain incomplete.

The profile/facts APIs do not prove the truth of a fact; the verification flag records the candidate's review state. The app must never present user-marked facts as independently authenticated credentials.


## 10. Application tracker increment — 18 December 2026

Persistent application tracking is now available for signed-in users:
- `GET/POST /api/applications` lists and creates applications for the current user only.
- `PATCH/DELETE /api/applications/:id` updates/deletes only records owned by the current user.
- Creation and initial status-event writes share a database transaction.
- Status updates use the domain transition graph, optimistic concurrency checks, and transactional event history.
- `/applications` provides a basic user-facing tracker with create, status update, and delete actions.

This is the first persistent application workflow, not the full lifecycle module. Interview CRUD, reminders/notifications, linked job records with workspace membership checks, import/reconciliation persistence, pagination and integration tests remain outstanding.


## 11. Interview planner and auth hardening — 18 December 2026

- Added user-scoped interview list/create/update/delete endpoints nested under an application. Interview reads and writes verify ownership through the parent application.
- Added `/interviews` planner UI for scheduling interview types, date/time, location and preparation notes.
- State-changing API requests now require an explicit same-origin `Origin` header, with `APP_ORIGIN` for reverse-proxy deployments.
- Added optional IP throttling for signup/login only when `TRUSTED_CLIENT_IP_HEADER` is configured to a single-IP header overwritten by a trusted reverse proxy. Email-keyed limits remain active independently.
- Added unit tests for origin validation and trusted-proxy IP extraction.

Remaining identity and production gaps include password reset, email verification, MFA, session rotation/management, expired-session cleanup, deployment-specific proxy configuration and independent security review. Interview reminders/notifications and end-to-end tenant-isolation tests are also still outstanding.


## 12. Current implementation status correction — 18 December 2026

This section supersedes any earlier roadmap statements above that describe authentication or persistent CRUD as schema-only/not implemented. Current repository state includes:

- Signup/login/logout/current-user endpoints; scrypt password hashes; random session tokens stored only as SHA-256 digests; HttpOnly session cookies; email-keyed rate limits and optional trusted-proxy IP throttling.
- Explicit same-origin checks for state-changing routes and configurable public origin.
- Authenticated profile and candidate-fact APIs/UI with per-user ownership predicates. The `verified` flag records candidate review only; it is not independent credential verification.
- Authenticated application CRUD with transactional status-event history and optimistic concurrency checks.
- Interview CRUD APIs scoped through the owning application, plus `/interviews` planner UI.
- Private text-based document CRUD APIs and `/documents` UI. Authenticated PDF/DOCX uploads (5 MB limit, file signature checks and bounded DOCX ZIP inspection) store under per-user random keys using an S3-compatible private-storage adapter; owner-authorized original download is available. Text drafts export to generated PDF/DOCX. These require configured private object storage and fresh CI verification. The upload route fails closed unless private ClamAV scanning returns clean. Production still needs a private-network ClamAV service with signature updates/monitoring, full text extraction from uploaded files, uploaded-file conversion, and historical snapshots.
- CI workflow now validates Prisma, applies migrations to a disposable PostgreSQL service, typechecks, tests, lints and builds. Verified on commit `09b1af14c8982b40b4bf25a0b02a0ba559abeb11`: GitHub Actions run 171 completed successfully. PostgreSQL service initialization, Prisma validation, client generation, migration deployment, TypeScript typecheck, Vitest, ESLint and production build all passed in the same run.

Still not complete: password reset/email verification/MFA; session management and expiry cleanup; comprehensive cross-user integration tests; workspace role authorization for shared job records; job persistence and user-facing connector manager; resume file import/export and private object storage; full document history; reminders; learning plans; production deployment and independent security review. This repository is an active development build, not a production-ready service.

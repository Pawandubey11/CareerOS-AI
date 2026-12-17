# Production-readiness audit

**Repository:** Pawandubey11/CareerOS-AI  
**Audit date:** 18 December 2026  
**Scope:** Static review of the current `main` branch and latest GitHub Actions run. This is not a penetration test or independent security assessment.

## Verified baseline

GitHub Actions run 171 on commit `09b1af14c8982b40b4bf25a0b02a0ba559abeb11` completed successfully. The same run passed PostgreSQL service initialization, Prisma validation, client generation, migration deployment, TypeScript typecheck, Vitest, ESLint and Next.js production build.

This establishes a green CI baseline only. It does not establish production security, deployment readiness, or correct behavior under real infrastructure.

## Confirmed high-priority gaps

### 1. Request boundary hardening is inconsistent

Several authenticated JSON POST endpoints parse request bodies directly without a shared explicit same-origin/content-type/streamed-byte-limit guard:

- `/api/applications/reconcile`
- `/api/jobs/deduplicate`
- `/api/jobs/inspect`
- `/api/match/preview`
- `/api/resume/ats-check`
- `/api/resume/check`
- `/api/resume/tailor`

Some other write endpoints check `Content-Length`, but that header can be absent or untrusted. A streaming body-size limit is still required to enforce actual bytes read. All mutating routes should share one tested request-boundary utility and consistent error responses.

### 2. Tenant-isolation verification is incomplete

Many user-owned queries use `userId` predicates, and interview routes verify ownership through their parent application. However, a complete route-by-route ownership audit and automated cross-user integration suite has not been established. Workspace-scoped job records and workspace role authorization remain particularly important before shared job data is enabled.

### 3. Authentication lifecycle is incomplete

Current auth uses scrypt password hashes, opaque random session tokens stored as digests, HttpOnly cookies, and database rate limits. Still missing are email verification, password reset/recovery, MFA, session management/revocation UI, session rotation policy, expiry cleanup, and a reviewed account lifecycle.

### 4. Operational protections are not yet evidenced

No production deployment, staging environment, external secret manager, private object storage, durable worker service, monitoring/alerting, tested backup restoration, incident response process, load test, accessibility audit, or independent penetration test has been evidenced in this repository review.

### 5. Product workflow gaps

Private text drafts exist, but binary resume upload, malware/type validation, private object storage, parsing, PDF/DOCX export and historical document snapshots are absent. Job ingestion is not yet a durable scheduled workflow. Interview reminders, learning plans, and a complete AI review workflow remain outstanding.

## Required order of work

1. Standardize and test request origin, content-type, streamed body-size limits, and safe error handling across every write API.
2. Complete route-by-route user/workspace authorization review and cross-user integration tests.
3. Complete account recovery, email verification, session lifecycle and abuse controls.
4. Add integration tests against disposable PostgreSQL and end-to-end tests for signup through document/application workflows.
5. Add secure file storage and document import/export only after storage and upload threat controls are in place.
6. Add production deployment configuration, secrets, monitoring, backups, restore/rollback drills and operational runbooks.
7. Complete accessibility, load, dependency/license, secret and independent security assessments before public launch.

## Release decision

**Not production-ready.** Do not use real candidate resumes, identity documents, passwords reused elsewhere, or production credentials in this development build. A successful CI run is necessary but not sufficient for launch.

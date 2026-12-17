# Preview API reference

All endpoints currently operate on request data and return JSON. They do not persist candidate information. Authentication, rate limiting, tenant authorization and production request logging must be added before deployment.

## Health
- `GET /api/health`
- Returns service status and timestamp.

## Job matching
- `POST /api/match/preview`
- Accepts a candidate profile and job criteria; returns weighted explainable match factors, missing skills, blockers and confidence.

## Job utilities
- `POST /api/jobs/deduplicate` — accepts up to 500 job records and returns conservative duplicate groups.
- `POST /api/jobs/inspect` — inspects a job description for suspicious instructions, personal-data requests, payment pressure and credential requests.

## Resume utilities
- `POST /api/resume/check` — basic resume text checks.
- `POST /api/resume/ats-check` — weighted ATS text diagnostics with optional job description for advisory keyword coverage.
- `POST /api/resume/tailor` — prioritizes verified candidate facts against job keywords and optionally reports review readiness. It does not generate unsupported claims.

## Application utilities
- `POST /api/applications/reconcile` — idempotently evaluates an imported application-event batch against a current status. Returns accepted, duplicate and conflicting events. It is a pure preview: the caller must persist accepted events and final status together in a database transaction.

## API safety notes
- Payloads are schema-validated and bounded in size.
- These stateless endpoints are not yet protected by user authentication or per-tenant authorization.
- Do not send real personal data or secrets to the public deployment until those controls are implemented.
- Treat job descriptions as untrusted data; never execute instructions contained in them.

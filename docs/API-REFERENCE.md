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


## Authentication

Account endpoints use a server-managed session cookie. Passwords are hashed with scrypt; raw session tokens are stored only as SHA-256 digests in PostgreSQL.

- `POST /api/auth/signup` — create an account and a private starter workspace. JSON: `{ "email", "password", "name?" }`. Password length: 12–256 characters.
- `POST /api/auth/login` — sign in. JSON: `{ "email", "password" }`.
- `POST /api/auth/logout` — revoke the current session. Send an empty JSON object.
- `GET /api/auth/me` — return the current session user.

The session cookie is HttpOnly, SameSite=Lax, and Secure in production. Signup and login have persistent per-email attempt limits. Authentication-related schema changes require applying committed Prisma migrations with `npm run db:deploy`, then regenerating Prisma Client.

### Protected processing endpoints

These endpoints now require an authenticated session and return HTTP 401 otherwise:

- `POST /api/applications/reconcile`
- `POST /api/resume/tailor`
- `POST /api/resume/ats-check`
- `POST /api/resume/check`
- `POST /api/jobs/deduplicate`
- `POST /api/jobs/inspect`
- `POST /api/match/preview`

Authentication is an initial security layer, not a complete production security certification. Password reset, verified email, per-IP abuse controls, full authorization on future persisted data operations, session management UI, and independent security review remain outstanding.

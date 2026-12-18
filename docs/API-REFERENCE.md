# API reference

The API includes authenticated workspace operations and stateless analysis previews. Production readiness still requires a broader tenant-isolation audit, monitoring, lifecycle controls and independent security review.

## Health
- `GET /api/health`
- Returns service status and timestamp.

## Job matching
- `POST /api/match/preview`
- Accepts a candidate profile and job criteria; returns weighted explainable match factors, missing skills, blockers and confidence.

## Job discovery and utilities
- `GET /api/jobs/discover` — list saved jobs in the signed-in user's first workspace, including extracted requirements.
- `POST /api/jobs/discover` — discover and persist jobs from a public Greenhouse, Lever or Ashby board, or the public Remote OK and Arbeitnow feeds. JSON: `{ "provider": "GREENHOUSE|LEVER|ASHBY|REMOTEOK|ARBEITNOW", "board?": "public-board-slug" }`. Company ATS sources require a slug; global feeds do not. The route never fetches a user-supplied URL and upserts provider IDs.
- Enrichment is deterministic and advisory: HTML cleanup, skill/experience/education phrase extraction, remote-language and employment-type hints. It does not infer candidate qualifications or salary.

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
- `POST /api/auth/email-verification/request` and `/confirm` — send and consume single-use email verification links.
- `POST /api/auth/password-reset/request` and `/confirm` — send and consume single-use password reset links; successful reset revokes all sessions.
- `GET/DELETE /api/auth/sessions` and `DELETE /api/auth/sessions/:id` — list/revoke active sessions.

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

Authentication is an initial security layer, not a complete production security certification. MFA, stronger distributed per-IP abuse controls, and independent security review remain outstanding. Email verification can be enforced with `REQUIRE_EMAIL_VERIFICATION=true`; SMTP must be configured for verification and recovery messages.


## Candidate workspace APIs

### `GET /api/profile`
Returns the signed-in user's basic profile, up to 100 of their candidate facts, and their workspace memberships. Requires a valid session.

### `PATCH /api/profile`
Updates the signed-in user's display name. Requires same-origin JSON and a valid session.

### `GET /api/facts`
Lists only the authenticated user's candidate facts. Optional `category` query parameter filters by category.

### `POST /api/facts`
Creates a candidate fact with `category`, JSON-object `value`, optional `sourceType` and optional `sourceLabel`. The value is size-limited. New facts are unverified by default.

### `PATCH /api/facts/:id` and `DELETE /api/facts/:id`
Update or delete only a fact owned by the current user. Verification is a user review state, not independent credential validation.

## Application tracker APIs

### `GET /api/applications`
Lists only the authenticated user's applications, with recent status events and interview records.

### `POST /api/applications`
Creates an application using `company`, `roleTitle`, optional `jobUrl`, optional `notes`, and optional initial `status`. Creation and initial status event are committed in one database transaction.

### `PATCH /api/applications/:id`
Updates application details and/or status. Status changes must follow the explicit transition graph in `src/lib/applications/status.ts`. The update uses an optimistic concurrency predicate and writes the status event in the same transaction.

### `DELETE /api/applications/:id`
Deletes only an application owned by the current user. Related events/interviews are removed by database cascade.


## Interview APIs

### `GET/POST /api/applications/:id/interviews`
Lists interviews for an application owned by the signed-in user, or creates an interview with type, optional schedule, location and preparation notes. Creation requires same-origin JSON and a valid session.

### `PATCH/DELETE /api/applications/:id/interviews/:interviewId`
Updates or deletes only an interview belonging to the specified application and an application owned by the signed-in user. Supports interview type, scheduled date/time, location and notes.


## Private document APIs

### `GET/POST /api/documents`
Lists the authenticated user's private text drafts or creates a draft with `kind`, `title` and `contentText`. The text body is limited to 100,000 characters. No uploaded binary files are accepted by this endpoint.

### `PATCH/DELETE /api/documents/:id`
Updates or deletes only a document owned by the current user. Each successful edit increments the document version counter. This is a current-version counter, not a full historical snapshot store.

The `/documents` page provides text-draft creation, editing and deletion. Uploaded originals can be downloaded; text drafts can be exported to PDF or DOCX. Uploaded binary files are not converted.


## Resume file storage and exports

### `POST /api/documents/upload`
Authenticated multipart upload with `file` and `title` fields. Accepts PDF and DOCX only, max 5 MB. The API detects file signatures; DOCX archives are checked for required package entries and bounded entry count/uncompressed size. Files are stored under random user-prefixed keys in a private S3-compatible bucket; bucket public access must remain disabled. The route returns 503 when storage is not configured. The hosting proxy must enforce a strict request-body limit (at most 6 MB) before the application parses multipart data. Every upload must pass a ClamAV INSTREAM scan over a private network before storage; uploads fail closed with HTTP 503 if the scanner is unavailable or does not return a clean result. Configure `CLAMAV_HOST` and `CLAMAV_PORT`. Do not expose the ClamAV daemon publicly.

### `GET /api/documents/:id/download`
Downloads the original uploaded file only when the document belongs to the current user. Responses are private/no-store and include `nosniff`.

### `GET /api/documents/:id/export?format=pdf|docx`
Generates a PDF or DOCX file from an owned text draft. It does not convert an uploaded binary file. Exports are private/no-store and are not persisted.

Configure `OBJECT_STORAGE_ENDPOINT`, `OBJECT_STORAGE_REGION`, `OBJECT_STORAGE_BUCKET`, `OBJECT_STORAGE_ACCESS_KEY`, and `OBJECT_STORAGE_SECRET_KEY` as server-side secrets. Use HTTPS in production, private bucket policies, encryption, lifecycle/retention rules, and least-privilege credentials. Object storage is not provisioned by this repository. Deletion removes the database record and attempts object cleanup; monitor `storageCleanupPending` responses and configure lifecycle cleanup for orphaned objects.


## Career workspace APIs

### `GET/POST /api/workspace/:resource`
Supported resources are `contacts`, `tasks`, `notes`, and `stories`. Every operation is scoped to the signed-in user. POST creates a contact, task, note, or STAR interview story with resource-specific validation and bounded text fields.

### `PATCH/DELETE /api/workspace/:resource/:id`
Updates or deletes only an item owned by the current user. Task completion is represented by `completedAt`.

## Calendar export

### `GET /api/calendar`
Returns an authenticated, private/no-store iCalendar file containing scheduled interviews and incomplete tasks with due dates. Import the downloaded `.ics` file into a calendar client. This is a one-way export, not live Google Calendar synchronization.

## Session management

### `GET /api/auth/sessions`
Lists the signed-in user's active sessions with creation/expiry times and marks the current session. Session secrets are never returned.

### `DELETE /api/auth/sessions`
Revokes the current session.

### `DELETE /api/auth/sessions/:id`
Revokes a session owned by the signed-in user.


See `docs/ACCOUNT-RECOVERY.md` for SMTP configuration and account lifecycle behavior.

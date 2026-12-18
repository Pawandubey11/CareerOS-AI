# Authentication and candidate-data implementation status

Last reviewed: 18 December 2026.

## Implemented foundation

- Signup, login, logout and current-session endpoints.
- Single-use email verification and password-reset tokens stored only as SHA-256 digests, with 30-minute expiry.
- SMTP-based verification/reset email delivery and user-facing resend/forgot/reset screens. `REQUIRE_EMAIL_VERIFICATION=true` enforces verification before sign-in.
- Password reset revokes all existing sessions for the account.
- Password hashing and verification with Node.js scrypt, per-password random salt and constant-time digest comparison.
- Persisted sessions with SHA-256 token digests; raw tokens are held only in an HttpOnly cookie.
- Cookie flags: HttpOnly, SameSite=Lax, path=/, Secure in production; seven-day expiry and explicit revocation.
- Signup provisions a private workspace and OWNER membership transactionally.
- Database-backed per-email rate limits for signup and login, plus optional IP limits when a trusted reverse proxy header is explicitly configured.
- State-changing API requests require an explicit same-origin `Origin` header; `APP_ORIGIN` supports deployments behind a reverse proxy.
- JSON content-type and same-origin checks on auth and candidate-data writes.
- Protected `/match` and `/tools` page layouts; existing analysis APIs require an authenticated session.
- `/api/profile` GET/PATCH and `/profile` UI for basic profile details.
- `/api/facts` GET/POST and `/api/facts/[id]` PATCH/DELETE. All fact reads and mutations include the authenticated user's `userId` in the database predicate.
- Candidate fact payloads are validated and size-limited; verification timestamps are set/cleared with the verification state.
- Dashboard links to the candidate profile for signed-in users.

## Important security boundaries and gaps

This is an actively developed foundation, not a production-ready identity or career-data platform.

- Per-IP limits activate only when `TRUSTED_CLIENT_IP_HEADER` is configured to a single-IP header that a trusted reverse proxy overwrites. Without that deployment configuration, rate limits remain per normalized email. Never trust arbitrary client-supplied `X-Forwarded-For` values.
- MFA, session rotation and scheduled expired-session cleanup are not implemented. A session list/revocation UI exists at `/security/sessions`; users can revoke other sessions and the current session.
- State-changing APIs reject missing or cross-origin `Origin` headers. Configure `APP_ORIGIN` to the public application origin when running behind a reverse proxy, and verify this behavior in the deployed topology.
- Continue auditing all job/application/document APIs so every persistent query is scoped by authenticated ownership and workspace membership. Authentication alone is not authorization.
- Candidate facts are user-scoped. A fact marked verified is a user assertion; the application does not independently validate uploaded certificates or credentials.
- Private S3-compatible document storage and mandatory fail-closed ClamAV scanning are implemented, but production bucket policy, key rotation, retention, object backup and operational monitoring remain deployment responsibilities.
- No independent penetration test or privacy review has been completed.

## Database setup

Configure `DATABASE_URL`, `APP_ORIGIN`, SMTP settings and the public app URL for the deployment. Set `REQUIRE_EMAIL_VERIFICATION=true` only after testing SMTP delivery. If and only if a trusted reverse proxy overwrites a single-IP header, configure `TRUSTED_CLIENT_IP_HEADER` to that header name. Then run:

```bash
npm install
npm run db:deploy
npm run db:generate
npm run typecheck
npm test
npm run lint
npm run build
```

CI validates the Prisma schema and generates the client. A successful CI run does not apply migrations to a production database. Back up the database before applying migrations in a real environment.

## Safe-use guidance

Do not add real candidate documents, identity details, or production API credentials to this public development repository. Use test data until tenant isolation, deployment controls, account recovery, storage security and an independent security review are complete.

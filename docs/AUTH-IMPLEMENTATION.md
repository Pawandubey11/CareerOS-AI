# Authentication and candidate-data implementation status

Last reviewed: 18 December 2026.

## Implemented foundation

- Signup, login, logout and current-session endpoints.
- Password hashing and verification with Node.js scrypt, per-password random salt and constant-time digest comparison.
- Persisted sessions with SHA-256 token digests; raw tokens are held only in an HttpOnly cookie.
- Cookie flags: HttpOnly, SameSite=Lax, path=/, Secure in production; seven-day expiry and explicit revocation.
- Signup provisions a private workspace and OWNER membership transactionally.
- Database-backed per-email rate limits for signup and login.
- JSON content-type and same-origin checks on auth and candidate-data writes.
- Protected `/match` and `/tools` page layouts; existing analysis APIs require an authenticated session.
- `/api/profile` GET/PATCH and `/profile` UI for basic profile details.
- `/api/facts` GET/POST and `/api/facts/[id]` PATCH/DELETE. All fact reads and mutations include the authenticated user's `userId` in the database predicate.
- Candidate fact payloads are validated and size-limited; verification timestamps are set/cleared with the verification state.
- Dashboard links to the candidate profile for signed-in users.

## Important security boundaries and gaps

This is an actively developed foundation, not a production-ready identity or career-data platform.

- Rate limits are per normalized email only. Per-IP or network-level abuse protection requires a deployment-specific trusted-proxy design; do not trust arbitrary `X-Forwarded-For` values.
- Password reset, email verification, MFA, session rotation, concurrent-session management and scheduled expired-session cleanup are not implemented.
- The origin helper permits requests with no `Origin` header. Review CSRF behavior against the final deployment and add a robust CSRF strategy before production.
- Existing job/application/document APIs must be audited so every persistent query is scoped by both authenticated ownership and workspace membership. Authentication alone is not authorization.
- Candidate facts are user-scoped. A fact marked verified is a user assertion; the application does not independently validate uploaded certificates or credentials.
- No secure file upload/object-storage pipeline, malware scanning or document parser is implemented.
- No independent penetration test or privacy review has been completed.

## Database setup

Configure `DATABASE_URL` for PostgreSQL, then run:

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

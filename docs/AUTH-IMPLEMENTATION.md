# Authentication foundation — implementation status

This commit adds the first authentication primitives, not a complete account system.

## Implemented

- Password hashing and verification using Node.js scrypt with a per-password random salt.
- Constant-time comparison for derived password hashes.
- A persisted `AuthSession` table with SHA-256 token digests; raw bearer tokens are only sent in an HttpOnly cookie.
- Session cookie flags: HttpOnly, SameSite=Lax, path-scoped, and Secure in production.
- Session expiry and explicit revocation helpers.
- A Prisma migration and unit tests for password hashing.

## Not yet implemented — do not treat the app as production-authenticated

- Signup, login, logout routes and user-facing forms.
- Password reset and email verification.
- Login/signup rate limiting, abuse detection, and account lockout policy.
- CSRF/origin checks for state-changing endpoints.
- Protected route/API middleware and authorization enforcement.
- Per-user authorization on every existing API and database query.
- Session rotation, concurrent-session management, and scheduled cleanup of expired sessions.
- Security review and end-to-end multi-user isolation tests.

The existing APIs are not automatically protected by these helpers. Do not put real candidate records or credentials into this deployment until all missing controls are implemented and tested.

## Migration and verification

Run `npm run db:deploy` in an environment with the intended PostgreSQL database, then run `npm run db:generate`, `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build`.

The GitHub Actions result is the verification source for commits pushed through the GitHub connector; no local CLI execution is implied.

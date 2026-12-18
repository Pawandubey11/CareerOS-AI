# Email verification and password recovery

CareerOS supports one-time email verification and password-reset links. Tokens are generated with a cryptographically secure random source; only SHA-256 token digests are stored in PostgreSQL. Both token types expire after 30 minutes and are single-use. Completing a password reset revokes every active session for that account.

## SMTP configuration

Configure these server-side variables:

- `SMTP_HOST`
- `SMTP_PORT` (587 for STARTTLS or 465 for implicit TLS)
- `SMTP_USER` and `SMTP_PASS` when the SMTP relay requires authentication
- `SMTP_FROM`
- `NEXT_PUBLIC_APP_URL` or `APP_ORIGIN` as the public application base URL

Production email links require HTTPS. Never commit SMTP credentials.

Set `REQUIRE_EMAIL_VERIFICATION=true` to prevent unverified accounts from signing in. When enabled, signup sends a verification link and does not create a session until the address is verified. Existing accounts can request a verification email at `/verify-email`.

## User flows

- `/verify-email` requests or confirms email verification.
- `/forgot-password` requests a password reset.
- `/reset-password` consumes a one-time reset link and requires a new password of at least 12 characters.

Reset requests return a generic response to avoid disclosing whether an account exists. Configure SMTP and test delivery before enabling required verification in production.

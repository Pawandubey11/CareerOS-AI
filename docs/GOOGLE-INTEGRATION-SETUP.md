# Google Gmail and Calendar integration setup

## Environment

Set these server-only environment variables:

- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REDIRECT_URI` — exact registered callback, e.g. `https://your-domain.example/api/integrations/google/callback`
- `OAUTH_TOKEN_ENCRYPTION_KEY` — 32 random bytes encoded as 64 hexadecimal characters

Generate a key with `openssl rand -hex 32`. Never commit secrets or expose them through `NEXT_PUBLIC_*` variables.

## Google Cloud configuration

1. Create/select a Google Cloud project and configure its OAuth consent screen.
2. Create a Web application OAuth client.
3. Add the exact redirect URI from `GOOGLE_REDIRECT_URI`.
4. Enable Gmail API and Google Calendar API.
5. Add scopes `gmail.readonly`, `gmail.compose` and `calendar.events` (plus OpenID identity scopes).
6. Complete Google's verification/testing requirements before production use.

## Implemented behavior

- `/integrations` lets a signed-in user connect/disconnect Google.
- OAuth state is random, short-lived and stored in an HttpOnly SameSite cookie.
- Access and refresh tokens are encrypted with AES-256-GCM before database storage.
- Gmail endpoint reads recent message metadata/snippets and locally classifies likely application/interview messages. The draft endpoint creates a plain-text Gmail draft only; CareerOS has no send endpoint and never sends the message. The compose scope is broader than draft creation alone, so users must review the OAuth consent carefully.
- Calendar endpoint reads upcoming primary-calendar events and can create a user-requested event. The application tracker can also add the next upcoming interview to Google Calendar and store the returned event ID/URL on that interview.
- Token refresh uses the stored encrypted refresh token.

## Operational cautions

Use HTTPS in production, restrict OAuth redirect URIs, keep Google credentials server-side, rotate encryption keys with a planned re-encryption process, and revoke access in the Google Account security page when needed. Google OAuth consent-screen verification may be required for external users. Existing connections must reauthorize to grant the Gmail compose scope.

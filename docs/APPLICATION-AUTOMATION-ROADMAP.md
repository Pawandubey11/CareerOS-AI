# Application automation integration

## Current foundation

CareerOS contains discovery adapters for Greenhouse, Lever, Ashby, Remote OK and Arbeitnow; deterministic job-description enrichment; requirement matching; evidence-first resume tailoring; six resume themes; PDF/DOCX export; application tracking; SMTP account email; iCalendar export; and a Playwright browser helper.

## Application preparation and queue

- `POST /api/applications/:id/prepare` creates a synchronous preparation packet.
- `POST /api/applications/:id/queue` enqueues an idempotent preparation task in the existing `BackgroundTask` table.
- `GET /api/applications/:id/queue` returns only the signed-in user's recent task state and preparation result.
- `POST /api/internal/automation/worker` claims and processes up to five queued tasks per invocation.
- The worker requires `AUTOMATION_WORKER_SECRET` and a bearer token. `.github/workflows/application-worker.yml` invokes it every five minutes; `.github/workflows/job-discovery.yml` invokes saved-source discovery every six hours. Configure GitHub repository secrets `CAREEROS_APP_URL` and `AUTOMATION_WORKER_SECRET` for both workflows.
- Tasks have bounded retries (three attempts), an atomic claim transition, and persisted result/error data.
- `POST /api/jobs/discover/batch` discovers up to ten selected provider boards/feeds in one request, with per-source partial failure reporting and a 500-job persistence cap.
- `POST /api/jobs/discover/subscriptions` saves a user-owned source list for recurring discovery.
- `POST /api/internal/automation/discover` refreshes enabled subscriptions with a 500-job cap per run. A GitHub Actions workflow invokes it every six hours.
- `POST /api/jobs/:id/match` persists an advisory score using verified candidate facts.
- `POST /api/resume/tailor` supports opt-in AI tailoring. AI receives only verified facts read from the signed-in user's profile; each generated bullet/skill must cite supplied fact IDs.

## Browser assistance

- `npm run browser:assist -- <https-url>` opens an isolated browser and inventories visible field labels/types.
- `npm run browser:assist:fill -- <https-url> <approved-fields.json> --confirm-fill` fills only exact, uniquely matched, visible text-like fields from an explicit local mapping file.
- Exact host allowlisting via `BROWSER_ASSIST_ALLOWED_HOSTS` is required.
- Passwords, file uploads, hidden fields, checkboxes, radio buttons and submit controls are never touched. The helper never submits an application.

## Gmail and Google Calendar

- `/integrations` connects Google via OAuth Authorization Code + PKCE.
- Access/refresh tokens are encrypted with AES-256-GCM before database storage.
- Gmail integration reads recent message metadata/snippets, locally classifies likely application/interview messages, and can create plain-text drafts. It has no send endpoint.
- Calendar integration reads upcoming primary-calendar events, creates user-requested events, and links the next upcoming application interview to a stored Google event ID/URL.
- See `docs/GOOGLE-INTEGRATION-SETUP.md` for Google Cloud configuration and required environment variables.

## Upstream projects studied

- ApplyPilot: https://github.com/Pickle-Pixel/ApplyPilot — discovery, enrichment, scoring, tailoring and orchestration patterns.
- Dossier: https://github.com/AienTech/dossier — resume themes, Gmail-connected correspondence, application timeline and calendar workflows.

The integration adapts those patterns to CareerOS's Next.js/Prisma domain model. Any direct upstream code reuse must retain notices and comply with the applicable licenses.

## Automation boundary

The pipeline automates discovery, normalization, enrichment, scoring, document preparation and approved browser field preparation. It must not bypass employer anti-bot controls or silently send candidate personal data. Before an external submission, the candidate must verify role eligibility, every generated claim, screening answers, attachments and declarations, then personally confirm the final action. Employer terms and application rules take precedence.

## Remaining work

1. Configure GitHub Actions secrets and verify the scheduled worker against the deployed app; add monitoring/alerting for missed runs and repeated failures.
2. Build the full candidate-facing ranked job feed and one-click create-application UI around batch discovery and match assessments.
3. Add browser field mapping to the web UI (the current fill helper is local CLI-based).
4. Add Gmail thread-to-application linking and reply-draft generation from selected messages; Gmail sending remains disabled.
5. Add Google Calendar two-way sync/conflict handling and update detection for events edited outside CareerOS.
6. Add comprehensive E2E tests, tenant-isolation audit, production deployment configuration and operational runbooks.

## Not implemented

This does not automatically submit employer applications, bypass anti-bot controls, send Gmail messages, or provide a hosted scheduler. The candidate must personally complete and confirm the final employer submission.

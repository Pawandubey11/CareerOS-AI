# Application automation integration

## Current foundation

CareerOS contains discovery adapters for Greenhouse, Lever, Ashby, Remote OK and Arbeitnow; deterministic job-description enrichment; requirement matching; evidence-first resume tailoring; three resume themes; PDF/DOCX export; application tracking; SMTP account email; iCalendar export; and a local Playwright inspect-only helper.

## Application preparation and queue

- `POST /api/applications/:id/prepare` creates a synchronous preparation packet.
- `POST /api/applications/:id/queue` enqueues an idempotent preparation task in the existing `BackgroundTask` table.
- `POST /api/internal/automation/worker` claims and processes up to five queued tasks per invocation.
- The worker requires `AUTOMATION_WORKER_SECRET` and a bearer token. Schedule it externally (for example, a private cron job) to process tasks continuously.
- Tasks have bounded retries (three attempts), a claim transition to prevent concurrent processing, and persisted result/error data in the JSON payload.
- The task is scoped to an application and user; the worker reloads the application with an ownership predicate and reads verified facts only.

## Upstream projects studied

- ApplyPilot: https://github.com/Pickle-Pixel/ApplyPilot — discovery, enrichment, scoring, tailoring and orchestration patterns.
- Dossier: https://github.com/AienTech/dossier — resume themes, Gmail-connected correspondence, application timeline and calendar workflows.

The integration adapts those patterns to CareerOS's Next.js/Prisma domain model. Any direct upstream code reuse must retain notices and comply with the applicable licenses.

## Automation boundary

The pipeline automates discovery, normalization, enrichment, scoring, document preparation and browser navigation/inspection. It must not bypass employer anti-bot controls or silently send candidate personal data. Before an external submission, the candidate must verify role eligibility, every generated claim, screening answers, attachments and declarations, then personally confirm the final action. Employer terms and application rules take precedence.

## Next milestones

1. Add scheduled multi-source discovery with per-provider quotas, board registry and stale-posting checks.
2. Add persistent match assessments and ranked candidate job feed.
3. Expand resume design into configurable theme tokens, section ordering, typography and live preview while retaining ATS-friendly export.
4. Add browser-assisted field mapping and autofill only for candidate-reviewed, explicitly approved fields; keep final submission under candidate control.
5. Add Gmail OAuth with read-only application-message classification first, then reply drafts; sending requires explicit confirmation.
6. Add Google Calendar OAuth for interview event sync, with scoped permissions and conflict handling.
7. Add end-to-end tests, worker monitoring and deployment runbooks.

## Not implemented by this change

The worker is a pull endpoint and requires an external scheduler; no hosted scheduler is provisioned. This does not submit employer applications, establish Gmail OAuth, synchronize Google Calendar, or fill application forms. Existing SMTP account email and .ics export are not equivalent to Gmail/Calendar OAuth integrations.

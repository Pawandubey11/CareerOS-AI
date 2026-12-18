# Application automation integration

## Current foundation

CareerOS already contains job discovery adapters for Greenhouse, Lever, Ashby, Remote OK and Arbeitnow; deterministic job-description enrichment; requirement matching; evidence-first resume tailoring; three resume themes; PDF/DOCX export; application tracking; SMTP account email; iCalendar export; and a local Playwright inspect-only helper.

This integration adds an authenticated application-preparation endpoint:

- `POST /api/applications/:id/prepare`
- Loads only an application owned by the signed-in user.
- Uses only verified candidate facts.
- Produces a job-specific evidence-prioritized resume plan and cover-letter brief.
- Rejects non-HTTPS or credential-bearing employer links.
- Returns a review checklist and explicitly labels the workflow `CANDIDATE_CONFIRMED`.

## Upstream projects studied

- ApplyPilot: https://github.com/Pickle-Pixel/ApplyPilot
  - Relevant modules: discovery adapters, job-detail enrichment, scoring, resume tailoring and pipeline orchestration.
- Dossier: https://github.com/AienTech/dossier
  - Relevant modules: resume theme builder, Gmail-connected application correspondence, application timeline and calendar workflows.

The CareerOS implementation is adapted to its existing Next.js/Prisma domain model rather than importing either project's Python or desktop application runtime wholesale. Review each upstream license and preserve applicable notices when copying or modifying upstream source. This document is not a substitute for license compliance.

## Automation boundary

The pipeline can automate discovery, normalization, enrichment, scoring, document preparation and browser navigation/inspection. It must not bypass employer anti-bot controls or silently send candidate personal data. Before an external submission, the candidate must verify role eligibility, every generated claim, screening answers, attachments and declarations, then personally confirm the final action. A job board's terms and application rules take precedence.

## Next implementation milestones

1. Persist workflow runs and stage events using the existing BackgroundTask infrastructure with idempotency and retry limits.
2. Add scheduled discovery with per-provider quotas and stale-posting checks.
3. Expand resume design into configurable theme tokens, section ordering and live preview while preserving ATS-friendly export.
4. Add browser-assisted field mapping with an explicit field-by-field review screen; do not automate CAPTCHA or final submission.
5. Add Gmail OAuth for read-only application-message classification first, then draft replies; keep sending behind explicit user confirmation.
6. Add Google Calendar OAuth for interview event sync, with scoped permissions and conflict handling.

## Not implemented by this change

This change does not submit employer applications, run a background worker, establish Gmail OAuth, or synchronize Google Calendar. Existing SMTP account email and .ics export are not equivalent to Gmail/Calendar OAuth integrations.

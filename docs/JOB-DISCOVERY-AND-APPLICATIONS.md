# Job discovery and review-first application workflow

CareerOS connects to the public board APIs of Greenhouse, Lever and Ashby. Add a board using its slug from the employer careers page; the API does not accept arbitrary URLs. Results are normalized into the user's first workspace and upserted by provider plus external job ID.

## Enrichment

The deterministic enrichment pass:
- strips HTML and normalizes posting text;
- detects explicit employment type, remote language and broad seniority hints;
- extracts a conservative set of recognized skills and explicit experience/education phrases;
- stores extracted requirements separately for later matching.

Extraction is advisory. It does not infer salary when the posting does not state it, validate that a job is still open, or assert that a candidate has any extracted skill. Open the employer's original posting and verify freshness, eligibility, location, compensation and requirements.

## Review-first application preparation

The job card's Prepare application action creates a PLANNING application record with the employer URL and a reminder to review the posting. The employer page opens separately. CareerOS does not submit forms, bypass CAPTCHAs, create accounts, or send a resume/email to an employer automatically. Review the application, confirm every field and attachment, and perform the final submission yourself.

This avoids accidental or duplicate submissions and prevents unreviewed AI-generated statements or personal information from being sent externally. Any future browser-assist integration must preserve a visible human approval step before an external submission.

## API

- GET /api/jobs/discover — list jobs in the user's first workspace.
- POST /api/jobs/discover — JSON { "provider": "GREENHOUSE|LEVER|ASHBY", "board": "public-board-slug" }.
- POST /api/applications — create an application draft; status may be PLANNING.

Provider rate limits, public API availability and board naming are controlled by each employer/platform. Do not poll aggressively.


## Candidate-to-job matching

Authenticated `GET /api/jobs/:id/match` compares extracted job requirements with the signed-in user's saved candidate facts. The score is a weighted keyword-overlap indicator, not an eligibility decision or proof that a missing phrase is a missing skill. The comparison runs locally in CareerOS and does not send profile facts to an AI provider. Users should review the source posting and their actual experience before preparing an application.

## Browser-assisted workflow boundary

See [Browser-assisted applications](./BROWSER-ASSISTED-APPLICATIONS.md). The current release does not automate employer form submission. Future browser assistance is limited to preparing a draft for user review; the user remains responsible for final submission and confirmation.

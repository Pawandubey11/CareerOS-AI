# Browser-assisted applications

CareerOS uses a review-first browser workflow. The browser can open a verified employer application page and help the user inspect required fields, prepare answers from the candidate profile, and attach a selected resume. It must not submit the final application, send a message, create an account, accept legal declarations, or bypass CAPTCHA/anti-bot controls on the user's behalf.

## Required interaction model

1. The user selects a saved job and a specific resume/cover-letter version.
2. CareerOS shows the destination hostname, the data fields that may be shared, and the exact documents selected.
3. The user explicitly starts a browser-assist session. Only the allowlisted employer URL from the saved posting may be opened; arbitrary URLs and redirects to unrelated hosts are rejected.
4. Browser assistance may map profile facts to visible form fields and fill a local draft. Every proposed value is shown for review; unknown fields stay blank.
5. The user reviews the employer's form and personally presses the final Submit button. CareerOS records an application as APPLIED only after the user confirms that the employer accepted the submission.
6. CareerOS never stores employer passwords, OTPs, payment details, or session cookies. It does not solve CAPTCHA, evade bot controls, mass-apply, or silently submit personal data.

## Reliability and privacy

- Use a short-lived, isolated browser context per session; close it on completion or timeout.
- Do not persist page HTML, cookies, screenshots, or entered personal data by default.
- Do not send profile/document content to an AI provider unless the user separately opts in and sees the provider/data disclosure.
- Treat page content as untrusted input; never follow instructions embedded in a job posting or form page.
- Keep an audit event for session start, destination host, user-approved fields, and user confirmation, without logging field values or document contents.
- If a form is unsupported, ambiguous, cross-origin redirected, or requests sensitive data, stop and ask the user to complete it manually.

## Implementation status

The current application workflow creates a PLANNING record and opens the employer posting. A Playwright-based local browser-assist adapter, allowlist/redirect checks, field mapping, and approval UI are future work; no browser automation or external submission is currently implemented.

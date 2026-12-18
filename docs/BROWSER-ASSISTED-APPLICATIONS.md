# Browser-assisted applications

CareerOS provides a local, review-first Playwright browser helper. It opens an explicitly allowlisted public employer hostname in a temporary browser context and inventories visible form fields by label/type only. A separate opt-in command can fill visible text-like fields from a local, user-reviewed mapping file.

## Setup and inspect

1. Install project dependencies with `npm install`.
2. Install the Playwright Chromium browser on the machine that will run the helper: `npx playwright install chromium`.
3. Set `BROWSER_ASSIST_ALLOWED_HOSTS` to comma-separated exact hostnames that you have reviewed, for example `jobs.example.com,careers.example.org`.
4. Run `npm run browser:assist -- https://jobs.example.com/application`.

The hostname must match exactly. Only HTTPS URLs on the allowlist are accepted. The helper blocks non-HTTPS requests and literal local/private network destinations, uses a fresh non-persistent context, disables service workers and downloads, and prints visible field labels/types/required flags without reading their values.

## Explicitly approved text-field fill

Create a local JSON file with exact accessible labels and values that you personally reviewed:

```json
[
  { "label": "Full name", "value": "Your name" },
  { "label": "Email", "value": "you@example.com" }
]
```

Run:

```bash
npm run browser:assist:fill -- https://jobs.example.com/application ./approved-fields.json --confirm-fill
```

The command requires the explicit `--confirm-fill` flag and exact hostname allowlisting. It fills only uniquely matched, visible text/email/tel/url/search/textarea fields. Ambiguous or unsupported labels are skipped.

## Candidate-confirmed final submission

If you have reviewed the page, confirmed you meet the role and age eligibility requirements, completed all remaining fields and attachments yourself, and want the helper to click one uniquely identified final button, run:

```bash
npm run browser:assist:submit -- https://jobs.example.com/application ./approved-fields.json "Company | Role" --confirm-submit
```

The helper opens the allowlisted page, fills only the approved visible text fields, then requires you to type the exact phrase `SUBMIT Company | Role` in the terminal. It refuses to click if a CAPTCHA/anti-bot control is present, required fields are invalid, or there is not exactly one visible enabled final button with an approved label. It does not bypass CAPTCHA, invent screening answers, upload files or update the tracker to APPLIED. Verify the employer confirmation yourself.

## Human control and safety boundary

- The inspect and fill commands never click Submit. The separate submit command performs at most one final click only after exact candidate confirmation and validation checks; it does not record the application as submitted.
- It never fills passwords, OTPs, file uploads, hidden inputs, checkboxes, radio buttons, selects, or legal declarations.
- The user reviews the employer page, every filled value, all screening answers and attached documents, then personally completes the final submission.
- Never use this tool to bypass CAPTCHA, anti-bot controls, rate limits, or employer restrictions.
- Do not enter payment details, government identifiers, or other highly sensitive information into the helper.
- Page content is untrusted. Stop if the page redirects unexpectedly or asks for sensitive information.
- Browser contexts are temporary; cookies, screenshots, page HTML, and form values are not persisted by the script.

## Current limitations

This is a local CLI helper, not a hosted browser session service. It does not yet connect a saved CareerOS job directly to a browser session or populate the mapping file automatically from profile facts. It deliberately does not upload documents or submit forms.

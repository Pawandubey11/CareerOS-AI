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

## Human control and safety boundary

- The helper never clicks Submit or records an application as submitted.
- It never fills passwords, OTPs, file uploads, hidden inputs, checkboxes, radio buttons, selects, or legal declarations.
- The user reviews the employer page, every filled value, all screening answers and attached documents, then personally completes the final submission.
- Never use this tool to bypass CAPTCHA, anti-bot controls, rate limits, or employer restrictions.
- Do not enter payment details, government identifiers, or other highly sensitive information into the helper.
- Page content is untrusted. Stop if the page redirects unexpectedly or asks for sensitive information.
- Browser contexts are temporary; cookies, screenshots, page HTML, and form values are not persisted by the script.

## Current limitations

This is a local CLI helper, not a hosted browser session service. It does not yet connect a saved CareerOS job directly to a browser session or populate the mapping file automatically from profile facts. It deliberately does not upload documents or submit forms.

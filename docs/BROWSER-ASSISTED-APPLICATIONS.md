# Browser-assisted applications

CareerOS provides a local, review-first Playwright browser helper. It opens an explicitly allowlisted public employer hostname in a temporary browser context and inventories visible form fields by label/type only.

## Setup and use

1. Install project dependencies with `npm install`.
2. Install the Playwright Chromium browser on the machine that will run the helper: `npx playwright install chromium`.
3. Set `BROWSER_ASSIST_ALLOWED_HOSTS` to comma-separated exact hostnames that you have reviewed, for example `jobs.example.com,careers.example.org`.
4. Run `npm run browser:assist -- https://jobs.example.com/application`.

The hostname must match exactly. Only HTTPS URLs on the allowlist are accepted. The helper blocks non-HTTPS requests and literal local/private network destinations, uses a fresh non-persistent context, disables service workers and downloads, and does not read field values. It prints only visible field labels, input types and required flags.

## Human control and safety boundary

- The helper does not fill fields, attach documents, create accounts, accept legal declarations, click Submit, or record an application as submitted.
- The user reviews the employer page and personally completes any form and final submission.
- Never use this tool to bypass CAPTCHA, anti-bot controls, rate limits, or employer restrictions.
- Do not enter passwords, OTPs, payment details, government identifiers, or other highly sensitive information into the helper.
- Page content is untrusted. Stop if the page redirects unexpectedly or asks for sensitive information.
- Browser contexts are temporary; cookies, screenshots, page HTML, and form values are not persisted by the script.

## Current limitations

This is a local CLI helper, not a hosted browser session service. It does not yet connect a saved CareerOS job to a browser session, map candidate facts, fill forms, upload a resume, or provide an in-app approval screen. It deliberately avoids automated personal-data entry until a field-by-field review and consent UI is available.
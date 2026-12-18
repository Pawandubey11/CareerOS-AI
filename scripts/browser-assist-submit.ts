import { readFile } from "node:fs/promises";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { chromium } from "playwright";
import { isSafeBrowserRequest, parseAllowedHosts, validateEmployerUrl } from "../src/lib/browser-assist/guards";
import { approvedFieldMapSchema, canFillField } from "../src/lib/browser-assist/field-map";

async function main() {
  const [rawUrl, mappingPath, confirmationLabel, flag] = process.argv.slice(2);
  if (!rawUrl || !mappingPath || !confirmationLabel || flag !== "--confirm-submit" || confirmationLabel.length > 200) {
    console.error('Usage: npm run browser:assist:submit -- https://jobs.example.com/apply ./approved-fields.json "Company | Role" --confirm-submit');
    process.exitCode = 2;
    return;
  }
  const allowedHosts = parseAllowedHosts(process.env.BROWSER_ASSIST_ALLOWED_HOSTS);
  let target: URL;
  try { target = validateEmployerUrl(rawUrl, allowedHosts); }
  catch (error) { console.error(error instanceof Error ? error.message : "Invalid destination."); process.exitCode = 2; return; }

  const mappings = approvedFieldMapSchema.parse(JSON.parse(await readFile(mappingPath, "utf8")));
  const browser = await chromium.launch({ headless: false });
  try {
    const context = await browser.newContext({ acceptDownloads: false, serviceWorkers: "block" });
    const page = await context.newPage();
    await page.route("**/*", async (route) => {
      if (isSafeBrowserRequest(route.request().url(), allowedHosts)) await route.continue();
      else await route.abort("blockedbyclient");
    });
    page.on("framenavigated", (frame) => {
      if (frame === page.mainFrame() && !isSafeBrowserRequest(frame.url(), allowedHosts)) void page.close();
    });
    await page.goto(target.toString(), { waitUntil: "domcontentloaded", timeout: 30_000 });

    const inventory = await page.locator("input:not([type=hidden]), textarea, select").evaluateAll((nodes) => nodes.map((node) => {
      const el = node as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
      const label = el.labels?.[0]?.innerText?.trim() || el.getAttribute("aria-label") || el.getAttribute("placeholder") || "";
      return {
        label: label.slice(0, 120),
        source: el.labels?.[0] ? "label" : el.getAttribute("aria-label") ? "aria" : "placeholder",
        visible: el.getClientRects().length > 0,
        type: el instanceof HTMLInputElement ? el.type : el instanceof HTMLTextAreaElement ? "textarea" : "select",
        disabled: el.disabled,
        readOnly: el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? el.readOnly : false,
      };
    }));

    let filled = 0;
    for (const mapping of mappings) {
      const candidates = inventory.filter((field) => field.label.toLowerCase() === mapping.label.toLowerCase() && canFillField(field));
      if (candidates.length !== 1) {
        console.log("Skipped ambiguous or unsupported field: " + mapping.label);
        continue;
      }
      const field = candidates[0];
      const locator = field.source === "placeholder"
        ? page.getByPlaceholder(field.label, { exact: true })
        : page.getByLabel(field.label, { exact: true });
      if (await locator.count() !== 1) continue;
      await locator.fill(mapping.value);
      filled += 1;
    }

    console.log(`Filled ${filled} explicitly approved visible text fields on ${target.hostname}.`);
    console.log("Now review the employer, age/role eligibility, every answer, all declarations and attachments in the browser.");
    console.log("Complete any remaining ordinary fields yourself. This helper will not solve CAPTCHA or anti-bot checks.");

    const readline = createInterface({ input: stdin, output: stdout });
    const expected = "SUBMIT " + confirmationLabel;
    const answer = await readline.question(`To authorize one final submit-button click, type exactly: ${expected}\n> `);
    readline.close();
    if (answer !== expected) {
      console.log("Submission cancelled. No submit action was performed.");
      return;
    }

    const captchaCount = await page.locator('iframe[src*="captcha" i], .g-recaptcha, [data-sitekey], input[name*="captcha" i]').count();
    if (captchaCount > 0) {
      console.log("A CAPTCHA/anti-bot control is present. This helper will not submit or bypass it.");
      return;
    }

    const invalidRequired = await page.locator("input:required:not([type=hidden]), textarea:required, select:required").evaluateAll((nodes) =>
      nodes.filter((node) => !(node as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement).checkValidity()).map((node) => {
        const el = node as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
        return el.labels?.[0]?.innerText?.trim() || el.getAttribute("aria-label") || "Required field";
      }).slice(0, 20)
    );
    if (invalidRequired.length) {
      console.log("Required fields are incomplete: " + invalidRequired.join(", "));
      console.log("No submit action was performed. Complete them in the browser and submit manually.");
      return;
    }

    const submit = page.getByRole("button", { name: /^(submit application|submit|apply now|send application)$/i });
    if (await submit.count() !== 1 || !(await submit.isVisible()) || !(await submit.isEnabled())) {
      console.log("Could not identify one unique, visible, enabled final submit button. No submit action was performed.");
      return;
    }

    await submit.click();
    console.log("The confirmed submit button was clicked. Verify the employer's confirmation page/email yourself and update the CareerOS tracker only after confirmation.");
    await page.waitForEvent("close", { timeout: 30 * 60 * 1000 }).catch(() => undefined);
    await context.close();
  } finally {
    await browser.close();
  }
}

main().catch((error) => { console.error(error instanceof Error ? error.message : "Browser-assisted submission failed."); process.exitCode = 1; });

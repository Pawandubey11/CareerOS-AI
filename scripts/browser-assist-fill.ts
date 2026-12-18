import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { isSafeBrowserRequest, parseAllowedHosts, validateEmployerUrl } from "../src/lib/browser-assist/guards";
import { approvedFieldMapSchema, canFillField } from "../src/lib/browser-assist/field-map";

async function main() {
  const [rawUrl, mappingPath, confirmation] = process.argv.slice(2);
  if (!rawUrl || !mappingPath || confirmation !== "--confirm-fill") {
    console.error("Usage: npm run browser:assist:fill -- https://jobs.example.com/apply ./approved-fields.json --confirm-fill");
    process.exitCode = 2;
    return;
  }
  const allowedHosts = parseAllowedHosts(process.env.BROWSER_ASSIST_ALLOWED_HOSTS);
  let target: URL;
  try { target = validateEmployerUrl(rawUrl, allowedHosts); }
  catch (error) { console.error(error instanceof Error ? error.message : "Invalid destination."); process.exitCode = 2; return; }

  const raw = await readFile(mappingPath, "utf8");
  const mappings = approvedFieldMapSchema.parse(JSON.parse(raw));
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
      const locator = field.source === "placeholder"\n        ? page.getByPlaceholder(field.label, { exact: true })\n        : page.getByLabel(field.label, { exact: true });
      if (await locator.count() !== 1) {
        console.log("Skipped field that is not uniquely addressable: " + mapping.label);
        continue;
      }
      await locator.fill(mapping.value);
      filled += 1;
    }
    console.log(`Filled ${filled} explicitly approved visible text fields on ${target.hostname}.`);
    console.log("No passwords, files, checkboxes, radio buttons or hidden fields were touched.");
    console.log("No submit button was clicked. Review all values and complete the application yourself.");
    await page.waitForEvent("close", { timeout: 30 * 60 * 1000 }).catch(() => undefined);
    await context.close();
  } finally {
    await browser.close();
  }
}

main().catch((error) => { console.error(error instanceof Error ? error.message : "Browser assist fill failed."); process.exitCode = 1; });

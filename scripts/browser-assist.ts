import { chromium } from "playwright";
import { isSafeBrowserRequest, parseAllowedHosts, validateEmployerUrl } from "../src/lib/browser-assist/guards";

async function main() {
  const rawUrl = process.argv[2];
  if (!rawUrl) {
    console.error("Usage: npm run browser:assist -- https://jobs.example.com/application");
    process.exitCode = 2;
    return;
  }
  const allowedHosts = parseAllowedHosts(process.env.BROWSER_ASSIST_ALLOWED_HOSTS);
  let target: URL;
  try { target = validateEmployerUrl(rawUrl, allowedHosts); }
  catch (error) { console.error(error instanceof Error ? error.message : "Invalid destination."); process.exitCode = 2; return; }

  const browser = await chromium.launch({ headless: false });
  try {
    const context = await browser.newContext({ acceptDownloads: false, serviceWorkers: "block" });
    const page = await context.newPage();
    await page.route("**/*", async (route) => {
      if (isSafeBrowserRequest(route.request().url(), allowedHosts)) await route.continue();
      else await route.abort("blockedbyclient");
    });
    page.on("framenavigated", (frame) => {
      if (frame === page.mainFrame()) {\n        try {\n          const navigated = new URL(frame.url());\n          if (!allowedHosts.has(navigated.hostname.toLowerCase()) || !isSafeBrowserRequest(frame.url(), allowedHosts)) void page.close();\n        } catch { void page.close(); }\n      }
    });
    await page.goto(target.toString(), { waitUntil: "domcontentloaded", timeout: 30_000 });
    console.log("Opened " + target.hostname + " in an isolated, temporary browser context.");
    console.log("Visible form-field inventory (labels/types only; values are never read):");
    const fields = await page.locator("input:not([type=hidden]), textarea, select").evaluateAll((nodes) => nodes.map((node) => {
      const el = node as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
      const label = el.labels?.[0]?.innerText?.trim() || el.getAttribute("aria-label") || el.getAttribute("placeholder") || "Unlabelled field";
      return { label: label.slice(0, 120), type: el instanceof HTMLInputElement ? el.type : el.tagName.toLowerCase(), required: el.required };
    }));
    console.log(JSON.stringify(fields, null, 2));
    console.log("No fields were filled, no files were attached, and no submit action was performed.");
    console.log("Review the page yourself. Close the browser when finished; the context is not persisted.");
    await page.waitForEvent("close", { timeout: 30 * 60 * 1000 }).catch(() => undefined);
    await context.close();
  } finally {
    await browser.close();
  }
}

main().catch((error) => { console.error(error instanceof Error ? error.message : "Browser assist failed."); process.exitCode = 1; });

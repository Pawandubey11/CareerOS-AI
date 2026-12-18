import { isIP } from "node:net";

const blockedHost = (hostname: string) => {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host === "::1") return true;
  const version = isIP(host);
  if (version === 4) {
    const [a, b] = host.split(".").map(Number);
    return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
  }
  if (version === 6) return host === "::" || host === "::1" || host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe80:");
  return false;
};

export function parseAllowedHosts(value: string | undefined): Set<string> {
  return new Set((value ?? "").split(",").map((host) => host.trim().toLowerCase()).filter(Boolean));
}

export function validateEmployerUrl(raw: string, allowedHosts: Set<string>): URL {
  let url: URL;
  try { url = new URL(raw); } catch { throw new Error("A valid employer application URL is required."); }
  const host = url.hostname.toLowerCase();
  if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443")) throw new Error("Only public HTTPS employer URLs are supported.");
  if (blockedHost(host)) throw new Error("Local and private network destinations are blocked.");
  if (!allowedHosts.has(host)) throw new Error("This hostname is not in BROWSER_ASSIST_ALLOWED_HOSTS. Add the exact employer hostname before opening it.");
  return url;
}

export function isSafeBrowserRequest(raw: string, allowedHosts?: Set<string>): boolean {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" && !url.username && !url.password && !blockedHost(url.hostname) && (!allowedHosts || allowedHosts.has(url.hostname.toLowerCase()));
  } catch { return false; }
}

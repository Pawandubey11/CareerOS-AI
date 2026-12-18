import { z } from "zod";

const greenhouseSchema = z.object({ jobs: z.array(z.object({
  id: z.union([z.string(), z.number()]),
  title: z.string(),
  location: z.object({ name: z.string().optional() }).optional(),
  content: z.string().optional(),
  absolute_url: z.string().url(),
  updated_at: z.string().optional(),
  departments: z.array(z.object({ name: z.string() })).optional(),
})) });
const leverSchema = z.array(z.object({
  id: z.string(),
  text: z.string(),
  categories: z.object({ location: z.string().optional(), team: z.string().optional() }).optional(),
  descriptionPlain: z.string().optional(),
  description: z.string().optional(),
  hostedUrl: z.string().url(),
  createdAt: z.number().optional(),
}));


const remoteOkSchema = z.array(z.object({
  id: z.union([z.string(), z.number()]).optional(), position: z.string().optional(), company: z.string().optional(),
  description: z.string().optional(), url: z.string().url().optional(), date: z.string().optional(),
  location: z.string().optional(), tags: z.array(z.string()).optional(),
}).passthrough());
const arbeitnowSchema = z.object({ data: z.array(z.object({
  slug: z.string().optional(), title: z.string(), company_name: z.string().optional(),
  description: z.string().optional(), url: z.string().url(), remote: z.boolean().optional(),
  location: z.string().optional(), created_at: z.union([z.string(), z.number()]).optional(), tags: z.array(z.string()).optional(),
}).passthrough()) });

const ashbySchema = z.object({ jobs: z.array(z.object({
  id: z.string(), title: z.string(), location: z.string().optional(),
  department: z.string().optional(), team: z.string().optional(),
  isRemote: z.boolean().optional(), jobUrl: z.string().url(),
  publishedAt: z.string().optional(), descriptionPlain: z.string().optional(),
  descriptionHtml: z.string().optional(),
})) });

export type DiscoveredJob = {
  externalId: string; source: "GREENHOUSE" | "LEVER" | "ASHBY" | "REMOTEOK" | "ARBEITNOW"; company: string;
  title: string; location?: string; description: string; url: string; postedAt?: Date;
};
const slug = z.string().min(1).max(100).regex(/^[a-zA-Z0-9_-]+$/);

async function getJson(url: URL): Promise<unknown> {
  const response = await fetch(url, {
    headers: { accept: "application/json", "user-agent": "CareerOS-AI/0.1 (+job discovery)" },
    signal: AbortSignal.timeout(10_000), cache: "no-store",
  });
  if (!response.ok) throw new Error(`Job source returned HTTP ${response.status}`);
  const payload = await response.text();
  if (payload.length > 8_000_000) throw new Error("Job source response exceeded the 8 MB safety limit.");
  return JSON.parse(payload) as unknown;
}

/** Fetches public jobs from Greenhouse's official public board API; accepts a board slug, never an arbitrary URL. */
export async function discoverGreenhouse(boardToken: string): Promise<DiscoveredJob[]> {
  const token = slug.parse(boardToken);
  const url = new URL(`https://boards-api.greenhouse.io/v1/boards/${token}/jobs?content=true`);
  const rows = greenhouseSchema.parse(await getJson(url));
  return rows.jobs.map((job) => ({
    externalId: String(job.id), source: "GREENHOUSE", company: token, title: job.title,
    location: job.location?.name, description: job.content ?? "", url: job.absolute_url,
    postedAt: job.updated_at ? new Date(job.updated_at) : undefined,
  }));
}

/** Fetches public jobs from Lever's official postings API; accepts a site slug, never an arbitrary URL. */
export async function discoverLever(site: string): Promise<DiscoveredJob[]> {
  const token = slug.parse(site);
  const url = new URL(`https://api.lever.co/v0/postings/${token}?mode=json`);
  const rows = leverSchema.parse(await getJson(url));
  return rows.map((job) => ({
    externalId: job.id, source: "LEVER", company: token, title: job.text,
    location: job.categories?.location, description: job.descriptionPlain ?? job.description ?? "",
    url: job.hostedUrl, postedAt: job.createdAt ? new Date(job.createdAt) : undefined,
  }));
}


/** Fetches public jobs from Ashby's official posting API; accepts a board slug, never an arbitrary URL. */
export async function discoverAshby(boardName: string): Promise<DiscoveredJob[]> {
  const token = slug.parse(boardName);
  const url = new URL("https://api.ashbyhq.com/posting-api/job-board/" + token);
  const result = ashbySchema.parse(await getJson(url));
  return result.jobs.map((job) => ({
    externalId: job.id, source: "ASHBY", company: token, title: job.title,
    location: job.location ?? (job.isRemote ? "Remote" : undefined),
    description: job.descriptionPlain ?? job.descriptionHtml ?? "",
    url: job.jobUrl, postedAt: job.publishedAt ? new Date(job.publishedAt) : undefined,
  }));
}


/** Reads the public Remote OK job feed; no user-supplied URL is fetched. */
export async function discoverRemoteOk(): Promise<DiscoveredJob[]> {
  const rows = remoteOkSchema.parse(await getJson(new URL("https://remoteok.com/api")));
  return rows.filter((job) => job.position && job.company && job.url).slice(0, 250).map((job, index) => ({
    externalId: String(job.id ?? job.url ?? index), source: "REMOTEOK" as const,
    company: job.company!, title: job.position!, location: job.location,
    description: job.description ?? "", url: job.url!,
    postedAt: job.date ? new Date(job.date) : undefined,
  }));
}

/** Reads the public Arbeitnow job feed; no user-supplied URL is fetched. */
export async function discoverArbeitnow(): Promise<DiscoveredJob[]> {
  const result = arbeitnowSchema.parse(await getJson(new URL("https://www.arbeitnow.com/api/job-board-api")));
  return result.data.slice(0, 250).map((job, index) => ({
    externalId: job.slug ?? job.url ?? String(index), source: "ARBEITNOW" as const,
    company: job.company_name ?? "Unknown company", title: job.title,
    location: job.location ?? (job.remote ? "Remote" : undefined),
    description: job.description ?? "", url: job.url,
    postedAt: job.created_at === undefined ? undefined : new Date(typeof job.created_at === "number" ? job.created_at * 1000 : job.created_at),
  }));
}

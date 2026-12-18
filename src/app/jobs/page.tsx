"use client";
import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";

type Job = { id: string; sourceKey?: string | null; company: string; title: string; location: string | null; canonicalUrl: string | null; description: string; responsibilities: string[] | null; qualifications: string[] | null; benefits: string[] | null; salaryMin: number | null; salaryMax: number | null; currency: string; employmentType: string | null; workMode: string | null; seniority: string | null; postedAt: string | null; requirements: { id: string; label: string; category: string; required: boolean }[] };

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [provider, setProvider] = useState<"GREENHOUSE" | "LEVER" | "ASHBY" | "REMOTEOK" | "ARBEITNOW">("GREENHOUSE");
  const [board, setBoard] = useState("");
  const [skillQuery, setSkillQuery] = useState("");
  const [locationQuery, setLocationQuery] = useState("");
  const [batchConfig, setBatchConfig] = useState("REMOTEOK\nARBEITNOW");
  const [matchScores, setMatchScores] = useState<Record<string, number | null>>({});
  const [matchDetails, setMatchDetails] = useState<Record<string, { matchedCount: number; unmentionedCount: number; results: { requirement: { label: string; required: boolean }; matched: boolean }[]; disclaimer: string }>>({});
  const [batchResults, setBatchResults] = useState<{ requestedSources: number; discovered: number; uniqueJobs: number; saved: number; sourceResults: { provider: string; board: string | null; discovered: number; error?: string }[] } | null>(null);
  const [atsScores, setAtsScores] = useState<Record<string, { score: number; grade: string; coverage: number | null; missing: string[]; resumeTitle: string }>>({});
  const [atsBusy, setAtsBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  function parseBatchSources() {
    return batchConfig.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
      const [provider, board] = line.split(":").map((part) => part.trim());
      if (provider === "REMOTEOK" || provider === "ARBEITNOW") return { provider };
      return { provider, board };
    });
  }
  async function load() {
    let response = await fetch("/api/jobs/discover", { cache: "no-store" });
    if (response.status === 401) { window.location.href = "/login"; return; }
    let data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load jobs.");
    let loadedJobs: Job[] = data.jobs ?? [];
    // A new workspace should not look broken/empty: seed it from public feeds once.
    // ATS company boards remain opt-in because their board slugs must be supplied by the user.
    if (loadedJobs.length === 0) {
      const discovery = await fetch("/api/jobs/discover/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sources: [{ provider: "REMOTEOK" }, { provider: "ARBEITNOW" }] }),
      });
      const discoveryData = await discovery.json();
      if (!discovery.ok) throw new Error(discoveryData.error || "Could not fetch public job listings.");
      response = await fetch("/api/jobs/discover", { cache: "no-store" });
      data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load discovered jobs.");
      loadedJobs = data.jobs ?? [];
      setBatchResults({
        requestedSources: discoveryData.requestedSources, discovered: discoveryData.discovered,
        uniqueJobs: discoveryData.uniqueJobs, saved: discoveryData.saved,
        sourceResults: discoveryData.sourceResults ?? [],
      });
      if (loadedJobs.length === 0) setMessage("No public openings were returned. Add an ATS company board or retry discovery.");
    }
    setJobs(loadedJobs);
    // Match every saved opening on load; use the persisted backend assessment route.
    const assessments = await Promise.allSettled(loadedJobs.slice(0, 100).map(async (job) => {
      const result = await fetch("/api/jobs/" + job.id + "/match", { method: "POST" });
      const payload = await result.json();
      if (!result.ok) throw new Error(payload.error || "Match assessment failed");
      return { id: job.id, score: payload.assessment.score, detail: payload.assessment };
    }));
    const nextScores: Record<string, number | null> = {};
    const nextDetails: typeof matchDetails = {};
    assessments.forEach((item) => {
      if (item.status !== "fulfilled") return;
      nextScores[item.value.id] = item.value.score;
      nextDetails[item.value.id] = item.value.detail;
    });
    setMatchScores((current) => ({ ...current, ...nextScores }));
    setMatchDetails((current) => ({ ...current, ...nextDetails }));
  }
  // Initial workspace load only; load is intentionally not an effect dependency because it is recreated per render.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void load().catch((error) => setMessage(error.message)); }, []);
  useEffect(() => {
    void fetch("/api/jobs/discover/subscriptions", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (data?.sources?.length) setBatchConfig(data.sources.filter((source: { enabled: boolean }) => source.enabled).map((source: { provider: string; board: string }) => source.provider + (source.board ? ":" + source.board : "")).join("\n"));
      }).catch(() => undefined);
  }, []);
  async function discover(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/jobs/discover", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ provider, ...(board.trim() ? { board: board.trim() } : {}) }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Discovery failed.");
      await load(); setMessage("Found " + data.discovered + " postings and saved " + data.saved + " updated records from " + provider + ".");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Discovery failed."); }
    finally { setBusy(false); }
  }
  async function discoverBatch(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const sources = parseBatchSources();
      const response = await fetch("/api/jobs/discover/batch", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sources }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Batch discovery failed.");
      setBatchResults({ requestedSources: data.requestedSources, discovered: data.discovered, uniqueJobs: data.uniqueJobs, saved: data.saved, sourceResults: data.sourceResults ?? [] });
      await load();
      const failures = (data.sourceResults ?? []).filter((item: { error?: string }) => item.error).length;
      setMessage("Discovered " + data.discovered + " postings across " + data.requestedSources + " sources; saved " + data.saved + ". Failed sources: " + failures + ".");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Batch discovery failed."); }
    finally { setBusy(false); }
  }
  async function saveSubscriptions() {
    setBusy(true); setMessage("");
    try {
      const sources = parseBatchSources();
      const response = await fetch("/api/jobs/discover/subscriptions", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sources }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save sources.");
      setMessage("Saved " + data.saved + " sources for automatic discovery every six hours.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to save sources."); }
    finally { setBusy(false); }
  }
  async function assessFit(job: Job) {
    setMessage("");
    try {
      const response = await fetch("/api/jobs/" + job.id + "/match", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to assess fit.");
      setMatchScores((current) => ({ ...current, [job.id]: data.assessment.score }));
      setMatchDetails((current) => ({ ...current, [job.id]: data.assessment }));
      setMessage("Saved advisory profile match for " + job.title + ".");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to assess fit."); }
  }
  async function analyzeResumeForJob(job: Job) {
    setAtsBusy(job.id); setMessage("");
    try {
      const response = await fetch("/api/jobs/" + job.id + "/resume-analysis", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to check resume for this job.");
      setAtsScores((current) => ({ ...current, [job.id]: {
        score: data.ats.score, grade: data.ats.grade,
        coverage: data.ats.keywordReport?.coverage ?? null,
        missing: data.ats.keywordReport?.missing ?? [],
        resumeTitle: data.resume.title,
      } }));
    } catch (error) { setMessage(error instanceof Error ? error.message : "Resume analysis failed."); }
    finally { setAtsBusy(null); }
  }
  async function prepareApplication(job: Job) {
    setMessage("");
    const response = await fetch("/api/applications", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
      jobId: job.id, company: job.company, roleTitle: job.title, ...(job.canonicalUrl ? { jobUrl: job.canonicalUrl } : {}),
      status: "PLANNING", notes: "Prepared from CareerOS job discovery. Review the employer requirements and your application details before submitting externally.",
    }) });
    const data = await response.json();
    if (!response.ok) { setMessage(data.error || "Unable to prepare application."); return; }
    const applicationId = data.application?.id;
    if (applicationId) {
      const queued = await fetch("/api/applications/" + applicationId + "/queue", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}),
      });
      const queueData = await queued.json();
      if (!queued.ok) { setMessage("Application saved, but preparation queue failed: " + (queueData.error || "unknown error")); return; }
      setMessage("Application saved and preparation queued. Track the preparation status in your application workflow.");
      return;
    }
    setMessage("Application draft added to your tracker. Review it before taking any action on the employer site.");
  }
  const filtered = jobs.filter((job) => {
    const searchable = (job.title + " " + job.company + " " + job.description + " " + (job.requirements ?? []).map((item) => item.label).join(" ")).toLowerCase();
    const location = ((job.location ?? "") + " " + (job.workMode ?? "")).toLowerCase();
    return (!skillQuery.trim() || searchable.includes(skillQuery.trim().toLowerCase())) && (!locationQuery.trim() || location.includes(locationQuery.trim().toLowerCase()));
  });
  return <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
    <Link href="/" className="text-sm text-violet-300">← Dashboard</Link>
    <header className="mt-7"><p className="text-xs font-semibold uppercase tracking-[.2em] text-violet-300">Opportunity intelligence</p><h1 className="mt-2 text-3xl font-semibold">Job discovery</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">Connect Greenhouse, Lever and Ashby company boards, or search public Remote OK and Arbeitnow feeds. CareerOS extracts likely skills and prepares an application draft for your review.</p></header>
    {message && <p role="status" className="mt-5 rounded-xl border border-violet-300/20 bg-violet-300/10 p-3 text-sm text-violet-100">{message}</p>}
    {batchResults && <section aria-live="polite" className="mt-5 rounded-2xl border border-emerald-300/20 bg-emerald-300/5 p-5"><h2 className="font-semibold">Latest discovery results</h2><div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{[{label:"Sources scanned",value:batchResults.requestedSources},{label:"Jobs fetched",value:batchResults.discovered},{label:"Unique jobs",value:batchResults.uniqueJobs},{label:"Saved / updated",value:batchResults.saved}].map((item)=><div key={item.label} className="rounded-xl border border-white/10 bg-slate-950/40 p-3"><p className="text-xs text-slate-400">{item.label}</p><p className="mt-1 text-2xl font-semibold">{item.value}</p></div>)}</div><div className="mt-4 space-y-2">{batchResults.sourceResults.map((item,index)=><div key={item.provider+":"+(item.board??"")+index} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm"><span className="font-medium">{item.provider}{item.board ? " · "+item.board : ""}</span><span className={item.error ? "text-rose-300" : "text-emerald-200"}>{item.error ? "Failed: "+item.error : item.discovered+" jobs fetched"}</span></div>)}</div><p className="mt-3 text-xs text-slate-400">Jobs fetched are source results; unique jobs are deduplicated; saved/updated is the number persisted to your workspace. Open each job card below to inspect its employer posting.</p></section>}
    <section className="mt-7 rounded-2xl border border-violet-300/20 bg-violet-300/5 p-6">
      <h2 className="font-semibold">Multi-board discovery pipeline</h2>
      <p className="mt-1 text-xs leading-5 text-slate-400">Add one source per line. Format ATS boards as PROVIDER:slug and public feeds as REMOTEOK or ARBEITNOW. Up to ten sources can be scanned in one run.</p>
      <form onSubmit={discoverBatch} className="mt-3">
        <textarea value={batchConfig} onChange={(e) => setBatchConfig(e.target.value)} rows={5} maxLength={2000} className="w-full rounded-xl border border-white/15 bg-slate-950 px-4 py-3 font-mono text-xs leading-6"/>
        <button disabled={busy || !batchConfig.trim()} className="mt-3 rounded-xl bg-violet-500 px-5 py-3 text-sm font-semibold disabled:opacity-50">{busy ? "Discovering…" : "Run multi-board discovery"}</button><button type="button" onClick={() => void saveSubscriptions()} disabled={busy || !batchConfig.trim()} className="ml-2 mt-3 rounded-xl border border-white/15 px-5 py-3 text-sm disabled:opacity-50">Save for scheduled discovery</button>
      </form>
    </section>
    <section className="mt-7 rounded-2xl border border-white/10 bg-white/[.03] p-6"><h2 className="font-semibold">Add a company job board</h2>
      <form onSubmit={discover} className="mt-4 grid gap-3 sm:grid-cols-[180px_1fr_auto]">
        <label className="text-sm">Source<select value={provider} onChange={(e) => setProvider(e.target.value as typeof provider)} className="mt-2 w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-3"><option value="GREENHOUSE">Greenhouse</option><option value="LEVER">Lever</option><option value="ASHBY">Ashby</option><option value="REMOTEOK">Remote OK (global)</option><option value="ARBEITNOW">Arbeitnow (global)</option></select></label>
        <label className="text-sm">{provider === "REMOTEOK" || provider === "ARBEITNOW" ? "Board slug (not needed)" : "Board slug"}<input required={provider === "GREENHOUSE" || provider === "LEVER" || provider === "ASHBY"} value={board} onChange={(e) => setBoard(e.target.value)} placeholder={provider === "REMOTEOK" || provider === "ARBEITNOW" ? "Not required for public feeds" : "company-board-name"} maxLength={100} pattern="[A-Za-z0-9_-]+" className="mt-2 w-full rounded-xl border border-white/15 bg-slate-950 px-4 py-3"/></label>
        <button disabled={busy || ((provider === "GREENHOUSE" || provider === "LEVER" || provider === "ASHBY") && !board.trim())} className="self-end rounded-xl bg-violet-500 px-5 py-3 text-sm font-semibold disabled:opacity-50">{busy ? "Discovering…" : "Discover jobs"}</button>
      </form><p className="mt-3 text-xs text-slate-500">For company ATS sources, enter the public board slug, not a URL. Remote OK and Arbeitnow use public feeds and need no slug.</p>
    </section>
    <section className="mt-8"><div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{[{label:"Companies / boards",value:new Set(jobs.map((job) => job.company)).size},{label:"Open roles",value:jobs.length},{label:"Matched roles",value:Object.keys(matchScores).filter((id) => (matchScores[id] ?? 0) > 0).length},{label:"High match (70%+)",value:Object.values(matchScores).filter((score) => (score ?? 0) >= 70).length}].map((item) => <div key={item.label} className="rounded-xl border border-white/10 bg-white/[.03] p-3"><p className="text-xs text-slate-400">{item.label}</p><p className="mt-1 text-2xl font-semibold">{item.value}</p></div>)}</div><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div><h2 className="text-xl font-semibold">Matched companies &amp; open roles</h2><p className="mt-1 text-xs text-slate-500">Match scores are calculated automatically for the first 100 saved openings when this list loads. An empty workspace is seeded from Remote OK and Arbeitnow public feeds; ATS boards require their public board slug. These filters narrow the jobs already saved in your workspace. {filtered.length} of {jobs.length} postings shown.</p></div><div className="grid gap-2 sm:grid-cols-2"><input value={skillQuery} onChange={(e) => setSkillQuery(e.target.value)} placeholder="Filter by skill, role or company…" aria-label="Filter jobs by skill, role or company" className="rounded-xl border border-white/15 bg-slate-950 px-4 py-2.5 text-sm"/><input value={locationQuery} onChange={(e) => setLocationQuery(e.target.value)} placeholder="Filter by location or Remote…" aria-label="Filter jobs by location" className="rounded-xl border border-white/15 bg-slate-950 px-4 py-2.5 text-sm"/></div></div>
      {filtered.length === 0 ? <p className="mt-4 rounded-xl border border-white/10 p-6 text-sm text-slate-400">No matching job records are saved yet. Check the discovery results above, retry the public feeds, or add an ATS company board.</p> : <div className="mt-4 grid gap-4 lg:grid-cols-2">{filtered.map((job) => <article key={job.id} className="rounded-2xl border border-white/10 bg-white/[.03] p-5"><div className="flex items-start justify-between gap-3"><div><h3 className="font-semibold">{job.title}</h3><p className="mt-1 text-sm text-slate-400">{(["GREENHOUSE", "LEVER", "ASHBY"].includes((job.sourceKey ?? "").split(":")[0]) ? "ATS board · " + job.company + " (display name not provided by feed)" : job.company)}{job.location ? " · " + job.location : ""}</p></div><div className="flex flex-wrap justify-end gap-1"><span className="rounded-full bg-violet-300/10 px-2.5 py-1 text-[10px] text-violet-200">{(job.sourceKey ?? "").split(":")[0] || "Job board"}</span><span className="rounded-full bg-emerald-300/10 px-2.5 py-1 text-[10px] text-emerald-200">{[job.employmentType, job.workMode, job.seniority].filter(Boolean).join(" · ") || "Role"}</span></div></div><p className="mt-3 line-clamp-4 whitespace-pre-line text-sm leading-6 text-slate-400">{job.description}</p>
        {job.requirements.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{job.requirements.slice(0, 8).map((item) => <span key={item.id} className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-slate-300">{item.label}</span>)}</div>}
        {(job.salaryMin || job.salaryMax) && <p className="mt-3 text-xs font-medium text-emerald-200">Salary range: {job.salaryMin?.toLocaleString()} – {job.salaryMax?.toLocaleString()} {job.currency}</p>}
        {([{label:"Responsibilities",items:job.responsibilities},{label:"Qualifications",items:job.qualifications},{label:"Benefits",items:job.benefits}] as const).filter(section=>section.items?.length).map(section=><details key={section.label} className="mt-3 rounded-lg border border-white/10 p-3"><summary className="cursor-pointer text-xs font-semibold text-slate-300">{section.label} ({section.items?.length})</summary><ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-5 text-slate-400">{section.items?.slice(0,8).map((item,index)=><li key={index}>{item}</li>)}</ul></details>)}
        {matchDetails[job.id] && <div className="mt-4 rounded-xl border border-violet-300/20 bg-violet-300/5 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-semibold text-violet-100">Profile-to-job match</p><p className="text-sm font-semibold">{matchScores[job.id] ?? "N/A"}% · {matchDetails[job.id].matchedCount} matched / {matchDetails[job.id].unmentionedCount} unmentioned</p></div><div className="mt-2 grid gap-1 sm:grid-cols-2">{matchDetails[job.id].results.slice(0,10).map((item,index)=><p key={item.requirement.label+index} className={"text-xs "+(item.matched?"text-emerald-200":"text-amber-200")}>{item.matched?"✓":"•"} {item.requirement.label}{item.requirement.required?" · required":""}</p>)}</div><p className="mt-2 text-[10px] text-slate-500">{matchDetails[job.id].disclaimer}</p></div>}
        {atsScores[job.id] && <div className="mt-4 rounded-xl border border-cyan-300/20 bg-cyan-300/5 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-semibold text-cyan-100">Resume check · {atsScores[job.id].resumeTitle}</p><p className="text-sm font-semibold">{atsScores[job.id].score}/100 · Grade {atsScores[job.id].grade}</p></div><p className="mt-1 text-xs text-slate-400">Job keyword coverage: {atsScores[job.id].coverage === null ? "Not available" : atsScores[job.id].coverage + "%"}</p>{atsScores[job.id].missing.length>0 && <p className="mt-1 text-xs text-amber-200">Review missing phrases: {atsScores[job.id].missing.slice(0,8).join(", ")}</p>}<p className="mt-1 text-[10px] text-slate-500">Advisory text analysis, not an employer ATS score.</p></div>}
        <div className="mt-5 flex flex-wrap items-center gap-4"><button onClick={() => void assessFit(job)} className="rounded-lg border border-white/15 px-3 py-2 text-xs">Profile match{matchScores[job.id] !== undefined ? " · " + (matchScores[job.id] ?? "N/A") + "%" : ""}</button><button onClick={() => void analyzeResumeForJob(job)} disabled={atsBusy===job.id} className="rounded-lg border border-cyan-300/20 px-3 py-2 text-xs text-cyan-200 disabled:opacity-50">{atsBusy===job.id ? "Checking resume…" : "Check resume ATS"}</button><button onClick={() => void prepareApplication(job)} className="rounded-lg bg-violet-500 px-3 py-2 text-xs font-semibold">Prepare application</button>{job.canonicalUrl && <a href={job.canonicalUrl} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-emerald-300/20 px-3 py-2 text-xs text-emerald-200">Apply on company site ↗</a>}</div></article>)}</div>}
    </section>
  </main>;
}
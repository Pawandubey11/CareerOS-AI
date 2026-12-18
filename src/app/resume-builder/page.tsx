"use client";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { parseResumeFields, emptyResumeFields, type ResumeFields } from "@/lib/resume/parse-fields";

type TailorResponse = {
  plan?: { targetRole: string; prioritizedFacts: { factId: string; category: string; text: string; matchedKeywords: string[] }[]; coveredKeywords: string[]; uncoveredKeywords: string[]; guardrails: string[] };
  aiDraft?: { summary: { text: string; factIds: string[] }; bullets: { text: string; factIds: string[] }[]; skills: { name: string; factIds: string[] }[] } | null;
  note?: string; error?: string;
};
type Fields = ResumeFields;
const initial: Fields = emptyResumeFields;
const sections: { key: keyof Fields; label: string; hint: string; rows: number }[] = [
  { key: "summary", label: "Professional summary", hint: "A concise summary grounded in your real experience.", rows: 3 },
  { key: "skills", label: "Skills", hint: "Separate skills with commas or new lines.", rows: 3 },
  { key: "experience", label: "Experience", hint: "Role, organization, dates and evidence-based achievements.", rows: 7 },
  { key: "education", label: "Education", hint: "Qualification, institution and dates.", rows: 4 },
  { key: "projects", label: "Projects & activities", hint: "Project, your contribution, tools and outcomes.", rows: 5 },
  { key: "certifications", label: "Certifications & courses", hint: "Only completed or currently valid credentials.", rows: 3 },
  { key: "achievements", label: "Achievements & awards", hint: "Awards, scholarships, publications or measurable accomplishments.", rows: 3 },
  { key: "languages", label: "Languages", hint: "Languages and proficiency levels, if relevant.", rows: 2 },
];
export default function ResumeBuilderPage() {
  const [fields, setFields] = useState<Fields>(initial);
  const [documentId, setDocumentId] = useState<string | null>(null);
  const [baseDocumentId, setBaseDocumentId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [theme, setTheme] = useState<"modern" | "classic" | "compact" | "executive" | "minimal" | "creative">("modern");
  const [targetRole, setTargetRole] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [aiConsent, setAiConsent] = useState(false);
  const [tailorBusy, setTailorBusy] = useState(false);
  const [tailorResult, setTailorResult] = useState<TailorResponse | null>(null);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [uploadName, setUploadName] = useState("");
  const [atsBusy, setAtsBusy] = useState(false);
  const [atsReport, setAtsReport] = useState<{ score: number; grade: string; metrics?: { words?: number }; components: { name: string; score: number; detail: string }[]; keywordReport?: { coverage: number; matched: string[]; missing: string[] } | null } | null>(null);
  const [atsError, setAtsError] = useState("");
  const [loadedResume, setLoadedResume] = useState(false);
  const [importBusy, setImportBusy] = useState(false);
  const [draftApplied, setDraftApplied] = useState(false);
  const [versionBusy, setVersionBusy] = useState(false);
  const text = useMemo(() => [
    fields.fullName, [fields.email, fields.phone, fields.location].filter(Boolean).join(" | "), fields.links,
    "PROFESSIONAL SUMMARY", fields.summary, "SKILLS", fields.skills,
    "EXPERIENCE", fields.experience, "EDUCATION", fields.education, "PROJECTS & ACTIVITIES", fields.projects,
    "CERTIFICATIONS", fields.certifications, "ACHIEVEMENTS", fields.achievements, "LANGUAGES", fields.languages,
  ].filter((value) => value.trim()).join("\n\n"), [fields]);
  useEffect(() => {
    let cancelled = false;
    void fetch("/api/documents", { cache: "no-store" }).then(async (response) => {
      if (response.status === 401) { window.location.href = "/login"; return; }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load saved resumes.");
      const resumes = (data.documents ?? []).filter((item: { kind: string; contentText?: string | null }) => item.kind === "RESUME" && item.contentText);
      const latest = resumes.find((item: { title: string }) => !item.title.startsWith("Role version —")) ?? resumes[0];
      if (!cancelled && latest) {
        setDocumentId(latest.id);
        setBaseDocumentId(latest.id);
        setFields(parseResumeFields(latest.contentText));
        setUploadName(latest.title);
        setMessage("Your base resume was loaded. Role-specific versions remain separate.");
      }
    }).catch((error) => { if (!cancelled) setMessage(error instanceof Error ? error.message : "Unable to load saved resumes."); })
      .finally(() => { if (!cancelled) setLoadedResume(true); });
    return () => { cancelled = true; };
  }, []);
  async function uploadResume(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fileInput = form.elements.namedItem("resumeFile") as HTMLInputElement | null;
    const file = fileInput?.files?.[0];
    if (!file) return;
    setUploadBusy(true); setMessage(""); setAtsReport(null);
    try {
      const data = new FormData(); data.set("file", file); data.set("title", "Base resume — " + file.name.replace(/\.(pdf|docx)$/i, ""));
      const response = await fetch("/api/documents/upload", { method: "POST", body: data });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Resume upload failed.");
      setDocumentId(result.document.id);
      setBaseDocumentId(result.document.id);
      setUploadName(result.document.title);
      setFields(parseResumeFields(result.extractedText || ""));
      setMessage("Resume uploaded and text extracted. Fields were auto-filled where recognizable; review and correct every field before saving.");
      form.reset();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Resume upload failed."); }
    finally { setUploadBusy(false); }
  }
  async function loadBaseResume() {
    if (!baseDocumentId) return;
    setMessage("");
    try {
      const response = await fetch("/api/documents/" + baseDocumentId, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load base resume.");
      setDocumentId(data.document.id); setUploadName(data.document.title);
      setFields(parseResumeFields(data.document.contentText ?? ""));
      setAtsReport(null); setTailorResult(null); setDraftApplied(false);
      setMessage("Base resume restored in the editor. Your saved role-specific versions are unchanged.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to load base resume."); }
  }
  async function importProfileFacts() {
    if (!documentId) { setMessage("Save the resume draft before importing its fields to your profile."); return; }
    setImportBusy(true); setMessage("");
    try {
      const response = await fetch("/api/documents/" + documentId + "/import-facts", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(fields),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to import profile facts.");
      setMessage(result.message + " (" + result.imported + " facts imported.)");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to import profile facts."); }
    finally { setImportBusy(false); }
  }
  async function analyzeAts() {
    setAtsBusy(true); setAtsError(""); setAtsReport(null);
    try {
      const response = await fetch("/api/resume/ats-check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, ...(jobDescription.trim() ? { jobDescription } : {}) }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "ATS analysis failed.");
      setAtsReport(result);
    } catch (error) { setAtsError(error instanceof Error ? error.message : "ATS analysis failed."); }
    finally { setAtsBusy(false); }
  }
  function update(key: keyof Fields, value: string) { setFields((current) => ({ ...current, [key]: value })); }
  async function tailorResume() {
    setTailorBusy(true); setTailorResult(null); setDraftApplied(false); setMessage("");
    try {
      const response = await fetch("/api/resume/tailor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetRole, jobDescription, facts: [], aiConsent }),
      });
      const data = await response.json() as TailorResponse;
      if (!response.ok) throw new Error(data.error || "Unable to tailor resume.");
      setTailorResult(data);
      setMessage(data.note || "AI tailoring draft created. Review every claim before using it.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to tailor resume.");
    } finally { setTailorBusy(false); }
  }
  function applyAiDraft() {
    const draft = tailorResult?.aiDraft;
    if (!draft) return;
    setFields((current) => ({
      ...current,
      summary: draft.summary.text,
      skills: draft.skills.map((item) => item.name).join(", "),
      experience: draft.bullets.map((item) => "• " + item.text).join("\n"),
    }));
    setDraftApplied(true);
    setMessage("AI suggestions copied into the editor. Review and correct them before saving a separate role-specific version.");
  }
  async function saveRoleVersion() {
    if (!draftApplied || !tailorResult?.aiDraft || !targetRole.trim()) return;
    setVersionBusy(true); setMessage("");
    const title = "Role version — " + targetRole.trim().slice(0, 140);
    try {
      const response = await fetch("/api/documents", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "RESUME", title, contentText: text }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save role-specific resume.");
      setDocumentId(data.document.id); setUploadName(title);
      setMessage("Saved a separate " + targetRole.trim() + " resume version. Your base resume remains unchanged. Use Load base resume before preparing another role.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to save role-specific resume."); }
    finally { setVersionBusy(false); }
  }
  async function save() {
    setBusy(true); setMessage("");
    try {
      const response = await fetch(documentId ? "/api/documents/" + documentId : "/api/documents", {
        method: documentId ? "PATCH" : "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "RESUME", title: uploadName || "Base resume", contentText: text }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save resume.");
      setDocumentId(data.document.id); if (!baseDocumentId) setBaseDocumentId(data.document.id); setMessage("Resume saved. Review every detail before exporting or sharing.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to save resume."); }
    finally { setBusy(false); }
  }
  return <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
    <Link href="/" className="text-sm text-violet-300">← Dashboard</Link>
    <header className="mt-7"><p className="text-xs font-semibold uppercase tracking-[.2em] text-violet-300">Resume studio</p><h1 className="mt-2 text-3xl font-semibold">Resume builder & live preview</h1><p className="mt-2 text-sm text-slate-400">Build a structured text-first resume, preview changes as you type, then export a PDF or DOCX from your saved draft.</p></header>
    {message && <p role="status" className="mt-5 rounded-xl border border-violet-300/20 bg-violet-300/10 p-3 text-sm">{message}</p>}
    <section className="mt-7 rounded-2xl border border-cyan-300/20 bg-cyan-300/5 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-semibold">Import your existing resume</h2><p className="mt-1 text-xs text-slate-400">Upload a text-based PDF or DOCX (max 5 MB). CareerOS extracts selectable text and fills recognizable fields for your review.</p></div>{loadedResume && baseDocumentId && <span className="text-xs text-emerald-200">Base resume loaded</span>}</div>
      <form onSubmit={uploadResume} className="mt-3 flex flex-wrap items-center gap-3"><input name="resumeFile" type="file" required accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="min-w-0 flex-1 text-sm"/><button disabled={uploadBusy} className="rounded-lg bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-50">{uploadBusy ? "Extracting…" : "Upload & autofill fields"}</button></form>
      {uploadName && <p className="mt-2 text-xs text-slate-400">Current base resume: {uploadName}</p>}
      <p className="mt-2 text-xs text-slate-500">Scanned/image-only PDFs are not OCR-processed yet. The source file is discarded after extraction; only the extracted resume text is saved in your private account.</p>
    </section>
    <div className="mt-7 grid gap-6 xl:grid-cols-[1fr_1fr]">
      <section className="rounded-2xl border border-white/10 bg-white/[.03] p-6">
        <h2 className="text-lg font-semibold">Your information</h2>
        <div className="mt-4 rounded-xl border border-violet-300/20 bg-violet-300/5 p-4">
          <h3 className="font-semibold">AI resume tailoring</h3>
          <p className="mt-1 text-xs leading-5 text-slate-400">Enter the target role and job description. With your explicit consent, CareerOS sends verified profile facts and this job description to your configured AI provider. Unsupported claims are rejected when they cite unknown fact IDs.</p>
          <label className="mt-3 block text-sm">Target role<input value={targetRole} onChange={(e) => setTargetRole(e.target.value)} maxLength={160} className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2"/></label>
          <label className="mt-3 block text-sm">Job description<textarea value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} maxLength={12000} rows={5} className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2"/></label>
          <label className="mt-3 flex items-start gap-2 text-xs text-slate-300"><input type="checkbox" checked={aiConsent} onChange={(e) => setAiConsent(e.target.checked)} className="mt-0.5"/> I consent to sending my verified candidate facts and this job description to the configured AI provider for tailoring.</label>
          <div className="mt-3 flex flex-wrap gap-2"><button onClick={() => void analyzeAts()} disabled={atsBusy || !text.trim()} className="rounded-lg border border-cyan-300/30 px-4 py-2 text-sm text-cyan-100 disabled:opacity-50">{atsBusy ? "Checking…" : "Check this resume against the job"}</button><button onClick={() => void tailorResume()} disabled={tailorBusy || !targetRole.trim() || !jobDescription.trim()} className="rounded-lg bg-violet-500 px-4 py-2 text-sm font-semibold disabled:opacity-50">{tailorBusy ? "Working…" : aiConsent ? "Generate AI suggestions" : "Build local tailoring plan"}</button></div>
          {atsError && <p role="alert" className="mt-3 text-xs text-rose-300">{atsError}</p>}
          {atsReport && <div className="mt-4 rounded-xl border border-cyan-300/20 bg-cyan-300/5 p-4"><div className="flex items-center justify-between"><div><p className="text-xs text-slate-400">Advisory ATS diagnostic</p><p className="mt-1 text-3xl font-semibold">{atsReport.score}/100 <span className="text-sm text-cyan-200">Grade {atsReport.grade}</span></p></div><span className="text-xs text-slate-400">{atsReport.metrics?.words ?? 0} words</span></div><div className="mt-3 grid gap-2 sm:grid-cols-2">{(atsReport.components ?? []).map((item) => <div key={item.name} className="rounded-lg border border-white/10 p-2"><div className="flex justify-between gap-2 text-xs"><span>{item.name}</span><b>{item.score}%</b></div><p className="mt-1 text-[11px] text-slate-500">{item.detail}</p></div>)}</div>{atsReport.keywordReport && <div className="mt-3"><p className="text-xs font-semibold">Job keyword coverage: {atsReport.keywordReport.coverage}%</p><p className="mt-1 text-xs text-emerald-200">Found: {atsReport.keywordReport.matched.slice(0,12).join(", ") || "None detected"}</p><p className="mt-1 text-xs text-amber-200">Missing: {atsReport.keywordReport.missing.slice(0,12).join(", ") || "None in this report"}</p></div>}<p className="mt-3 text-[11px] text-slate-500">Advisory text-based checks, not an employer ATS score or hiring probability. Add only accurate skills and evidence.</p></div>}
          {tailorResult?.plan && <div className="mt-4 rounded-xl border border-violet-300/20 bg-violet-300/5 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold">Evidence-first tailoring plan · {tailorResult.plan.targetRole}</p><span className="text-xs text-slate-400">{tailorResult.plan.prioritizedFacts.length} verified facts</span></div><p className="mt-2 text-xs text-emerald-200">Covered job terms: {tailorResult.plan.coveredKeywords.slice(0,18).join(", ") || "No verified facts matched the selected keywords yet."}</p><p className="mt-2 text-xs text-amber-200">Not found in verified facts: {tailorResult.plan.uncoveredKeywords.slice(0,18).join(", ") || "No uncovered terms in this plan."}</p><div className="mt-3 max-h-48 space-y-2 overflow-auto">{tailorResult.plan.prioritizedFacts.slice(0,12).map((fact)=><div key={fact.factId} className="rounded-lg border border-white/10 p-2"><p className="text-xs font-semibold">{fact.category} · fact {fact.factId.slice(0,8)}</p><p className="mt-1 text-xs text-slate-300">{fact.text}</p>{fact.matchedKeywords.length>0&&<p className="mt-1 text-[11px] text-emerald-200">Relevant terms: {fact.matchedKeywords.join(", ")}</p>}</div>)}</div><ul className="mt-3 list-disc space-y-1 pl-4 text-[11px] text-slate-500">{tailorResult.plan.guardrails.map((item)=><li key={item}>{item}</li>)}</ul></div>}
          {tailorResult?.aiDraft && <div className="mt-4 rounded-lg border border-white/10 p-3"><p className="text-sm font-medium">Draft ready for review</p><p className="mt-1 text-xs text-slate-400">{tailorResult.aiDraft.bullets.length} evidence-linked bullets · {tailorResult.aiDraft.skills.length} evidence-linked skills</p><div className="mt-3 flex flex-wrap gap-2"><button onClick={applyAiDraft} className="rounded-lg border border-white/20 px-3 py-2 text-xs">Apply suggestions to editor</button><button onClick={() => void saveRoleVersion()} disabled={!draftApplied || versionBusy} className="rounded-lg bg-emerald-500/90 px-3 py-2 text-xs font-semibold text-slate-950 disabled:opacity-40">{versionBusy ? "Saving version…" : "Save separate role-specific version"}</button></div><p className="mt-2 text-[11px] text-slate-500">This creates a new resume document and leaves your base resume unchanged. Review every suggested claim before saving.</p></div>}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {([{key:"fullName",label:"Name"},{key:"email",label:"Email"},{key:"phone",label:"Phone"},{key:"location",label:"Location"},{key:"links",label:"Portfolio / LinkedIn / GitHub"}] as const).map((item) => <label key={item.key} className="text-sm">{item.label}<input value={fields[item.key]} onChange={(e) => update(item.key,e.target.value)} maxLength={500} className="mt-2 w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2.5"/></label>)}
        </div>
        {sections.map((section) => <label key={section.key} className="mt-5 block text-sm font-medium">{section.label}<span className="mt-1 block text-xs font-normal text-slate-500">{section.hint}</span><textarea value={fields[section.key]} onChange={(e) => update(section.key,e.target.value)} maxLength={20000} rows={section.rows} className="mt-2 w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-3 text-sm leading-6"/></label>)}
        <div className="mt-5 flex flex-wrap gap-2"><button onClick={() => void save()} disabled={busy || !fields.fullName.trim()} className="rounded-xl bg-violet-500 px-5 py-3 text-sm font-semibold disabled:opacity-50">{busy ? "Saving…" : documentId ? (documentId === baseDocumentId ? "Update base resume" : "Update role-specific version") : "Save base resume"}</button><button type="button" onClick={() => void importProfileFacts()} disabled={!documentId || importBusy} className="rounded-xl border border-emerald-300/25 px-4 py-3 text-sm text-emerald-200 disabled:opacity-50">{importBusy ? "Importing…" : "Import fields to profile"}</button></div>
        <div className="mt-2 flex flex-wrap items-center gap-3"><p className="text-xs text-slate-500">Profile import creates unverified facts only. Review them under My Profile before marking any fact verified.</p>{baseDocumentId && documentId !== baseDocumentId && <button type="button" onClick={() => void loadBaseResume()} className="text-xs text-cyan-200 underline">Load base resume</button>}</div>
      </section>
      <section className="min-w-0">
        <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">Live preview</h2><label className="text-xs text-slate-400">Theme<select value={theme} onChange={e=>setTheme(e.target.value as typeof theme)} className="ml-2 rounded-lg border border-white/15 bg-slate-950 px-3 py-2"><option value="modern">Modern</option><option value="classic">Classic</option><option value="compact">Compact</option><option value="executive">Executive</option><option value="minimal">Minimal</option><option value="creative">Creative</option></select></label></div>
        <article className={"mt-4 min-h-[700px] whitespace-pre-wrap break-words rounded-xl bg-white text-sm text-slate-900 shadow-xl "+(theme==="compact"?"p-6 text-xs leading-5":theme==="classic"||theme==="executive"?"p-10 font-serif leading-7":theme==="minimal"?"p-10 leading-7":"p-8 leading-7 sm:p-10")}>
          {fields.fullName && <h3 className={"mb-1 font-bold "+(theme==="compact"?"text-xl":theme==="classic"?"text-3xl":"text-2xl text-violet-800")}>{fields.fullName}</h3>}
          {[fields.email,fields.phone,fields.location,fields.links].filter(Boolean).join(" · ") && <p className="mb-5 text-xs text-slate-600">{[fields.email,fields.phone,fields.location,fields.links].filter(Boolean).join(" · ")}</p>}
          {sections.map((section) => fields[section.key].trim() ? <section key={section.key} className="mb-5"><h4 className={"mb-2 border-b pb-1 text-xs font-bold uppercase tracking-wider "+(theme==="modern"?"border-violet-300 text-violet-800":theme==="compact"?"border-teal-700 text-teal-800":theme==="executive"?"border-blue-900 text-blue-950":theme==="creative"?"border-orange-500 text-orange-800":theme==="minimal"?"border-slate-200 text-slate-600":"border-slate-500 text-slate-900")}>{section.label}</h4><p>{fields[section.key]}</p></section> : null)}
          {!text.trim() && <p className="text-slate-400">Start entering information to see your resume preview.</p>}
        </article>
        <div className="mt-4 flex flex-wrap gap-3">
          <button disabled={!documentId} onClick={() => { window.location.href = "/api/documents/" + documentId + "/export?format=pdf&theme=" + theme; }} className="rounded-xl border border-white/15 px-4 py-2.5 text-sm disabled:opacity-40">Export themed PDF</button>
          <button disabled={!documentId} onClick={() => { window.location.href = "/api/documents/" + documentId + "/export?format=docx&theme=" + theme; }} className="rounded-xl border border-white/15 px-4 py-2.5 text-sm disabled:opacity-40">Export themed DOCX</button>
          <Link href="/documents" className="rounded-xl border border-white/15 px-4 py-2.5 text-sm">Document library</Link>
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-500">Exports are generated from the saved text draft. This preview is not a pixel-perfect rendering of the exported file. Do not add claims, credentials or metrics unless they are accurate and yours.</p>
      </section>
    </div>
  </main>;
}
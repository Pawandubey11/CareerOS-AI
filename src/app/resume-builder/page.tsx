"use client";
import { useMemo, useState } from "react";
import Link from "next/link";

type TailorResponse = { aiDraft?: { summary: { text: string; factIds: string[] }; bullets: { text: string; factIds: string[] }[]; skills: { name: string; factIds: string[] }[] } | null; note?: string; error?: string };
type Fields = { fullName: string; email: string; phone: string; location: string; links: string; summary: string; skills: string; experience: string; education: string; projects: string };
const initial: Fields = { fullName: "", email: "", phone: "", location: "", links: "", summary: "", skills: "", experience: "", education: "", projects: "" };
const sections: { key: keyof Fields; label: string; hint: string; rows: number }[] = [
  { key: "summary", label: "Professional summary", hint: "A concise summary grounded in your real experience.", rows: 3 },
  { key: "skills", label: "Skills", hint: "Separate skills with commas or new lines.", rows: 3 },
  { key: "experience", label: "Experience", hint: "Role, organization, dates and evidence-based achievements.", rows: 7 },
  { key: "education", label: "Education", hint: "Qualification, institution and dates.", rows: 4 },
  { key: "projects", label: "Projects & activities", hint: "Project, your contribution, tools and outcomes.", rows: 5 },
];
export default function ResumeBuilderPage() {
  const [fields, setFields] = useState<Fields>(initial);
  const [documentId, setDocumentId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [theme, setTheme] = useState<"modern" | "classic" | "compact" | "executive" | "minimal" | "creative">("modern");
  const [targetRole, setTargetRole] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [aiConsent, setAiConsent] = useState(false);
  const [tailorBusy, setTailorBusy] = useState(false);
  const [tailorResult, setTailorResult] = useState<TailorResponse | null>(null);
  const text = useMemo(() => [
    fields.fullName, [fields.email, fields.phone, fields.location].filter(Boolean).join(" | "), fields.links,
    "PROFESSIONAL SUMMARY", fields.summary, "SKILLS", fields.skills,
    "EXPERIENCE", fields.experience, "EDUCATION", fields.education, "PROJECTS & ACTIVITIES", fields.projects,
  ].filter((value) => value.trim()).join("\n\n"), [fields]);
  function update(key: keyof Fields, value: string) { setFields((current) => ({ ...current, [key]: value })); }
  async function tailorResume() {
    setTailorBusy(true); setTailorResult(null); setMessage("");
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
    setMessage("AI suggestions copied into the editor. Review and correct them before saving.");
  }
  async function save() {
    setBusy(true); setMessage("");
    try {
      const response = await fetch(documentId ? "/api/documents/" + documentId : "/api/documents", {
        method: documentId ? "PATCH" : "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "RESUME", title: "Resume builder draft", contentText: text }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save resume.");
      setDocumentId(data.document.id); setMessage("Resume draft saved. Review every detail before exporting or sharing.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to save resume."); }
    finally { setBusy(false); }
  }
  return <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
    <Link href="/" className="text-sm text-violet-300">← Dashboard</Link>
    <header className="mt-7"><p className="text-xs font-semibold uppercase tracking-[.2em] text-violet-300">Resume studio</p><h1 className="mt-2 text-3xl font-semibold">Resume builder & live preview</h1><p className="mt-2 text-sm text-slate-400">Build a structured text-first resume, preview changes as you type, then export a PDF or DOCX from your saved draft.</p></header>
    {message && <p role="status" className="mt-5 rounded-xl border border-violet-300/20 bg-violet-300/10 p-3 text-sm">{message}</p>}
    <div className="mt-7 grid gap-6 xl:grid-cols-[1fr_1fr]">
      <section className="rounded-2xl border border-white/10 bg-white/[.03] p-6">
        <h2 className="text-lg font-semibold">Your information</h2>
        <div className="mt-4 rounded-xl border border-violet-300/20 bg-violet-300/5 p-4">
          <h3 className="font-semibold">AI resume tailoring</h3>
          <p className="mt-1 text-xs leading-5 text-slate-400">Enter the target role and job description. With your explicit consent, CareerOS sends verified profile facts and this job description to your configured AI provider. Unsupported claims are rejected when they cite unknown fact IDs.</p>
          <label className="mt-3 block text-sm">Target role<input value={targetRole} onChange={(e) => setTargetRole(e.target.value)} maxLength={160} className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2"/></label>
          <label className="mt-3 block text-sm">Job description<textarea value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} maxLength={12000} rows={5} className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2"/></label>
          <label className="mt-3 flex items-start gap-2 text-xs text-slate-300"><input type="checkbox" checked={aiConsent} onChange={(e) => setAiConsent(e.target.checked)} className="mt-0.5"/> I consent to sending my verified candidate facts and this job description to the configured AI provider for tailoring.</label>
          <button onClick={() => void tailorResume()} disabled={tailorBusy || !targetRole.trim() || !jobDescription.trim() || !aiConsent} className="mt-3 rounded-lg bg-violet-500 px-4 py-2 text-sm font-semibold disabled:opacity-50">{tailorBusy ? "Tailoring…" : "Generate AI tailoring draft"}</button>
          {tailorResult?.aiDraft && <div className="mt-4 rounded-lg border border-white/10 p-3"><p className="text-sm font-medium">Draft ready for review</p><p className="mt-1 text-xs text-slate-400">{tailorResult.aiDraft.bullets.length} evidence-linked bullets · {tailorResult.aiDraft.skills.length} evidence-linked skills</p><button onClick={applyAiDraft} className="mt-3 rounded-lg border border-white/20 px-3 py-2 text-xs">Apply suggestions to editor</button></div>}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {([{key:"fullName",label:"Name"},{key:"email",label:"Email"},{key:"phone",label:"Phone"},{key:"location",label:"Location"},{key:"links",label:"Portfolio / LinkedIn / GitHub"}] as const).map((item) => <label key={item.key} className="text-sm">{item.label}<input value={fields[item.key]} onChange={(e) => update(item.key,e.target.value)} maxLength={500} className="mt-2 w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2.5"/></label>)}
        </div>
        {sections.map((section) => <label key={section.key} className="mt-5 block text-sm font-medium">{section.label}<span className="mt-1 block text-xs font-normal text-slate-500">{section.hint}</span><textarea value={fields[section.key]} onChange={(e) => update(section.key,e.target.value)} maxLength={20000} rows={section.rows} className="mt-2 w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-3 text-sm leading-6"/></label>)}
        <button onClick={() => void save()} disabled={busy || !fields.fullName.trim()} className="mt-5 rounded-xl bg-violet-500 px-5 py-3 text-sm font-semibold disabled:opacity-50">{busy ? "Saving…" : documentId ? "Update resume draft" : "Save resume draft"}</button>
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
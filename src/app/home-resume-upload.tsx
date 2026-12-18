"use client";

import { useRef, useState, type DragEvent, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { FileUp, FileText, CheckCircle2, AlertCircle, LoaderCircle } from "lucide-react";
import { parseResumeFields } from "@/lib/resume/parse-fields";

export function HomeResumeUpload({ signedIn }: { signedIn: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: "success" | "error" | "info"; text: string } | null>(null);

  async function upload(file?: File) {
    if (!file) return;
    if (!signedIn) {
      router.push("/login?next=%2Fresume-builder");
      return;
    }
    const allowed = /\.(pdf|docx)$/i.test(file.name);
    if (!allowed) {
      setStatus({ kind: "error", text: "Please choose a PDF or DOCX file." });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setStatus({ kind: "error", text: "File is larger than 5 MB. Choose a smaller resume." });
      return;
    }
    setBusy(true);
    setStatus({ kind: "info", text: "Uploading and reading your resume…" });
    try {
      const form = new FormData();
      form.set("file", file);
      form.set("title", "Base resume — " + file.name.replace(/\.(pdf|docx)$/i, ""));
      const response = await fetch("/api/documents/upload", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Resume upload failed.");
      const fields = parseResumeFields(result.extractedText || "");
      const imported = await fetch("/api/documents/" + result.document.id + "/import-facts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      });
      const importResult = await imported.json();
      const importNote = imported.ok
        ? " Recognizable profile fields were imported for review."
        : " Some fields could not be recognized automatically; you can still review and edit the extracted resume.";
      setStatus({ kind: "success", text: "Resume uploaded." + importNote + " Opening your editor…" });
      window.setTimeout(() => router.push("/resume-builder?imported=1"), 700);
    } catch (error) {
      setStatus({ kind: "error", text: error instanceof Error ? error.message : "Could not upload this resume." });
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function onChange(event: ChangeEvent<HTMLInputElement>) {
    void upload(event.target.files?.[0]);
  }
  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    void upload(event.dataTransfer.files?.[0]);
  }

  return (
    <section id="resume-upload" className="rounded-3xl border border-violet-300/25 bg-slate-900/85 p-5 shadow-2xl shadow-violet-950/20 sm:p-7">
      <div className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-xl bg-violet-400/15 text-violet-200"><FileText size={21}/></span>
        <div><p className="text-xs font-semibold uppercase tracking-[.18em] text-violet-200">Start here</p><h2 className="text-xl font-semibold text-white">Upload your resume</h2></div>
      </div>
      <p className="mt-3 text-sm leading-6 text-slate-300">Drop your existing resume here. CareerOS extracts it and fills the editable profile fields for you to review.</p>
      <input ref={inputRef} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={onChange} className="sr-only" aria-label="Choose resume PDF or DOCX"/>
      <div
        onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={"mt-5 rounded-2xl border-2 border-dashed p-5 text-center transition sm:p-7 " + (dragging ? "border-violet-300 bg-violet-300/10" : "border-white/20 bg-slate-950/60")}
      >
        <FileUp className="mx-auto text-violet-200" size={28}/>
        <p className="mt-3 text-sm font-medium text-white">Drag and drop your resume</p>
        <p className="mt-1 text-xs text-slate-400">PDF or DOCX · maximum 5 MB</p>
        <button type="button" disabled={busy} onClick={() => signedIn ? inputRef.current?.click() : router.push("/login?next=%2Fresume-builder")} className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-violet-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-400 disabled:opacity-60">
          {busy ? <><LoaderCircle className="animate-spin" size={16}/> Uploading…</> : signedIn ? "Choose resume file" : "Sign in to upload"}
        </button>
      </div>
      {status && <p role="status" className={"mt-3 flex items-start gap-2 rounded-xl p-3 text-xs " + (status.kind === "error" ? "bg-rose-400/10 text-rose-200" : status.kind === "success" ? "bg-emerald-400/10 text-emerald-200" : "bg-violet-300/10 text-violet-100")}>
        {status.kind === "error" ? <AlertCircle size={15}/> : status.kind === "success" ? <CheckCircle2 size={15}/> : <LoaderCircle size={15} className="animate-spin"/>}{status.text}
      </p>}
      <p className="mt-3 text-[11px] leading-5 text-slate-500">Your original file is discarded after text extraction. Only extracted resume text is saved privately. Scanned PDFs need OCR, which is not available yet.</p>
    </section>
  );
}

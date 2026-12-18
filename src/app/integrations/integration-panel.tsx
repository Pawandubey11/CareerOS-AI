"use client";

import { useState, type FormEvent } from "react";

type GmailMessage = { id: string; from: string; subject: string; date: string | null; snippet: string; category: string };
type CalendarEvent = { id: string; summary: string; start: string | null; end: string | null; url: string | null };

export default function IntegrationPanel({ connectedEmail }: { connectedEmail: string | null }) {
  const [messages, setMessages] = useState<GmailMessage[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState("Interview");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [draftTo, setDraftTo] = useState("");
  const [draftSubject, setDraftSubject] = useState("");
  const [draftBody, setDraftBody] = useState("");

  async function load(path: string) {
    setBusy(true); setMessage("");
    try {
      const response = await fetch(path, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load integration data.");
      if (path.includes("/gmail")) setMessages(data.messages ?? []);
      else setEvents(data.events ?? []);
      setMessage("Data refreshed.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to load integration data.");
    } finally { setBusy(false); }
  }

  async function createEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/integrations/google/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ summary, start: new Date(start).toISOString(), end: new Date(end).toISOString() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to create event.");
      setMessage("Calendar event created.");
      await load("/api/integrations/google/calendar");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to create event.");
    } finally { setBusy(false); }
  }

  async function createDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/integrations/google/gmail/drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: draftTo, subject: draftSubject, body: draftBody }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to create Gmail draft.");
      setDraftSubject(""); setDraftBody("");
      setMessage("Draft created in Gmail. It has not been sent; review and send it yourself from Gmail.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to create Gmail draft.");
    } finally { setBusy(false); }
  }

  async function disconnect() {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/integrations/google/disconnect", { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to disconnect Google.");
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to disconnect Google.");
      setBusy(false);
    }
  }

  if (!connectedEmail) {
    return <section className="rounded-2xl border border-white/10 bg-white/[.03] p-6">
      <h2 className="text-xl font-semibold">Google account</h2>
      <p className="mt-2 text-sm text-slate-400">Connect Gmail read-only access and Google Calendar event access. Tokens are encrypted at rest.</p>
      <a href="/api/integrations/google/connect" className="mt-5 inline-flex rounded-xl bg-violet-500 px-5 py-3 text-sm font-semibold">Connect Google</a>
    </section>;
  }

  return <div className="space-y-6">
    <section className="rounded-2xl border border-emerald-300/20 bg-emerald-300/5 p-6">
      <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">Connected</p>
      <h2 className="mt-2 text-xl font-semibold">{connectedEmail}</h2>
      <p className="mt-2 text-sm text-slate-400">Gmail: read messages and create drafts. Calendar: view and create events. CareerOS never sends email.</p><a href="/api/integrations/google/connect" className="mt-3 inline-block text-xs text-cyan-300">Reauthorize Google scopes ↗</a>
      <button onClick={() => void disconnect()} disabled={busy} className="mt-4 rounded-lg border border-white/15 px-4 py-2 text-sm disabled:opacity-50">Disconnect Google</button>
    </section>

    {message && <p role="status" className="rounded-xl border border-white/10 bg-white/5 p-3 text-sm">{message}</p>}

    <section className="rounded-2xl border border-white/10 bg-white/[.03] p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-xl font-semibold">Gmail application correspondence</h2><p className="mt-1 text-sm text-slate-400">Recent messages, categorized locally by subject and snippet.</p></div>
        <button onClick={() => void load("/api/integrations/google/gmail")} disabled={busy} className="rounded-lg border border-white/15 px-4 py-2 text-sm">Load messages</button>
      </div>
      <div className="mt-4 space-y-3">
        {messages.map((item) => <article key={item.id} className="rounded-xl border border-white/10 p-4">
          <div className="flex flex-wrap justify-between gap-2"><span className="text-xs font-semibold text-violet-300">{item.category}</span><time className="text-xs text-slate-500">{item.date ?? ""}</time></div>
          <h3 className="mt-1 font-medium">{item.subject}</h3><p className="mt-1 text-xs text-slate-400">{item.from}</p><p className="mt-2 text-sm text-slate-300">{item.snippet}</p>
        </article>)}
        {!messages.length && <p className="text-sm text-slate-500">Load recent messages to view application and interview correspondence.</p>}
      </div>
    </section>

    <section className="rounded-2xl border border-white/10 bg-white/[.03] p-6">
      <h2 className="text-xl font-semibold">Create Gmail draft</h2>
      <p className="mt-1 text-sm text-slate-400">Prepare an application or recruiter email in Gmail. CareerOS saves it as a draft and never sends it.</p>
      <form onSubmit={createDraft} className="mt-4 space-y-3">
        <label className="block text-sm">Recipient email<input required type="email" value={draftTo} onChange={(e) => setDraftTo(e.target.value)} maxLength={254} className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2"/></label>
        <label className="block text-sm">Subject<input required value={draftSubject} onChange={(e) => setDraftSubject(e.target.value)} maxLength={200} className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2"/></label>
        <label className="block text-sm">Message<textarea required value={draftBody} onChange={(e) => setDraftBody(e.target.value)} maxLength={12000} rows={6} className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2"/></label>
        <button disabled={busy || !draftTo.trim() || !draftSubject.trim() || !draftBody.trim()} className="rounded-lg bg-violet-500 px-4 py-2 text-sm font-semibold disabled:opacity-50">Save Gmail draft</button>
      </form>
    </section>

    <section className="rounded-2xl border border-white/10 bg-white/[.03] p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-xl font-semibold">Google Calendar</h2><p className="mt-1 text-sm text-slate-400">View upcoming events and add interview reminders.</p></div>
        <button onClick={() => void load("/api/integrations/google/calendar")} disabled={busy} className="rounded-lg border border-white/15 px-4 py-2 text-sm">Load events</button>
      </div>
      <form onSubmit={createEvent} className="mt-5 grid gap-3 sm:grid-cols-3">
        <label className="text-sm">Event title<input required value={summary} onChange={(e) => setSummary(e.target.value)} className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2"/></label>
        <label className="text-sm">Start<input required type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2"/></label>
        <label className="text-sm">End<input required type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2"/></label>
        <button disabled={busy || !start || !end} className="rounded-lg bg-violet-500 px-4 py-2 text-sm font-semibold disabled:opacity-50 sm:col-span-3">Create calendar event</button>
      </form>
      <div className="mt-5 space-y-2">
        {events.map((event) => <article key={event.id} className="rounded-xl border border-white/10 p-3"><p className="font-medium">{event.summary}</p><p className="mt-1 text-xs text-slate-400">{event.start ?? "Date unavailable"} – {event.end ?? ""}</p></article>)}
        {!events.length && <p className="text-sm text-slate-500">Load upcoming events to see your calendar.</p>}
      </div>
    </section>
  </div>;
}

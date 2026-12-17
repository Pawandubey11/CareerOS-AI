"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";

type Fact = { id: string; category: string; value: unknown; sourceType: string; sourceLabel: string | null; verified: boolean; updatedAt: string };
type Profile = { id: string; email: string; name: string | null };

export default function ProfilePage() {
  const [profile,setProfile]=useState<Profile|null>(null);
  const [name,setName]=useState("");
  const [facts,setFacts]=useState<Fact[]>([]);
  const [category,setCategory]=useState("skill");
  const [value,setValue]=useState("");
  const [sourceLabel,setSourceLabel]=useState("");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(true);

  async function load() {
    setBusy(true);
    try {
      const response=await fetch("/api/profile");
      if(response.status===401){window.location.href="/login";return;}
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"Unable to load profile.");
      setProfile(data.profile);setName(data.profile?.name??"");setFacts(data.facts??[]);
    } catch(e) {setMessage(e instanceof Error?e.message:"Unable to load profile.");}
    finally {setBusy(false);}
  }
  useEffect(()=>{void load();},[]);

  async function saveProfile(e:FormEvent) {
    e.preventDefault();setMessage("");
    const r=await fetch("/api/profile",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:name.trim()||null})});
    const d=await r.json();setMessage(r.ok?"Profile saved.":d.error||"Unable to save profile.");
    if(r.ok)setProfile(d.profile);
  }
  async function addFact(e:FormEvent) {
    e.preventDefault();setMessage("");
    const parsed:unknown={text:value.trim()};
    const r=await fetch("/api/facts",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({category:category.trim(),value:parsed,sourceType:"USER_INPUT",...(sourceLabel.trim()?{sourceLabel:sourceLabel.trim()}:{})})});
    const d=await r.json();if(!r.ok){setMessage(d.error||"Unable to add fact.");return;}
    setFacts(current=>[d.fact,...current]);setValue("");setSourceLabel("");setMessage("Fact added. Verify it only after checking the source.");
  }
  async function verifyFact(fact:Fact) {
    const r=await fetch(`/api/facts/${fact.id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({verified:!fact.verified})});
    const d=await r.json();if(!r.ok){setMessage(d.error||"Unable to update fact.");return;}
    setFacts(current=>current.map(item=>item.id===fact.id?d.fact:item));
  }
  async function deleteFact(id:string) {
    const r=await fetch(`/api/facts/${id}`,{method:"DELETE"});
    if(!r.ok){const d=await r.json();setMessage(d.error||"Unable to delete fact.");return;}
    setFacts(current=>current.filter(item=>item.id!==id));setMessage("Fact deleted.");
  }

  return <main className="mx-auto max-w-4xl px-5 py-10 sm:px-8">
    <Link href="/" className="text-sm text-violet-300">← Dashboard</Link>
    <div className="mt-7"><p className="text-xs font-semibold uppercase tracking-[.2em] text-violet-300">Candidate workspace</p><h1 className="mt-2 text-3xl font-semibold">Your profile & verified facts</h1><p className="mt-2 text-sm leading-6 text-slate-400">Keep your career evidence accurate. Facts are private to your account; only mark them verified after checking the source.</p></div>
    {message&&<p role="status" className="mt-5 rounded-xl border border-violet-300/20 bg-violet-300/10 p-3 text-sm text-violet-100">{message}</p>}
    <section className="mt-7 rounded-2xl border border-white/10 bg-white/[.03] p-6">
      <h2 className="text-lg font-semibold">Basic details</h2>
      {busy?<p className="mt-4 text-sm text-slate-400">Loading profile…</p>:<form onSubmit={saveProfile} className="mt-4 space-y-4">
        <label className="block text-sm">Email address<input value={profile?.email??""} readOnly className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/70 px-4 py-3 text-slate-400"/></label>
        <label className="block text-sm">Display name<input value={name} onChange={e=>setName(e.target.value)} maxLength={100} className="mt-2 w-full rounded-xl border border-white/15 bg-slate-950 px-4 py-3 outline-none focus:border-violet-400"/></label>
        <button className="rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-semibold">Save profile</button>
      </form>}
    </section>
    <section className="mt-6 rounded-2xl border border-white/10 bg-white/[.03] p-6">
      <h2 className="text-lg font-semibold">Add career fact</h2>
      <form onSubmit={addFact} className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Category<input required value={category} onChange={e=>setCategory(e.target.value)} maxLength={80} placeholder="skill, education, project…" className="mt-2 w-full rounded-xl border border-white/15 bg-slate-950 px-4 py-3"/></label>
        <label className="text-sm">Evidence/source label<input value={sourceLabel} onChange={e=>setSourceLabel(e.target.value)} maxLength={200} placeholder="e.g. Course certificate" className="mt-2 w-full rounded-xl border border-white/15 bg-slate-950 px-4 py-3"/></label>
        <label className="text-sm sm:col-span-2">Fact or evidence note<textarea required value={value} onChange={e=>setValue(e.target.value)} maxLength={5000} rows={3} placeholder="Describe a skill, project, qualification, or achievement…" className="mt-2 w-full rounded-xl border border-white/15 bg-slate-950 px-4 py-3"/></label>
        <div className="sm:col-span-2"><button className="rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-semibold">Add fact</button></div>
      </form>
    </section>
    <section className="mt-6 rounded-2xl border border-white/10 bg-white/[.03] p-6">
      <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Your facts</h2><span className="text-xs text-slate-500">{facts.length} saved</span></div>
      <div className="mt-4 space-y-3">{facts.length===0?<p className="text-sm text-slate-400">No facts yet. Add your first skill, project, or qualification above.</p>:facts.map(f=><article key={f.id} className="rounded-xl border border-white/10 bg-slate-950/50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><span className="rounded-full bg-violet-400/10 px-2.5 py-1 text-xs text-violet-200">{f.category}</span><span className={`rounded-full px-2.5 py-1 text-xs ${f.verified?"bg-emerald-400/10 text-emerald-200":"bg-amber-400/10 text-amber-200"}`}>{f.verified?"Verified":"Unverified"}</span></div><div className="flex gap-2"><button onClick={()=>void verifyFact(f)} className="text-xs text-violet-300">{f.verified?"Unverify":"Mark verified"}</button><button onClick={()=>void deleteFact(f.id)} className="text-xs text-rose-300">Delete</button></div></div>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-200">{typeof f.value==="object"&&f.value!==null&&"text" in f.value?String((f.value as {text:unknown}).text):JSON.stringify(f.value)}</p>
        {f.sourceLabel&&<p className="mt-2 text-xs text-slate-500">Source: {f.sourceLabel}</p>}
      </article>)}</div>
    </section>
  </main>;
}

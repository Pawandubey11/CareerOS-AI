"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";

type Status="SAVED"|"PLANNING"|"APPLIED"|"ASSESSMENT"|"INTERVIEW"|"OFFER"|"REJECTED"|"WITHDRAWN";
type QueueTask={id:string;status:string;attempts:number;result:{tailoring?:{targetRole?:string;prioritizedFacts?:{factId:string;category:string;text:string}[];uncoveredKeywords?:string[]};coverLetterBrief?:{opening?:string;jobNeedsToAddress?:string[];closing?:string};checklist?:string[]}|null;error:string|null};
type Application={id:string;company:string;roleTitle:string;jobUrl:string|null;status:Status;notes:string|null;nextAction:string|null;nextActionAt:string|null;updatedAt:string;interviews?:{id:string;type:string;scheduledAt:string|null;googleEventId:string|null;googleEventUrl:string|null}[]};
const statuses:Status[]=["SAVED","PLANNING","APPLIED","ASSESSMENT","INTERVIEW","OFFER","REJECTED","WITHDRAWN"];
const label=(s:Status)=>s.charAt(0)+s.slice(1).toLowerCase();

export default function ApplicationsPage(){
 const [items,setItems]=useState<Application[]>([]);
 const [company,setCompany]=useState("");const [roleTitle,setRoleTitle]=useState("");const [jobUrl,setJobUrl]=useState("");const [notes,setNotes]=useState("");
 const [message,setMessage]=useState("");const [loading,setLoading]=useState(true);const [queueTasks,setQueueTasks]=useState<Record<string,QueueTask>>({});const [queueBusy,setQueueBusy]=useState<string|null>(null);
 async function load(){try{const r=await fetch("/api/applications");if(r.status===401){window.location.href="/login";return;}const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to load applications.");setItems(d.applications??[]);}catch(e){setMessage(e instanceof Error?e.message:"Unable to load applications.");}finally{setLoading(false);}}
 useEffect(()=>{void load();},[]);
 async function refreshQueue(id:string){
  const r=await fetch(`/api/applications/${id}/queue`,{cache:"no-store"});
  const d=await r.json();
  if(!r.ok)throw new Error(d.error||"Unable to load preparation status.");
  if(d.tasks?.[0])setQueueTasks(current=>({...current,[id]:d.tasks[0]}));
 }
 async function syncCalendar(id:string){
  setMessage("");
  try{
   const r=await fetch(`/api/applications/${id}/calendar-sync`,{method:"POST"});
   const d=await r.json();
   if(!r.ok)throw new Error(d.error||"Unable to sync interview.");
   await load();
   setMessage(d.alreadyLinked?"Interview is already linked to Google Calendar.":"Upcoming interview added to Google Calendar.");
  }catch(e){setMessage(e instanceof Error?e.message:"Unable to sync interview.");}
 }
 async function copyBrowserFields(id:string){
  setMessage("");
  try{
   const r=await fetch(`/api/applications/${id}/browser-fields`,{cache:"no-store"});
   const d=await r.json();
   if(!r.ok)throw new Error(d.error||"Unable to create field mapping.");
   if(!d.mapping?.length)throw new Error("No unambiguous verified contact facts found. Verify name, email or phone facts in your profile first.");
   await navigator.clipboard.writeText(JSON.stringify(d.mapping,null,2));
   setMessage("Verified field suggestions copied. Review the labels and values, save them as approved-fields.json, then run the local browser assist command.");
  }catch(e){setMessage(e instanceof Error?e.message:"Unable to copy browser field mapping.");}
 }
 async function queuePreparation(id:string){
  setQueueBusy(id);setMessage("");
  try{
   const r=await fetch(`/api/applications/${id}/queue`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({})});
   const d=await r.json();
   if(!r.ok)throw new Error(d.error||"Unable to queue preparation.");
   await refreshQueue(id);
   setMessage("Application preparation queued. The worker will process it when scheduled.");
  }catch(e){setMessage(e instanceof Error?e.message:"Unable to queue preparation.");}
  finally{setQueueBusy(null);}
 }
 async function create(e:FormEvent){e.preventDefault();setMessage("");const r=await fetch("/api/applications",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({company,roleTitle,...(jobUrl.trim()?{jobUrl:jobUrl.trim()}:{}),...(notes.trim()?{notes:notes.trim()}:{})})});const d=await r.json();if(!r.ok){setMessage(d.error||"Unable to save application.");return;}setItems(current=>[d.application,...current]);setCompany("");setRoleTitle("");setJobUrl("");setNotes("");setMessage("Application saved.");}
 async function changeStatus(item:Application,status:Status){const r=await fetch(`/api/applications/${item.id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({status})});const d=await r.json();if(!r.ok){setMessage(d.error||"Unable to update status.");return;}setItems(current=>current.map(x=>x.id===item.id?d.application:x));}
 async function remove(id:string){const r=await fetch(`/api/applications/${id}`,{method:"DELETE"});const d=await r.json();if(!r.ok){setMessage(d.error||"Unable to delete application.");return;}setItems(current=>current.filter(x=>x.id!==id));}
 return <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8"><Link href="/" className="text-sm text-violet-300">← Dashboard</Link><div className="mt-7"><p className="text-xs font-semibold uppercase tracking-[.2em] text-violet-300">Application workspace</p><h1 className="mt-2 text-3xl font-semibold">Application tracker</h1><p className="mt-2 text-sm text-slate-400">Save opportunities, track progress, and keep status history. You control every update.</p></div>
 {message&&<p role="status" className="mt-5 rounded-xl border border-violet-300/20 bg-violet-300/10 p-3 text-sm text-violet-100">{message}</p>}
 <section className="mt-7 rounded-2xl border border-white/10 bg-white/[.03] p-6"><h2 className="font-semibold">Add an application</h2><form onSubmit={create} className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-sm">Company<input required value={company} onChange={e=>setCompany(e.target.value)} maxLength={160} className="mt-2 w-full rounded-xl border border-white/15 bg-slate-950 px-4 py-3"/></label><label className="text-sm">Role title<input required value={roleTitle} onChange={e=>setRoleTitle(e.target.value)} maxLength={180} className="mt-2 w-full rounded-xl border border-white/15 bg-slate-950 px-4 py-3"/></label><label className="text-sm sm:col-span-2">Job URL (optional)<input type="url" value={jobUrl} onChange={e=>setJobUrl(e.target.value)} maxLength={2048} className="mt-2 w-full rounded-xl border border-white/15 bg-slate-950 px-4 py-3"/></label><label className="text-sm sm:col-span-2">Notes (optional)<textarea value={notes} onChange={e=>setNotes(e.target.value)} maxLength={10000} rows={2} className="mt-2 w-full rounded-xl border border-white/15 bg-slate-950 px-4 py-3"/></label><div><button className="rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-semibold">Save application</button></div></form></section>
 <section className="mt-7"><div className="flex items-center justify-between"><h2 className="text-xl font-semibold">Your applications</h2><span className="text-xs text-slate-500">{items.length} tracked</span></div>{loading?<p className="mt-5 text-sm text-slate-400">Loading…</p>:items.length===0?<p className="mt-5 rounded-xl border border-white/10 p-6 text-sm text-slate-400">No applications yet. Add one above to start your tracker.</p>:<div className="mt-4 grid gap-3 md:grid-cols-2">{items.map(item=><article key={item.id} className="rounded-2xl border border-white/10 bg-white/[.03] p-5"><div className="flex items-start justify-between gap-3"><div><h3 className="font-semibold">{item.roleTitle}</h3><p className="mt-1 text-sm text-slate-400">{item.company}</p></div><button onClick={()=>void remove(item.id)} className="text-xs text-rose-300">Delete</button></div>{item.jobUrl&&<a href={item.jobUrl} target="_blank" rel="noreferrer" className="mt-3 block truncate text-xs text-cyan-300">View job posting ↗</a>}{item.notes&&<p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-300">{item.notes}</p>}<div className="mt-4 flex flex-wrap items-center gap-2">
 <button onClick={()=>void queuePreparation(item.id)} disabled={queueBusy===item.id} className="rounded-lg bg-violet-500 px-3 py-2 text-xs font-semibold disabled:opacity-50">{queueBusy===item.id?"Queueing…":"Queue preparation"}</button>
 <button onClick={()=>void refreshQueue(item.id).catch(e=>setMessage(e.message))} className="rounded-lg border border-white/15 px-3 py-2 text-xs">Refresh prep status</button><button onClick={()=>void copyBrowserFields(item.id)} className="rounded-lg border border-cyan-300/20 px-3 py-2 text-xs text-cyan-200">Copy browser field suggestions</button>{item.interviews?.some((interview)=>interview.scheduledAt)&&<button onClick={()=>void syncCalendar(item.id)} className="rounded-lg border border-emerald-300/20 px-3 py-2 text-xs text-emerald-200">Sync next interview to Google Calendar</button>}
 </div>
 {queueTasks[item.id]&&<div className="mt-3 rounded-lg border border-white/10 bg-black/10 p-3 text-xs">
  <p className="font-semibold">Preparation: {queueTasks[item.id].status} · attempts {queueTasks[item.id].attempts}</p>
  {queueTasks[item.id].result?.tailoring&&<div className="mt-2 space-y-2 text-slate-300">
   <p>{queueTasks[item.id].result?.tailoring?.prioritizedFacts?.length??0} verified evidence facts prioritized · {(queueTasks[item.id].result?.tailoring?.uncoveredKeywords??[]).length} uncovered job keywords</p>
   {queueTasks[item.id].result?.tailoring?.prioritizedFacts?.slice(0,5).map((fact)=><p key={fact.factId} className="border-l border-violet-300/30 pl-2">{fact.category}: {fact.text}</p>)}
   {queueTasks[item.id].result?.coverLetterBrief?.opening&&<p className="mt-2 text-slate-400">Cover letter brief: {queueTasks[item.id].result?.coverLetterBrief?.opening}</p>}
   {queueTasks[item.id].result?.checklist?.length&&<p className="text-slate-400">Review checklist: {queueTasks[item.id].result?.checklist?.length} steps</p>}
  </div>}
  {queueTasks[item.id].error&&<p className="mt-1 text-rose-300">{queueTasks[item.id].error}</p>}
 </div>}
 <div className="mt-4 flex items-center justify-between gap-3"><span className="text-xs text-slate-500">Status</span><select value={item.status} onChange={e=>void changeStatus(item,e.target.value as Status)} className="rounded-lg border border-white/15 bg-slate-950 px-3 py-2 text-xs">{statuses.map(s=><option key={s} value={s}>{label(s)}</option>)}</select></div><p className="mt-3 text-[11px] text-slate-600">Updated {new Date(item.updatedAt).toLocaleDateString()}</p></article>)}</div>}</section></main>;
}

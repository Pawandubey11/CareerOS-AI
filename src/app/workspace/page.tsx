"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";

type Resource="contacts"|"tasks"|"notes"|"stories";
type Item={id:string;title?:string;name?:string;company?:string|null;role?:string|null;content?:string;description?:string|null;dueAt?:string|null;completedAt?:string|null;situation?:string;task?:string;action?:string;result?:string;skills?:string[]};
const resources:Resource[]=["contacts","tasks","notes","stories"];
const label=(r:Resource)=>({contacts:"Career contacts",tasks:"Career tasks",notes:"Career notes",stories:"Interview story bank"}[r]);

export default function CareerWorkspacePage(){
 const [resource,setResource]=useState<Resource>("stories");
 const [items,setItems]=useState<Item[]>([]);
 const [fields,setFields]=useState<Record<string,string>>({});
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 async function load(r:Resource){setBusy(true);try{const response=await fetch("/api/workspace/"+r);const data=await response.json();if(!response.ok)throw new Error(data.error||"Unable to load workspace.");setItems(data.items||[]);}catch(e){setMessage(e instanceof Error?e.message:"Unable to load workspace.");}finally{setBusy(false);}}
 useEffect(()=>{void load(resource);},[resource]);
 function set(key:string,value:string){setFields(v=>({...v,[key]:value}));}
 async function create(event:FormEvent){event.preventDefault();setMessage("");let payload:Record<string,unknown>;
  if(resource==="contacts")payload={name:fields.name,company:fields.company||undefined,role:fields.role||undefined,email:fields.email||undefined,profileUrl:fields.profileUrl||undefined,notes:fields.notes||undefined};
  else if(resource==="tasks")payload={title:fields.title,description:fields.description||undefined,dueAt:fields.dueAt?new Date(fields.dueAt).toISOString():undefined};
  else if(resource==="notes")payload={title:fields.title,content:fields.content};
  else payload={title:fields.title,situation:fields.situation,task:fields.task,action:fields.action,result:fields.result,skills:(fields.skills||"").split(",").map(x=>x.trim()).filter(Boolean)};
  const response=await fetch("/api/workspace/"+resource,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});const data=await response.json();if(!response.ok){setMessage(data.error||"Unable to save item.");return;}setItems(v=>[data.item,...v]);setFields({});setMessage("Saved.");
 }
 async function remove(id:string){const response=await fetch("/api/workspace/"+resource+"/"+id,{method:"DELETE"});const data=await response.json();if(!response.ok){setMessage(data.error||"Unable to delete item.");return;}setItems(v=>v.filter(x=>x.id!==id));}
 async function toggle(item:Item){const completedAt=item.completedAt?null:new Date().toISOString();const response=await fetch("/api/workspace/tasks/"+item.id,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({completedAt})});const data=await response.json();if(!response.ok){setMessage(data.error||"Unable to update task.");return;}setItems(v=>v.map(x=>x.id===item.id?{...x,completedAt}:x));}
 const input=(name:string,placeholder=name,required=true)=><input required={required} value={fields[name]||""} onChange={e=>set(name,e.target.value)} placeholder={placeholder} className="w-full rounded-xl border border-white/15 bg-slate-950 px-4 py-3 text-sm"/>;
 const area=(name:string,placeholder=name,required=true)=><textarea required={required} value={fields[name]||""} onChange={e=>set(name,e.target.value)} placeholder={placeholder} rows={3} className="w-full rounded-xl border border-white/15 bg-slate-950 px-4 py-3 text-sm"/>;
 return <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8"><Link href="/" className="text-sm text-violet-300">← Dashboard</Link><h1 className="mt-7 text-3xl font-semibold">Career workspace</h1><p className="mt-2 text-sm text-slate-400">Keep your professional network, next actions, notes and interview examples in one private workspace.</p>
 <nav className="mt-6 flex flex-wrap gap-2">{resources.map(r=><button key={r} onClick={()=>{setResource(r);setMessage("");}} className={"rounded-xl border px-3 py-2 text-sm "+(resource===r?"border-violet-300/50 bg-violet-400/15 text-violet-200":"border-white/10 text-slate-400")}>{label(r)}</button>)}</nav>
 {message&&<p role="status" className="mt-4 rounded-xl border border-violet-300/20 bg-violet-300/10 p-3 text-sm">{message}</p>}
 <section className="mt-5 rounded-2xl border border-white/10 bg-white/[.03] p-5"><h2 className="font-semibold">Add {label(resource).toLowerCase()}</h2><form onSubmit={create} className="mt-4 grid gap-3 sm:grid-cols-2">
 {resource==="contacts"&&<>{input("name","Contact name")} {input("company","Company",false)} {input("role","Role",false)} {input("email","Email",false)} {input("profileUrl","Professional profile URL",false)} <div className="sm:col-span-2">{area("notes","Context and follow-up notes",false)}</div></>}
 {resource==="tasks"&&<>{input("title","Task title")} <label className="text-xs text-slate-400">Due date<input type="datetime-local" value={fields.dueAt||""} onChange={e=>set("dueAt",e.target.value)} className="mt-2 w-full rounded-xl border border-white/15 bg-slate-950 px-4 py-3"/></label><div className="sm:col-span-2">{area("description","Task details",false)}</div></>}
 {resource==="notes"&&<>{input("title","Note title")} <div className="sm:col-span-2">{area("content","Your note")}</div></>}
 {resource==="stories"&&<>{input("title","Story title")} {input("skills","Skills, comma separated",false)} <div>{area("situation","Situation")}</div><div>{area("task","Task")}</div><div>{area("action","Action you took")}</div><div>{area("result","Result and evidence")}</div></>}
 <div className="sm:col-span-2"><button className="rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-semibold">Save</button></div></form></section>
 <section className="mt-7"><h2 className="text-xl font-semibold">{label(resource)}</h2>{busy?<p className="mt-4 text-sm text-slate-400">Loading…</p>:items.length===0?<p className="mt-4 rounded-xl border border-white/10 p-5 text-sm text-slate-400">Nothing saved yet.</p>:<div className="mt-4 grid gap-3 sm:grid-cols-2">{items.map(item=><article key={item.id} className="rounded-2xl border border-white/10 bg-white/[.03] p-5"><div className="flex items-start justify-between gap-3"><h3 className="font-semibold">{item.title||item.name}</h3><button onClick={()=>void remove(item.id)} className="text-xs text-rose-300">Delete</button></div>{resource==="contacts"&&<p className="mt-2 text-sm text-slate-400">{[item.role,item.company].filter(Boolean).join(" · ")}</p>}{resource==="tasks"&&<><p className="mt-2 text-sm text-slate-400">{item.description}</p><p className="mt-2 text-xs text-slate-500">{item.dueAt?new Date(item.dueAt).toLocaleString():"No due date"}</p><button onClick={()=>void toggle(item)} className="mt-3 rounded-lg border border-white/15 px-3 py-1.5 text-xs">{item.completedAt?"Mark open":"Mark complete"}</button></>}{resource==="notes"&&<p className="mt-2 whitespace-pre-wrap text-sm text-slate-300">{item.content}</p>}{resource==="stories"&&<div className="mt-3 space-y-2 text-sm text-slate-300"><p><b>Situation:</b> {item.situation}</p><p><b>Task:</b> {item.task}</p><p><b>Action:</b> {item.action}</p><p><b>Result:</b> {item.result}</p>{item.skills?.length?<p className="text-xs text-violet-200">Skills: {item.skills.join(", ")}</p>:null}</div>}</article>)}</div>}</section></main>;
}

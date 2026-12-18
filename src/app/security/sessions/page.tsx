"use client";
import {useCallback,useEffect,useState} from "react";
import Link from "next/link";
type Session={id:string;createdAt:string;expiresAt:string;current:boolean};
export default function SessionsPage(){
 const [sessions,setSessions]=useState<Session[]>([]);const [message,setMessage]=useState("");
 async function load(){const r=await fetch("/api/auth/sessions");if(r.status===401){window.location.href="/login";return;}const d=await r.json();if(!r.ok){setMessage(d.error||"Unable to load sessions.");return;}setSessions(d.sessions||[]);}
 useEffect(()=>{void load();},[]);
 async function revoke(id:string){const r=await fetch("/api/auth/sessions/"+id,{method:"DELETE"});const d=await r.json();if(!r.ok){setMessage(d.error||"Unable to revoke session.");return;}setSessions(v=>v.filter(s=>s.id!==id));setMessage("Session revoked.");}
 return <main className="mx-auto max-w-3xl px-5 py-10"><Link href="/" className="text-sm text-violet-300">← Dashboard</Link><h1 className="mt-7 text-3xl font-semibold">Active sessions</h1><p className="mt-2 text-sm text-slate-400">Review signed-in sessions and revoke ones you no longer use.</p>{message&&<p role="status" className="mt-4 text-sm text-violet-200">{message}</p>}<div className="mt-6 space-y-3">{sessions.map(s=><article key={s.id} className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[.03] p-4"><div><p className="text-sm font-medium">{s.current?"This session":"Signed-in session"}</p><p className="mt-1 text-xs text-slate-500">Created {new Date(s.createdAt).toLocaleString()} · Expires {new Date(s.expiresAt).toLocaleString()}</p></div>{!s.current&&<button onClick={()=>void revoke(s.id)} className="text-xs text-rose-300">Revoke</button>}</article>)}{sessions.length===0&&<p className="rounded-xl border border-white/10 p-5 text-sm text-slate-400">No active sessions found.</p>}</div></main>;
}

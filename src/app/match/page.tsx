"use client";
import Link from "next/link";
import {useState} from "react";
type Result={score:number;confidence:"high"|"medium"|"low";blockers:string[];explanation:string[];factors:{name:string;score:number|null;weight:number;detail:string}[];matchedSkills:string[];missingSkills:string[]};
export default function MatchPage(){
 const [skills,setSkills]=useState("TypeScript, React, SQL");
 const [years,setYears]=useState(2);
 const [locations,setLocations]=useState("Bengaluru, Remote");
 const [company,setCompany]=useState("Example company");
 const [title,setTitle]=useState("Frontend Developer");
 const [required,setRequired]=useState("React, TypeScript, CSS");
 const [minYears,setMinYears]=useState(1);
 const [result,setResult]=useState<Result|null>(null);
 const [error,setError]=useState("");
 const [loading,setLoading]=useState(false);
 async function evaluate(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();setLoading(true);setError("");setResult(null);
  try{
   const response=await fetch("/api/match/preview",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({
    profile:{skills:skills.split(",").map(s=>s.trim()).filter(Boolean),yearsExperience:years,preferredLocations:locations.split(",").map(s=>s.trim()).filter(Boolean)},
    job:{title,company,description:"User-entered role preview",location:locations.split(",")[0]?.trim(),requiredSkills:required.split(",").map(s=>s.trim()).filter(Boolean),minExperience:minYears}
   })});
   const data=await response.json();if(!response.ok)throw new Error(data.error??"Could not calculate match.");setResult(data);
  }catch(e){setError(e instanceof Error?e.message:"Unexpected error.");}finally{setLoading(false);}
 }
 return <main className="mx-auto min-h-screen max-w-5xl px-5 py-8 sm:px-8">
  <Link href="/" className="text-sm text-violet-300 hover:text-violet-200">← Back to CareerOS</Link>
  <div className="mt-8"><p className="text-xs font-semibold uppercase tracking-[.2em] text-violet-300">Career intelligence</p><h1 className="mt-2 text-4xl font-semibold tracking-tight">Job match preview</h1><p className="mt-3 max-w-2xl leading-7 text-slate-400">Compare your stated skills and experience with a role. The score is deterministic and explainable—not a hiring prediction.</p></div>
  <form onSubmit={evaluate} className="mt-8 grid gap-5 rounded-3xl border border-white/10 bg-white/[.03] p-6 md:grid-cols-2">
   <label className="block text-sm text-slate-300">Your skills <span className="text-slate-500">(comma separated)</span><textarea value={skills} onChange={e=>setSkills(e.target.value)} rows={3} className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/70 p-3 text-sm text-white outline-none focus:border-violet-400"/></label>
   <label className="block text-sm text-slate-300">Required role skills <span className="text-slate-500">(comma separated)</span><textarea value={required} onChange={e=>setRequired(e.target.value)} rows={3} className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/70 p-3 text-sm text-white outline-none focus:border-violet-400"/></label>
   <label className="block text-sm text-slate-300">Years of experience<input type="number" min="0" max="60" value={years} onChange={e=>setYears(Number(e.target.value))} className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/70 p-3 text-sm text-white"/></label>
   <label className="block text-sm text-slate-300">Minimum years requested<input type="number" min="0" max="60" value={minYears} onChange={e=>setMinYears(Number(e.target.value))} className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/70 p-3 text-sm text-white"/></label>
   <label className="block text-sm text-slate-300">Company<input value={company} onChange={e=>setCompany(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/70 p-3 text-sm text-white"/></label>
   <label className="block text-sm text-slate-300">Role title<input value={title} onChange={e=>setTitle(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/70 p-3 text-sm text-white"/></label>
   <label className="block text-sm text-slate-300 md:col-span-2">Preferred locations<input value={locations} onChange={e=>setLocations(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/70 p-3 text-sm text-white"/></label>
   <button disabled={loading} className="rounded-xl bg-violet-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-400 disabled:opacity-50 md:col-span-2">{loading?"Calculating…":"Calculate match"}</button>
  </form>
  {error&&<p role="alert" className="mt-5 rounded-xl border border-rose-400/20 bg-rose-400/10 p-4 text-sm text-rose-200">{error}</p>}
  {result&&<section aria-live="polite" className="mt-7 rounded-3xl border border-violet-300/20 bg-violet-300/[.05] p-6">
   <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs uppercase tracking-[.18em] text-violet-300">Indicative match</p><p className="mt-2 text-5xl font-semibold">{result.score}<span className="text-2xl text-slate-500">/100</span></p></div><p className="max-w-sm text-sm leading-6 text-slate-400">This is a guidance score based only on the details entered. It does not predict employer decisions.</p></div>
   <div className="mt-6 space-y-4">{result.factors.map(f=><div key={f.name}><div className="flex justify-between text-sm"><span>{f.name} <span className="text-slate-500">· {f.weight}%</span></span><span>{f.score===null?"Not assessed":f.score+"%"}</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-violet-400" style={{width:(f.score??0)+"%"}}/></div><p className="mt-1 text-xs text-slate-500">{f.detail}</p></div>)}</div>
   <div className="mt-5 rounded-xl border border-white/10 bg-slate-950/40 p-4"><p className="text-sm text-slate-300">Assessment confidence: <strong className="capitalize">{result.confidence}</strong></p>{result.blockers.length>0&&<ul className="mt-2 list-disc pl-5 text-sm text-amber-200">{result.blockers.map(item=><li key={item}>{item}</li>)}</ul>}</div><div className="mt-6 grid gap-4 sm:grid-cols-2"><div className="rounded-xl border border-emerald-400/15 bg-emerald-400/[.06] p-4"><h3 className="text-sm font-semibold text-emerald-200">Matched skills</h3><p className="mt-2 text-sm text-slate-300">{result.matchedSkills.join(", ")||"No exact matches found."}</p></div><div className="rounded-xl border border-amber-400/15 bg-amber-400/[.06] p-4"><h3 className="text-sm font-semibold text-amber-200">Skills to develop</h3><p className="mt-2 text-sm text-slate-300">{result.missingSkills.join(", ")||"No required skill gaps in this comparison."}</p></div></div>
  </section>}
 </main>
}

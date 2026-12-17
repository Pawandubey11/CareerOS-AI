/**
 * Unified explainable matcher synthesized from the four audited repositories.
 * Dossier contributes weighted factors and must-have caps; Career Ops contributes
 * conservative skill canonicalization; ApplyPilot contributes experience realism
 * and transferable-skill caution; AI Job Search contributes evidence-first grounding.
 * Weights are heuristic starting values, not empirically calibrated.
 */
export type MatchProfile = { skills: string[]; yearsExperience: number; preferredLocations: string[]; education?: string; skillEvidence?: Record<string,string[]>; seniority?: string; completeness?: number };
export type MatchJob = { title: string; company: string; description: string; location?: string; requiredSkills: string[]; preferredSkills?: string[]; mustHaveSkills?: string[]; minExperience?: number; maxExperience?: number; seniority?: string; remoteType?: "remote"|"hybrid"|"onsite" };
export type MatchFactor = { name: "Requirements"|"Experience"|"Location"|"Seniority"|"Profile confidence"; score: number|null; weight: number; points: number; detail: string };
export type RequirementResult = { skill:string; kind:"must-have"|"required"|"preferred"; matched:boolean; matchedCandidateSkill?:string; evidenceIds:string[] };
export type UnifiedMatchResult = { score:number; uncappedScore:number; grade:"strong"|"good"|"partial"|"weak"; factors:MatchFactor[]; requirements:RequirementResult[]; matchedSkills:string[]; missingSkills:string[]; blockers:string[]; confidence:"high"|"medium"|"low"; explanation:string[] };
const ALIAS_GROUPS = [["javascript","js"],["typescript","ts"],["kubernetes","k8s"],["machine learning","ml"],["natural language processing","nlp"],["amazon web services","aws"],["google cloud platform","gcp"],["postgresql","postgres"],["large language models","large language model","llm"],["continuous integration and continuous delivery","ci/cd","cicd"],["infrastructure as code","iac"]];
const clean=(s:string)=>s.toLowerCase().normalize("NFKC").replace(/’/g,"").replace(/[^a-z0-9+#./ -]/g," ").replace(/\s+/g," ").trim();
const aliases=new Map<string,string>(); for(const group of ALIAS_GROUPS){const key=clean(group[0]); for(const item of group) aliases.set(clean(item),key);}
const canonical=(s:string)=>aliases.get(clean(s))??clean(s);
const clamp=(n:number,min=0,max=100)=>Math.min(max,Math.max(min,Number.isFinite(n)?n:0));
const LEVELS=["intern","junior","mid","senior","lead","principal","director"];
function levelIndex(level?:string):number|null { if(!level)return null; const v=clean(level); const alias:Record<string,string>={entry:"junior",intermediate:"mid",staff:"principal"}; const i=LEVELS.indexOf(alias[v]??v); return i<0?null:i; }
function locationFit(profile:MatchProfile,job:MatchJob):{score:number;detail:string}|null {
 if(!job.location&&!job.remoteType)return null;
 if(job.remoteType==="remote")return {score:100,detail:"Remote role: location is not treated as a blocker."};
 if(!job.location)return null;
 const wanted=profile.preferredLocations.map(clean).filter(Boolean);
 if(!wanted.length)return {score:50,detail:"No preferred locations recorded; compatibility is unknown."};
 const target=clean(job.location);
 if(wanted.some(x=>x===target||target.includes(x)||x.includes(target)))return {score:100,detail:"Job location matches a stated preference."};
 if(job.remoteType==="hybrid")return {score:60,detail:"Hybrid role may be workable, but location differs from stated preferences."};
 return {score:0,detail:"On-site location conflicts with stated preferences."};
}
export function assessMatch(profile:MatchProfile,job:MatchJob):UnifiedMatchResult {
 const candidate=profile.skills.map(raw=>({raw,key:canonical(raw)}));
 const byKey=new Map(candidate.map(x=>[x.key,x.raw]));
 const evidence=new Map<string,string[]>();
 for(const [skill,ids] of Object.entries(profile.skillEvidence??{})) evidence.set(canonical(skill),ids.filter(Boolean));
 const must=new Set((job.mustHaveSkills??job.requiredSkills).map(canonical));
 const preferred=new Set((job.preferredSkills??[]).map(canonical));
 const required=[...new Set(job.requiredSkills.map(canonical))];
 const all=[...new Set([...must,...required,...preferred])];
 const requirements:RequirementResult[]=all.map(skill=>{const raw=byKey.get(skill);return {skill,kind:must.has(skill)?"must-have":required.includes(skill)?"required":"preferred",matched:Boolean(raw),...(raw?{matchedCandidateSkill:raw}:{}),evidenceIds:raw?(evidence.get(skill)??[]):[]};});
 const weight=(r:RequirementResult)=>r.kind==="must-have"?3:r.kind==="required"?2:1;
 const total=requirements.reduce((s,r)=>s+weight(r),0);
 const covered=requirements.reduce((s,r)=>s+(r.matched?weight(r):0),0);
 const req=total?covered/total*100:null;
 const min=Math.max(0,job.minExperience??0); const max=job.maxExperience==null?null:Math.max(min,job.maxExperience);
 let exp:number|null=null; let expDetail="No experience requirement supplied.";
 if(job.minExperience!=null||job.maxExperience!=null){const years=Math.max(0,profile.yearsExperience);if(years<min){exp=min===0?100:clamp(years/min*100);expDetail=years+" years recorded against a "+min+"-year minimum.";}else if(max!=null&&years>max){exp=clamp(100-Math.min(25,(years-max)*5));expDetail=years+" years recorded; role range is "+min+"–"+max+" years.";}else{exp=100;expDetail=years+" years recorded; meets the stated range.";}}
 const loc=locationFit(profile,job); const ci=levelIndex(profile.seniority); const ji=levelIndex(job.seniority);
 const senior=ci==null||ji==null?null:clamp(100-Math.abs(ci-ji)*25);
 const completeness=profile.completeness==null?(profile.skills.length?65:35):clamp(profile.completeness*100);
 const factors:MatchFactor[]=[
 {name:"Requirements",score:req==null?null:Math.round(req),weight:50,points:req==null?0:req*.5,detail:total?(requirements.filter(r=>r.matched).length+"/"+requirements.length+" listed skills matched; must-haves count 3×."):"No skills listed in the posting."},
 {name:"Experience",score:exp==null?null:Math.round(exp),weight:25,points:exp==null?0:exp*.25,detail:expDetail},
 {name:"Location",score:loc?.score??null,weight:10,points:loc?loc.score*.1:0,detail:loc?.detail??"No location constraint supplied."},
 {name:"Seniority",score:senior==null?null:Math.round(senior),weight:10,points:senior==null?0:senior*.1,detail:senior==null?"Seniority is not sufficiently specified to compare.":"Candidate level: "+profile.seniority+"; role level: "+job.seniority+"."},
 {name:"Profile confidence",score:Math.round(completeness),weight:5,points:completeness*.05,detail:"Completeness is a confidence signal, not a measure of candidate quality."}
 ];
 const active=factors.reduce((s,f)=>s+(f.score==null?0:f.weight),0); const points=factors.reduce((s,f)=>s+f.points,0);
 const uncapped=active?Math.round(clamp(points/active*100)):0;
 const missing=requirements.filter(r=>r.kind==="must-have"&&!r.matched); const blockers:string[]=[]; let cap=100;
 if(missing.length===1){cap=Math.min(cap,69);blockers.push("Missing must-have: "+missing[0].skill);} else if(missing.length>1){cap=Math.min(cap,49);blockers.push(missing.length+" must-have skills are not evidenced.");}
 if(loc?.score===0){cap=Math.min(cap,49);blockers.push("On-site location conflicts with stated preferences.");}
 if(completeness<40){cap=Math.min(cap,60);blockers.push("Profile information is too incomplete for a high-confidence assessment.");}
 const score=Math.min(uncapped,cap); const matchedSkills=requirements.filter(r=>r.matched).map(r=>r.skill); const missingSkills=requirements.filter(r=>!r.matched).map(r=>r.skill);
 const matched=requirements.filter(r=>r.matched); const evidenceRatio=matched.length?matched.filter(r=>r.evidenceIds.length>0).length/matched.length:0;
 const confidence:UnifiedMatchResult["confidence"]=completeness>=80&&(requirements.length===0||evidenceRatio>=.6)?"high":completeness>=55?"medium":"low";
 const grade:UnifiedMatchResult["grade"]=score>=80?"strong":score>=65?"good":score>=45?"partial":"weak";
 const explanation=["Overall fit: "+score+"/100 ("+grade+"); a decision aid, not a hiring prediction.",...blockers,matchedSkills.length+" skills matched; "+missingSkills.length+" skills not found in the profile.","Only declared candidate skills are matched; transferable experience must be reviewed rather than assumed."];
 return {score,uncappedScore:uncapped,grade,factors,requirements,matchedSkills,missingSkills,blockers,confidence,explanation};
}

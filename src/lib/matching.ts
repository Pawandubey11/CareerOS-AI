export type CandidateProfile={skills:string[];yearsExperience:number;preferredLocations:string[];education?:string};
export type JobInput={title:string;company:string;description:string;location?:string;requiredSkills:string[];preferredSkills?:string[];minExperience?:number};
export type MatchFactor={name:string;score:number;weight:number;detail:string};
export function assessMatch(profile:CandidateProfile,job:JobInput){
 const norm=(s:string)=>s.toLowerCase().trim();
 const skills=new Set(profile.skills.map(norm));
 const req=job.requiredSkills.map(norm);
 const pref=(job.preferredSkills??[]).map(norm);
 const reqHits=req.filter(s=>skills.has(s)).length;
 const prefHits=pref.filter(s=>skills.has(s)).length;
 const skillScore=req.length?Math.round(reqHits/req.length*85+(pref.length?prefHits/pref.length*15:15)):70;
 const exp=job.minExperience??0;
 const expScore=exp===0?100:Math.max(0,Math.min(100,Math.round(profile.yearsExperience/exp*100)));
 const loc=job.location?profile.preferredLocations.some(x=>norm(job.location!).includes(norm(x))||norm(x).includes(norm(job.location!))):true;
 const factors:MatchFactor[]=[
  {name:"Skills",score:skillScore,weight:45,detail:`${reqHits} of ${req.length} required skills matched; ${prefHits} preferred skills matched.`},
  {name:"Experience",score:expScore,weight:30,detail:exp? `${profile.yearsExperience} years listed; role asks for ${exp}.`:"No minimum experience specified."},
  {name:"Location",score:loc?100:35,weight:15,detail:job.location?(loc?"Matches a preferred location.":"Location differs from stated preferences."):"No location preference to compare."},
  {name:"Profile evidence",score:profile.education?85:55,weight:10,detail:profile.education?"Education information is present.":"Add education details to improve assessment."}
 ];
 const score=Math.round(factors.reduce((sum,f)=>sum+f.score*f.weight,0)/100);
 return {score,factors,matchedSkills:req.filter(s=>skills.has(s)),missingSkills:req.filter(s=>!skills.has(s))};
}
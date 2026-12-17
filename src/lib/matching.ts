export type CandidateProfile={skills:string[];yearsExperience:number;preferredLocations:string[];education?:string};
export type JobInput={title:string;company:string;description:string;location?:string;requiredSkills:string[];preferredSkills?:string[];minExperience?:number};
export type MatchFactor={name:string;score:number;weight:number;detail:string};
const normalize=(value:string)=>value.toLowerCase().trim().replace(/\s+/g," ");
export function assessMatch(profile:CandidateProfile,job:JobInput){
 const skills=new Set(profile.skills.map(normalize));
 const required=job.requiredSkills.map(normalize);
 const preferred=(job.preferredSkills??[]).map(normalize);
 const requiredHits=required.filter(skill=>skills.has(skill)).length;
 const preferredHits=preferred.filter(skill=>skills.has(skill)).length;
 const requiredScore=required.length?requiredHits/required.length:0.7;
 const skillScore=Math.round((required.length?requiredScore*(preferred.length?85:100):70)+(preferred.length?preferredHits/preferred.length*15:0));
 const minYears=job.minExperience??0;
 const experienceScore=minYears===0?100:Math.max(0,Math.min(100,Math.round(profile.yearsExperience/minYears*100)));
 const locationMatches=job.location?profile.preferredLocations.some(location=>normalize(job.location!).includes(normalize(location))||normalize(location).includes(normalize(job.location!))):true;
 const factors:MatchFactor[]=[
  {name:"Skills",score:skillScore,weight:45,detail:`${requiredHits} of ${required.length} required skills and ${preferredHits} of ${preferred.length} preferred skills matched.`},
  {name:"Experience",score:experienceScore,weight:30,detail:minYears?`${profile.yearsExperience} years listed; role asks for ${minYears}.`:"No minimum experience specified."},
  {name:"Location",score:locationMatches?100:35,weight:15,detail:job.location?(locationMatches?"Matches a preferred location.":"Location differs from stated preferences."):"No location preference to compare."},
  {name:"Profile details",score:profile.education?85:55,weight:10,detail:profile.education?"Education information is present.":"Add education details to improve assessment."}
 ];
 const score=Math.round(factors.reduce((total,factor)=>total+factor.score*factor.weight,0)/100);
 return {score,factors,matchedSkills:required.filter(skill=>skills.has(skill)),missingSkills:required.filter(skill=>!skills.has(skill))};
}

import { assessMatch, type MatchJob, type MatchProfile } from "./unified";

export type MatchBenchmarkCase = {
 id:string; profile:MatchProfile; job:MatchJob; expectedMustHaveMissing:boolean;
};
export const MATCH_BENCHMARK_CASES:MatchBenchmarkCase[]=[
 {
  id:"missing-mandatory-skill",expectedMustHaveMissing:true,
  profile:{skills:["React","TypeScript","SQL","Docker"],yearsExperience:4,preferredLocations:["Remote"],completeness:.9},
  job:{title:"Backend Engineer",company:"Fixture",description:"Synthetic fixture",requiredSkills:["React","TypeScript","SQL","Docker","Python"],mustHaveSkills:["Python"],minExperience:2,remoteType:"remote"}
 },
 {
  id:"all-required-skills-covered",expectedMustHaveMissing:false,
  profile:{skills:["React","TypeScript","SQL","Docker","Python"],yearsExperience:4,preferredLocations:["Remote"],completeness:.95,skillEvidence:{React:["f1"],TypeScript:["f2"],SQL:["f3"],Docker:["f4"],Python:["f5"]}},
  job:{title:"Backend Engineer",company:"Fixture",description:"Synthetic fixture",requiredSkills:["React","TypeScript","SQL","Docker","Python"],mustHaveSkills:["Python"],minExperience:2,remoteType:"remote"}
 },
];
function baselineKeywordScore(profile:MatchProfile,job:MatchJob){
 const skills=new Set(profile.skills.map(s=>s.toLowerCase().trim()));
 const required=[...new Set(job.requiredSkills.map(s=>s.toLowerCase().trim()))];
 return required.length?Math.round(required.filter(s=>skills.has(s)).length/required.length*100):0;
}
/**
 * Synthetic regression harness comparing a plain keyword-overlap baseline with
 * the unified scorer. It is a behavioral fixture suite, not empirical hiring data.
 */
export function runMatchBenchmark(){
 const cases=MATCH_BENCHMARK_CASES.map(fixture=>{
  const baselineScore=baselineKeywordScore(fixture.profile,fixture.job);
  const unified=assessMatch(fixture.profile,fixture.job);
  const missing=unified.requirements.some(r=>r.kind==="must-have"&&!r.matched);
  return {id:fixture.id,baselineScore,unifiedScore:unified.score,expectedMustHaveMissing:fixture.expectedMustHaveMissing,detectedMustHaveMissing:missing,baselineFalsePositive:fixture.expectedMustHaveMissing&&baselineScore>=70,unifiedFalsePositive:fixture.expectedMustHaveMissing&&unified.score>=70,passed:missing===fixture.expectedMustHaveMissing&&(!fixture.expectedMustHaveMissing||unified.score<70)};
 });
 return {cases,summary:{total:cases.length,passed:cases.filter(c=>c.passed).length,baselineMustHaveFalsePositives:cases.filter(c=>c.baselineFalsePositive).length,unifiedMustHaveFalsePositives:cases.filter(c=>c.unifiedFalsePositive).length,note:"Synthetic regression fixtures only; do not interpret as real-world model accuracy."}};
}

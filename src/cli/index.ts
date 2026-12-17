#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { analyzeAts } from "../lib/resume/ats-check";
import { assessMatch, type MatchJob, type MatchProfile } from "../lib/matching/unified";
import { inspectJobPosting } from "../lib/security/posting-safety";

async function readText(path:string){return readFile(resolve(path),"utf8");}
function usage():never{
 console.error([
  "CareerOS AI CLI",
  "",
  "Usage:",
  "  npm run careeros -- ats <resume.txt> [--job <job-description.txt>]",
  "  npm run careeros -- inspect-job <posting.txt>",
  "  npm run careeros -- match <profile.json> <job.json>",
  "",
  "All checks run locally. Resume and profile files are not uploaded."
 ].join("\n"));
 process.exit(2);
}
async function main(){
 const [, ,command,...args]=process.argv;
 if(!command||command==="--help"||command==="-h")usage();
 if(command==="ats"){
  const resumePath=args[0]; if(!resumePath)usage();
  const jobIndex=args.indexOf("--job");
  const jobPath=jobIndex>=0?args[jobIndex+1]:undefined;
  if(jobIndex>=0&&!jobPath)usage();
  const [resume,job]=await Promise.all([readText(resumePath),jobPath?readText(jobPath):Promise.resolve(undefined)]);
  const result=analyzeAts(resume,job);
  console.log(JSON.stringify(result,null,2));
  process.exitCode=result.score<70?1:0;
  return;
 }
 if(command==="inspect-job"){
  const path=args[0];if(!path)usage();
  const result=inspectJobPosting(await readText(path));
  console.log(JSON.stringify(result,null,2));
  process.exitCode=result.requiresReview?1:0;
  return;
 }
 if(command==="match"){
  const [profilePath,jobPath]=args;if(!profilePath||!jobPath)usage();
  const [profile,job]=await Promise.all([readText(profilePath),readText(jobPath)]);
  const result=assessMatch(JSON.parse(profile) as MatchProfile,JSON.parse(job) as MatchJob);
  console.log(JSON.stringify(result,null,2));
  process.exitCode=result.score<45?1:0;
  return;
 }
 usage();
}
main().catch(error=>{console.error(error instanceof Error?error.message:"CLI failed");process.exitCode=2;});

export const resumeThemes=["modern","classic","compact"] as const;
export type ResumeTheme=(typeof resumeThemes)[number];
export type ResumeLine={text:string;kind:"title"|"section"|"body"};
const headings=new Set(["PROFESSIONAL SUMMARY","SUMMARY","SKILLS","TECHNICAL SKILLS","EXPERIENCE","WORK EXPERIENCE","EDUCATION","PROJECTS & ACTIVITIES","PROJECTS","CERTIFICATIONS","ACHIEVEMENTS"]);
export function parseResumeLines(text:string):ResumeLine[]{
 const lines=text.split(/\r?\n/);
 let first=true;
 return lines.map(raw=>{
  const value=raw.trim();
  if(!value)return {text:"",kind:"body" as const};
  if(first){first=false;return {text:value,kind:"title" as const};}
  if(headings.has(value.toUpperCase()))return {text:value,kind:"section" as const};
  return {text:raw,kind:"body" as const};
 });
}
export function normalizeResumeTheme(value:string|null):ResumeTheme{
 return resumeThemes.includes(value as ResumeTheme)?value as ResumeTheme:"modern";
}

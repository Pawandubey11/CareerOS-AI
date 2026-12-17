/**
 * CareerOS ATS diagnostics engine.
 *
 * Synthesis of audited approaches:
 * - Career Ops verify-ats: deterministic/read-only structural scoring, explicit
 *   component weights, parser-risk diagnostics, language-aware text density.
 * - Career Ops keyword matcher: normalized distinct keyword coverage, advisory only.
 * - ApplyPilot validator: placeholder, generated-text leakage and resume quality checks.
 * - Dossier: explainable factor breakdown and unknown-vs-failed distinction.
 * - AI Job Search: content is treated as data; no LLM or network is used here.
 *
 * This scores pasted text only. It cannot inspect the original PDF/DOCX layout,
 * embedded fonts, image-only content, columns, or a specific employer ATS parser.
 */
export type AtsSeverity = "high" | "medium" | "low";
export type AtsIssue = { code: string; severity: AtsSeverity; message: string; component: string };
export type AtsComponent = { name: string; score: number; weight: number; detail: string };
export type AtsKeywordReport = { total: number; matched: string[]; missing: string[]; coverage: number; note: string };
export type AtsAnalysis = {
  score: number; grade: "A"|"B"|"C"|"D"|"E";
  issues: AtsIssue[]; sectionsFound: string[]; components: AtsComponent[];
  keywordReport: AtsKeywordReport | null;
  metrics: { weightedCharacters: number; words: number; bullets: number; quantifiedBullets: number; uniqueLines: number };
  limitations: string[];
};

const SECTION_GROUPS: {name:string; aliases:string[]}[] = [
 {name:"summary",aliases:["summary","professional summary","profile","career summary","objective","professional profile","सारांश","परिचय"]},
 {name:"experience",aliases:["experience","work experience","professional experience","employment history","employment","कार्य अनुभव"]},
 {name:"education",aliases:["education","academic background","qualifications","शिक्षा"]},
 {name:"skills",aliases:["skills","technical skills","core skills","key skills","technologies","tech stack","कौशल"]},
 {name:"projects",aliases:["projects","personal projects","key projects","selected projects","परियोजनाएँ"]},
 {name:"certifications",aliases:["certifications","certificates","licenses","प्रमाणपत्र"]},
 {name:"achievements",aliases:["achievements","awards","honors","accomplishments"]},
 {name:"publications",aliases:["publications","research","papers"]},
 {name:"volunteering",aliases:["volunteering","volunteer experience","community involvement"]},
];
const STOP = new Set(("a an and are as at be been being by for from had has have in into is it its of on or our that the their this to was were will with you your we they he she i me my our about across after also any apply build can candidate company develop do each experience familiar good great help including knowledge learn looking must need new not now other role required responsibilities skills such team them these those through using work working").split(" "));
const PLACEHOLDER = /\b(lorem ipsum|insert here|your name|company name|job title|add (?:your )?(?:experience|skills|details)|placeholder|xxx+|tbd)\b/i;
const LEAKS = ["as an ai language model","here is the revised resume","here is your resume","as requested, here","i apologize for","below is the updated","let me know if you need"];
const HIDDEN = /[\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g;
const EMAIL = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const PHONE = /(?:\+?\d[\d\s().-]{7,}\d)/;
const CJK = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}]/gu;
const clamp=(n:number)=>Math.min(100,Math.max(0,Math.round(n)));
const fold=(s:string)=>s.normalize("NFKC").toLowerCase().replace(/[’']/g,"").replace(/[^\p{L}\p{N}+#./-]+/gu," ").replace(/\s+/g," ").trim();
const words=(s:string)=>fold(s).split(/\s+/).filter(w=>w.length>1&&!STOP.has(w));
function weightedChars(text:string){const cjk=(text.match(CJK)??[]).length;return text.replace(CJK,"").length+cjk*3;}
function headingFor(line:string){const v=fold(line).replace(/[:：\-–—]+$/,"").trim();return SECTION_GROUPS.find(g=>g.aliases.some(a=>fold(a)===v))?.name??null;}
function keywordReport(text:string,jobDescription?:string):AtsKeywordReport|null {
 if(!jobDescription?.trim())return null;
 const tokens=words(jobDescription); const candidates=new Set<string>();
 for(let n=1;n<=3;n++)for(let i=0;i<=tokens.length-n;i++){const phrase=tokens.slice(i,i+n).join(" ");if(phrase.length>=3)candidates.add(phrase);}
 const resume=fold(text); const filtered=[...candidates].filter(k=>k.split(" ").length>1||k.length>=3);
 // Favor informative multiword phrases; cap the report to the most useful terms.
 const ranked=filtered.map(k=>({k,weight:k.split(" ").length*2+k.length/30})).sort((a,b)=>b.weight-a.weight||a.k.localeCompare(b.k)).slice(0,60);
 const matched=ranked.filter(x=>resume.includes(x.k)).map(x=>x.k);
 const missing=ranked.filter(x=>!resume.includes(x.k)).map(x=>x.k);
 const total=ranked.length;
 return {total,matched,missing,coverage:total?Math.round(matched.length/total*100):0,note:"Advisory phrase coverage only. A keyword hit does not prove a skill, and missing phrases should never be added unless factually true."};
}
export function analyzeAts(text:string,jobDescription?:string):AtsAnalysis {
 const value=text.replace(/\r\n?/g,"\n").trim();
 const lines=value.split("\n").map(x=>x.trim()).filter(Boolean);
 const normalizedLines=lines.map(fold);
 const uniqueLines=new Set(normalizedLines);
 const wordList=words(value);
 const bulletLines=lines.filter(x=>/^(?:[-*•▪◦‣]|\d+[.)])\s+/.test(x));
 const quantified=bulletLines.filter(x=>/\b\d+(?:[.,]\d+)?\s*(?:%|percent|x|k|m|million|thousand|users?|customers?|days?|weeks?|months?|years?|hours?)?\b/i.test(x));
 const issues:AtsIssue[]=[];
 const add=(code:string,severity:AtsSeverity,message:string,component:string)=>issues.push({code,severity,message,component});

 const density=weightedChars(value);
 let textScore=100;
 if(density<250){textScore-=55;add("short-content","high","Very little selectable text was provided. Check that the document contains a real text layer.","Text");}
 else if(density<500){textScore-=25;add("low-text-volume","medium","The resume text is short; ensure important experience and qualifications are included.","Text");}
 if(wordList.length<60){textScore-=15;add("low-word-count","low","The resume contains relatively few words; verify that relevant detail is not missing.","Text");}
 textScore=clamp(textScore);

 const foundGroups=SECTION_GROUPS.filter(g=>lines.some(l=>headingFor(l)===g.name));
 const found=foundGroups.map(g=>g.name);
 let sectionScore=100;
 if(!found.includes("experience")&&!found.includes("projects")){sectionScore-=35;add("missing-experience-section","high","Add a clearly labelled experience or projects section when relevant.","Sections");}
 if(!found.includes("skills")){sectionScore-=18;add("missing-skills-section","medium","Add a clear skills section if the role requires specific tools or competencies.","Sections");}
 if(!found.includes("education")){sectionScore-=10;add("missing-education-section","low","Consider including education or relevant qualifications where appropriate.","Sections");}
 if(found.length<3){sectionScore-=15;add("few-recognized-sections","medium","Few conventional section headings were recognized. Use clear headings and keep them on separate lines.","Sections");}
 sectionScore=clamp(sectionScore);

 let contactScore=100;
 const hasEmail=EMAIL.test(value),hasPhone=PHONE.test(value);
 if(!hasEmail){contactScore-=60;add("missing-email","high","No readable email address was detected in the pasted text.","Contact");}
 if(!hasPhone){contactScore-=20;add("missing-phone","low","No phone number was detected; include one only if you want employers to contact you by phone.","Contact");}
 contactScore=clamp(contactScore);

 let layoutScore=100;
 const tableLines=lines.filter(l=>(l.match(/\|/g)?.length??0)>=2 || /\t{2,}/.test(l));
 const separatorLines=lines.filter(l=>/^[|+\-=]{5,}$/.test(l));
 if(tableLines.length>=2||separatorLines.length>=2){layoutScore-=45;add("table-like-layout","medium","The text contains table-like separators. Multi-column tables can be read in the wrong order by some parsers.","Layout");}
 const longLines=lines.filter(l=>l.length>180);
 if(longLines.length>3){layoutScore-=15;add("long-lines","low","Several lines are very long; short bullets and simple one-column formatting are easier to parse.","Layout");}
 const columns=lines.filter(l=>/\S{2,}\s{4,}\S{2,}/.test(l));
 if(columns.length>=3){layoutScore-=20;add("possible-columns","medium","Repeated side-by-side text patterns may indicate columns or tab-based layout.","Layout");}
 layoutScore=clamp(layoutScore);

 let contentScore=100;
 if(bulletLines.length===0){contentScore-=25;add("no-bullets","low","Use concise bullets to make responsibilities and outcomes easier to scan.","Content");}
 if(bulletLines.length>0&&quantified.length===0){contentScore-=10;add("no-quantified-outcomes","low","No measurable outcomes were detected. Add genuine metrics where you can substantiate them; do not invent numbers.","Content");}
 if(lines.length>0&&uniqueLines.size/lines.length<0.75){contentScore-=20;add("repeated-lines","medium","Several lines repeat. Remove accidental duplicated content.","Content");}
 contentScore=clamp(contentScore);

 let hygieneScore=100;
 if(PLACEHOLDER.test(value)){hygieneScore-=45;add("placeholder","high","Template placeholder text remains. Replace or remove it before sending.","Hygiene");}
 const hiddenCount=(value.match(HIDDEN)??[]).length;
 if(hiddenCount){hygieneScore-=Math.min(60,hiddenCount*15);add("invisible-unicode","high","Invisible or bidirectional control characters were found. Remove unexpected hidden characters before sharing.","Hygiene");}
 const leak=LEAKS.find(p=>value.toLowerCase().includes(p));
 if(leak){hygieneScore-=35;add("generated-text-leak","medium","The text appears to contain assistant commentary rather than resume content.","Hygiene");}
 if(/\b(pass(?:ionate|ionate about)|team player|hard[- ]working|results[- ]driven|self[- ]starter)\b/i.test(value)){hygieneScore-=5;add("generic-phrasing","low","Some generic phrases were found. Prefer specific, evidence-backed examples.","Hygiene");}
 hygieneScore=clamp(hygieneScore);

 const components:AtsComponent[]=[
  {name:"Text availability",score:textScore,weight:15,detail:"Selectable text volume and word count."},
  {name:"Sections",score:sectionScore,weight:20,detail:"Recognizable conventional section headings."},
  {name:"Contact",score:contactScore,weight:10,detail:"Detectable email and optional phone contact."},
  {name:"Layout signals",score:layoutScore,weight:20,detail:"Plain-text signs of tables, columns or unusually long lines; actual layout cannot be inspected."},
  {name:"Content structure",score:contentScore,weight:15,detail:"Bullet usage, evidence of measurable outcomes and duplicate lines."},
  {name:"Content hygiene",score:hygieneScore,weight:20,detail:"Placeholders, invisible controls and generated commentary."},
 ];
 const score=clamp(components.reduce((sum,c)=>sum+c.score*c.weight/100,0));
 const grade: AtsAnalysis["grade"]=score>=90?"A":score>=80?"B":score>=70?"C":score>=55?"D":"E";
 const report=keywordReport(value,jobDescription);
 return {
  score,grade,issues,sectionsFound:found,components,keywordReport:report,
  metrics:{weightedCharacters:density,words:wordList.length,bullets:bulletLines.length,quantifiedBullets:quantified.length,uniqueLines:uniqueLines.size},
  limitations:["This is a deterministic text diagnostic, not a score from an employer's ATS vendor.","Pasted text cannot reveal PDF/DOCX columns, font embedding, image-only text, metadata, reading order or parser-specific behavior.","Keyword coverage is advisory and does not affect the structural score.","Do not add a keyword, credential, metric or experience claim unless it is accurate and supported by your own records."]
 };
}
/** Backwards-compatible alias for existing callers. */
export function checkAtsStructure(text:string){const result=analyzeAts(text);return {score:result.score,grade:result.grade,issues:result.issues,sectionsFound:result.sectionsFound};}

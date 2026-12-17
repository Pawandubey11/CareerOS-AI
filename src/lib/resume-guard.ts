export type ResumeFact={id:string;text:string;source:string};
export type ResumeClaim={text:string;factIds:string[]};
export function verifyResumeClaims(facts:ResumeFact[],claims:ResumeClaim[]){
 const known=new Set(facts.map(f=>f.id));
 return claims.map(claim=>{
  const missing=claim.factIds.filter(id=>!known.has(id));
  return {claim:claim.text,grounded:claim.factIds.length>0&&missing.length===0,missingFactIds:missing,sourceFacts:facts.filter(f=>claim.factIds.includes(f.id)).map(f=>({id:f.id,source:f.source,text:f.text}))};
 });
}
export function checkResumeText(text:string){
 const issues:string[]=[];
 if(text.trim().length<80)issues.push("Resume text is very short; add relevant experience and evidence.");
 if(/lorem ipsum|insert here|your name/i.test(text))issues.push("Template placeholder text remains.");
 if(/\b(expert|guru|world-class)\b/i.test(text))issues.push("Review broad self-assessment terms and replace them with verifiable evidence where possible.");
 return {ok:issues.length===0,issues,wordCount:text.trim()?text.trim().split(/\s+/).length:0};
}

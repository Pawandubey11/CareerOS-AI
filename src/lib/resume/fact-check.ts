export type CandidateFact={id:string;statement:string;category:string;sourceLabel?:string};
export type DraftClaim={text:string;factIds:string[]};
const STOP=new Set(["the","and","for","with","from","that","this","was","were","has","have","had","into","over","under","using","used","built","developed","worked","work","responsible","responsibilities","including","across","through","a","an","to","of","in","on","by","as","at"]);
const tokens=(text:string)=>new Set(text.toLowerCase().normalize("NFKC").match(/[\p{L}\p{N}+#.]+/gu)?.filter(x=>x.length>2&&!STOP.has(x))??[]);
const criticalValues=(text:string)=>text.match(/\b\d+(?:[.,]\d+)?\s*(?:%|percent|x|k|m|million|thousand|users?|customers?|days?|weeks?|months?|years?|hours?)?\b|\b(?:19|20)\d{2}\b/gi)??[];
/**
 * Claim audit: valid fact IDs are necessary but not sufficient. Numeric/date
 * assertions must also appear in the cited source facts. Low lexical overlap
 * is surfaced for human review rather than silently treating the claim as proven.
 */
export function auditDraftClaims(facts:CandidateFact[],claims:DraftClaim[]){
 const byId=new Map(facts.map(f=>[f.id,f]));
 return claims.map(claim=>{
  const evidence=claim.factIds.map(id=>byId.get(id)).filter((f):f is CandidateFact=>Boolean(f));
  const missing=claim.factIds.filter(id=>!byId.has(id));
  const sourceText=evidence.map(f=>f.statement).join(" ");
  const sourceNumbers=new Set(criticalValues(sourceText).map(x=>x.toLowerCase().replace(/\s+/g,"")));
  const unsupportedNumbers=criticalValues(claim.text).filter(x=>!sourceNumbers.has(x.toLowerCase().replace(/\s+/g,"")));
  const claimTokens=tokens(claim.text); const sourceTokens=tokens(sourceText);
  const overlap=[...claimTokens].filter(x=>sourceTokens.has(x)).length;
  const evidenceCoverage=claimTokens.size?Math.round(overlap/claimTokens.size*100):0;
  const warnings:string[]=[];
  if(evidence.length===0)warnings.push("No candidate evidence was linked to this claim.");
  if(evidenceCoverage<20&&evidence.length>0)warnings.push("Claim wording has low lexical overlap with cited evidence; review semantic accuracy.");
  if(unsupportedNumbers.length)warnings.push("Numeric or date details were not found in cited evidence: "+unsupportedNumbers.join(", "));
  if(missing.length)warnings.push("Unknown fact IDs were referenced: "+missing.join(", "));
  return {
   claim:claim.text,grounded:evidence.length>0&&missing.length===0&&unsupportedNumbers.length===0,
   missingFactIds:missing,unsupportedNumbers,evidenceCoverage,warnings,
   evidence:evidence.map(f=>({id:f.id,statement:f.statement,sourceLabel:f.sourceLabel??"Candidate-provided"}))
  };
 });
}

export type EnrichedRequirement = { label: string; category: string; required: boolean; importance: number };
export type JobEnrichment = { descriptionText: string; employmentType?: string; isRemote: boolean; seniority?: string; requirements: EnrichedRequirement[] };
const SKILLS = ["TypeScript","JavaScript","Python","Java","Go","Rust","SQL","PostgreSQL","React","Next.js","Node.js","AWS","Azure","GCP","Docker","Kubernetes","Git","Figma","Excel","Power BI","Machine Learning","Data Analysis","REST APIs","GraphQL","HTML","CSS","Tailwind CSS","C++","C#"];
function htmlToText(input: string): string {
  return input.replace(/<(script|style|noscript)[^>]*>[\s\S]*?<\/\1>/gi, " ").replace(/<br\s*\/?>|<\/(p|div|li|h[1-6])>/gi, "\n").replace(/<[^>]+>/g, " ").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&#39;|&apos;/gi, "'").replace(/&quot;/gi, '"').replace(/[\t\r ]+/g, " ").replace(/\n[ \t]+/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}
/** Deterministic, advisory extraction only. It never invents salary or candidate qualifications. */
export function enrichJobDescription(raw: string): JobEnrichment {
  const descriptionText = htmlToText(raw).slice(0, 40000);
  const lower = descriptionText.toLowerCase();
  const requirements: EnrichedRequirement[] = [];
  const seen = new Set<string>();
  for (const skill of SKILLS) {
    const escaped = skill.replace(/[.*+?^()|[\]\\]/g, "\\$&");
    if (new RegExp("(^|[^a-z0-9+#])" + escaped + "([^a-z0-9+#]|$)", "i").test(descriptionText)) {
      const key = skill.toLowerCase();
      if (!seen.has(key)) { seen.add(key); requirements.push({ label: skill, category: "SKILL", required: /required|must have|minimum qualifications/i.test(descriptionText), importance: 3 }); }
    }
  }
  const experience = descriptionText.match(/(?:at least |minimum of |minimum )?(\d{1,2})\+? years?(?: of)? experience/i);
  if (experience) requirements.push({ label: experience[1] + " years experience", category: "EXPERIENCE", required: true, importance: 5 });
  const education = descriptionText.match(/bachelor(?:'s)?|master(?:'s)?|ph\.?d|degree in [a-z ]+/i);
  if (education) requirements.push({ label: education[0], category: "EDUCATION", required: /required|must have/i.test(descriptionText), importance: 2 });
  const employmentType = /intern(ship)?/i.test(lower) ? "Internship" : /contract|fixed.term/i.test(lower) ? "Contract" : /part.time/i.test(lower) ? "Part-time" : /full.time/i.test(lower) ? "Full-time" : undefined;
  const seniority = /staff engineer|principal|director|head of/i.test(lower) ? "Staff+" : /senior|sr\./i.test(lower) ? "Senior" : /junior|entry.level|graduate|new grad/i.test(lower) ? "Entry" : /mid.level|2\s*[-–to]+\s*5 years/i.test(lower) ? "Mid-level" : undefined;
  return { descriptionText, employmentType, isRemote: /\bremote\b|work from anywhere/i.test(lower), seniority, requirements };
}

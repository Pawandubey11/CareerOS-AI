export type ResumeFields = {
  fullName: string; email: string; phone: string; location: string; links: string;
  summary: string; skills: string; experience: string; education: string; projects: string;
  certifications: string; achievements: string; languages: string;
};
export const emptyResumeFields: ResumeFields = {
  fullName: "", email: "", phone: "", location: "", links: "",
  summary: "", skills: "", experience: "", education: "", projects: "",
  certifications: "", achievements: "", languages: "",
};

const aliases: Record<string, keyof ResumeFields> = {
  summary: "summary", "professional summary": "summary", profile: "summary", objective: "summary", "career objective": "summary",
  skills: "skills", "technical skills": "skills", "core skills": "skills", technologies: "skills", "tech stack": "skills",
  experience: "experience", "work experience": "experience", "professional experience": "experience", employment: "experience",
  education: "education", "academic background": "education", qualifications: "education",
  projects: "projects", "personal projects": "projects", "academic projects": "projects", "projects & activities": "projects",
  "projects and activities": "projects", "key projects": "projects",
  certifications: "certifications", certificates: "certifications", licenses: "certifications",
  achievements: "achievements", awards: "achievements", honors: "achievements", accomplishments: "achievements",
  languages: "languages", "language skills": "languages",
};
function normalizeHeading(line: string) {
  return line.toLowerCase().replace(/[:：]+$/, "").replace(/[|•·]/g, " ").replace(/ +/g, " ").trim();
}

/** Best-effort section extraction; the original text is retained so the candidate can correct every field. */
export function parseResumeFields(text: string): ResumeFields {
  const result = { ...emptyResumeFields };
  const lines = text.replace(/\r/g, "").split("\n").map((line) => line.trim()).filter(Boolean);
  if (!lines.length) return result;
  const first = lines.slice(0, 4).find((line) => line.length <= 100 && !/@/.test(line) && !/https?:\/\//i.test(line) && !/(?:\+?\d[\d\s().-]{7,}\d)/.test(line) && !/^resume$/i.test(line) && !aliases[normalizeHeading(line)]);
  if (first) result.fullName = first.replace(/^[•*#\s]+/, "").trim();
  const email = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0];
  const phone = text.match(/(?:\+?\d[\d\s().-]{7,}\d)/)?.[0]?.trim();
  if (email) result.email = email;
  if (phone) result.phone = phone;
  const contactLine = lines.find((line) => /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(line));
  if (contactLine) {
    const location = contactLine.replace(email ?? "", "").replace(phone ?? "", "").replace(/[|•·,;]+/g, " ").replace(/ +/g, " ").trim();
    if (location && location.length <= 100) result.location = location;
  }
  const urls = [...new Set(text.match(/(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com|github\.com|gitlab\.com|behance\.net|portfolio\.[\w.-]+)[^\s,|]*/gi) ?? [])];
  if (urls.length) result.links = urls.join("\n");

  let active: keyof ResumeFields | null = null;
  const buckets: Partial<Record<keyof ResumeFields, string[]>> = {};
  for (const line of lines) {
    const heading = aliases[normalizeHeading(line)];
    if (heading) { active = heading; continue; }
    if (active) (buckets[active] ??= []).push(line);
  }
  for (const key of ["summary", "skills", "experience", "education", "projects", "certifications", "achievements", "languages"] as const) {
    if (buckets[key]?.length) result[key] = buckets[key]!.join("\n");
  }
  if (!Object.values(buckets).some((value) => value?.length)) result.summary = text.slice(0, 20000);
  return result;
}

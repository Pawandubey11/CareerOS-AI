export type EnrichedRequirement = { label: string; category: string; required: boolean; importance: number };
export type JobEnrichment = {
  descriptionText: string;
  employmentType?: string;
  isRemote: boolean;
  seniority?: string;
  salaryMin?: number;
  salaryMax?: number;
  currency?: string;
  responsibilities: string[];
  qualifications: string[];
  benefits: string[];
  requirements: EnrichedRequirement[];
};

const SKILLS = [
  "TypeScript", "JavaScript", "Python", "Java", "Go", "Rust", "Scala", "Kotlin", "Swift", "Ruby", "PHP", "C", "C++", "C#",
  "SQL", "PostgreSQL", "MySQL", "SQLite", "MongoDB", "Redis", "Snowflake", "Databricks",
  "React", "Next.js", "Node.js", "Vue.js", "Angular", "Svelte", "Redux", "HTML", "CSS", "Tailwind CSS",
  "Django", "Flask", "Spring Boot", "Laravel", "REST APIs", "GraphQL", "Microservices", "Kafka",
  "AWS", "Azure", "GCP", "Docker", "Kubernetes", "Terraform", "Ansible", "Linux", "Jenkins", "GitHub Actions", "CI/CD",
  "Git", "Jest", "Cypress", "Playwright", "Figma", "Excel", "Power BI", "Tableau", "Looker", "Google Analytics",
  "Machine Learning", "Deep Learning", "Data Analysis", "Data Engineering", "TensorFlow", "PyTorch", "Pandas", "NumPy",
  "Scikit-learn", "NLP", "LLM", "Prompt Engineering", "Cybersecurity", "OAuth", "Agile", "Scrum", "Product Management",
  "Salesforce", "HubSpot", "SEO", "Content Marketing", "Financial Modeling", "Accounting",
];

function htmlToText(input: string): string {
  return input
    .replace(/<(script|style|noscript)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>|<\/(p|div|li|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/[\t\r ]+/g, " ")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

type SectionKind = "responsibilities" | "qualifications" | "benefits";
function sectionHeading(line: string): { kind: SectionKind; remainder: string } | null {
  const match = line.match(/^(responsibilities|what you'll do|what you will do|role responsibilities|key responsibilities|duties|qualifications|requirements|what you'll bring|what you bring|minimum qualifications|preferred qualifications|skills and experience|what we're looking for|benefits|perks|what we offer|compensation and benefits)\s*:?(.*)$/i);
  if (!match) return null;
  const heading = match[1].toLowerCase();
  const kind: SectionKind = /benefit|perk|offer|compensation/.test(heading)
    ? "benefits"
    : /responsibilit|what you'll do|what you will do|duties/.test(heading)
      ? "responsibilities"
      : "qualifications";
  return { kind, remainder: match[2].replace(/^\s*[:—-]\s*/, "").trim() };
}

function extractSections(text: string) {
  const result: Record<SectionKind, string[]> = { responsibilities: [], qualifications: [], benefits: [] };
  let active: SectionKind | null = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim().replace(/^[-•*▪]+\s*/, "").trim();
    if (!line) continue;
    const heading = sectionHeading(line);
    if (heading) {
      active = heading.kind;
      if (heading.remainder) result[active].push(heading.remainder.slice(0, 400));
      continue;
    }
    if (active) {
      if (/^(about us|about the company|equal opportunity|how to apply|application process|our culture)\s*:??$/i.test(line)) {
        active = null;
        continue;
      }
      if (result[active].length < 25) result[active].push(line.slice(0, 400));
    }
  }
  return result;
}

function extractSalary(text: string): { salaryMin?: number; salaryMax?: number; currency?: string } {
  const match = text.match(/(₹|INR|Rs\.?|USD|\$|EUR|€|GBP|£)\s*([\d,]+(?:\.\d+)?)\s*(?:-|–|to)\s*(?:(?:₹|INR|Rs\.?|USD|\$|EUR|€|GBP|£)\s*)?([\d,]+(?:\.\d+)?)(?:\s*(LPA|lakhs? per annum|lakhs?))?/i);
  if (!match) return {};
  const currency = /₹|INR|Rs/i.test(match[1]) ? "INR" : /USD|\$/.test(match[1]) ? "USD" : /EUR|€/.test(match[1]) ? "EUR" : "GBP";
  const multiplier = match[4] && /LPA|lakh/i.test(match[4]) ? 100000 : 1;
  const min = Number(match[2].replace(/,/g, "")) * multiplier;
  const max = Number(match[3].replace(/,/g, "")) * multiplier;
  if (!Number.isSafeInteger(Math.round(min)) || !Number.isSafeInteger(Math.round(max)) || min <= 0 || max < min || max > 2_000_000_000) return {};
  return { salaryMin: Math.round(min), salaryMax: Math.round(max), currency };
}

/** Deterministic, advisory extraction only. Missing details remain unknown rather than invented. */
export function enrichJobDescription(raw: string): JobEnrichment {
  const descriptionText = htmlToText(raw).slice(0, 40000);
  const lower = descriptionText.toLowerCase();
  const requirements: EnrichedRequirement[] = [];
  const seen = new Set<string>();
  for (const skill of SKILLS) {
    const escaped = skill.replace(/[.*+?^()|[\]\\]/g, "\\$&");
    if (new RegExp("(^|[^a-z0-9+#])" + escaped + "([^a-z0-9+#]|$)", "i").test(descriptionText)) {
      const key = skill.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        requirements.push({
          label: skill,
          category: "SKILL",
          required: new RegExp("\\b" + skill.replace(/[.*+?^()|[\]\\]/g, "\\$&") + "\\b.{0,40}\\b(required|must|essential)\\b|\\b(required|must have|essential)\\b.{0,40}\\b" + skill.replace(/[.*+?^()|[\]\\]/g, "\\$&") + "\\b", "i").test(descriptionText),
          importance: 3,
        });
      }
    }
  }
  const experience = descriptionText.match(/(?:at least |minimum of |minimum )?(\d{1,2})\+? years?(?: of)? experience/i);
  if (experience) requirements.push({ label: experience[1] + " years experience", category: "EXPERIENCE", required: true, importance: 5 });
  const education = descriptionText.match(/bachelor(?:'s)?|master(?:'s)?|ph\.?d|degree in [a-z ]+/i);
  if (education) requirements.push({ label: education[0], category: "EDUCATION", required: /required|must have/i.test(descriptionText), importance: 2 });
  const employmentType = /intern(ship)?/i.test(lower) ? "Internship" : /contract|fixed.term/i.test(lower) ? "Contract" : /part.time/i.test(lower) ? "Part-time" : /full.time/i.test(lower) ? "Full-time" : undefined;
  const seniority = /staff engineer|principal|director|head of/i.test(lower) ? "Staff+" : /senior|sr\./i.test(lower) ? "Senior" : /junior|entry.level|graduate|new grad/i.test(lower) ? "Entry" : /mid.level|2\s*[-–to]+\s*5 years/i.test(lower) ? "Mid-level" : undefined;
  return {
    descriptionText,
    employmentType,
    isRemote: /\bremote\b|work from anywhere/i.test(lower),
    seniority,
    ...extractSalary(descriptionText),
    ...extractSections(descriptionText),
    requirements,
  };
}

export const resumeThemes = ["modern", "classic", "compact", "executive", "minimal", "creative"] as const;
export type ResumeTheme = (typeof resumeThemes)[number];
export type ResumeLine = { text: string; kind: "title" | "section" | "body" };

const headings = new Set([
  "PROFESSIONAL SUMMARY", "SUMMARY", "SKILLS", "TECHNICAL SKILLS", "EXPERIENCE",
  "WORK EXPERIENCE", "EDUCATION", "PROJECTS & ACTIVITIES", "PROJECTS",
  "CERTIFICATIONS", "ACHIEVEMENTS", "VOLUNTEERING", "PUBLICATIONS", "LANGUAGES",
]);

export function parseResumeLines(text: string): ResumeLine[] {
  let first = true;
  return text.split(/\r?\n/).map((raw) => {
    const value = raw.trim();
    if (!value) return { text: "", kind: "body" as const };
    if (first) { first = false; return { text: value, kind: "title" as const }; }
    if (headings.has(value.toUpperCase())) return { text: value, kind: "section" as const };
    return { text: raw, kind: "body" as const };
  });
}

export function normalizeResumeTheme(value: string | null): ResumeTheme {
  return resumeThemes.includes(value as ResumeTheme) ? value as ResumeTheme : "modern";
}

export const resumeThemeTokens: Record<ResumeTheme, {
  accent: string; font: "sans" | "serif"; compact: boolean; titleSize: number; bodySize: number;
}> = {
  modern: { accent: "5B3FD6", font: "sans", compact: false, titleSize: 23, bodySize: 9.5 },
  classic: { accent: "222222", font: "serif", compact: false, titleSize: 23, bodySize: 9.5 },
  compact: { accent: "0F766E", font: "sans", compact: true, titleSize: 19, bodySize: 8.5 },
  executive: { accent: "17365D", font: "serif", compact: false, titleSize: 24, bodySize: 9.5 },
  minimal: { accent: "444444", font: "sans", compact: false, titleSize: 22, bodySize: 9.5 },
  creative: { accent: "9A3412", font: "sans", compact: false, titleSize: 24, bodySize: 9.5 },
};

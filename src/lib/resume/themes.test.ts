import { describe, expect, it } from "vitest";
import { normalizeResumeTheme, parseResumeLines, resumeThemes, resumeThemeTokens } from "./themes";

describe("resume themes", () => {
  it("recognizes title, section headings and body text", () => {
    expect(parseResumeLines("Ada Lovelace\n\nPROFESSIONAL SUMMARY\nEngineer")).toEqual([
      { text: "Ada Lovelace", kind: "title" },
      { text: "", kind: "body" },
      { text: "PROFESSIONAL SUMMARY", kind: "section" },
      { text: "Engineer", kind: "body" },
    ]);
  });
  it("supports six distinct export themes with a safe fallback", () => {
    expect(resumeThemes).toHaveLength(6);
    expect(normalizeResumeTheme("executive")).toBe("executive");
    expect(normalizeResumeTheme("unknown")).toBe("modern");
    expect(resumeThemeTokens.creative.accent).not.toBe(resumeThemeTokens.minimal.accent);
  });
});

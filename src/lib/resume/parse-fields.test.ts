import { describe, expect, it } from "vitest";
import { parseResumeFields } from "./parse-fields";

describe("resume field extraction", () => {
  it("extracts common contact fields and headed sections", () => {
    const fields = parseResumeFields([
      "Asha Sharma",
      "asha@example.com | +91 98765 43210 | Noida",
      "https://github.com/asha",
      "PROFESSIONAL SUMMARY",
      "Computer science student interested in frontend engineering.",
      "SKILLS",
      "TypeScript, React, SQL",
      "EDUCATION",
      "B.Tech Computer Science, 2027",
      "PROJECTS",
      "Built a student portal using React.",
      "CERTIFICATIONS",
      "Cloud fundamentals course",
    ].join("\n"));
    expect(fields.fullName).toBe("Asha Sharma");
    expect(fields.email).toBe("asha@example.com");
    expect(fields.phone).toContain("98765");
    expect(fields.location).toBe("Noida");
    expect(fields.skills).toContain("TypeScript");
    expect(fields.education).toContain("B.Tech");
    expect(fields.projects).toContain("student portal");
    expect(fields.certifications).toContain("Cloud fundamentals");
    expect(fields.links).toContain("github.com/asha");
  });

  it("preserves unstructured text for manual correction", () => {
    const raw = "Candidate Name\nSome resume content without section headings";
    const fields = parseResumeFields(raw);
    expect(fields.fullName).toBe("Candidate Name");
    expect(fields.summary).toBe(raw);
  });
});

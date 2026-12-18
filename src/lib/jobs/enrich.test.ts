import { describe, expect, it } from "vitest";
import { enrichJobDescription } from "./enrich";

describe("enrichJobDescription", () => {
  it("extracts plain text, skills, work mode and job type", () => {
    const result = enrichJobDescription("<h1>Senior Engineer</h1><p>Remote full-time role. Must have TypeScript, React and PostgreSQL. 5 years experience.</p>");
    expect(result.descriptionText).toContain("Senior Engineer");
    expect(result.isRemote).toBe(true);
    expect(result.employmentType).toBe("Full-time");
    expect(result.seniority).toBe("Senior");
    expect(result.requirements.map((item) => item.label)).toContain("TypeScript");
    expect(result.requirements.some((item) => item.category === "EXPERIENCE")).toBe(true);
  });
  it("does not invent requirements from empty descriptions", () => {
    const result = enrichJobDescription("");
    expect(result.requirements).toEqual([]);
    expect(result.employmentType).toBeUndefined();
    expect(result.seniority).toBeUndefined();
  });
});
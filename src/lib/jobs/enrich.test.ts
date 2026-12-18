import { describe, expect, it } from "vitest";
import { enrichJobDescription } from "./enrich";

describe("enrichJobDescription", () => {
  it("extracts text, skills, work mode, seniority and job type", () => {
    const result = enrichJobDescription("<h1>Senior Engineer</h1><p>Remote full-time role. Must have TypeScript, React and PostgreSQL. 5 years experience.</p>");
    expect(result.descriptionText).toContain("Senior Engineer");
    expect(result.isRemote).toBe(true);
    expect(result.employmentType).toBe("Full-time");
    expect(result.seniority).toBe("Senior");
    expect(result.requirements.map((item) => item.label)).toContain("TypeScript");
    expect(result.requirements.some((item) => item.category === "EXPERIENCE")).toBe(true);
  });

  it("extracts responsibilities, qualifications, benefits and INR salary ranges", () => {
    const result = enrichJobDescription(`
      <h2>Responsibilities</h2><ul><li>Build React applications</li><li>Collaborate with design</li></ul>
      <h2>Qualifications</h2><ul><li>TypeScript is required</li><li>3 years experience</li></ul>
      <h2>Benefits</h2><ul><li>Health insurance</li><li>Learning budget</li></ul>
      Compensation: ₹8 - ₹12 LPA
    `);
    expect(result.responsibilities).toContain("Build React applications");
    expect(result.qualifications).toContain("TypeScript is required");
    expect(result.benefits).toContain("Health insurance");
    expect(result.salaryMin).toBe(800000);
    expect(result.salaryMax).toBe(1200000);
    expect(result.currency).toBe("INR");
  });

  it("does not invent requirements, salary or sections from empty descriptions", () => {
    const result = enrichJobDescription("");
    expect(result.requirements).toEqual([]);
    expect(result.employmentType).toBeUndefined();
    expect(result.seniority).toBeUndefined();
    expect(result.salaryMin).toBeUndefined();
    expect(result.responsibilities).toEqual([]);
    expect(result.qualifications).toEqual([]);
    expect(result.benefits).toEqual([]);
  });
});

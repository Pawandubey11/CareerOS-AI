import { describe, expect, it } from "vitest";
import { analyzeAts, checkAtsStructure } from "./ats-check";

const goodResume = [
 "Aarav Sharma", "aarav@example.com | +91 98765 43210", "",
 "PROFESSIONAL SUMMARY", "Backend engineer with experience building APIs and data services.",
 "SKILLS", "TypeScript, JavaScript, PostgreSQL, Docker",
 "EXPERIENCE", "Software Engineer | Example Co | 2022 - 2025",
 "• Built API services used by 12,000 customers and reduced latency by 25%.",
 "• Improved deployment workflows and supported production releases.",
 "PROJECTS", "Inventory service - TypeScript and PostgreSQL",
 "EDUCATION", "B.Tech, Computer Science"
].join("\n");

describe("ATS diagnostics", () => {
 it("returns bounded, explainable structural score and weighted components", () => {
  const result = analyzeAts(goodResume);
  expect(result.score).toBeGreaterThanOrEqual(0);
  expect(result.score).toBeLessThanOrEqual(100);
  expect(result.components.reduce((s,c)=>s+c.weight,0)).toBe(100);
  expect(result.sectionsFound).toContain("experience");
  expect(result.metrics.quantifiedBullets).toBeGreaterThan(0);
 });
 it("detects placeholders, missing contact and invisible control characters", () => {
  const result = analyzeAts(("Your Name\n" + "lorem ipsum ".repeat(60) + "\nExperience\nEducation\u200B"));
  const codes = result.issues.map(x=>x.code);
  expect(codes).toContain("placeholder");
  expect(codes).toContain("missing-email");
  expect(codes).toContain("invisible-unicode");
 });
 it("reports job phrase coverage separately from the structural score", () => {
  const a = analyzeAts(goodResume, "TypeScript PostgreSQL cloud infrastructure observability");
  const b = analyzeAts(goodResume, "TypeScript PostgreSQL cloud infrastructure observability and Kubernetes");
  expect(a.keywordReport).not.toBeNull();
  expect(b.keywordReport).not.toBeNull();
  expect(a.score).toBe(b.score);
  expect(a.keywordReport?.matched).toContain("typescript");
  expect(a.keywordReport?.note).toMatch(/does not prove a skill/i);
 });
 it("does not claim to inspect PDF layout or a specific ATS vendor", () => {
  const result = analyzeAts(goodResume);
  expect(result.limitations.join(" ")).toMatch(/cannot reveal PDF\/DOCX columns/i);
  expect(result.limitations.join(" ")).toMatch(/not a score from an employer/i);
 });
 it("preserves the legacy structure-check API", () => {
  const legacy = checkAtsStructure(goodResume);
  expect(legacy).toHaveProperty("score");
  expect(legacy).toHaveProperty("grade");
  expect(Array.isArray(legacy.issues)).toBe(true);
 });
});

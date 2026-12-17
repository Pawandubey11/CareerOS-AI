import { describe, expect, it } from "vitest";
import { assessMatch, type MatchJob, type MatchProfile } from "./unified";

const profile: MatchProfile = {
  skills: ["JS", "TypeScript", "Postgres", "React"],
  yearsExperience: 4,
  preferredLocations: ["Greater Noida", "Delhi NCR"],
  skillEvidence: { JavaScript: ["fact-1"], TypeScript: ["fact-2"], Postgres: ["fact-3"] },
  seniority: "mid",
  completeness: 0.95,
};
const job: MatchJob = {
  title: "Software Engineer", company: "Example", description: "Build software",
  requiredSkills: ["JavaScript", "TypeScript", "PostgreSQL", "Python"],
  mustHaveSkills: ["JavaScript", "Python"], preferredSkills: ["React"],
  minExperience: 3, maxExperience: 6, location: "Delhi NCR", seniority: "mid",
  remoteType: "hybrid",
};

describe("unified matching", () => {
  it("normalizes common skill aliases and exposes missing must-haves", () => {
    const result = assessMatch(profile, job);
    expect(result.matchedSkills).toContain("javascript");
    expect(result.matchedSkills).toContain("postgresql");
    expect(result.missingSkills).toContain("python");
    expect(result.blockers.some(x => x.toLowerCase().includes("python"))).toBe(true);
    expect(result.score).toBeLessThanOrEqual(69);
  });

  it("does not award unknown factors a perfect score", () => {
    const sparseJob: MatchJob = { title: "Role", company: "Co", description: "", requiredSkills: [] };
    const result = assessMatch(profile, sparseJob);
    expect(result.factors.find(x => x.name === "Experience")?.score).toBeNull();
    expect(result.factors.find(x => x.name === "Location")?.score).toBeNull();
    expect(result.factors.find(x => x.name === "Seniority")?.score).toBeNull();
    expect(result.score).toBeLessThan(100);
  });

  it("caps multiple missing must-haves and detects impossible on-site location", () => {
    const constrained: MatchJob = { ...job, mustHaveSkills: ["Python", "Go"], location: "Mumbai", remoteType: "onsite" };
    const result = assessMatch(profile, constrained);
    expect(result.score).toBeLessThanOrEqual(49);
    expect(result.blockers.length).toBeGreaterThanOrEqual(2);
  });

  it("treats remote roles as location-compatible and does not punish overqualification harshly", () => {
    const remote: MatchJob = { ...job, mustHaveSkills: [], minExperience: 2, maxExperience: 3, remoteType: "remote" };
    const result = assessMatch({ ...profile, yearsExperience: 8 }, remote);
    expect(result.factors.find(x => x.name === "Location")?.score).toBe(100);
    expect(result.factors.find(x => x.name === "Experience")?.score).toBeGreaterThanOrEqual(75);
  });

  it("requires evidence for high confidence when a skill list is present", () => {
    const result = assessMatch({ ...profile, skillEvidence: undefined }, { ...job, mustHaveSkills: [] });
    expect(result.confidence).not.toBe("high");
  });
});

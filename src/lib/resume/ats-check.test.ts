import {describe,it,expect} from "vitest";
import {checkAtsStructure} from "./ats-check";
describe("checkAtsStructure",()=>{it("flags template placeholders",()=>{const result=checkAtsStructure("Your Name\n".padEnd(300,"x")+"\nExperience\nEducation\nname@example.com");expect(result.issues.some(i=>i.code==="placeholder")).toBe(true);});it("returns a bounded score",()=>{const result=checkAtsStructure("A".repeat(500));expect(result.score).toBeGreaterThanOrEqual(0);expect(result.score).toBeLessThanOrEqual(100);});});

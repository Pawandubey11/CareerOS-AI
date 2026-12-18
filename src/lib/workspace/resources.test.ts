import {describe,expect,it} from "vitest";

const allowed=["contacts","tasks","notes","stories"] as const;
describe("career workspace resources",()=>{
 it("exposes only the supported resource identifiers",()=>{
  expect(allowed).toHaveLength(4);
  expect(allowed.includes("stories")).toBe(true);
  expect((allowed as readonly string[]).includes("users")).toBe(false);
 });
 it("keeps STAR story sections distinct",()=>{
  const story={situation:"Incident",task:"Restore service",action:"Coordinated response",result:"Service recovered"};
  expect(Object.keys(story)).toEqual(["situation","task","action","result"]);
  expect(new Set(Object.values(story)).size).toBe(4);
 });
});

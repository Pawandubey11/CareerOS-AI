import {describe,expect,it} from "vitest";
import {normalizeResumeTheme,parseResumeLines} from "./themes";
describe("resume themes",()=>{
 it("recognizes title, section headings and body text",()=>{
  expect(parseResumeLines("Ada Lovelace\n\nPROFESSIONAL SUMMARY\nEngineer")).toEqual([
   {text:"Ada Lovelace",kind:"title"},{text:"",kind:"body"},{text:"PROFESSIONAL SUMMARY",kind:"section"},{text:"Engineer",kind:"body"}
  ]);
 });
 it("falls back safely for unknown themes",()=>{
  expect(normalizeResumeTheme("modern")).toBe("modern");
  expect(normalizeResumeTheme("unknown")).toBe("modern");
 });
});

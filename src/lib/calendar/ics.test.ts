import {describe,expect,it} from "vitest";
import {buildCalendar} from "./ics";
describe("calendar export",()=>{
 it("exports valid event boundaries and escaped text",()=>{
  const calendar=buildCalendar([{id:"interview-1",title:"Engineer, R&D",description:"First line\nSecond line",start:new Date("2026-12-20T10:00:00.000Z")}],new Date("2026-12-18T00:00:00.000Z"));
  expect(calendar).toContain("BEGIN:VCALENDAR\r\n");
  expect(calendar).toContain("SUMMARY:Engineer\\, R&D");
  expect(calendar).toContain("DESCRIPTION:First line\\nSecond line");
  expect(calendar).toContain("DTEND:20261220T103000Z");
  expect(calendar.endsWith("END:VCALENDAR\r\n")).toBe(true);
 });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { discoverArbeitnow, discoverAshby, discoverGreenhouse, discoverLever } from "./discovery";

afterEach(() => vi.unstubAllGlobals());

describe("public job-board connectors", () => {
 it("maps Greenhouse's jobs envelope into normalized job records", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
   jobs:[{id:42,title:"Backend Engineer",location:{name:"Remote - India"},content:"Build APIs",absolute_url:"https://boards.greenhouse.io/acme/jobs/42",updated_at:"2026-10-01T10:00:00Z"}]
  }),{status:200,headers:{"content-type":"application/json"}})));
  const jobs=await discoverGreenhouse("acme");
  expect(jobs).toHaveLength(1);
  expect(jobs[0]).toMatchObject({externalId:"42",source:"GREENHOUSE",company:"acme",title:"Backend Engineer",location:"Remote - India"});
 });

 it("maps Lever public postings into normalized job records", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify([
   {id:"lever-1",text:"Frontend Engineer",categories:{location:"India"},descriptionPlain:"Build user interfaces",hostedUrl:"https://jobs.lever.co/acme/lever-1",createdAt:1790848800000}
  ]),{status:200,headers:{"content-type":"application/json"}})));
  const jobs=await discoverLever("acme");
  expect(jobs[0]).toMatchObject({externalId:"lever-1",source:"LEVER",title:"Frontend Engineer",location:"India"});
 });


 it("maps Ashby job-board responses into normalized records", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
   jobs:[{id:"ashby-1",title:"Data Engineer",location:"India",department:"Data",team:"Platform",isRemote:false,jobUrl:"https://jobs.ashbyhq.com/acme/ashby-1",publishedAt:"2026-10-01T10:00:00Z",descriptionPlain:"Build data pipelines"}]
  }),{status:200,headers:{"content-type":"application/json"}})));
  const jobs=await discoverAshby("acme");
  expect(jobs[0]).toMatchObject({externalId:"ashby-1",source:"ASHBY",title:"Data Engineer",location:"India"});
 });

 it("accepts Arbeitnow Unix timestamps and preserves company and apply URL", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
   data:[{slug:"frontend-role-1",title:"Frontend Engineer",company_name:"Acme Labs",description:"Build interfaces",url:"https://www.arbeitnow.com/jobs/companies/acme/frontend-role-1",remote:true,location:"Remote",created_at:1797544527,tags:["React"]}]
  }),{status:200,headers:{"content-type":"application/json"}})));
  const jobs=await discoverArbeitnow();
  expect(jobs).toHaveLength(1);
  expect(jobs[0]).toMatchObject({externalId:"frontend-role-1",source:"ARBEITNOW",company:"Acme Labs",title:"Frontend Engineer",location:"Remote",url:"https://www.arbeitnow.com/jobs/companies/acme/frontend-role-1"});
  expect(jobs[0].postedAt?.toISOString()).toBe("2026-12-18T01:55:27.000Z");
 });

 it("rejects arbitrary URL input rather than fetching user-supplied destinations", async () => {
  const fetchMock=vi.fn();
  vi.stubGlobal("fetch",fetchMock);
  await expect(discoverGreenhouse("https://example.com")).rejects.toThrow();
  expect(fetchMock).not.toHaveBeenCalled();
 });
});

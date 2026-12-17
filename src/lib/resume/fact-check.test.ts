import {describe,it,expect} from "vitest";
import {auditDraftClaims} from "./fact-check";
describe("auditDraftClaims",()=>{it("marks claims with known evidence as grounded",()=>{const result=auditDraftClaims([{id:"f1",statement:"Built a web app",category:"project"}],[{text:"Built a web app",factIds:["f1"]}]);expect(result[0].grounded).toBe(true);});it("does not ground claims with missing fact IDs",()=>{const result=auditDraftClaims([],[{text:"Led a team",factIds:["unknown"]}]);expect(result[0].grounded).toBe(false);});});

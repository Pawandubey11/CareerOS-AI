import {describe,it,expect} from "vitest";
import {canTransition,transitionApplication} from "./status";
describe("application transitions",()=>{it("allows a saved application to be applied",()=>expect(canTransition("SAVED","APPLIED")).toBe(true));it("rejects an invalid backward transition",()=>expect(canTransition("APPLIED","SAVED")).toBe(false));it("records valid transition",()=>expect(transitionApplication("APPLIED","INTERVIEW").changed).toBe(true));});

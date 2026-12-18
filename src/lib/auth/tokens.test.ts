import {describe,expect,it} from "vitest";
import {digestAuthToken} from "./tokens";
describe("authentication token digests",()=>{
 it("stores a deterministic digest rather than the raw token",()=>{
  const token="high-entropy-one-time-token-value";
  const digest=digestAuthToken(token);
  expect(digest).toHaveLength(64);
  expect(digest).not.toBe(token);
  expect(digestAuthToken(token)).toBe(digest);
 });
});

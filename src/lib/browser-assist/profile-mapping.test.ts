import { describe, expect, it } from "vitest";
import { suggestBrowserFields } from "./profile-mapping";

describe("verified browser field suggestions", () => {
  it("maps recognized verified fact categories to exact form labels", () => {
    expect(suggestBrowserFields([
      { id: "1", category: "email", value: "ada@example.com" },
      { id: "2", category: "full_name", value: "Ada Lovelace" },
    ])).toEqual([
      { label: "Full name", value: "Ada Lovelace", sourceFactId: "2" },
      { label: "Email", value: "ada@example.com", sourceFactId: "1" },
    ]);
  });
  it("omits ambiguous conflicting values and unknown categories", () => {
    expect(suggestBrowserFields([
      { id: "1", category: "email", value: "a@example.com" },
      { id: "2", category: "email", value: "b@example.com" },
      { id: "3", category: "random note", value: "do not infer" },
    ])).toEqual([]);
  });
});

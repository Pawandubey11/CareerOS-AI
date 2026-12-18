import { describe, expect, it } from "vitest";
import { approvedFieldMapSchema, canFillField } from "./field-map";

describe("browser approved field map", () => {
  it("accepts a bounded list of explicit label/value pairs", () => {
    expect(approvedFieldMapSchema.parse([{ label: "Full name", value: "Ada Lovelace" }])).toHaveLength(1);
  });
  it("rejects oversized values and unknown properties", () => {
    expect(() => approvedFieldMapSchema.parse([{ label: "Name", value: "x".repeat(5001) }])).toThrow();
    expect(() => approvedFieldMapSchema.parse([{ label: "Name", value: "Ada", selector: "input" }])).toThrow();
  });
  it("only allows visible text-like fields", () => {
    expect(canFillField({ label: "Email", type: "email" })).toBe(true);
    expect(canFillField({ label: "Password", type: "password" })).toBe(false);
    expect(canFillField({ label: "Upload CV", type: "file" })).toBe(false);
    expect(canFillField({ label: "Agree", type: "checkbox" })).toBe(false);
    expect(canFillField({ label: "Name", type: "text", readOnly: true })).toBe(false);
  });
});

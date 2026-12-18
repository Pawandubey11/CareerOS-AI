import { z } from "zod";

export const approvedFieldSchema = z.object({
  label: z.string().trim().min(1).max(120),
  value: z.string().max(5000),
}).strict();
export const approvedFieldMapSchema = z.array(approvedFieldSchema).max(80);
export type ApprovedField = z.infer<typeof approvedFieldSchema>;

const forbiddenTypes = new Set(["hidden", "password", "file", "submit", "button", "reset", "image", "checkbox", "radio"]);

/** Match only explicitly approved labels to visible text-like fields. */
export function canFillField(input: { label: string; type: string; disabled?: boolean; readOnly?: boolean; visible?: boolean }): boolean {
  const type = input.type.toLowerCase();
  return input.label.trim().length > 0 &&
    !forbiddenTypes.has(type) &&
    !input.disabled &&
    !input.readOnly &&\n    input.visible !== false &&
    ["text", "email", "tel", "url", "search", "textarea"].includes(type);
}

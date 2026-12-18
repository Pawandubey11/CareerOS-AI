import { z } from "zod";

export const discoverySourceSchema = z.object({
  provider: z.enum(["GREENHOUSE", "LEVER", "ASHBY", "REMOTEOK", "ARBEITNOW"]),
  board: z.string().trim().min(1).max(100).regex(/^[a-zA-Z0-9_-]+$/).optional(),
}).strict().superRefine((value, ctx) => {
  if (["GREENHOUSE", "LEVER", "ASHBY"].includes(value.provider) && !value.board) {
    ctx.addIssue({ code: "custom", path: ["board"], message: "A board slug is required for this provider." });
  }
});

export const discoveryBatchSchema = z.object({
  sources: z.array(discoverySourceSchema).min(1).max(10),
}).strict().superRefine((value, ctx) => {
  const keys = value.sources.map((source) => source.provider + ":" + (source.board ?? "public-feed"));
  if (new Set(keys).size !== keys.length) {
    ctx.addIssue({ code: "custom", path: ["sources"], message: "Duplicate provider/board entries are not allowed." });
  }
});

export type DiscoveryBatchInput = z.infer<typeof discoveryBatchSchema>;

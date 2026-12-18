import { describe, expect, it, vi } from "vitest";
import { generateAiResumeDraft } from "./ai-tailor";

describe("AI resume tailoring evidence guard", () => {
  const facts = [{ id: "fact-1", category: "Skills", value: "React and TypeScript", verified: true }];

  it("accepts a draft when every claim cites a supplied verified fact", async () => {
    const provider = { generate: vi.fn().mockResolvedValue(JSON.stringify({
      summary: { text: "Frontend developer with React and TypeScript experience.", factIds: ["fact-1"] },
      bullets: [{ text: "Built interfaces with React and TypeScript.", factIds: ["fact-1"] }],
      skills: [{ name: "React", factIds: ["fact-1"] }],
    })) };
    const result = await generateAiResumeDraft({ provider, targetRole: "Frontend Developer", jobDescription: "React", facts });
    expect(result.bullets[0].factIds).toEqual(["fact-1"]);
  });

  it("rejects hallucinated or unknown fact references", async () => {
    const provider = { generate: vi.fn().mockResolvedValue(JSON.stringify({
      summary: { text: "Experienced developer.", factIds: ["made-up"] },
      bullets: [{ text: "Led a team of 10.", factIds: ["made-up"] }],
      skills: [],
    })) };
    await expect(generateAiResumeDraft({ provider, targetRole: "Developer", jobDescription: "", facts })).rejects.toThrow(/unknown candidate fact/);
  });

  it("does not call AI when there are no verified facts", async () => {
    const provider = { generate: vi.fn() };
    await expect(generateAiResumeDraft({
      provider, targetRole: "Developer", jobDescription: "",
      facts: [{ id: "fact-2", category: "Skills", value: "React", verified: false }],
    })).rejects.toThrow(/verify candidate facts/);
    expect(provider.generate).not.toHaveBeenCalled();
  });
});

export type VerifiedProfileFact = { id: string; category: string; value: string };

const categoryLabels: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /^(full.?name|name|candidate.?name)$/i, label: "Full name" },
  { pattern: /^(email|email.?address)$/i, label: "Email" },
  { pattern: /^(phone|phone.?number|mobile)$/i, label: "Phone" },
  { pattern: /^(location|city|current.?location)$/i, label: "Location" },
  { pattern: /^(linkedin|linkedin.?url)$/i, label: "LinkedIn URL" },
  { pattern: /^(github|github.?url)$/i, label: "GitHub URL" },
  { pattern: /^(portfolio|portfolio.?url|website)$/i, label: "Portfolio URL" },
];

/** Suggest only unambiguous mappings from verified facts; never guesses from arbitrary free text. */
export function suggestBrowserFields(facts: VerifiedProfileFact[]) {
  const grouped = new Map<string, VerifiedProfileFact[]>();
  for (const fact of facts) {
    const match = categoryLabels.find((item) => item.pattern.test(fact.category.trim()));
    if (!match || !fact.value.trim()) continue;
    grouped.set(match.label, [...(grouped.get(match.label) ?? []), fact]);
  }
  return [...grouped.entries()]
    .filter(([, rows]) => new Set(rows.map((row) => row.value.trim())).size === 1)
    .map(([label, rows]) => ({ label, value: rows[0].value.trim(), sourceFactId: rows[0].id }));
}

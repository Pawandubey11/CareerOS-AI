# Best-of-Four matching engine

## Source approaches reviewed

| Project | Relevant implementation | Strength retained | Limitation addressed in CareerOS |
|---|---|---|---|
| ApplyPilot | LLM job scorer in src/applypilot/scoring/scorer.py | Transferable experience and realistic seniority considerations | Natural-language score can vary; free-form keyword/reasoning output is not a deterministic audit trail |
| Dossier | src/lib/scoring/factors.ts | Explicit factor weights, must-have weighting, score caps, factor-by-factor reasons | Model-dependent factor judgments can be uncertain; CareerOS exposes unknown factors and candidate evidence separately |
| Career Ops | keyword-match.mjs, skill-extract.mjs and verify-ats.mjs | Conservative canonical skill forms and diagnostic—not fabrication-oriented—keyword coverage | Keyword presence alone does not prove experience; CareerOS treats normalized skills as candidate declarations and surfaces evidence IDs |
| AI Job Search | tools/security_guards.py and the apply workflow | Candidate facts are the source of truth; review before action | Workflow guidance is not itself a unified numeric matcher; CareerOS turns grounded profile facts into explicit deterministic inputs |

## Unified algorithm

The implementation is src/lib/matching/unified.ts.

1. Normalize Unicode, case, whitespace and a deliberately small set of unambiguous aliases (JS/JavaScript, K8s/Kubernetes, PostgreSQL/Postgres, etc.).
2. Build a deduplicated requirement set. Must-haves carry 3× weight, ordinary required skills 2×, and preferred skills 1×.
3. Score experience against a requested minimum/maximum. Being over the maximum is a small fit adjustment, not an automatic rejection.
4. Assess location only when a location constraint exists. Remote roles do not receive a location penalty; missing preferences are treated as unknown.
5. Compare seniority only when both sides provide recognized levels.
6. Add profile completeness as a low-weight confidence signal, never as a proxy for candidate ability.
7. Exclude unknown factors from the weighted denominator rather than awarding them 100%.
8. Apply explicit caps for missing must-haves, an impossible on-site location, or an extremely incomplete profile.
9. Return matched/missing skills, evidence IDs, blockers, confidence, factor explanations and both capped/uncapped scores.

## Why this differs from a simple weighted average

A weighted average can make a candidate look like a strong fit even when a mandatory qualification is absent. The cap prevents that false-positive pattern. Unknown experience or location data is not silently counted as a perfect match. Conversely, the engine does not infer that a candidate has a skill merely because a related term appears in a job description.

## Validation status and calibration

unified.test.ts covers aliases, missing must-haves, unknown factors, multiple blockers, remote work, overqualification and evidence confidence. These are deterministic synthetic tests, not a representative labor-market dataset. Current weights and caps are product heuristics. They must be calibrated against reviewed, consented, appropriately anonymized examples and evaluated for false positives, false negatives and subgroup fairness before being described as empirically superior or used for consequential decisions.

The score is advisory and must not be used as an automatic rejection or hiring decision.


## Synthetic regression benchmark

`src/lib/matching/benchmark.ts` compares the unified score with a naive keyword-overlap baseline on two fixed fixtures. It demonstrates one specific failure mode: a keyword-only baseline can score a profile at 80% despite a missing mandatory skill, while the unified engine applies the must-have cap. This is a regression test for a known edge case—not evidence of overall predictive accuracy or superiority on real hiring data.

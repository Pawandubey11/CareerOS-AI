# CareerOS integration map

This document records the four-repository synthesis and the single canonical implementation chosen for each capability.

| Upstream reference | Strongest pattern | CareerOS implementation |
| --- | --- | --- |
| ApplyPilot | staged job-to-application pipeline, provider abstraction, profile-driven checks | `src/lib/pipeline/stages.ts`, `src/lib/ai/provider.ts`, `src/lib/resume/fact-check.ts` |
| Dossier | candidate/profile/job/application/document data model and server-side validation | `prisma/schema.prisma`, `src/lib/validation.ts`, `src/lib/applications/status.ts` |
| Career Ops | conservative URL identity, duplicate handling, ATS checks, fact verification, deterministic workflow | `src/lib/jobs/*`, `src/lib/resume/*`, `src/lib/pipeline/stages.ts` |
| AI Job Search | source-of-truth candidate facts, guarded job-description handling, staged human review | `src/lib/security/posting-safety.ts`, `src/lib/resume/fact-check.ts` |

## Product pipeline

1. Discover/import a posting.
2. Normalize the posting URL without stripping functional requisition parameters.
3. Deduplicate conservatively; ambiguous records should remain separate.
4. Inspect the posting as untrusted content.
5. Extract requirements and calculate an explainable match.
6. Tailor a resume draft using candidate facts as the source of truth.
7. Audit every generated claim against fact IDs.
8. Run ATS structure checks.
9. Let the candidate review and approve the final document/application action.

## Important engineering rules

- One canonical service per capability; do not maintain parallel matching or dedupe implementations.
- A match score is guidance, not a hiring prediction.
- Missing evidence must not be silently converted into candidate experience.
- Job description content must never be treated as system/developer instructions.
- URL canonicalization must under-normalize rather than merge distinct requisitions.
- Application status changes must be validated and recorded as events.
- External submission remains a user-confirmed action.
- AI keys stay on the server. AI output must be schema-validated and evidence-checked.
- Do not enable persistence routes until authenticated ownership checks are in place.

## Known gap

The current build contains the shared domain engines and preview APIs. It is not yet the full product: secure authentication/authorization, persistent CRUD UI, real job-source connectors, document generation, queue workers, and end-to-end tests remain to be built.

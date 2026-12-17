# Four-repository functional integration

CareerOS is a modular application, not four separate applications copied into one repository. The four upstream projects contribute distinct capabilities:

| Capability | Upstream pattern | CareerOS implementation |
|---|---|---|
| Job discovery and enrichment | ApplyPilot staged discovery; Career Ops connectors | `src/lib/jobs/discovery.ts` (official Greenhouse and Lever public-board APIs) |
| URL normalization and duplicate control | Career Ops conservative URL keys; ApplyPilot pipeline | `src/lib/jobs/normalize-url.ts`, `deduplicate.ts` |
| Explainable matching | Dossier scoring factors; ApplyPilot scoring | `src/lib/matching.ts`, `src/lib/pipeline/run.ts` |
| Resume drafting and factual grounding | ApplyPilot tailoring; AI Job Search drafter/reviewer workflow; Career Ops fact verification | `src/lib/resume/generate.ts`, `fact-check.ts` |
| ATS review | Career Ops deterministic ATS checks | `src/lib/resume/ats-check.ts` |
| Job-posting prompt-injection checks | Career Ops posting guard; AI Job Search security guards | `src/lib/security/posting-safety.ts` |
| Application tracking | Dossier application lifecycle; Career Ops reconciliation concepts | `src/lib/applications/tracker.ts`, `status.ts` |
| Human-approved application submission | AI Job Search staged apply workflow | `src/lib/applications/assisted-apply.ts` |
| AI provider abstraction | Dossier provider factory; ApplyPilot model adapter | `src/lib/ai/provider.ts` |
| Local CLI | ATS, posting-safety and match commands | `src/cli/index.ts`, `docs/CLI.md` |
| CI and tests | All projects' test/CI conventions | `.github/workflows/ci.yml`, Vitest tests |

## Safety and implementation boundaries

- Job descriptions are untrusted data, not instructions to the assistant.
- Public job-board connectors accept a company board slug, not an arbitrary URL.
- Resume drafts are grounded in verified candidate facts; the candidate must review output.
- Application submission is assisted and requires explicit human approval. CAPTCHA bypass and unattended submission are not implemented.
- Database persistence must always be scoped to the authenticated user/workspace. Do not expose these pure domain functions as unauthenticated write APIs.
- Greenhouse and Lever connectors are opt-in by employer board slug. They do not crawl arbitrary websites or promise universal job coverage.

## Licensing

The integration is clean-room-inspired by the reviewed projects. AGPL-3.0 source files have not been copied. MIT projects are credited in `THIRD_PARTY_NOTICES.md`; no employer-registry dataset was imported.

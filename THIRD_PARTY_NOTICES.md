# Third-party project review and implementation notes

CareerOS AI was informed by an architectural review of these public projects:

- **ApplyPilot** — https://github.com/Pickle-Pixel/ApplyPilot (AGPL-3.0-only)
- **Dossier** — https://github.com/AienTech/dossier (AGPL-3.0-only)
- **Career Ops** — https://github.com/career-ops-hq/career-ops (MIT; the separately maintained employer-registry data has its own CC BY 4.0 terms)
- **AI Job Search** — https://github.com/ai-job-search-dev/ai-job-search (MIT)

## What was used

The current CareerOS modules are independently implemented TypeScript functionality informed by the reviewed product patterns:
- discovery/normalize/deduplicate/assess/tailor/verify/export pipeline concepts (ApplyPilot and Career Ops)
- candidate facts, job records, application lifecycle and document concepts (Dossier)
- URL-safe deduplication, ATS structure checks, resume factuality, and idempotent workflow principles (Career Ops)
- untrusted-posting boundaries, evidence-first drafting, and human review concepts (AI Job Search)

No source files from the two AGPL projects have been copied into this repository. No employer-registry dataset from Career Ops has been copied. The TypeScript implementations in this repository are original implementations, not ports of the large upstream modules.

The MIT projects are credited as design references; no upstream MIT source files are currently vendored. If source code is copied in a future change, preserve its copyright and license notice in the relevant file and update this document.

## Licensing caution

This notice is not a legal opinion. Before redistributing a combined product, review the exact license text and all dependency/data licenses. In particular, do not copy AGPL-covered source into this codebase without making an explicit licensing decision and satisfying applicable obligations.

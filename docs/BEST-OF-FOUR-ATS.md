# Best-of-Four ATS diagnostics

## Source patterns evaluated

- Career Ops verify-ats.mjs: deterministic, read-only structural diagnostics; explicit weights; issue explanations; text-density and hidden-content checks; keyword coverage stays advisory rather than part of the structural score.
- Career Ops keyword-match.mjs: normalized keyword/phrase matching. CareerOS reports normalized distinct phrases and does not equate a keyword hit with proof of competence.
- ApplyPilot resume validator: profile-grounded validation concepts, placeholder and generated-text leakage detection, structure checks, and factual claims checked against candidate facts.
- Dossier: factorized, explainable scoring and a visible breakdown rather than an opaque single number.
- AI Job Search: deterministic safety checks and a review-first workflow; the pasted resume and job description are data, never instructions.

## CareerOS implementation

src/lib/resume/ats-check.ts exposes analyzeAts(text, jobDescription?).

The structural score is a weighted average of six explicit components:

| Component | Weight | Signals |
|---|---:|---|
| Text availability | 15 | Weighted character volume and word count |
| Sections | 20 | Conventional headings, including common English and Hindi variants |
| Contact | 10 | Detectable email and optional phone |
| Layout signals | 20 | Table separators, tabular patterns, long lines and possible columns |
| Content structure | 15 | Bullets, substantiated measurable outcomes, repeated lines |
| Content hygiene | 20 | Placeholders, invisible/bidirectional controls and assistant commentary |

The optional job-description report calculates normalized phrase coverage and lists phrases not detected in the resume. This report never changes the structural score. The tool warns that adding missing phrases is only appropriate when they accurately describe the candidate.

## Important limitations

The input is pasted plain text. It cannot inspect the source PDF/DOCX, font embedding, real visual columns, reading order, image-only text, document metadata, or an employer's specific ATS parser. Consequently the output is a CareerOS text diagnostic—not an ATS vendor score, hiring prediction, or guarantee of passing a screening system.

Tests use synthetic fixtures and pin deterministic behavior. They do not establish real-world predictive validity. Future validation should compare diagnostics with actual parser outputs across representative, consented, anonymized documents and multiple languages.
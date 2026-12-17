# CareerOS local CLI

Install project dependencies once with `npm install`, then run commands from the repository root.

```sh
npm run careeros -- ats ./resume.txt
npm run careeros -- ats ./resume.txt --job ./job-description.txt
npm run careeros -- inspect-job ./job-description.txt
npm run careeros -- match ./candidate-profile.json ./job.json
```

The ATS and job-posting checks are deterministic and local. Match input JSON must follow the MatchProfile and MatchJob shapes exported from src/lib/matching/unified.ts. The CLI prints JSON for piping into other tools.

Exit codes: 0 means the configured threshold/check passed, 1 means a review threshold was crossed, and 2 means invalid arguments or an execution error.

Privacy: the CLI reads files from the local machine and does not upload their contents. Keep real resumes, candidate data and API keys out of public Git commits.
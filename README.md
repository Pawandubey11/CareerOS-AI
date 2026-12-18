# CareerOS AI

> An India-first career workspace for job discovery, evidence-based matching, resume preparation, and candidate-controlled application workflows.

**Project status: feature-complete foundation; deployment and production validation are still pending.** The feature branch builds and passes CI, but this is not yet a verified live service. See [what works vs. what remains](#implementation-and-release-status).

## Product overview

CareerOS AI brings a candidate's verified career facts, job opportunities, resume documents, application progress, interview planning, and career workspace into one Next.js application.

The guiding principle is **review-first automation**: the system can discover opportunities and prepare application materials, but the candidate reviews facts, eligibility, answers, declarations, and attachments before any employer-facing submission.

### Main capabilities

| Area | Current implementation |
|---|---|
| Career profile | User accounts, verified candidate facts, profile and workspace data |
| Job discovery | Greenhouse, Lever, Ashby, Remote OK, and Arbeitnow adapters; batch discovery and saved source subscriptions |
| Job intelligence | Structured extraction of skills, experience, education, responsibilities, qualifications, benefits, and explicitly stated salary |
| Matching | Explainable match assessment based on verified candidate facts |
| Application tracking | User-owned applications, status history, interview planning, and application tracker |
| Application preparation | Idempotent background queue that creates evidence-based resume plans, cover-letter briefs, and review checklists |
| Resume studio | Six themes (Modern, Classic, Compact, Executive, Minimal, Creative), PDF/DOCX exports, opt-in AI tailoring |
| Browser assistance | Local Playwright inspect/fill tools for explicitly approved visible text fields; separate candidate-confirmed final submit helper |
| Gmail | OAuth connection, message metadata/snippet classification, and draft creation; no email-send feature |
| Google Calendar | Upcoming event read, user-requested event creation, and interview-event linking |
| Career workspace | Contacts, tasks, notes, and STAR interview stories |
| Account security | Password/session foundations, email verification and password reset flows, security headers and rate limits |

## Application architecture

The application is a Next.js App Router service. PostgreSQL is the system of record and Prisma is the ORM/migration layer. Scheduled GitHub Actions workflows call authenticated internal API routes; the application worker stores its work in the PostgreSQL-backed `BackgroundTask` table.

```mermaid
flowchart TB
  Candidate[Candidate / Browser] --> Next[Next.js App Router]
  Next --> Auth[Authentication + Authorization]
  Next --> API[Application API Routes]
  API --> Prisma[Prisma Client]
  Prisma --> DB[(PostgreSQL)]
  API --> AI[AI Provider Adapter]
  API --> Google[Google OAuth APIs]
  API --> Jobs[Job Source Adapters]
  Jobs --> Boards[Greenhouse / Lever / Ashby]
  Jobs --> Feeds[Remote OK / Arbeitnow]
  Scheduler[GitHub Actions Schedules] --> Discover[Internal Discovery Route]
  Scheduler --> Worker[Internal Application Worker Route]
  Discover --> Jobs
  Discover --> Prisma
  Worker --> Prisma
  Worker --> Packets[Evidence-based Preparation Packet]
  Packets --> DB
```

### Technology stack

- **Web:** Next.js 15, React 19, TypeScript, Tailwind CSS
- **Data:** PostgreSQL, Prisma ORM 6
- **Validation and tests:** Zod, Vitest, TypeScript, ESLint
- **Automation:** GitHub Actions, protected Next.js internal routes, PostgreSQL background-task queue
- **Browser helper:** Playwright CLI (local machine only)
- **Integrations:** Google OAuth, Gmail API, Google Calendar API
- **Document generation:** PDFKit and DOCX tooling

## How the main workflows operate

### 1. Job discovery and matching

```mermaid
flowchart LR
  A[Saved source subscriptions] --> B[Scheduled discovery]
  B --> C[Fetch job boards and public feeds]
  C --> D[Normalize and deduplicate]
  D --> E[Extract structured job details]
  E --> F[Persist jobs with Prisma]
  F --> G[Compare against verified candidate facts]
  G --> H[Explainable match assessment]
  H --> I[Candidate reviews jobs]
```

Discovery is scheduled every six hours by `.github/workflows/job-discovery.yml`. It supports up to ten sources in a batch. The matching result is advisory and must not be treated as a hiring prediction.

### 2. Application preparation

```mermaid
sequenceDiagram
  actor Candidate
  participant UI as CareerOS UI
  participant API as Application API
  participant DB as PostgreSQL
  participant GH as GitHub Actions
  participant Worker as Internal Worker
  Candidate->>UI: Request preparation for an owned application
  UI->>API: Authenticated queue request
  API->>DB: Create idempotent PENDING task
  GH->>Worker: Scheduled authenticated request (every 5 minutes)
  Worker->>DB: Atomically claim eligible task
  Worker->>DB: Load application and verified facts
  Worker->>Worker: Build resume plan, cover-letter brief, checklist
  Worker->>DB: Store result and mark task COMPLETED
  UI->>API: Read task status and result
  API-->>Candidate: Preparation packet for review
```

The worker has bounded retries and task idempotency. A scheduled workflow in a feature branch does **not** run on the default branch until the change is merged. Live execution also requires a deployed app and GitHub repository secrets.

### 3. Candidate-controlled browser assistance

The local Playwright scripts can inspect a page and, in a separate mode, fill only explicitly approved visible text fields on exact allowlisted HTTPS hosts. A separate final-submit helper requires a deliberate confirmation phrase and validation checks. It does not bypass CAPTCHA or anti-bot controls, and it does not silently mark an application as submitted. Review the full guide in [Browser-assisted applications](docs/BROWSER-ASSISTED-APPLICATIONS.md).

### 4. Google integrations

Google OAuth uses Authorization Code + PKCE and encrypted token storage. Gmail access is limited to reading message metadata/snippets and creating drafts; CareerOS does not send mail. Calendar support reads upcoming events and creates events requested by the user. Full two-way synchronization and conflict resolution are not implemented. See [Google integration setup](docs/GOOGLE-INTEGRATION-SETUP.md).

## Implementation and release status

The latest recorded feature-branch CI run is **50196671147** and passed the following checks:

- Prisma schema validation and Prisma Client generation
- Prisma migration deployment against a disposable PostgreSQL database
- TypeScript typecheck
- Vitest test suite
- ESLint
- Next.js production build

This verifies the tested commit in CI; it does **not** prove that production credentials, a hosted database, OAuth callbacks, scheduled workflows, or a deployed application are working.

| Capability | Code status | Live/production status |
|---|---|---|
| Core Next.js app and Prisma schema | Implemented; CI build passed | Not yet verified on Vercel |
| Job discovery and structured enrichment | Implemented | Scheduled execution not verified |
| Application preparation queue and worker | Implemented | Live queue-to-worker run not verified |
| Resume themes and exports | Implemented | Production file/storage configuration not verified |
| Google OAuth, Gmail drafts, Calendar read/create | Implemented | Requires Google project setup and end-to-end validation |
| Local browser assistance | Implemented | Runs locally; not a hosted browser |
| PostgreSQL migrations | CI migration run passed | Production database migrations not applied/verified |
| Security and production readiness | Partial | Independent security and tenant-isolation review still required |

### Known gaps before production use

- MFA is not implemented.
- Full tenant-isolation and authorization audit, broader security testing, and independent review remain necessary.
- Production monitoring, alerting, and operational runbooks are not complete.
- Production document storage, malware-scanning service, and off-site encrypted automated backups require infrastructure configuration and validation.
- Full end-to-end tests across signup, profile, discovery, queue, document exports, and Google integrations are still needed.
- Gmail sending, full two-way Calendar sync, and hosted browser sessions are not implemented.
- Queue and discovery schedules require merged workflows, configured secrets, and a reachable deployed application.
- No live deployment or production database connection has been verified yet.

**Do not use real candidate data in production until the remaining security, authorization, storage, backup, and operational checks have been completed.** Use synthetic test accounts and test job records during deployment validation.

## Local development

### Requirements

- Node.js 22 or later
- npm
- Docker Desktop, or PostgreSQL 15+
- Git

### Setup

1. Clone the repository and switch to the branch you want to test.
2. Copy `.env.example` to `.env` and fill in local values.
3. Start PostgreSQL: `docker compose up -d postgres`.
4. Install dependencies: `npm install`.
5. Generate Prisma Client: `npm run db:generate`.
6. Apply migrations: `npm run db:deploy`.
7. Start the development server: `npm run dev`.
8. Open `http://localhost:3000`.

Useful commands:

| Command | Purpose |
|---|---|
| `npm run dev` | Start local development server |
| `npm run build` | Generate Prisma Client and build Next.js |
| `npm run start` | Start the production build locally |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript checks |
| `npm test` | Run Vitest |
| `npm run db:generate` | Generate Prisma Client |
| `npm run db:deploy` | Apply committed migrations |
| `npm run db:studio` | Open Prisma Studio |

## Deploying to Vercel

The recommended hosting layout is **Vercel for the Next.js web app + managed PostgreSQL (for example Neon) for the database**. Prisma connects to PostgreSQL through `DATABASE_URL`; Vercel itself is not the database.

### Deployment sequence

1. Review and merge the intended feature branch into the default branch only after PR review and CI are green. The repository currently has two open feature PRs; review overlap before merging both.
2. Create a managed PostgreSQL database and a least-privilege application database role. Keep the connection string private.
3. Import the GitHub repository into Vercel and select the correct production branch.
4. Set the required environment variables in Vercel for the Production environment (and separate Preview/Development values where appropriate).
5. Run the committed Prisma migrations against the production database using a controlled release step and the provider's direct (non-pooled) connection: `DATABASE_URL="$DIRECT_DATABASE_URL" npx prisma migrate deploy`. Take a backup first and confirm the target database. The Vercel app keeps its pooled connection in `DATABASE_URL`; the migration job temporarily overrides it with the direct URL.
6. Deploy the Next.js app. Confirm `/api/health`, authentication, database-backed reads/writes, and logs.
7. Configure Google OAuth redirect URLs to the final production domain, enable Gmail and Calendar APIs, and complete consent-screen setup.
8. Configure GitHub Actions repository secrets for the scheduled discovery and application worker. Enable schedules only after the app is deployed and secrets are in place.
9. Run a synthetic end-to-end test: save a test job source, discover a test posting, create a test application, queue preparation, trigger/observe the worker, and verify the task reaches `COMPLETED` with a preparation packet.
10. Capture real screenshots and short workflow recordings from the verified deployment, then add them under `docs/media/` and link them below. Do not add mock screenshots that imply the live system was tested.

### Environment variables

Use `.env.example` as the source of truth. At minimum, deployment planning must account for:

- `DATABASE_URL` — PostgreSQL runtime connection string. Prefer the provider's pooled URL for Vercel serverless traffic when available.
- `DIRECT_DATABASE_URL` — store the provider's direct (non-pooled) connection string in the deployment/release environment for migrations. The Prisma schema currently reads `DATABASE_URL`, so the migration command overrides it for that process: `DATABASE_URL="$DIRECT_DATABASE_URL" npx prisma migrate deploy`.
- `AUTOMATION_WORKER_SECRET` — shared secret for protected internal automation calls.
- `APP_ORIGIN` or `NEXT_PUBLIC_APP_URL` — canonical deployed app origin.
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` — Google OAuth configuration.
- `OAUTH_TOKEN_ENCRYPTION_KEY` — 32-byte key encoded as 64 hexadecimal characters.
- `BROWSER_ASSIST_ALLOWED_HOSTS` — exact allowlisted HTTPS hostnames for local browser assist, if that feature is used.

Configure any additional variables documented in `.env.example` for email, AI provider, private object storage, and malware scanning. Never commit `.env`, production URLs containing credentials, OAuth secrets, database passwords, or encryption keys.

### Prisma and PostgreSQL

The Prisma datasource uses PostgreSQL and reads `DATABASE_URL`. After setting it in the deployment environment:

- Generate the client during build (the package build script already runs `prisma generate`).
- Apply migrations with `DATABASE_URL="$DIRECT_DATABASE_URL" npx prisma migrate deploy` as a deliberate release operation, not from an unreviewed preview build.
- Use a pooled connection URL for serverless runtime traffic when recommended by the database provider, and a direct connection URL for migration operations if the provider supplies separate URLs.
- Keep production and preview databases separate.
- Back up the database before production migrations and verify restore procedures before onboarding users.

## Documentation

- [Google integration setup](docs/GOOGLE-INTEGRATION-SETUP.md)
- [Browser-assisted applications](docs/BROWSER-ASSISTED-APPLICATIONS.md)
- [Application automation roadmap](docs/APPLICATION-AUTOMATION-ROADMAP.md)
- [API reference](docs/API-REFERENCE.md)
- [Authentication implementation](docs/AUTH-IMPLEMENTATION.md)
- [Backup and restore](docs/BACKUP-AND-RESTORE.md)
- [Architecture integration map](docs/architecture-integration.md)
- [CLI usage](docs/CLI.md)
- [Third-party notices](THIRD_PARTY_NOTICES.md)

## Screenshots and workflow recordings

Screenshots and recordings will be added after the Vercel deployment is live and the corresponding flows have been tested. This repository intentionally does not present illustrative mockups as proof of working production features.

Planned evidence:

| Evidence | File path (to be added after live verification) |
|---|---|
| Main dashboard | `docs/media/dashboard.png` |
| Job discovery and match explanation | `docs/media/job-discovery.png` |
| Application preparation packet | `docs/media/application-preparation.png` |
| Resume studio and export | `docs/media/resume-studio.png` |
| Gmail and Calendar integration settings | `docs/media/google-integrations.png` |
| End-to-end workflow recording | `docs/media/careeros-workflow.mp4` |

When adding media, use synthetic account/job data, hide personal information and tokens, and include captions describing exactly what was tested.

## Project synthesis and attribution

See the [integration map](docs/architecture-integration.md) and [third-party notices](THIRD_PARTY_NOTICES.md). CareerOS AI synthesizes reviewed architectural patterns and interfaces; it does not vendor complete upstream source files. No separately licensed employer-registry dataset was imported.

## Licensing

No project license is declared yet. Review the relevant upstream licenses and obtain appropriate guidance before redistribution or commercial use.

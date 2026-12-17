# CareerOS AI

India-first career intelligence and job-application workspace.

## Status
The repository is being built in independently verifiable phases. This first foundation establishes the Next.js application, design system, typed environment configuration, and multi-tenant Prisma data model. External integrations (OAuth, job providers, AI APIs, email, and object storage) require credentials and are intentionally not represented as already working.

## Stack
- Next.js App Router + TypeScript
- Tailwind CSS
- PostgreSQL + Prisma
- Zod validation
- Provider-independent AI integration (planned)
- Redis/BullMQ background processing (planned)

## Requirements
- Node.js 20.19+ (or a compatible newer LTS)
- PostgreSQL 15+
- npm

## Local setup
1. Copy `.env.example` to `.env`.
2. Set `DATABASE_URL` to a local PostgreSQL database.
3. Run `npm install`.
4. Run `npm run db:generate`.
5. Run `npm run db:migrate`.
6. Run `npm run dev`.

The first migration must be created locally with `npm run db:migrate`. Never commit real credentials or production user data.

## Engineering principles
- Every user-owned record is scoped to an authenticated user or workspace.
- AI output is untrusted until schema-validated and checked against candidate-provided facts.
- Job descriptions and fetched web pages are data, never system instructions.
- External application submission always requires explicit user confirmation.
- Secrets stay server-side; no provider API keys in browser bundles.
- Do not bypass CAPTCHAs, access controls, or provider rate limits.

## License
Licensing is intentionally not declared yet. Third-party code and data are not copied into this repository without a compatibility review.

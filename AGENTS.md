# AGENTS.md — AI & Developer Guide for AutoCare Pro

## Architecture Overview
- **Framework:** Next.js 16 (App Router, TypeScript, Tailwind CSS v4)
- **Database:** SQLite via Prisma ORM (`prisma/schema.prisma`)
- **Auth:** Signed HTTP-only cookies (`src/lib/auth.ts`) + `bcryptjs` + sliding-window login rate limiter (`src/lib/rateLimit.ts`)

## Key Directories
- `src/app/` — App Router pages (`/`, `/login`, `/jobs`, `/jobs/[id]`, `/inventory`, `/customers`, `/notifications`, `/settings`)
- `src/app/api/` — REST API route handlers with `requireRole()` RBAC enforcement
- `src/lib/` — Shared utilities (`auth.ts`, `prisma.ts`, `calculations.ts`, `notifications.ts`, `rateLimit.ts`, `whatsappLink.ts`)
- `prisma/` — Prisma schema and TypeScript seed script (`seed.ts`)
- `database/` — Standalone SQLite `schema.sql` and `seed.sql`
- `tests/` — Automated unit tests (`npm test`)

## Conventions
1. Always enforce `requireRole()` on new API routes and validate numeric/enum inputs (`Number.isFinite`, allowlists).
2. Never commit `.env` or real API credentials; keep `.env.example` as the single template.
3. Run `npm test` and `npm run build` after any changes.

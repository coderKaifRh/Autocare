# AGENTS.md — AI & Developer Guide for AutoCare Pro

## Architecture Overview
- **Framework:** Next.js 16 (App Router, TypeScript, Tailwind CSS v4)
- **Database:** PostgreSQL via Prisma ORM (`prisma/schema.prisma`, migrations in `prisma/migrations/`)
- **Auth:** HMAC-SHA256 signed `HttpOnly` cookies (`src/lib/auth.ts`) + `bcryptjs` + sliding-window login rate limiter (`src/lib/rateLimit.ts`)

## Key Directories
- `src/app/` — App Router pages (`/`, `/login`, `/jobs`, `/jobs/[id]`, `/inventory`, `/customers`, `/notifications`, `/settings`)
- `src/app/api/` — REST API route handlers with `requireRole()` RBAC and mechanic ownership isolation
- `src/lib/` — Shared utilities (`auth.ts`, `prisma.ts`, `jobService.ts`, `calculations.ts`, `notifications.ts`, `rateLimit.ts`, `whatsappLink.ts`)
- `prisma/` — PostgreSQL Prisma schema, migrations, and gated seed script (`seed.ts`)
- `database/` — Optional PostgreSQL `schema.sql` and `seed.sql` snapshots generated from Prisma
- `tests/` — Automated unit tests (`npm test`)

## Conventions
1. Always enforce `requireRole()` on every API route and validate numeric/enum inputs (`Number.isFinite`, allowlists).
2. Keep line-item and stock-deduction logic inside `src/lib/jobService.ts` (`prisma.$transaction`).
3. Never commit `.env` or real API credentials; keep `.env.example` as the single template.
4. Run `npm test` and `npm run build` after any changes.

# AutoCare Pro — Auto Repair & Service Center Management

AutoCare Pro is a responsive full-stack web application for automotive repair shops and service centers. It streamlines **digital job cards**, **parts inventory**, **repair estimates & printable invoices**, **customer/vehicle service history**, **service bay tracking**, and **automated SMS/WhatsApp "Your car is ready" alerts**.

---

## Live Preview

- **Live Demo URL:** https://autocare-eight-olive.vercel.app
- **Demo Accounts:** Demo users are seeded only when `NOTIFICATION_MODE=demo` or `SEED_DEMO=true` (see [HowToSetup.md](./HowToSetup.md) for local/demo access; rotate or set `SEED_ADMIN_PASSWORD` before production).

---

## Tech Stack

- **Framework:** Next.js `16.5.1` (App Router, TypeScript, Tailwind CSS v4)
- **Database:** PostgreSQL via Prisma ORM (`6.19.3`) with indexed foreign keys, explicit `onDelete` rules, and migrations (Vercel Postgres / Neon / Docker Postgres ready)
- **Auth & Security:** HMAC-SHA256 signed `HttpOnly` (`SameSite=Lax`, `Secure` in prod) session cookies, `bcryptjs` password hashing, sliding-window login rate limiting, and per-role RBAC + mechanic ownership isolation
- **Messaging:** Automated Twilio SMS / Meta WhatsApp Cloud API + 1-click WhatsApp Web (`wa.me`) links

---

## Prerequisites & Quick Setup

See [HowToSetup.md](./HowToSetup.md) for full **VPS (Node 20+/22 + PM2)**, **Vercel**, and **Docker** instructions.

```bash
# 1. Install locked dependencies (requires Node.js 20+ / 22 LTS; postinstall runs prisma generate)
npm ci

# 2. Configure environment
cp .env.example .env
# Edit .env: set PostgreSQL DATABASE_URL, APP_SECRET (32+ chars), and APP_BASE_URL

# 3. Apply PostgreSQL migrations and seed initial data
npx prisma migrate deploy
npm run db:seed

# 4. Build and start (or npm run dev for local development)
npm run build
npm start
```

---

## Security & Dependency Audit

- All dependencies in `package.json` are pinned to exact versions matching `package-lock.json` (`@types/node` `22.x` matches `node:22-alpine`).
- `npm audit` result: **0 critical vulnerabilities** (`4 high` severity advisories in Prisma CLI `6.19.3` transitive packages `deepmerge-ts` and `effect` — accepted risk for 6.x CLI tooling, as upgrading requires breaking Prisma v7; `0` vulnerabilities in Next.js, React, `bcryptjs`, or `lucide-react` runtime).

---

## Documentation

- [HowToSetup.md](./HowToSetup.md) — VPS, Vercel & Docker deployment, env reference, first login, branding
- [AGENTS.md](./AGENTS.md) — Architecture & developer conventions
- [docs/ERD.md](./docs/ERD.md) — Entity Relationship Diagram
- [CHANGELOG.md](./CHANGELOG.md) — Version history (`1.0.0`)
- [LICENSE-NOTE.md](./LICENSE-NOTE.md) — Commercial license terms

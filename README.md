# AutoCare Pro — Auto Repair & Service Center Management

AutoCare Pro is a responsive full-stack web application for automotive repair shops and service centers. It streamlines **digital job cards**, **parts inventory**, **repair estimates & printable invoices**, **customer/vehicle service history**, **service bay tracking**, and **automated SMS/WhatsApp "Your car is ready" alerts**.

---

## Live Preview

- **Live Demo URL:** https://flying-routines-insights-proudly.trycloudflare.com
- **Demo Accounts:**
  - **Admin:** `aaa` / `aaa` (full access including Workshop Settings)
  - **Service Advisor:** `ddd` / `ddd` (job cards, billing, inventory, customers, notifications)
  - **Mechanic:** `mmm` / `mmm` (assigned job cards, status updates, diagnosis notes, parts/labor logging)

---

## Tech Stack

- **Framework:** Next.js `16.5.1` (App Router, TypeScript, Tailwind CSS v4)
- **Database:** PostgreSQL via Prisma ORM (`6.19.3`) with indexed schema and migrations (Vercel Postgres / Neon / Docker Postgres ready)
- **Auth & Security:** HMAC-SHA256 signed `HttpOnly` session cookies, `bcryptjs` password hashing, sliding-window login rate limiting, and per-role RBAC + mechanic ownership isolation
- **Messaging:** Automated Twilio SMS / Meta WhatsApp Cloud API + 1-click WhatsApp Web (`wa.me`) links

---

## Prerequisites & Quick Setup

See [HowToSetup.md](./HowToSetup.md) for full **VPS (Node 20+/22 + PM2)** and **Docker** instructions.

```bash
# 1. Install locked dependencies (requires Node.js 20+ / 22 LTS)
npm ci

# 2. Configure environment
cp .env.example .env
# Edit .env and set APP_SECRET (32+ random characters) and APP_BASE_URL

# 3. Apply database migrations and seed initial data
npx prisma generate
npx prisma migrate deploy
npm run db:seed

# 4. Run development server (or npm run build && npm run start for production)
npm run dev
```

---

## Security & Dependency Audit

- All dependencies in `package.json` are pinned to exact versions matching `package-lock.json`.
- `npm audit` result: **0 critical vulnerabilities** (`4 high` severity findings in Prisma CLI build-time transitive packages `deepmerge-ts` and `effect`; `0` vulnerabilities in Next.js, React, `bcryptjs`, or `lucide-react` runtime).

---

## Documentation

- [HowToSetup.md](./HowToSetup.md) — VPS & Docker deployment, env reference, first login, branding
- [AGENTS.md](./AGENTS.md) — Architecture & developer conventions
- [docs/ERD.md](./docs/ERD.md) — Entity Relationship Diagram
- [CHANGELOG.md](./CHANGELOG.md) — Version history (`1.0.0`)
- [LICENSE-NOTE.md](./LICENSE-NOTE.md) — Commercial license terms

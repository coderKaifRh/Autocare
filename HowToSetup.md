# AutoCare Pro — Setup Guide

## 1. Environment Variables (`.env.example`)
Copy `.env.example` to `.env` (`cp .env.example .env`) **before** building or starting:

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string (`postgresql://user:pass@host:5432/autocare?sslmode=require`). |
| `APP_BASE_URL` | Yes | Public app URL (e.g. `http://localhost:3000` or your domain). |
| `APP_SECRET` | Yes | **32+ char** random HMAC signing secret (required in production; app throws on auth calls if missing/short). |
| `NOTIFICATION_MODE` | No | `demo` (log locally) or `live` (Twilio / Meta WhatsApp Cloud API). |
| `TWILIO_ACCOUNT_SID` | Live | Twilio Account SID for live SMS/WhatsApp. |
| `TWILIO_AUTH_TOKEN` | Live | Twilio Auth Token. |
| `TWILIO_SMS_FROM` | Live | Twilio SMS sender number (E.164). |
| `TWILIO_WHATSAPP_FROM` | Live | Twilio WhatsApp sender number. |
| `WHATSAPP_CLOUD_TOKEN` | Live | Meta WhatsApp Cloud API Bearer token. |
| `WHATSAPP_PHONE_NUMBER_ID` | Live | Meta WhatsApp Business Phone Number ID. |

## 2. Database Creation (PostgreSQL From Empty)
Create an empty PostgreSQL database (e.g., `createdb autocare` or Neon/Vercel Postgres), then run:
- **Prisma Migrations (Recommended):** `npx prisma migrate deploy && npm run db:seed`
- **Optional Standalone SQL:** `psql "$DATABASE_URL" -f database/schema.sql && psql "$DATABASE_URL" -f database/seed.sql`

## 3. Target 1 — VPS (Node 20+ / 22 LTS + PM2)
Prerequisites: **Node.js 20+** (22 LTS recommended), **PostgreSQL 15+**, `npm`, and `pm2` (`npm install -g pm2`). Run in this exact order (`npm ci` runs `postinstall: prisma generate`; `APP_SECRET` must be set to 32+ chars before `npm run build && npm start`):
```bash
npm ci
cp .env.example .env   # set PostgreSQL DATABASE_URL, APP_SECRET (32+ chars), APP_BASE_URL
npx prisma migrate deploy
npm run db:seed
npm run build
pm2 start npm --name "autocare-pro" -- start
```

## 4. Target 2 — Vercel Deployment (Serverless + Neon / Vercel Postgres)
1. Import `coderKaifRh/Autocare` at `vercel.com/new` and connect a **Neon / Vercel Postgres** database (`DATABASE_URL`).
2. Set Environment Variables: `DATABASE_URL`, `APP_SECRET` (32+ chars), `APP_BASE_URL`, `NOTIFICATION_MODE` (`demo` or `live`).
3. Set **Build Command** to `npx prisma migrate deploy && npm run db:seed && npm run build` (first deploy) or `npx prisma migrate deploy && npm run build` (subsequent deploys).

## 5. Target 3 — Docker & Docker Compose
Create `.env` with `APP_SECRET` (32+ chars) and `APP_BASE_URL` before starting; `docker-compose.yml` starts PostgreSQL 16 + the app container.
```bash
cp .env.example .env
docker compose up -d --build
# Run seed once manually (not executed on every container boot):
docker compose exec autocare-app npm run db:seed
```
`Dockerfile` runs `npx prisma migrate deploy && npm run start` on startup.

## 6. First Admin Login & Branding
- Open `/login`. When `NOTIFICATION_MODE=demo` (or `SEED_DEMO=true`), `db:seed` creates demo accounts (`aaa`/`aaa`, `ddd`/`ddd`, `mmm`/`mmm`); in production, set `SEED_ADMIN_PASSWORD` or rotate passwords immediately.
- Sign in as **ADMIN** -> **Workshop Settings** (`/settings`) to update Shop Name, Phone, Address, Currency Symbol, Tax Rate, Labor Rate, and Auto-Notify toggle. To replace the default workshop logo icon, update `src/components/AppShell.tsx` and `src/app/login/page.tsx`.

## 7. CVE Audit
- `npm audit` on `package-lock.json`: **0 critical** (`4 high` in Prisma CLI `6.19.3` transitive build/CLI packages `deepmerge-ts`/`effect` — accepted risk for 6.x; `0` in runtime dependencies).

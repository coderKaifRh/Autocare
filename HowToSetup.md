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

## 2. Database Creation (From Empty)
- **Prisma Migrations (Recommended):** `npx prisma generate && npx prisma migrate deploy && npm run db:seed`
- **Standalone SQLite DDL:** `sqlite3 prisma/dev.db < database/schema.sql && sqlite3 prisma/dev.db < database/seed.sql`

## 3. Target 1 — VPS (Node 20+ / 22 LTS + PM2)
Prerequisites: **Node.js 20+** (22 LTS recommended), `npm`, and `pm2` (`npm install -g pm2`). Run in this exact order (`APP_SECRET` must be set to 32+ chars before `npm run build && npm start`):
```bash
npm ci
cp .env.example .env   # set APP_SECRET (32+ chars) and APP_BASE_URL
npx prisma generate
npx prisma migrate deploy
npm run db:seed
npm run build
pm2 start npm --name "autocare-pro" -- start
```

## 4. Target 2 — Vercel Deployment (Serverless + Neon / Vercel Postgres)
1. Go to `vercel.com/new` and import your GitHub repository (`coderKaifRh/Autocare`).
2. Add a PostgreSQL database (via **Vercel Storage → Neon/Postgres** or **Supabase**) so `DATABASE_URL` is set.
3. Add Environment Variables in Vercel Project Settings:
   - `DATABASE_URL` (from your Postgres provider)
   - `APP_SECRET` (32+ random characters)
   - `APP_BASE_URL` (your `https://...vercel.app` URL)
   - `NOTIFICATION_MODE` (`demo` or `live`)
4. Set **Build Command** to:
   ```bash
   npx prisma migrate deploy && npm run db:seed && npm run build
   ```
5. Click **Deploy** — Vercel runs migrations, seeds the initial accounts (`aaa`/`aaa`, `ddd`/`ddd`, `mmm`/`mmm`), and launches the app.

## 5. Target 3 — Docker & Docker Compose
**Important:** Create `.env` with `APP_SECRET` (32+ chars) before starting; `docker-compose.yml` starts PostgreSQL 16 + the Next.js container.
```bash
cp .env.example .env   # set APP_SECRET (32+ chars) and APP_BASE_URL
docker compose up -d --build
```
`Dockerfile` runs `npx prisma migrate deploy && npm run db:seed && npm run start` automatically.

## 5. First Admin Login & Branding
- Open `/login`. Seeded demo accounts: **Admin** `aaa` / `aaa`, **Advisor** `ddd` / `ddd`, **Mechanic** `mmm` / `mmm` (rotate before production).
- Sign in as **ADMIN** -> **Workshop Settings** (`/settings`) to update Shop Name, Phone, Address, Currency Symbol, Tax Rate, Labor Rate, and Auto-Notify toggle. To replace the default workshop logo icon, update the brand header in `src/components/AppShell.tsx` and `src/app/login/page.tsx`.

## 6. CVE Audit
- `npm audit` on `package-lock.json`: **0 critical** (`4 high` in Prisma CLI build-time transitive deps `deepmerge-ts`/`effect`; `0` in runtime dependencies).

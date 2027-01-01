# ImpactID — Local Setup, PostgreSQL Verification & Cloud Deployment Guide

> **Course:** CSC4161 · Advanced Programming in Web Technology (Fall 2026–2027, Section E, Group 06)  
> **Architecture:** NestJS 11 Backend (`d:\impactid-volunteer-platform\backend`) + Next.js 16 Frontend (`d:\impactid-volunteer-platform\frontend`) + PostgreSQL 18

---

## 1. How to Check PostgreSQL (`impactid_dev`) on Your Windows PC (Step-by-Step)

Follow these 4 commands in PowerShell to check whether PostgreSQL and the `impactid_dev` database are running and ready:

### Step 1 — Check if the PostgreSQL Windows Service is Running
```powershell
Get-Service *postgres*
```
- You should see `postgresql-x64-18` with Status **`Running`**.
- If it says `Stopped`, start it (in an Administrator PowerShell or Windows `Services` app):
  ```powershell
  Start-Service postgresql-x64-18
  ```

### Step 2 — Check that Port 5432 is Listening
```powershell
Test-NetConnection -ComputerName localhost -Port 5432 -InformationLevel Quiet
```
- Output must be **`True`**.

### Step 3 — Check Databases & Tables in `impactid_dev`
```powershell
$env:PGPASSWORD="12345"
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -h localhost -p 5432 -d impactid_dev -c "\dt"
```
- You should see all **15 tables** (14 domain tables + `migrations`).
- If `impactid_dev` does not exist yet:
  ```powershell
  & "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -h localhost -p 5432 -c "CREATE DATABASE impactid_dev;"
  cd d:\impactid-volunteer-platform\backend
  pnpm run migration:run
  ```

### Step 4 — Seed Fresh Demo Data (Repeatable Anytime Before Defense)
```powershell
cd d:\impactid-volunteer-platform\backend
pnpm run seeder:refresh:dev
```
This resets and loads realistic demo accounts, approved & pending organizations, opportunities, community requests, pending verifications, verified Impact Passport records, open fraud flags, and audit logs.

---

## 2. How to Run Both Backend & Frontend Locally

Open **two terminals** (exactly like Sir's `Frontend_Backend_Connection_Guide.docx`):

### Terminal 1 — NestJS Backend (`http://localhost:5000`)
```powershell
cd d:\impactid-volunteer-platform\backend
pnpm install
pnpm run start:dev
```
- Health Check: `http://localhost:5000/health`
- Swagger API Docs: `http://localhost:5000/api/docs`
- All API Routes Prefix: `/api/...` (e.g., `GET /api/opportunities`, `POST /api/auth/login`)

### Terminal 2 — Next.js Frontend (`http://localhost:3000`)
```powershell
cd d:\impactid-volunteer-platform\frontend
pnpm install
pnpm run dev
```
- Open `http://localhost:3000` in your browser!
- Frontend connects via `frontend/.env.local` (`API_BASE_URL=http://localhost:5000` and `NEXT_PUBLIC_API_BASE_URL=http://localhost:5000`), using secure `httpOnly` cookie BFF route handlers (`/api/auth/*`, `/api/proxy/*`) + `next.config.ts` `/api/:path*` rewrite fallback — zero CORS issues.

---

## 3. Demo Accounts (Ready for Live Defense)

| Role | Email | Password | What to Demonstrate |
| --- | --- | --- | --- |
| **Volunteer** | `intisar@impactid.org` | `Volunteer@1234` | Dashboard charts, Browse & Apply to Opportunities, Submit Completion on accepted drive, Community Request verification, Impact Passport visibility toggles, Public Passport link |
| **Organization** | `org@greenearth.org` | `Org@1234` | Register/manage orgs, Post Opportunity, Accept/Reject volunteer applications, Approve/Reject completions in Verification Queue (4-table ACID tx) |
| **Administrator** | `admin@impactid.org` | `Admin@1234` | Approve/Reject pending organizations, Suspend/Reactivate users, Triage Fraud Flags, Atomic Credit Revocation, Read-only Audit Logs, Causes & Skills CRUD |
| **Public Viewer** | *(No login needed)* | — | Landing page lookup, `/opportunities`, `/community-requests`, `/public/passport/cb5a43c5-5ed4-4888-b185-8957ebe7467d` |

---

## 4. Live Cloud Deployment (Neon PostgreSQL + Render Backend + Vercel Frontend)

Everything in this repository is pre-configured for zero-code-change cloud deployment:

### Step A — Database on Neon (`https://neon.tech`)
1. Create a free Neon project (`impactid_prod`) and copy the **Connection String** (and host, user, password, database).
2. Run migrations & seed against Neon once from your terminal (or let Render's `startCommand` run `pnpm run migration:run` automatically).

### Step B — NestJS Backend on Render (`https://render.com`)
1. Connect your GitHub repo (`Noobie33/impactid-volunteer-platform`) — Render detects [render.yaml](file:///d:/impactid-volunteer-platform/render.yaml) automatically (or create a Web Service with Root Directory `backend`).
2. Set Environment Variables in Render:
   - `NODE_ENV=production`
   - `PORT=5000`
   - `DB_SSL=true`
   - `DATABASE_URL=<your-neon-postgres-connection-string>`
   - `DB_HOST=<neon-host>`, `DB_PORT=5432`, `DB_USER=<neon-user>`, `DB_PASSWORD=<neon-pass>`, `DB_DATABASE=<neon-db>`
   - `JWT_BEARER_SECRET=<random-48-char-secret>`
   - `JWT_REFRESH_SECRET=<random-48-char-secret>`
   - `CORS_ORIGINS=https://<your-vercel-app>.vercel.app,http://localhost:3000`
3. Deploy and verify `https://<your-render-service>.onrender.com/health` returns `{"status":"ok"}` and `/api/docs` opens Swagger.

### Step C — Next.js Frontend on Vercel (`https://vercel.com`)
1. Import the same GitHub repo in Vercel and set **Root Directory** to **`frontend`**.
2. Add Environment Variables in Vercel:
   - `API_BASE_URL=https://<your-render-service>.onrender.com`
   - `NEXT_PUBLIC_API_BASE_URL=https://<your-render-service>.onrender.com`
   - `NEXT_PUBLIC_APP_URL=https://<your-vercel-app>.vercel.app`
   - `AUTH_COOKIE_SECURE=true`
3. Click **Deploy**! Once deployed, paste the final Vercel URL into Render's `CORS_ORIGINS` and redeploy Render if needed.

# ImpactID: Volunteer Contribution Tracking & Impact Passport Platform

> **Course:** CSC4161 · Advanced Programming in Web Technology  
> **Institution:** American International University-Bangladesh (AIUB)  
> **Semester:** Fall 2026–2027 · Section E · Group 06  
> **Instructor:** Sultanul Arifeen Hamim, Lecturer, Department of Computer Science  

---

## Live Deployment

| Service | Platform | Live URL |
| :--- | :--- | :--- |
| **Web Application (Frontend)** | Vercel (Next.js 16) | https://impactid-volunteer-platform.vercel.app |
| **Sample Public Passport (No Login)** | Vercel | https://impactid-volunteer-platform.vercel.app/public/passport/cb5a43c5-5ed4-4888-b185-8957ebe7467d |
| **REST API & Health Check** | Render (NestJS 11) + Neon PostgreSQL | https://impactid-backend.onrender.com/health |
| **Interactive API Docs (Swagger)** | Render | https://impactid-backend.onrender.com/api/docs |

> **Note:** The backend runs on Render's free tier and may take ~30–50 seconds to wake up on the first request after 15 minutes of inactivity.

---

## Project Overview

**ImpactID** is a full-stack, verification-based volunteer contribution tracking and Impact Passport platform built with **NestJS 11**, **Next.js 16 (App Router)**, **TypeScript**, **TypeORM**, and **PostgreSQL 18**.

Volunteering claims are often scattered across informal certificates, chat threads, and unverified CV entries. ImpactID eliminates self-inflated and fraudulent claims by enforcing an **atomic multi-table verification workflow**:
- Every verified hour is confirmed by an **administrator-approved Organization** or the original **Community Requester**.
- Approved completions atomically create private **Impact Passport** records using **pessimistic row locking**.
- Suspicious submissions (overlapping time windows or rapid completions) automatically generate **Fraud Flags**, while all administrative and verification decisions are recorded in an immutable, **append-only Audit Log**.
- Volunteers control per-record visibility (`PUBLIC` / `PRIVATE`) and share verified achievements through an unguessable, rotatable **Public Impact Passport link** with zero login required for external reviewers.

---

## Team Members & Full-Stack Ownership

| Student ID | Student Name | Feature Branch | Backend & Frontend Modules |
| :--- | :--- | :--- | :--- |
| **23-52918-2** | **Umme Fahmida Sultana** | `feature/umme-auth-org-v2` | **Identity & Orgs:** Auth (`/api/auth/*`), Users/Profile, Organizations, Auth unit tests; Frontend: Landing (`/`), Login (`/login`), Register (`/register`), Profile & Privacy (`/profile`), Organizations (`/organizations`). |
| **23-52359-2** | **Intisar Jaman Chowdhoury** | `feature/intisar-participation-v2` | **Activities & Lifecycle:** Opportunities (live capacity), Community Requests, Applications, Participations, Application unit tests; Frontend: Opportunities (`/opportunities`, `/opportunities/[id]`), Community Requests (`/community-requests`), My Activities (`/my-activities`). |
| **23-52849-2** | **Shazzad Hossain Setu** | `feature/setu-verification` | **Trust, Governance & Core:** DB Schema & Migrations, Verification Queue (`GET /api/verifications`, 4-table ACID approve/reject), Admin Actions & Atomic Revocation, Fraud Flags, Audit Logs, Role-Aware Dashboard (`/api/dashboard/summary`), Demo Seeder, Shared Frontend Foundation; Frontend: Dashboard (`/dashboard`), Verification Queue (`/verifications`), Admin Console (`/admin/*`). |
| **23-52867-2** | **Emran Ahmed Tanzim** | `feature/emran-passport-v2` | **Impact Passport & Catalogs:** Personal Impact Passport, Public Sharing privacy engine & unit tests, Causes & Skills catalogs; Frontend: Personal Impact Passport (`/impact-passport`), Print-Ready Public Verification Passport (`/public/passport/[shareToken]`), Admin Catalogs (`/admin/catalogs`). |

---

## Repository Structure & Architecture

```text
impactid-volunteer-platform/
├── backend/                    # NestJS 11 REST API (16 modules, 14 PostgreSQL tables, global /api prefix)
│   ├── src/
│   │   ├── modules/            # auth, user, organization, opportunity, community-request, application,
│   │   │                       # participation, verification, fraud-flag, audit-log, admin,
│   │   │                       # impact-passport, public-sharing, cause, skill, dashboard
│   │   ├── database/migrations/# Versioned TypeORM migration (synchronize: false)
│   │   └── seeder.ts           # Repeatable demo dataset seeder
│   ├── package.json            # Backend dependencies & scripts (build, test, migrations, seeder)
│   └── .env.example            # Backend environment template
├── frontend/                   # Next.js 16 (App Router) + React 19 + Tailwind CSS v4
│   ├── next.config.ts          # /api/:path* rewrite fallback + standalone build output
│   └── src/
│       ├── app/api/            # httpOnly cookie BFF auth (/api/auth/*) & authenticated proxy (/api/proxy/*)
│       ├── proxy.ts            # Next.js 16 route protection middleware
│       ├── Resources/          # 3-layer API + Services architecture (Page -> Service -> API -> Axios)
│       ├── config/             # Shared Axios config (axios-config.ts)
│       ├── app/                # 19 App Router pages across Public, Protected Workspace & Admin Console
│       └── components/         # Civic-Trust UI primitives, AppShell, Recharts charts, Dark Mode
├── docs/                       # Proposal, Feature List Excel (To fix = 0), Deployment & Defense Guides
└── render.yaml                 # Render backend deployment blueprint (rootDir: backend)
```

### Technology Stack
- **Backend:** NestJS 11, TypeScript 5.9, TypeORM 0.3, PostgreSQL 18, Passport JWT, `bcrypt`, `helmet`, `class-validator`, Swagger UI (`/api/docs`)
- **Frontend:** Next.js 16 (App Router, Turbopack), React 19, Tailwind CSS v4, `@tanstack/react-query`, `axios`, `zod` v4, `recharts`, `lucide-react`, `react-hot-toast`, `next-themes`
- **Auth & API Connection:** Secure `httpOnly` cookie BFF (`/api/auth/*` + `/api/proxy/[...path]`) combined with Next.js `/api/:path*` rewrite fallback and 3-layer `Resources/{API,Services}` + React Query.

---

## How to Run Both Apps Locally (Two Terminals)

### Prerequisites
- Node.js 22+ & `pnpm`
- PostgreSQL running locally on port `5432` with database `impactid_dev`

### Step 1 — Configure & Start Backend (`http://localhost:5000`)
```powershell
cd backend
pnpm install
Copy-Item .env.example .env
# Update DB_PASSWORD and JWT secrets in backend/.env

pnpm run migration:run
pnpm run seeder:refresh:dev
pnpm run start:dev
```
- **Health Check:** `http://localhost:5000/health`
- **Swagger API Docs:** `http://localhost:5000/api/docs`

### Step 2 — Configure & Start Frontend (`http://localhost:3000`)
Open a **second terminal**:
```powershell
cd frontend
Copy-Item .env.example .env.local
pnpm install
pnpm run dev
```
- **Live Web App:** `http://localhost:3000`
- **Sample Public Passport (No Login):** `http://localhost:3000/public/passport/cb5a43c5-5ed4-4888-b185-8957ebe7467d`

---

## Seeded Demo Accounts

Run `cd backend && pnpm run seeder:refresh:dev` anytime to reset all queues and load these accounts:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Volunteer** | `intisar@impactid.org` | `Volunteer@1234` |
| **Organization Owner** | `org@greenearth.org` | `Org@1234` |
| **Administrator** | `admin@impactid.org` | `Admin@1234` |

---

## Verification, Tests & Deliverables

- **Backend Build & Unit Tests:** `cd backend && pnpm run build && pnpm test` (**7 active test suites, 70+ passing tests** covering Auth, Application lifecycle, Verification hours/rules, Public Sharing privacy, Role-Aware Dashboard, Env validation, and Module/Schema scaffolding).
- **Frontend Build Check:** `cd frontend && pnpm exec tsc --noEmit && pnpm run build`.
- **Feature List Deliverable:** [docs/Group06_ImpactID_Feature_List.xlsx](docs/Group06_ImpactID_Feature_List.xlsx) (52 features across Volunteer, Organization, Admin, and Public Viewer; `To fix = 0`).
- **Cloud Deployment Guide (Neon + Render + Vercel):** [docs/DEPLOYMENT_AND_DEFENSE_GUIDE.md](docs/DEPLOYMENT_AND_DEFENSE_GUIDE.md).

---

## License & Academic Integrity

Submitted in partial fulfillment of **CSC4161 — Advanced Programming in Web Technology** at **American International University-Bangladesh (AIUB)**. Licensed under the MIT License.

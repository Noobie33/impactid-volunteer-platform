# ImpactID — Final Project Proposal Technical Handoff Brief (for Claude Opus 5.5)

> **Purpose of this file:** Ground-truth technical reference verified directly from the NestJS mid-term codebase (`d:\impactid-volunteer-platform`), the mid-term report (`docs/Group 06.pdf`), the mid-term proposal (`docs/ImpactID_Project_Proposal_FINAL.docx`), Sir's Final-Term Next.js boilerplate (`Next Theme`), and `CSC4161 Final Project Proposal — Guideline and Template.pdf`.
>
> **Strict Rule for Report Generation:** Follow **Sections 3.1 to 3.12** of `CSC4161 Final Project Proposal — Guideline and Template.pdf` verbatim. Target **5–6 pages** (guideline range: **4–6 pages, plus Figma**). Use **ONLY** the verified endpoints, entities, DTO rules, and architecture documented below—do **not** invent endpoints or rely on outdated paths in `docs/API_CONTRACT.md`. Output final file named **`Group06_ImpactID_Proposal.pdf`**.

---

## 0. Course, Cover & Team Information (Template Section 3.1)

- **Project Title:** `ImpactID — A Verification-Based Volunteer Contribution Tracking and Impact Passport Platform`
- **Course:** `CSC4161 — Advanced Programming in Web Technology`
- **Institution:** American International University-Bangladesh (AIUB), Department of Computer Science
- **Group Number:** `06`
- **Section:** `E`
- **Semester:** `Fall 2026–2027`
- **Submitted To:** `Sultanul Arifeen Hamim, Lecturer, Department of Computer Science`
- **Mid-Term Repository:** `https://github.com/Noobie33/impactid-volunteer-platform`

| Class SL | Student ID | Name | Section | Main Responsibility (Frontend / Backend / Both) |
| --- | --- | --- | --- | --- |
| 11 | 23-52918-2 | Umme Fahmida Sultana | E | **Both** — Backend: Auth, Users, Organizations; Frontend: Landing, Login, Register, Profile & Privacy, Organizations pages |
| 5 | 23-52359-2 | Intisar Jaman Chowdhoury | E | **Both** — Backend: Opportunities, Community Requests, Applications, Participations; Frontend: Opportunities, Opportunity Detail, Community Requests, My Activities pages |
| 9 | 23-52849-2 | Shazzad Hossain Setu | E | **Both** — Backend: DB Schema & Migrations, Verification, Fraud Flags, Audit Logs, Admin; Frontend: Role-Aware Dashboard, Verification Queue, Admin Moderation (Orgs, Users, Fraud Flags, Audit Logs, Revocations) |
| 10 | 23-52867-2 | Emran Ahmed Tanzim | E | **Both** — Backend: Impact Passport, Public Sharing, Causes, Skills; Frontend: Personal Impact Passport, Public Verification Passport, Admin Causes & Skills Catalogs |

---

## 1. Continuation from Mid-Term: What Already Exists vs. What Is New

*(Required explicitly by Guideline Section 1: "If you continue the mid project, state clearly what is new in the backend and what the frontend adds.")*

### A. Carried Over from Mid-Term Backend (Implemented & Tested)
- **NestJS 11 + TypeScript + TypeORM + PostgreSQL** REST API with **15 modules** and **14 normalized tables** managed via executable TypeORM migration (`1794182400000-CreateImpactIdCoreSchema.ts`, `synchronize: false`).
- **Authentication & Authorization:** `bcrypt` password hashing, Passport JWT strategy (`JwtGuard` / `AuthGuard`), `@Roles()` decorator + `RolesGuard`, active-account checks (`SUSPENDED` blocked), and service-level ownership verification.
- **Validation & Error Handling:** Global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`), separate Create/Update DTOs using `class-validator`, and global `HttpExceptionFilter` returning consistent `{ success: false, statusCode, message, path, timestamp }` without leaking stack traces or passwords.
- **Transactional Integrity:** `QueryRunner` / `DataSource.transaction` with `pessimistic_write` row locking on Application Acceptance, Verification Approval (4-table atomic write), and Admin Credit Revocation (4-table atomic rollback-safe write).
- **Security & Docs:** Swagger UI at `/api/docs`, Helmet CSP headers, and CORS origin whitelist via `CORS_ORIGINS`.

### B. What Is NEW in the Backend (Final-Term Enhancements)
1. **Session Lifecycle Endpoints:** Add `POST /auth/refresh` (rotate/re-issue short-lived access tokens), `POST /auth/logout`, and include the safe `user` + `profile` object directly in `POST /auth/login` (matching `POST /auth/register`) to support Next.js `httpOnly` cookie sessions seamlessly.
2. **Verification Listing Endpoint (`GET /verifications`):** Add paginated, role-scoped listing of verifications (so Organization Owners/Requesters can view past decisions and Administrators can search `APPROVED` verifications to revoke).
3. **Owner & Requester Scoped Filters:** Support `ownerUserId=me` on `GET /organizations` and `requesterId=me` on `GET /community-requests` so users can manage their own pending, closed, or rejected records.
4. **Global Response Transform Interceptor:** Standardize all 15 modules under one uniform `{ success: true, data, meta? }` JSON envelope (currently used by verification/admin modules, while other modules return raw objects or `{ data, meta }`).
5. **Role-Aware Dashboard Summary (`GET /dashboard/summary`):** Aggregated KPI counts and monthly/cause-grouped hours series to feed the Admin, Organization, and Volunteer dashboards cleanly without over-fetching.
6. **Production Deployment & Demo Seeder:** Complete `src/seeder.ts` for repeatable demo accounts/catalogs and extend `CORS_ORIGINS` for live Vercel frontend origin.

### C. What the Next.js Frontend Adds (Entirely New in Final Term)
- Complete **14-page responsive Next.js 16 (App Router) + TypeScript** web application built on the course `Next Theme` boilerplate (`React 19`, `Tailwind CSS v4`, `shadcn/ui v4`, `Zod v4`, `Lucide Icons`).
- **Zero mock data in final build:** Every page reads/writes live data from the NestJS REST API.
- **BFF `httpOnly` Cookie Auth & Role Routing:** Next.js Route Handlers (`/api/auth/login`, `/api/auth/register`, `/api/auth/refresh`, `/api/auth/logout`, `/api/auth/me`) store JWT tokens strictly in `httpOnly` cookies (never `localStorage`), with Next.js `proxy.ts`/middleware and server layouts redirecting logged-out users to `/login` and isolating Volunteer, Organization, and Administrator workspaces.
- **Full UX States & Forms:** Client-side Zod validation + inline server error display (`400`, `401`, `403`, `409`), plus dedicated Loading (skeletons), Error (retry banners), and Empty states on every data-fetching route.
- **Bonus Capabilities:** URL-synced search/filter/pagination, Recharts dashboard analytics, dark mode, Sonner toast notifications, ISR on public catalog pages, and live Vercel + managed PostgreSQL deployment.

---

## 2. Problem Statement, Objectives & Scope (Template Sections 3.2–3.4)

### Problem Statement (One Paragraph)
Volunteers, non-profit organizations, and reviewers such as scholarship committees, universities, and employers lack a reliable way to verify community service history. Today, volunteering claims are fragmented across printed NGO certificates, campus attendance spreadsheets, informal chat messages, and self-written CVs or LinkedIn entries—none of which prove who confirmed the work, how many hours were actually approved, or whether a confirmation was later withdrawn. ImpactID solves this gap with a full-stack verification platform where volunteers discover opportunities or community help requests, record completions, receive tamper-evident approvals from authorized organizers or requesters, and share a privacy-controlled public Impact Passport that reviewers can trust without contacting multiple sources.

### Objectives (5 Checkable Goals)
1. **End-to-End Activity Lifecycle:** Enable approved organizations to publish opportunities and volunteers to discover, apply, complete, and submit hours via Next.js pages backed by PostgreSQL with zero duplicate applications or over-capacity acceptances.
2. **Atomic, Source-Separated Verification:** Allow only the authorized activity owner or community requester to approve/reject completed participations inside a single ACID transaction, keeping `ORGANIZATION_VERIFIED`, `COMMUNITY_VERIFIED`, and unverified `SELF_REPORTED` credits strictly separated.
3. **Privacy-First Public Impact Passport:** Provide every volunteer with a private-by-default Impact Passport where record-level visibility (`PUBLIC`/`PRIVATE`), sharing toggles, and token rotation dynamically control a no-login public verification page whose totals are recalculated exclusively from active, public verified records.
4. **Accountable Administration & Revocation:** Give administrators a dedicated web console to approve/reject organizations, suspend/reactivate users, triage fraud flags, manage skills/causes catalogs, and atomically revoke fraudulent verifications with mandatory reasons recorded in an append-only audit log.
5. **Production-Ready Secure Full-Stack Experience:** Deliver a responsive, accessible 14-page Next.js App Router frontend using `httpOnly` cookie authentication, Zod form validation, proper SSR/ISR/Client boundaries, and live cloud deployment (Vercel + hosted NestJS/PostgreSQL).

### Scope
- **In Scope:** Public landing & opportunity browsing; Volunteer/Organization registration & login (`httpOnly` JWT cookies); Organization onboarding & admin approval; Opportunity & Community Request CRUD with cause/skill tagging; Application accept/reject/withdraw & Participation completion workflow; Organization & Community verification approvals/rejections; Personal Impact Passport with self-reported entries, visibility controls & token rotation; Public read-only Passport verification page; Admin console (Org approval, User status, Fraud flag review, Verification revocation, Audit log viewer, Causes & Skills CRUD); URL-synced filters, Dashboard charts, Dark mode, Toast notifications, and Live Vercel deployment.
- **Out of Scope:** Native mobile apps (iOS/Android); monetary donations or payment gateways; real-time chat or social follower graphs; physical QR/GPS attendance hardware; automated medical eligibility checks for blood donation; multi-language localization beyond English.

---

## 3. Users and Roles (Template Section 3.5)

> **Domain Rule:** The system defines **3 authenticated roles** (`VOLUNTEER`, `ORGANIZATION`, `ADMINISTRATOR`) plus unauthenticated **Public Viewers**. A Volunteer who posts a Community Request acts as a *Community Requester* via ownership of that request (not a fourth role). Public registration only permits `VOLUNTEER` or `ORGANIZATION`—never `ADMINISTRATOR`.

| Role | What They Can Do in the API | Pages They Can See (UI) |
| --- | --- | --- |
| **Public Viewer** *(Unauthenticated)* | Register (`POST /auth/register`), login (`POST /auth/login`), browse open opportunities (`GET /opportunities`, `GET /opportunities/:id`), browse community requests (`GET /community-requests`), view causes/skills (`GET /causes`, `GET /skills`), inspect shared passports (`GET /public-sharing/passport/:shareToken`). | `/`, `/login`, `/register`, `/opportunities`, `/opportunities/[id]`, `/community-requests`, `/public/passport/[shareToken]` |
| **Volunteer** *(incl. Community Requester by ownership)* | All Public endpoints + view/update profile & privacy (`GET /users/me`, `PATCH /users/me/profile`), post/edit/delete own community requests, apply/withdraw applications (`POST /applications`, `PATCH /applications/:id/withdraw`), review incoming offers on own requests (`PATCH /applications/:id/decision`), submit completion (`PATCH /participations/:id/complete`), approve/reject completion on own community requests (`POST /verifications/:participationId/approve\|reject`), manage Impact Passport & self-reported records, toggle visibility & rotate share token. | All Public pages + `/dashboard`, `/profile`, `/organizations` (browse), `/my-activities`, `/verifications` *(for own community requests)*, `/impact-passport` |
| **Organization** *(Owner)* | All Public endpoints + view/update own profile, create/edit/archive own organizations (`POST/PATCH/DELETE /organizations`), create/edit/close opportunities once `APPROVED` (`POST/PATCH/DELETE /opportunities`), review volunteer applications (`PATCH /applications/:id/decision`), view participations, approve/reject volunteer completions (`POST /verifications/:participationId/approve\|reject`) & view verification details. | All Public pages + `/dashboard`, `/profile`, `/organizations`, `/my-activities` *(incoming applications & participations)*, `/verifications` |
| **Administrator** *(Seeded)* | Full governance: approve/reject pending organizations (`PATCH /admin/organizations/:id/approve\|reject`), list users & suspend/reactivate accounts (`GET /users`, `PATCH /admin/users/:id/status`), list & review fraud flags (`GET/PATCH /admin/fraud-flags`), revoke approved verifications atomically (`POST /admin/verifications/:id/revoke`), inspect append-only audit logs (`GET /admin/audit-logs`), full CRUD on Causes & Skills catalogs. | All Public pages + `/dashboard`, `/profile`, `/organizations`, `/admin` (`/admin/organizations`, `/admin/users`, `/admin/fraud-flags`, `/admin/audit-logs`, `/admin/catalogs`) |

---

## 4. System Architecture & Authentication Flow (Template Section 3.6)

### Architecture Diagram (for Mermaid / draw.io in Proposal)
```
[Browser (Desktop / Mobile)]
   │  HTTPS + httpOnly Cookies (impactid_access_token, impactid_refresh_token)
   ▼
[Next.js 16 App Router (Vercel)]
   ├── proxy.ts / Server Layouts  ──► Checks httpOnly cookie & role; redirects unauthenticated users to /login
   ├── Server Components (SSR/ISR)──► Reads httpOnly cookie server-side; sends Authorization: Bearer <JWT>
   └── BFF Route Handlers (/api/auth/*, /api/proxy/*)
         • POST /api/auth/login    ──► Calls NestJS POST /auth/login, sets httpOnly cookies on browser response
         • POST /api/auth/logout   ──► Clears httpOnly cookies (maxAge=0)
         • POST /api/auth/refresh  ──► Refreshes access token cookie using refresh cookie
   │  HTTPS REST JSON (Authorization: Bearer <JWT>, CORS allowlist)
   ▼
[NestJS 11 REST API (Render / Azure / Node 22)]
   ├── Helmet + CORS + Global ValidationPipe + HttpExceptionFilter + Swagger (/api/docs)
   ├── AuthService ───────────────► CREATES JWT (bcrypt verify → sign access_token + refresh_token)
   ├── JwtStrategy + RolesGuard ──► CHECKS JWT signature, expiry, user.status !== SUSPENDED, @Roles()
   └── Feature Services ──────────► Enforces record ownership & TypeORM ACID transactions (pessimistic_write)
   │  TypeORM Parameterized SQL (TCP / SSL)
   ▼
[PostgreSQL Database (Neon / Managed Postgres)]
   └── 14 normalized tables with FK, UNIQUE, CHECK constraints & migrations
```

### Explicit JWT Lifecycle Markers (Required by Template 3.6)
1. **Where JWT is Created:** NestJS `AuthService.signTokens()` on `POST /auth/register` and `POST /auth/login` (signed with `JWT_BEARER_SECRET` and `JWT_REFRESH_SECRET`; passwords verified via `bcrypt.compare`).
2. **Where JWT is Stored on Frontend:** Stored exclusively in **`httpOnly`, `SameSite=Lax`, `Secure` (production) cookies** (`impactid_access_token`, `impactid_refresh_token`) set by Next.js Route Handlers (`/api/auth/*`), following the `Next Theme` boilerplate `src/lib/auth-server.ts` pattern. Never stored in `localStorage` or readable by client JS.
3. **Where JWT is Checked:**
   - **Frontend Edge/Server Layer:** Next.js `proxy.ts` and protected Server Component layouts verify cookie presence and fetch `/users/me` server-side to enforce role access and redirect unauthorized requests.
   - **Backend API Layer:** NestJS `JwtStrategy` (`PassportStrategy(Strategy, "jwt")`) extracts the `Authorization: Bearer` header, validates signature/expiry, queries PostgreSQL to ensure the user exists and is `ACTIVE` (rejecting `SUSPENDED` accounts with `401`), then `RolesGuard` checks `@Roles(...)` (`403`) and Services verify resource ownership (`403`).

---

## 5. Backend Description (Template Section 3.7)

### 5(a) Entities and Relationships (14 Tables)
*(Exceeds minimum 4 entities; includes 1:1, multiple 1:N, and M:N via junction table.)*

| Entity (SQL Table) | Main Fields | Key Relationships |
| --- | --- | --- |
| `UserEntity` (`users`) | `id` (UUID PK), `email` (unique), `password_hash`, `role` (`VOLUNTEER\|ORGANIZATION\|ADMINISTRATOR`), `status` (`ACTIVE\|SUSPENDED`), timestamps | 1:1 `profiles`; 1:N `organizations` (owner), `community_requests`, `applications`, `participations`, `verifications` (verifier), `impact_records`, `audit_logs` |
| `ProfileEntity` (`profiles`) | `user_id` (UUID PK/FK), `display_name`, `bio`, `sharing_enabled` (default `false`), `share_token` (UUID unique), `updated_at` | 1:1 `users` (ON DELETE CASCADE) |
| `OrganizationEntity` (`organizations`) | `id` (PK), `owner_user_id` (FK), `name`, `description`, `approval_status` (`PENDING\|APPROVED\|REJECTED`), `approved_by` (FK), `approved_at`, `deleted_at` (soft-delete) | N:1 `users` (owner & approver); 1:N `opportunities` |
| `CauseEntity` (`causes`) | `id` (PK), `name` (unique), `is_active`, `created_at` | 1:N `opportunities`, `community_requests`, `impact_records` |
| `SkillEntity` (`skills`) | `id` (PK), `name` (unique), `is_active`, `created_at` | M:N `opportunities` via `opportunity_skills` |
| `OpportunityEntity` (`opportunities`) | `id` (PK), `organization_id` (FK), `cause_id` (FK), `title`, `description`, `location`, `starts_at`, `ends_at`, `capacity` (>0), `is_time_based`, `status` (`OPEN\|CLOSED\|CANCELLED`), `deleted_at` | N:1 `organizations`, N:1 `causes`, M:N `skills` (`opportunity_skills`), 1:N `applications` |
| `opportunity_skills` *(Junction)* | `opportunity_id` (PK/FK), `skill_id` (PK/FK) | Composite PK joining `opportunities` ↔ `skills` (M:N) |
| `CommunityRequestEntity` (`community_requests`) | `id` (PK), `requester_id` (FK), `cause_id` (FK), `title`, `description`, `approximate_area`, `starts_at`, `ends_at`, `is_time_based`, `status`, `deleted_at` | N:1 `users` (requester), N:1 `causes`, 1:N `applications` |
| `ApplicationEntity` (`applications`) | `id` (PK), `volunteer_id` (FK), `opportunity_id` (nullable FK), `request_id` (nullable FK), `status` (`PENDING\|ACCEPTED\|REJECTED\|WITHDRAWN`), `applied_at` | N:1 `users`; XOR CHECK constraint targeting **exactly one** of `opportunities` or `community_requests`; UNIQUE `(volunteer_id, opportunity_id)` & `(volunteer_id, request_id)`; 1:0..1 `participations` |
| `ParticipationEntity` (`participations`) | `id` (PK), `application_id` (unique FK), `volunteer_id` (FK), `status` (`ACCEPTED\|PENDING_VERIFICATION\|VERIFIED\|REJECTED\|REVOKED`), `accepted_at`, `completion_note`, `proposed_hours`, `completed_at` | 1:1 `applications`, N:1 `users`, 1:0..1 `verifications`, 1:N `fraud_flags` |
| `VerificationEntity` (`verifications`) | `id` (PK), `participation_id` (unique FK), `verifier_id` (FK), `type` (`ORGANIZATION\|COMMUNITY`), `status` (`APPROVED\|REJECTED\|REVOKED`), `confirmed_hours`, `reason`, `decided_at` | 1:1 `participations`, N:1 `users` (verifier), 1:0..1 `impact_records` |
| `ImpactRecordEntity` (`impact_records`) | `id` (PK), `volunteer_id` (FK), `verification_id` (nullable unique FK), `cause_id` (FK), `source_type` (`ORGANIZATION_VERIFIED\|COMMUNITY_VERIFIED\|SELF_REPORTED`), `title`, `activity_date`, `status` (`ACTIVE\|REVOKED`), `visibility` (`PUBLIC\|PRIVATE`, default `PRIVATE`), `self_reported_hours`, `created_at` | N:1 `users`, 0..1:1 `verifications` (CHECK enforces verified vs self-reported integrity), N:1 `causes` |
| `FraudFlagEntity` (`fraud_flags`) | `id` (PK), `participation_id` (FK), `rule_code`, `details` (jsonb), `status` (`OPEN\|DISMISSED\|CONFIRMED`), `reviewed_by` (FK), `created_at`, `reviewed_at` | N:1 `participations`, N:1 `users` (admin reviewer) |
| `AuditLogEntity` (`audit_logs`) | `id` (PK), `actor_id` (FK), `action`, `target_type`, `target_id`, `reason`, `details` (jsonb), `created_at` | N:1 `users` (append-only; logical target reference) |

### 5(b) Verified Endpoints Grouped by Module
*(All paths verified directly against `src/modules/**/*.controller.ts`. Items marked `[NEW]` are planned Final-Term additions.)*

| Module | Method | Path | Purpose | Role Required |
| --- | --- | --- | --- | --- |
| **Auth** | `POST` | `/auth/register` | Register Volunteer or Organization (bcrypt + profile tx) | Public |
| Auth | `POST` | `/auth/login` | Authenticate email/password & issue JWT tokens *(+ user payload `[NEW]`)* | Public |
| Auth | `GET` | `/auth/me` | Return authenticated JWT payload | Authenticated |
| Auth | `POST` | `/auth/refresh` `[NEW]` | Rotate/issue fresh access token using refresh token | Public (with refresh token) |
| Auth | `POST` | `/auth/logout` `[NEW]` | End session / invalidate refresh flow | Authenticated |
| **Users** | `GET` | `/users/me` | Fetch logged-in user + profile | Authenticated |
| Users | `PATCH` | `/users/me/profile` | Update `displayName`, `bio`, `sharingEnabled` | Authenticated |
| Users | `POST` | `/users/me/profile/rotate-token` | Rotate profile `shareToken` | Authenticated |
| Users | `GET` | `/users`, `/users/:id` | List users (paginated) / get user by ID | `ADMINISTRATOR` |
| **Organizations** | `GET` | `/organizations`, `/organizations/:id` | Paginated list (filter `status`, `ownerUserId=me` `[NEW]`) / detail | Public |
| Organizations | `POST` | `/organizations` | Create organization (`PENDING` status) | `ORGANIZATION`, `ADMINISTRATOR` |
| Organizations | `PATCH` | `/organizations/:id` | Update organization details | Owner / `ADMINISTRATOR` |
| Organizations | `DELETE` | `/organizations/:id` | Soft-delete organization | Owner / `ADMINISTRATOR` |
| **Opportunities** | `GET` | `/opportunities`, `/opportunities/:id` | Paginated browse/search (`search`, `causeId`, `skillId`, `organizationId`, `date`, `status`) / detail | Public |
| Opportunities | `POST` | `/opportunities` | Create opportunity (approved org only, tags skills) | `ORGANIZATION`, `ADMINISTRATOR` |
| Opportunities | `PATCH` | `/opportunities/:id` | Update or close/cancel opportunity (pessimistic lock) | Owner / `ADMINISTRATOR` |
| Opportunities | `DELETE` | `/opportunities/:id` | Soft-delete opportunity | Owner / `ADMINISTRATOR` |
| **Community Requests** | `GET` | `/community-requests`, `/community-requests/:id` | Paginated search (`search`, `causeId`, `date`, `status`, `requesterId=me` `[NEW]`) / detail | Public |
| Community Requests | `POST` | `/community-requests` | Post community help request | `VOLUNTEER`, `ADMINISTRATOR` |
| Community Requests | `PATCH` | `/community-requests/:id` | Update/close own request | Requester / `ADMINISTRATOR` |
| Community Requests | `DELETE` | `/community-requests/:id` | Soft-delete own request | Requester / `ADMINISTRATOR` |
| **Applications** | `POST` | `/applications` | Apply to opportunity or offer help on community request | `VOLUNTEER`, `ADMINISTRATOR` |
| Applications | `GET` | `/applications/my`, `/applications`, `/applications/:id` | List own applications / filter by `opportunityId`, `requestId`, `status` | Authenticated |
| Applications | `PATCH` | `/applications/:id/withdraw` | Withdraw `PENDING` application | Applicant (`VOLUNTEER`) |
| Applications | `PATCH` | `/applications/:id/decision` | Accept/reject application + create Participation (Transaction) | Owner / Requester / `ADMINISTRATOR` |
| **Participations** | `GET` | `/participations/my`, `/participations`, `/participations/:id` | List own or filtered participations | Authenticated |
| Participations | `PATCH` | `/participations/:id/complete` | Submit `completionNote` + `proposedHours` (`ACCEPTED` → `PENDING_VERIFICATION`) | Assigned `VOLUNTEER` |
| **Verifications** | `GET` | `/verifications` `[NEW]` | Paginated list of verifications scoped to actor role | Authenticated |
| Verifications | `POST` | `/verifications/:participationId/approve` | Approve completion + create private ImpactRecord + AuditLog (Transaction) | Owner (`ORGANIZATION`) / Requester (`VOLUNTEER`) |
| Verifications | `POST` | `/verifications/:participationId/reject` | Reject completion with mandatory `reason` + AuditLog | Owner / Requester |
| Verifications | `GET` | `/verifications/:id` | Read verification details | Participant / Owner / `ADMINISTRATOR` |
| **Impact Passport** | `GET` | `/impact-passport/me` | Full passport summary, hours by source, causes, orgs, skills, timeline | Authenticated |
| Impact Passport | `GET` | `/impact-passport/records`, `/impact-passport/records/:id` | Paginated records (`sourceType`, `status`, `visibility`, `causeId`) | Authenticated Owner |
| Impact Passport | `POST` | `/impact-passport/self-reported` | Add unverified `SELF_REPORTED` record | `VOLUNTEER`, `ADMINISTRATOR` |
| Impact Passport | `PATCH` | `/impact-passport/records/:id` | Update visibility (all) or edit content (`SELF_REPORTED` only) | Record Owner |
| Impact Passport | `DELETE` | `/impact-passport/records/:id` | Delete `SELF_REPORTED` record | Record Owner |
| **Public Sharing** | `GET` | `/public-sharing/passport/:shareToken` | Privacy-filtered public passport (server recalculates public active totals) | Public (No Auth) |
| Public Sharing | `GET` / `PATCH` | `/public-sharing/settings` | Read / toggle `sharingEnabled` | Authenticated |
| Public Sharing | `POST` | `/public-sharing/rotate-token` | Rotate `shareToken` in transaction (invalidates old URL) | Authenticated |
| Public Sharing | `PATCH` | `/public-sharing/records/:id/visibility` | Toggle individual record `PUBLIC` / `PRIVATE` | Record Owner |
| **Causes & Skills** | `GET` | `/causes`, `/causes/:id`, `/skills`, `/skills/:id` | Paginated catalog search / detail | Public |
| Causes & Skills | `POST` / `PATCH` / `DELETE` | `/causes`, `/causes/:id`, `/skills`, `/skills/:id` | Create, update, delete unused catalog labels | `ADMINISTRATOR` |
| **Admin, Fraud & Audit** | `PATCH` | `/admin/organizations/:id/approve\|reject` | Approve or reject pending org with audit entry (Transaction) | `ADMINISTRATOR` |
| Admin | `PATCH` | `/admin/users/:id/status` | Set user `ACTIVE` or `SUSPENDED` with audit entry | `ADMINISTRATOR` |
| Admin | `POST` | `/admin/verifications/:id/revoke` | Atomically revoke approved verification + participation + impact record | `ADMINISTRATOR` |
| Fraud Flags | `GET` / `PATCH` | `/admin/fraud-flags`, `/admin/fraud-flags/:id` | Paginated list, detail, review `OPEN` → `DISMISSED\|CONFIRMED` | `ADMINISTRATOR` |
| Audit Logs | `GET` | `/admin/audit-logs` | Paginated read-only append-only audit trail | `ADMINISTRATOR` |
| Dashboard | `GET` | `/dashboard/summary` `[NEW]` | Role-scoped KPI metrics and chart series | Authenticated |

### 5(c) Multi-Table Transaction Scenarios
1. **Primary Scenario — Verification Approval (`POST /verifications/:participationId/approve`):** Runs inside a single TypeORM transaction (`db.transaction`) with a `pessimistic_write` lock on `participations`. It (1) validates ownership, no self-verification, timeline overlap, and max allowable hours; (2) inserts a `verifications` row (`APPROVED`); (3) updates `participations.status` → `VERIFIED`; (4) inserts one private `impact_records` row (`visibility: PRIVATE`, `status: ACTIVE`); and (5) appends an `audit_logs` entry (`VERIFICATION_APPROVED`). If any write fails (e.g., audit insert failure or concurrent approval conflict), PostgreSQL rolls back all four changes atomically so zero orphan verifications or partial credits can exist.
2. **Secondary Scenario — Admin Credit Revocation (`POST /admin/verifications/:id/revoke`):** Locks `verifications` (`pessimistic_write`), atomically updates `verifications.status`, `participations.status`, and `impact_records.status` to `REVOKED` (verifying `affected === 1` on each), and appends `VERIFICATION_REVOKED` to `audit_logs` with the mandatory reason. Any mismatch triggers full rollback.
3. **Tertiary Scenario — Application Acceptance (`PATCH /applications/:id/decision`):** Locks `applications` and `opportunities`, enforces capacity (`acceptedCount < opp.capacity`), updates `applications.status = ACCEPTED`, and creates the linked `participations` row atomically.

### 5(d) Backend Bonus Features
- Executable TypeORM migrations (`CreateImpactIdCoreSchema1794182400000`, rollback scripts).
- Append-only `audit_logs` table recording all verification and admin actions.
- Custom decorators (`@Roles`, `@CurrentUser`, `@ActorId`).
- Advanced pessimistic-lock `QueryRunner` / `DataSource.transaction` concurrency control (verified with PostgreSQL race-condition Jest tests).
- Global `ResponseTransformInterceptor` `[NEW]` + existing `HttpExceptionFilter` + Swagger OpenAPI (`/api/docs`).

---

## 6. Frontend Description (Template Section 3.8)

### 6(a) Page List — 14 Distinct Pages (Exceeds Yellow-Highlighted 10-Page Requirement)

| # | Page | Route | Role | Server or Client | Main Components | API Endpoints Called |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Landing** | `/` | Public | Server (ISR) | `HeroBanner`, `TrustPillars`, `FeaturedOpportunities`, `PublicPassportLookup` | `GET /opportunities?status=OPEN&limit=6`, `GET /causes` |
| 2 | **Login** | `/login` | Public | Client (`"use client"`) | `AuthSplitLayout`, `LoginForm`, `InlineApiAlert` | `POST /api/auth/login` → `POST /auth/login` |
| 3 | **Register** | `/register` | Public | Client (`"use client"`) | `AuthSplitLayout`, `RegisterForm`, `RoleToggleCards` | `POST /api/auth/register` → `POST /auth/register` |
| 4 | **Dashboard** | `/dashboard` | All Authenticated (Role-aware) | Server shell + Client charts | `AppShell`, `KpiStatGrid`, `ImpactHoursChart`, `CauseBreakdownChart`, `RecentActivityFeed` | `GET /users/me`, `GET /dashboard/summary`, `GET /impact-passport/me`, `GET /participations/my` |
| 5 | **Profile & Privacy** | `/profile` | Authenticated | Server shell + Client forms | `ProfileEditForm`, `PublicSharingCard`, `ShareTokenRotator`, `CopyShareLink` | `GET /users/me`, `PATCH /users/me/profile`, `GET/PATCH /public-sharing/settings`, `POST /public-sharing/rotate-token` |
| 6 | **Organizations** | `/organizations` | Authenticated / Org / Admin | Server + Client modals | `OrganizationCardGrid`, `ApprovalStatusBadge`, `CreateEditOrgDialog`, `PaginationBar` | `GET /organizations`, `POST /organizations`, `PATCH /organizations/:id`, `DELETE /organizations/:id` |
| 7 | **Opportunities** | `/opportunities` | Public / All | Server (SSR URL params) + Client filter bar | `OpportunityFilterBar`, `CauseSkillSelect`, `OpportunityCardGrid`, `CreateOpportunityDialog`, `EmptyState`, `PaginationBar` | `GET /opportunities`, `GET /causes`, `GET /skills`, `POST /opportunities` |
| 8 | **Opportunity Detail** | `/opportunities/[id]` | Public / All | Server (SSR) + Client action panels | `OpportunityHero`, `ScheduleCapacityCard`, `SkillTagList`, `ApplyButton`, `OwnerEditModal`, `ApplicantListDrawer` | `GET /opportunities/:id`, `PATCH/DELETE /opportunities/:id`, `POST /applications`, `GET /applications?opportunityId=:id` |
| 9 | **Community Requests** | `/community-requests` | Public / Volunteer | Server (SSR URL params) + Client modals | `RequestFilterBar`, `RequestCardList`, `CreateRequestDialog`, `OfferHelpButton`, `EmptyState` | `GET /community-requests`, `POST /community-requests`, `PATCH/DELETE /community-requests/:id`, `POST /applications` |
| 10 | **My Activities** | `/my-activities` | Volunteer / Org / Requester | Server + Client tabs & modals | `ActivityTabs` (Applications / Participations / Incoming Reviews), `DecisionButtons`, `WithdrawButton`, `SubmitCompletionModal` | `GET /applications/my`, `GET /applications`, `PATCH /applications/:id/withdraw`, `PATCH /applications/:id/decision`, `GET /participations/my`, `GET /participations`, `PATCH /participations/:id/complete` |
| 11 | **Verification Queue** | `/verifications` | Organization Owner / Community Requester | Server + Client review drawer | `PendingVerificationTable`, `CompletionDetailDrawer`, `ApproveHoursDialog`, `RejectReasonDialog`, `VerificationHistoryTab` | `GET /participations?status=PENDING_VERIFICATION`, `GET /verifications`, `POST /verifications/:participationId/approve`, `POST /verifications/:participationId/reject` |
| 12 | **Impact Passport** | `/impact-passport` | Volunteer | Server + Client controls | `PassportSummaryHeader`, `HoursBySourceCards`, `RecordFilterTabs`, `RecordVisibilitySwitch`, `SelfReportedModal`, `TimelineList` | `GET /impact-passport/me`, `GET /impact-passport/records`, `POST /impact-passport/self-reported`, `PATCH/DELETE /impact-passport/records/:id`, `PATCH /public-sharing/records/:id/visibility` |
| 13 | **Public Passport** | `/public/passport/[shareToken]` | Public (No Auth) | Server (Dynamic SSR) | `VerifiedHeaderBadge`, `PublicSummaryMetrics`, `VerifiedTimelineCard`, `RevokedNoticeBanner`, `DisabledShareState` | `GET /public-sharing/passport/:shareToken` |
| 14 | **Admin Console** *(with `/admin`, `/admin/organizations`, `/admin/users`, `/admin/fraud-flags`, `/admin/audit-logs`, `/admin/catalogs`)* | `/admin/*` | Administrator | Server + Client moderation tables | `AdminSidebar`, `OrgApprovalTable`, `UserStatusTable`, `FraudFlagReviewDrawer`, `RevokeCreditDialog`, `AuditLogTable`, `CatalogCrudTable` | `GET /organizations?status=PENDING`, `PATCH /admin/organizations/:id/approve\|reject`, `GET /users`, `PATCH /admin/users/:id/status`, `GET/PATCH /admin/fraud-flags`, `GET /verifications`, `POST /admin/verifications/:id/revoke`, `GET /admin/audit-logs`, `CRUD /causes & /skills` |

### 6(b) Planned Next.js App Router Folder Structure (`src/app/`)
Built cleanly on the course `Next Theme` boilerplate (`Next.js 16.4.6`, `src/app/`, Tailwind v4, shadcn/ui v4; removing class practice pages `/react-basics`, hardcoded `/dashboard`, and FST Portal demo):

```text
src/
├── app/
│   ├── layout.tsx                          # Root layout, Geist font, ThemeProvider (dark mode), Toaster
│   ├── globals.css                         # Tailwind v4 + OKLCH light/dark design tokens
│   ├── not-found.tsx                       # Global 404 page
│   ├── error.tsx                           # Global error boundary with retry
│   ├── api/
│   │   ├── auth/
│   │   │   ├── login/route.ts              # BFF: calls NestJS /auth/login, sets httpOnly cookies
│   │   │   ├── register/route.ts           # BFF: calls NestJS /auth/register, sets httpOnly cookies
│   │   │   ├── logout/route.ts             # BFF: clears httpOnly cookies
│   │   │   ├── refresh/route.ts            # BFF: rotates access cookie via refresh token
│   │   │   └── me/route.ts                 # BFF: returns session user from cookie
│   │   └── proxy/[...path]/route.ts        # Authenticated BFF proxy injecting Bearer header
│   ├── (public)/
│   │   ├── layout.tsx                      # Public top navbar + footer
│   │   ├── page.tsx                        # Landing — /
│   │   ├── opportunities/
│   │   │   ├── page.tsx                    # Opportunities — /opportunities (URL-synced SSR)
│   │   │   ├── loading.tsx                 # Skeleton loader
│   │   │   └── [id]/page.tsx               # Opportunity Detail — /opportunities/[id]
│   │   ├── community-requests/page.tsx     # Community Requests — /community-requests
│   │   └── public/passport/[shareToken]/page.tsx  # Public Passport — /public/passport/[shareToken]
│   ├── (auth)/
│   │   ├── login/page.tsx                  # Login — /login
│   │   └── register/page.tsx               # Register — /register
│   ├── (app)/
│   │   ├── layout.tsx                      # Protected AppShell (checks cookie, role sidebar, redirects /login)
│   │   ├── dashboard/page.tsx              # Dashboard — /dashboard
│   │   ├── profile/page.tsx                # Profile & Privacy — /profile
│   │   ├── organizations/page.tsx          # Organizations — /organizations
│   │   ├── my-activities/page.tsx          # Applications & Participations — /my-activities
│   │   ├── verifications/page.tsx          # Verification Queue — /verifications
│   │   └── impact-passport/page.tsx        # Impact Passport — /impact-passport
│   └── (admin)/
│       └── admin/
│           ├── layout.tsx                  # Admin-only guard (redirects non-ADMIN → /dashboard)
│           ├── page.tsx                    # Admin Console Overview — /admin
│           ├── organizations/page.tsx      # Pending Org Approvals
│           ├── users/page.tsx              # User Status Management
│           ├── fraud-flags/page.tsx        # Fraud Queue & Credit Revocation
│           ├── audit-logs/page.tsx         # Append-Only Audit Trail
│           └── catalogs/page.tsx           # Causes & Skills CRUD
├── components/
│   ├── ui/                                 # shadcn/ui v4 primitives (button, card, input, badge, dialog, table, tabs, toast)
│   ├── layout/                             # Navbar, Sidebar, ThemeToggle, EmptyState, ErrorBanner
│   └── features/                           # Domain components (auth, opportunities, passport, verification, admin)
├── lib/
│   ├── auth-server.ts                      # httpOnly cookie helpers (from Next Theme boilerplate)
│   ├── api-server.ts                       # Server Component typed fetch wrapper with Bearer injection
│   ├── api-client.ts                       # Client BFF fetch helper normalizing NestJS 400/401/403/409 errors
│   └── schemas/                            # Zod v4 validation schemas matching NestJS DTOs
└── proxy.ts                                # Next.js 16 route protection middleware
```

### 6(c) Forms & Validation Rules (Zod v4 ↔ NestJS `class-validator` Parity)
All forms validate client-side before submission AND map NestJS API errors (`400` array/string validation errors, `401` invalid credentials, `403` role/ownership forbidden, `409` duplicate application / capacity full / already reviewed) into clear field/form alerts:

1. **Login Form (`/login`):** `email` (required, valid email), `password` (required, non-empty). Handles `401`/`404` invalid credentials & `403` suspended account.
2. **Register Form (`/register`):** `displayName` (string, min 3 chars), `email` (valid email), `password` (min 8 chars), `role` (`VOLUNTEER` or `ORGANIZATION` radio cards). Handles `409` duplicate email.
3. **Profile & Privacy Form (`/profile`):** `displayName` (3–150 chars), `bio` (optional, max 500 chars), `sharingEnabled` (boolean toggle).
4. **Create / Edit Organization Form (`/organizations`):** `name` (3–200 chars), `description` (min 10 chars).
5. **Create / Edit Opportunity Form (`/opportunities`):** `organizationId` (UUID, must be `APPROVED`), `causeId` (UUID), `title` (3–200 chars), `description` (min 10 chars), `location` (optional, max 200 chars), `startsAt` (ISO datetime, not back-dated), `endsAt` (must be strictly after `startsAt`), `capacity` (integer `>= 1`), `isTimeBased` (boolean), `skillIds` (optional UUID array).
6. **Create / Edit Community Request Form (`/community-requests`):** `causeId` (UUID), `title` (3–200 chars), `description` (min 10 chars), `approximateArea` (required, max 200 chars — privacy-safe area only), `startsAt`, `endsAt` (`endsAt > startsAt`), `isTimeBased` (boolean).
7. **Submit Participation Completion Form (`/my-activities`):** `completionNote` (5–1000 chars), `proposedHours` (conditional: required `>= 0.25` and `<=` max activity duration for time-based activities; disabled/omitted for non-time-based activities).
8. **Approve / Reject Verification Forms (`/verifications`):**
   - Approve: `confirmedHours` (optional number `>= 0`, max 2 decimal places, capped at eligible overlap duration).
   - Reject: `reason` (required non-blank string matching `/\S/`, max 2000 chars).
9. **Add / Edit Self-Reported Record Form (`/impact-passport`):** `title` (3–200 chars), `activityDate` (YYYY-MM-DD), `causeId` (optional UUID), `selfReportedHours` (optional `>= 0.25`), `visibility` (`PRIVATE` default or `PUBLIC`).
10. **Admin Forms (`/admin/*`):** Revoke Verification (`reason` required non-blank, max 2000 chars), Org Approve/Reject (`reason` optional non-blank), User Status (`ACTIVE`/`SUSPENDED`), Fraud Flag Review (`DISMISSED`/`CONFIRMED`), Create/Edit Cause or Skill (`name` 2–100 chars).

### 6(d) Authentication on the Frontend
- **Login & Register:** Client form submits to Next.js BFF Route Handler (`/api/auth/login` or `/api/auth/register`). The handler posts to NestJS, receives `{ access_token, refresh_token, expires_in, user }`, sets `impactid_access_token` and `impactid_refresh_token` as **`httpOnly`, `SameSite=Lax`, `Secure` (prod)** cookies, and redirects to `/dashboard` (or `/admin` for Administrators).
- **Protected Route Enforcement:** `proxy.ts` inspects the `httpOnly` access cookie on every request under `/(app)` and `/(admin)`; missing cookies immediately redirect to `/login?next=<path>`. Inside `(app)/layout.tsx` and `(admin)/layout.tsx`, Server Components validate the live session with `GET /users/me` so revoked/suspended accounts or wrong-role users are blocked server-side (`403` fallback or redirect to `/dashboard`).
- **Logout:** Clicking Sign Out calls `POST /api/auth/logout`, clearing both `httpOnly` cookies (`maxAge: 0`), calling `router.replace('/login')` and `router.refresh()`.

### 6(e) Rendering Choices (SSR, ISR, Client Components)
- **Server Components with ISR (`revalidate`):** Landing (`/`), Public Causes/Skills catalog data — fast first paint, SEO-friendly, low database load while staying fresh.
- **Dynamic SSR (`force-dynamic` / `<Suspense>`):** `/opportunities`, `/opportunities/[id]`, `/community-requests`, `/public/passport/[shareToken]`, and authenticated workspace shells (`/dashboard`, `/impact-passport`, `/verifications`, `/admin/*`) — ensures real-time verification states, URL search params (`?search=&causeId=&page=`), private cookie authentication, and zero stale totals on public passports.
- **Client Components (`"use client"`):** Isolated strictly to interactive leaves—Auth forms (`/login`, `/register`), filter toolbars, modal dialogs (Create Opportunity, Submit Completion, Approve/Reject, Revoke), Recharts charts, visibility switches, share-token copy/rotate controls, dark-mode toggle, and toast notifications.

### 6(f) Frontend Bonus Features
1. **URL-Synced Search, Filter & Pagination:** `/opportunities?search=river&causeId=...&skillId=...&page=2` and `/community-requests?search=...&page=1` preserve shareable/bookmarkable browser state.
2. **Dashboard Charts:** Recharts visualizations (via shadcn/ui charts) showing Verified Hours by Source (Organization vs. Community vs. Self-Reported) and Contributions by Cause.
3. **Dark Mode:** Built atop `Next Theme`'s OKLCH light/dark CSS variables with user preference toggle.
4. **Toast Notifications:** Sonner toasts giving instant success/error feedback across all mutations (apply, accept, verify, revoke, visibility toggle, token rotation).
5. **ISR + Live Cloud Deployment:** Revalidated public catalog rendering + live production demo hosted on **Vercel** (connected to hosted NestJS API + Neon PostgreSQL).

---

## 7. Minimal Design System & Figma Plan (Template Section 3.9)

### Visual Design System (Minimal Civic-Trust Aesthetic)
- **Typography:** `Geist` (UI Sans) + `Geist Mono` (hours, share tokens, UUIDs, audit timestamps).
- **Palette:**
  - Canvas `#FAFAFA` / Surface `#FFFFFF` / Subtle Border `#E4E4E7`
  - Primary Ink `#09090B` / Secondary Ink `#52525B` / Muted `#71717A`
  - Brand Primary (Trust Teal): `#0F766E` (hover `#115E59`, tint `#F0FDFA`)
  - Semantic Status Tokens:
    - `ORGANIZATION_VERIFIED` / `APPROVED`: Emerald `#059669` (tint `#ECFDF5`)
    - `COMMUNITY_VERIFIED`: Indigo `#4F46E5` (tint `#EEF2FF`)
    - `PENDING` / `SELF_REPORTED`: Amber `#D97706` (tint `#FFFBEB`)
    - `REVOKED` / `REJECTED` / `SUSPENDED` / Error: Rose `#E11D48` (tint `#FFF1F2`)
- **Dark Mode:** Canvas `#09090B`, Surface `#18181B`, Border `#27272A`, Text `#FAFAFA`.

### Complete Figma Frame Inventory (Meets Every Section 2.4 Rule)
- **Desktop (`1440px` wide):** All 14 listed pages + Admin sub-views, named strictly as `Page Name — /route`.
- **Mobile (`390px` wide):** 4 key pages (exceeds minimum 3): `Login — /login (Mobile)`, `Dashboard — /dashboard (Mobile)`, `Opportunities — /opportunities (Mobile)`, `Public Passport — /public/passport/[shareToken] (Mobile)`.
- **Style Guide Page:** `Style Guide` (color palette swatches, typography hierarchy, button variants, input states, verification badges, KPI & opportunity cards).
- **Required Edge-State Frames:** `Login (Form Error State) — /login` (Zod field errors + 401/403 API banner) and `Opportunities (Empty State) — /opportunities` (no matching filters illustration + Reset Filters CTA).
- **Clickable Prototype Flow:** `Login — /login` → `Dashboard — /dashboard` → `Opportunities — /opportunities` → `Opportunity Detail — /opportunities/[id]` → `My Activities — /my-activities` → `Verification Queue — /verifications` → `Impact Passport — /impact-passport` → `Public Passport — /public/passport/[shareToken]`.

### Ready-to-Embed Figma Deliverables (Completed & Exported!)
- **Figma Design File URL:** `https://www.figma.com/design/YSnhBACboeo0z3jzmkmlSs/ImpactID-%E2%80%94-Final-Project-UI-Design` *(Share setting: ensure user sets "Anyone with the link can view" before submission)*
- **Figma Clickable Prototype URL (Main Flow: Login → Dashboard → Opportunities → Detail → My Activities → Verification Queue → Impact Passport → Public Passport — 114 wired interactions):** `https://www.figma.com/proto/YSnhBACboeo0z3jzmkmlSs/ImpactID-%E2%80%94-Final-Project-UI-Design?node-id=5-144&starting-point-node-id=5%3A144`
- **Local High-Res PNG Screenshots Ready to Embed in Section 3.9 (`docs/figma-screenshots/`):**
  - `docs/figma-screenshots/01-figma-desktop-overview.png` — **Figma File Overview SS** (all 14 Desktop 1440px screens in clean 4-row grid)
  - `docs/figma-screenshots/02-style-guide.png` — **Style Guide** (colors, typography, buttons, badges, inputs, cards)
  - `docs/figma-screenshots/03-dashboard.png` — **Key Screen 1:** `Dashboard — /dashboard` (KPIs + Recharts monthly hours + cause breakdown + feed)
  - `docs/figma-screenshots/04-opportunities.png` — **Key Screen 2:** `Opportunities — /opportunities` (URL-synced search/filters + paginated opportunity cards)
  - `docs/figma-screenshots/05-impact-passport.png` — **Key Screen 3:** `Impact Passport — /impact-passport` (source-separated hours + PUBLIC/PRIVATE visibility controls + self-reported & revoked states)
  - `docs/figma-screenshots/06-public-passport.png` — **Key Screen 4:** `Public Passport — /public/passport/[shareToken]` (no-login verification view)
  - `docs/figma-screenshots/07-verification-queue.png` — **Bonus Key Screen:** `Verification Queue — /verifications` (4-table ACID approval/rejection panel)
  - `docs/figma-screenshots/08-mobile-and-edge-states.png` — **Mobile (390px) & Edge States** (4 Mobile screens + Form Error State + List Empty State)

### Exact Section 3.9 Screen Inventory Table (Copy directly into Proposal)

| Screen | Route | Desktop frame (1440px) | Mobile frame (390px) | Error / empty state |
| --- | --- | --- | --- | --- |
| Landing | `/` | Yes | No | No |
| Login | `/login` | Yes | Yes | Yes (Form Error State: Zod + 401/403) |
| Register | `/register` | Yes | No | No |
| Dashboard | `/dashboard` | Yes | Yes | No |
| Profile & Privacy | `/profile` | Yes | No | No |
| Organizations | `/organizations` | Yes | No | No |
| Opportunities | `/opportunities` | Yes | Yes | Yes (Empty List State w/ active filters) |
| Opportunity Detail | `/opportunities/[id]` | Yes | No | No |
| Community Requests | `/community-requests` | Yes | No | No |
| My Activities | `/my-activities` | Yes | No | No |
| Verification Queue | `/verifications` | Yes | No | No |
| Impact Passport | `/impact-passport` | Yes | No | No |
| Public Passport | `/public/passport/[shareToken]` | Yes | Yes | No |
| Admin Console | `/admin` | Yes | No | No |
| Style Guide | *(Design System Page)* | Yes | N/A | Yes (Input Error Specimen) |

---

## 8. User Flows (Template Section 3.10)

1. **Flow 1 — Organization Opportunity to Verified Public Impact Passport:**
   `Login (POST /api/auth/login → POST /auth/login)` → `Dashboard (GET /dashboard/summary)` → `Opportunities (GET /opportunities?status=OPEN&page=1)` → `Opportunity Detail (GET /opportunities/:id)` → `Apply (POST /applications)` → `[Org Owner] My Activities (PATCH /applications/:id/decision { status: "ACCEPTED" })` → `[Volunteer] Submit Completion (PATCH /participations/:id/complete)` → `[Org Owner] Verification Queue (POST /verifications/:participationId/approve)` *(atomic 4-table tx)* → `[Volunteer] Impact Passport (GET /impact-passport/me → PATCH /public-sharing/records/:id/visibility { visibility: "PUBLIC" } → PATCH /public-sharing/settings { sharingEnabled: true })` → `[Public Reviewer] Public Passport (GET /public-sharing/passport/:shareToken)` → Verified hours & organization source displayed.
2. **Flow 2 — Peer Community Request Verification:**
   `[Volunteer A] Community Requests (POST /community-requests)` → `[Volunteer B] Browse Requests (GET /community-requests?causeId=...)` → `Offer Help (POST /applications { requestId })` → `[Volunteer A] Accept Offer (PATCH /applications/:id/decision)` → `[Volunteer B] Submit Completion (PATCH /participations/:id/complete)` → `[Volunteer A] Verification Queue (POST /verifications/:participationId/approve)` → `[Volunteer B] Impact Passport` displays `COMMUNITY_VERIFIED` credit distinctly from Organization Verified hours.
3. **Flow 3 — Administrator Governance, Fraud Review & Credit Revocation:**
   `[Admin] Login (POST /api/auth/login)` → `Admin Console (/admin/organizations)` → `Approve Pending Org (PATCH /admin/organizations/:id/approve)` → `Fraud Flags (/admin/fraud-flags → GET /admin/fraud-flags → PATCH /admin/fraud-flags/:id { status: "CONFIRMED" })` → `Revoke Approved Verification (POST /admin/verifications/:id/revoke { reason })` *(atomic rollback-safe status flip across verifications, participations & impact_records)* → `Audit Logs (/admin/audit-logs → GET /admin/audit-logs?page=1&limit=10)` shows immutable audit trail.

---

## 9. Tools and Libraries (Template Section 3.11)

| Concern | Tool / Library |
| --- | --- |
| **Backend** | NestJS 11 (TypeScript 5.9), Helmet, CORS, class-validator, class-transformer, `@nestjs/swagger` |
| **Database and ORM** | PostgreSQL 16 (local & Neon cloud) with TypeORM 0.3 (explicit migrations, pessimistic locking) |
| **Authentication** | `@nestjs/jwt`, `passport-jwt`, `bcrypt`, Next.js BFF `httpOnly` Cookies |
| **Frontend** | Next.js 16 (App Router, Turbopack), React 19, TypeScript 5 |
| **Styling & UI** | Tailwind CSS v4, shadcn/ui v4 (`@base-ui/react`), Lucide React, Recharts, Sonner, `next-themes` |
| **Forms & Validation** | React Hook Form + Zod v4 (`zod` 4.6) |
| **Data Fetching** | Native `fetch` in Server Components + typed BFF client helpers |
| **Design & Diagrams** | Figma (1440px Desktop, 390px Mobile, Style Guide, Clickable Prototype), Mermaid / draw.io |
| **Testing & API Docs** | Jest + Supertest, Swagger UI (`/api/docs`), Postman |
| **Version Control & Hosting** | Git & GitHub (branch/PR workflow), Vercel (Next.js frontend), Render/Azure (NestJS), Neon (PostgreSQL) |

---

## 10. Work Plan (Template Section 3.12)

| Member | Backend Modules (Existing + Final Enhancements) | Frontend Pages & Components | Due Week |
| --- | --- | --- | --- |
| **Umme Fahmida Sultana** (`23-52918-2`) | `auth`, `user`, `organization` + `[NEW]` `/auth/refresh`, `/auth/logout`, login user payload, `ownerUserId=me` filter | Next.js BFF `/api/auth/*`, `proxy.ts`, Landing (`/`), Login (`/login`), Register (`/register`), Profile & Privacy (`/profile`), Organizations (`/organizations`) | Week 1–3 |
| **Intisar Jaman Chowdhoury** (`23-52359-2`) | `opportunity`, `community-request`, `application`, `participation` + `[NEW]` `requesterId=me` filter | Opportunities (`/opportunities` w/ URL filters), Opportunity Detail (`/opportunities/[id]`), Community Requests (`/community-requests`), My Activities (`/my-activities` w/ completion modal) | Week 2–4 |
| **Shazzad Hossain Setu** (`23-52849-2`) | DB/Migrations, `verification`, `fraud-flag`, `audit-log`, `admin` + `[NEW]` `GET /verifications`, `GET /dashboard/summary`, Global Transform Interceptor, Seeder | AppShell layout, Role-Aware Dashboard (`/dashboard` w/ Recharts), Verification Queue (`/verifications`), Admin Console (`/admin/organizations`, `/admin/users`, `/admin/fraud-flags`, `/admin/audit-logs`), Dark Mode & Vercel deployment | Week 1–5 |
| **Emran Ahmed Tanzim** (`23-52867-2`) | `impact-passport`, `public-sharing`, `cause`, `skill` | Personal Impact Passport (`/impact-passport` w/ self-report & visibility toggles), Public Verification Passport (`/public/passport/[shareToken]`), Admin Catalogs (`/admin/catalogs`), Loading/Error/Empty QA & E2E verification | Week 3–5 |
| **All Members** | End-to-end integration tests, CORS hardening, fresh migration & rollback check | Full UI polish matching Figma, mobile responsiveness QA, live Vercel demo & Final Report | Week 6 |

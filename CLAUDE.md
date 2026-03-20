# OFFICE Builder Agent — Full Application Build

You are building the entire application. Implement ALL modules: database, backend, and frontend.

## Architecture Design
# SpendSpark — Architecture Design
### Version 1.0 | Status: Final | Prepared by OFFICE Architect Agent

---

## Table of Contents

1. [Technology Stack](#1-technology-stack)
2. [System Architecture](#2-system-architecture)
3. [Database Schema](#3-database-schema)
4. [API Structure](#4-api-structure)
5. [Work Breakdown](#5-work-breakdown)
6. [Shared Type Definitions](#6-shared-type-definitions)
7. [E2B Template Recommendation](#7-e2b-template-recommendation)

---

## 1. Technology Stack

All technology choices are grounded in the PRD requirements: a **webapp-first responsive PWA**, manual expense entry, social login (Google + Apple), animated dashboards, social leaderboards, background badge/recap generation, and no bank API integration. The stack prioritizes proven, well-supported libraries with strong TypeScript support and excellent Next.js ecosystem compatibility.

---

### 1.1 Frontend

| Concern | Choice | Version | Rationale |
|---|---|---|---|
| **Framework** | Next.js (App Router) | **16.x (Active LTS)** | Latest stable; Turbopack default; React 19.2; server components + route handlers in one project; Vercel-native |
| **Runtime** | React | **19.2** | Bundled with Next.js 16; concurrent features for smooth animations |
| **Language** | TypeScript | **5.x** | End-to-end type safety; shared types between front and back |
| **Styling** | Tailwind CSS | **v4.1** | CSS-first config (`@theme`); utility-first; pairs perfectly with the 8px grid and design token system in the Design Spec; smaller bundle |
| **UI Component Library** | shadcn/ui | **latest** | Radix UI primitives + Tailwind; unstyled by default so we can apply SpendSpark's design tokens; accessible (WCAG 2.1 AA out of the box) |
| **Charts** | Recharts | **2.x** | SVG-based, React-native, excellent donut/pie/bar support, animatable, server-side rendering compatible, small bundle (~150KB); ideal for mobile dashboards |
| **Animations** | Framer Motion | **11.x** | Best-in-class React animation library; spring physics for badge reveals, page transitions, progress bars; respects `prefers-reduced-motion` |
| **State Management** | Zustand | **4.x** | Lightweight global state for UI state (active period, nudge dismissals, streak cache); no boilerplate; no Redux overhead for this scale |
| **Server Data Fetching** | TanStack Query (React Query) | **5.x** | Client-side caching, background refetching, optimistic updates for expense log; pairs with Next.js server components |
| **Forms** | React Hook Form + Zod | **7.x / 3.x** | Performant form validation; Zod schemas shared between client validation and API server validation |
| **Image Export (Recap Card)** | html-to-image | **1.x** | Modern, maintained alternative to html2canvas; generates PNG from DOM nodes for the shareable Weekly Recap card |
| **Fonts** | next/font (Google + Local) | built-in | Self-hosted Inter + Cal Sans; eliminates FOUT and CLS |
| **PWA** | next-pwa | **5.x** | Service worker + manifest; offline caching of static assets and last dashboard data; installable on iOS/Android |
| **Date Handling** | date-fns | **3.x** | Lightweight, tree-shakeable; streak calculations, date range filtering, recap generation timing |

---

### 1.2 Backend

| Concern | Choice | Version | Rationale |
|---|---|---|---|
| **API Layer** | Next.js Route Handlers (App Router) | **16.x** | Co-located API routes; edge-compatible; eliminates a separate Express server; Server Actions for form mutations |
| **Runtime** | Node.js | **22.x LTS** | Active LTS; required for Prisma and BullMQ workers |
| **ORM** | Prisma ORM | **7.x** | TypeScript-first; Rust-free engine (v7) = faster cold starts on serverless; `prisma migrate` for schema management; excellent PostgreSQL support |
| **Validation** | Zod | **3.x** | Shared schema validation on both client and API; API request body parsing and type inference |
| **Background Jobs** | BullMQ | **5.x** | Redis-backed job queue; handles: weekly recap generation, leaderboard score recomputation, badge evaluation, streak reset checks. Runs on a separate Node.js worker process |
| **Auth** | Auth.js (NextAuth v5) | **5.x beta → stable** | Google OAuth 2.0 + Apple Sign-In providers; JWT sessions stored in httpOnly cookies; Prisma adapter for session persistence |
| **Rate Limiting** | @upstash/ratelimit + @upstash/redis | **2.x / 1.x** | Serverless-compatible sliding window rate limiter via Upstash Redis (HTTP-based, no persistent connection needed); runs in Next.js middleware |

---

### 1.3 Database

| Concern | Choice | Version | Rationale |
|---|---|---|---|
| **Database** | PostgreSQL | **16.x** | Rock-solid relational DB; excellent JSON support for badge metadata; row-level security; Prisma's first-class support |
| **Hosting** | Supabase (managed Postgres) | — | Full Postgres backend; built-in connection pooling (pgBouncer); daily automated backups; free tier for development; scales to 50k+ concurrent users via connection pooling |
| **Connection Pooling** | Supabase pgBouncer (transaction mode) | — | Prevents connection exhaustion in serverless Next.js; essential for Vercel deployment |
| **Caching** | Upstash Redis | — | Serverless Redis for rate limiting + leaderboard score cache + streak cache; HTTP API (no persistent connection) |

---

### 1.4 Authentication

| Concern | Choice | Detail |
|---|---|---|
| **Provider** | Auth.js v5 | Google OAuth 2.0 + Apple Sign-In |
| **Session strategy** | JWT (httpOnly cookie) | Access token in httpOnly cookie; refresh token rotated on each request |
| **Database adapter** | Prisma adapter for Auth.js | Sessions, accounts, verification tokens stored in PostgreSQL |
| **Apple Sign-In** | Apple provider (Auth.js built-in) | Requires Apple Developer account; private email relay supported |
| **CSRF protection** | Built-in via Auth.js | State parameter and PKCE on all OAuth flows |

---

### 1.5 File / Blob Storage

| Concern | Choice | Rationale |
|---|---|---|
| **User avatars** | Supabase Storage | S3-compatible; integrated with Supabase auth; 1GB free |
| **Recap card images** | Generated client-side (html-to-image) → downloaded/shared | No server storage needed; images generated in browser at share-time, never persisted server-side; reduces storage costs and privacy surface |
| **Badge icons** | Static files in Next.js `/public` | Badge SVG/PNG assets are static; served via CDN; no dynamic storage needed |

---

### 1.6 Background Job Processing

| Concern | Choice | Detail |
|---|---|---|
| **Queue** | BullMQ | Redis-backed, Node.js worker process separate from Next.js |
| **Broker** | Upstash Redis | Serverless-compatible Redis |
| **Jobs** | Weekly recap trigger (cron, Sunday 11 PM), Leaderboard score recomputation (every 1 hour), Badge evaluation (event-driven, triggered after expense/goal save), Streak reset checker (cron, daily 12 AM UTC) |

---

### 1.7 Hosting & Deployment

| Concern | Choice | Rationale |
|---|---|---|
| **Primary hosting** | Vercel | Native Next.js platform; edge network; zero-config deploys; preview environments per PR |
| **Database** | Supabase (managed) | Separate managed Postgres; not Vercel Postgres (less flexible) |
| **Worker process** | Railway.app or Render.com | BullMQ workers need a persistent Node.js process; Railway/Render are cost-effective for long-running workers; $5–7/month |
| **Redis** | Upstash (serverless) | Per-request pricing; no minimum cost; works with Vercel edge functions |
| **CI/CD** | GitHub Actions → Vercel | Automated tests on PR; Vercel preview deployments; `prisma migrate deploy` on merge to main |
| **Monitoring** | Vercel Analytics + Sentry | LCP/TTFB tracking; error tracking with source maps |

---

### 1.8 Key Third-Party Integrations

| Integration | SDK / Package | Purpose |
|---|---|---|
| Google OAuth | `next-auth/providers/google` | Social sign-in |
| Apple Sign-In | `next-auth/providers/apple` | Social sign-in |
| Supabase | `@supabase/supabase-js` | Storage (avatars) + DB connection pooling |
| Upstash Redis | `@upstash/redis`, `@upstash/ratelimit` | Rate limiting + job queue broker + leaderboard cache |
| BullMQ | `bullmq` | Background job processing |
| Prisma | `@prisma/client`, `prisma` | Database ORM |
| Sentry | `@sentry/nextjs` | Error monitoring |
| Vercel Analytics | `@vercel/analytics` | Performance + page view metrics |
| Posthog | `posthog-js` | Product analytics (funnels, retention, feature flags) |

---

## 2. System Architecture

### 2.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          CLIENT LAYER                                   │
│                                                                         │
│   ┌─────────────────────────────────────────────────────────────┐      │
│   │          Next.js 16 App (React 19 SPA/PWA)                  │      │
│   │                                                             │      │
│   │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │      │
│   │  │Dashboard │  │Expenses  │  │  Goals   │  │ Social   │   │      │
│   │  │  Page    │  │  Page    │  │  Page    │  │  Pages   │   │      │
│   │  └──────────┘  └──────────┘  └──────────┘  └──────────┘   │      │
│   │                                                             │      │
│   │  ┌──────────────────────────────────────────────────────┐   │      │
│   │  │   Zustand Store (UI state: period, nudges, streak)   │   │      │
│   │  └──────────────────────────────────────────────────────┘   │      │
│   │  ┌──────────────────────────────────────────────────────┐   │      │
│   │  │   TanStack Query (server data cache + mutations)     │   │      │
│   │  └──────────────────────────────────────────────────────┘   │      │
│   │  ┌──────────────────────────────────────────────────────┐   │      │
│   │  │   Service Worker (PWA: offline cache, sync queue)    │   │      │
│   │  └──────────────────────────────────────────────────────┘   │      │
│   └─────────────────────────────────────────────────────────────┘      │
└─────────────────────────┬───────────────────────────────────────────────┘
                          │ HTTPS / TLS 1.3
                          ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    NEXT.JS SERVER LAYER (Vercel Edge + Node.js)         │
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │  Next.js Middleware (Edge Runtime)                               │   │
│  │   - Auth session validation (Auth.js)                           │   │
│  │   - Rate limiting (@upstash/ratelimit — sliding window)         │   │
│  │   - Route protection (redirect unauthenticated → /login)        │   │
│  └────────────────────────────┬────────────────────────────────────┘   │
│                               │                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │  Route Handlers (Node.js Runtime)       /app/api/...            │   │
│  │                                                                  │   │
│  │   Auth          Expenses      Goals        Social                │   │
│  │   /auth/[...]   /expenses     /goals       /friends              │   │
│  │                 /expenses/:id /goals/:id   /leaderboard          │   │
│  │   Subscriptions Badges        Recap        Insights              │   │
│  │   /subscriptions /badges      /recaps      /insights             │   │
│  │                                                                  │   │
│  │   All handlers: Zod validation → Prisma ORM → Response          │   │
│  └────────────────────────────┬────────────────────────────────────┘   │
│                               │                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │  Server Actions (Next.js 16)                                     │   │
│  │   - Onboarding form submission                                   │   │
│  │   - Settings auto-save                                           │   │
│  │   - Nudge dismissal                                              │   │
│  └─────────────────────────────────────────────────────────────────┘   │
└─────────┬─────────────────────────┬───────────────────────────────────┘
          │                         │
          ▼                         ▼
┌──────────────────┐     ┌─────────────────────────────────────────────┐
│  Upstash Redis   │     │   Supabase (Managed PostgreSQL 16)           │
│  (Serverless)    │     │                                              │
│                  │     │   ┌─────────────────────────────────────┐   │
│  • Rate limit    │     │   │  Prisma ORM Layer                   │   │
│    counters      │     │   │   users, expenses, subscriptions,   │   │
│  • Leaderboard   │◄────┤   │   goals, badges, friends,           │   │
│    score cache   │     │   │   challenges, recaps, nudges        │   │
│  • BullMQ job    │     │   └─────────────────────────────────────┘   │
│    queue broker  │     │                                              │
│  • Streak cache  │     │   pgBouncer (connection pooling)             │
└──────────────────┘     └─────────────────────────────────────────────┘
          ▲
          │ BullMQ
          │
┌─────────────────────────────────────────────────────────────────────────┐
│                    WORKER LAYER (Railway.app — Node.js 22)              │
│                                                                         │
│   ┌─────────────────────────────────────────────────────────────────┐  │
│   │  BullMQ Workers                                                  │  │
│   │                                                                  │  │
│   │  ┌──────────────────┐   ┌──────────────────┐                   │  │
│   │  │  Badge Evaluator │   │  Leaderboard     │                   │  │
│   │  │  Worker          │   │  Score Worker    │                   │  │
│   │  │  (event-driven)  │   │  (every 1 hour)  │                   │  │
│   │  └──────────────────┘   └──────────────────┘                   │  │
│   │  ┌──────────────────┐   ┌──────────────────┐                   │  │
│   │  │  Weekly Recap    │   │  Streak Reset    │                   │  │
│   │  │  Generator       │   │  Checker         │                   │  │
│   │  │  (cron Sun 11pm) │   │  (cron daily     │                   │  │
│   │  └──────────────────┘   │   midnight UTC)  │                   │  │
│   │                         └──────────────────┘                   │  │
│   └─────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
```

---

### 2.2 Component Responsibilities & Boundaries

#### Next.js App Router (Vercel)
- **Responsibility:** All client-facing concerns: page rendering (server components + client components), API route handling, auth middleware, Server Actions for simple mutations.
- **Boundary:** Does NOT run long-lived processes or cron jobs; stateless per request.
- **Key modules:** `app/` (pages + layouts), `app/api/` (route handlers), `middleware.ts` (auth + rate limiting).

#### Auth.js v5 Layer
- **Responsibility:** OAuth flow orchestration (Google, Apple), session JWT creation/validation, token refresh, account linking.
- **Boundary:** Handles `/api/auth/[...nextauth]` routes exclusively; does NOT touch business logic.
- **Session data:** `userId`, `email`, `displayName`, `avatarUrl` embedded in JWT; verified in middleware.

#### Prisma ORM Layer
- **Responsibility:** All database reads and writes. Typed query builder with migration tracking.
- **Boundary:** Used only server-side (route handlers, server components, workers). Never imported in client components.
- **Singleton:** A single `PrismaClient` instance shared across the Node.js process (connection pool).

#### BullMQ Worker Layer (Railway)
- **Responsibility:** All async, non-blocking operations: badge evaluation, leaderboard scoring, streak resets, weekly recap generation.
- **Boundary:** Consumes jobs from Redis queues; writes results back to PostgreSQL; does NOT serve HTTP requests.
- **Isolation:** Separate deployment from Next.js; can be scaled independently.

#### Upstash Redis
- **Responsibility:** 
  1. Rate limiting counters (via @upstash/ratelimit sliding window)
  2. BullMQ job queue broker (serialized job data)
  3. Leaderboard score cache (pre-computed, refreshed hourly by worker)
  4. Streak count cache (updated on expense creation; source of truth is DB)
- **Boundary:** Cache-only; PostgreSQL is the authoritative source of truth for all data.

#### Supabase / PostgreSQL
- **Responsibility:** Authoritative storage for all user data: expenses, subscriptions, goals, badges, friendships, challenges.
- **Boundary:** Accessed only through Prisma (never raw SQL in application code except migrations).

---

### 2.3 Data Flow — Key User Journeys

#### A. Expense Creation (Critical Path — must be ≤1 second)

```
User taps "Save" on Add Expense form
       │
       ▼
Client: React Hook Form validates → Optimistic update (TanStack Query)
       │
       ▼
POST /api/expenses (Route Handler)
       │
       ├─ Middleware: Auth.js JWT validation + Rate limit check (Upstash)
       │
       ▼
Zod schema validation of request body
       │
       ▼
Prisma: INSERT INTO expenses + UPDATE streak (single transaction)
       │
       ├─ Enqueue BullMQ job: "evaluate-badges" { userId, trigger: "expense_created" }
       │
       ▼
Response: 201 { expense } → TanStack Query cache update → UI reflects new expense
       │
       ▼ (async, out of band)
BullMQ Worker: evaluates badge conditions → if earned: INSERT INTO user_badges
                                             → enqueue "badge-notification" event
                                             → client polls /api/badges/pending
```

#### B. Dashboard Load

```
User navigates to Dashboard
       │
       ▼
Next.js Server Component: GET session from Auth.js
       │
       ├─ Parallel data fetches (Prisma queries, server-side):
       │   • Aggregate expenses for current month (GROUP BY category)
       │   • Monthly budget utilization
       │   • Current streak count
       │   • Active nudge cards
       │   • Subscription total
       │
       ▼
HTML with pre-rendered skeleton + initial data sent to client
       │
       ▼
React hydrates; TanStack Query takes over for client-side refetches
       │
       ▼
Recharts animates in chart segments (600ms, respects prefers-reduced-motion)
```

#### C. Leaderboard Computation (Async)

```
Every 1 hour (BullMQ cron job):
       │
       ▼
Worker: For each active user, compute score:
       Score = (streak_days × 3) + (avg_goal_progress_pct × 2) + (badges_earned × 5)
       │
       ▼
Write scores to leaderboard_scores table in PostgreSQL
Write top N friends' scores to Upstash Redis cache (per user_id key)
       │
       ▼
Client: GET /api/leaderboard reads from Redis cache first
        Falls back to DB query if cache miss; returns "Updated X min ago" timestamp
```

---

### 2.4 Authentication & Authorization Flow

```
┌─────────────────────────────────────────────────────────┐
│  1. User clicks "Continue with Google"                   │
│     → Auth.js initiates OAuth with PKCE                 │
│     → Redirect to Google consent screen                 │
│                                                         │
│  2. Google redirects back with authorization code       │
│     → Auth.js exchanges code for access_token +         │
│       id_token                                          │
│     → Auth.js creates/finds User in PostgreSQL          │
│       (via Prisma adapter)                              │
│     → Auth.js creates Session JWT                       │
│     → JWT set as httpOnly, SameSite=Lax, Secure cookie  │
│                                                         │
│  3. Subsequent requests:                                │
│     middleware.ts (Edge) reads JWT cookie               │
│     → Validates signature                               │
│     → Extracts { userId, email, role } from payload     │
│     → Attaches to request context                       │
│     → If invalid/missing → 401 / redirect to /login     │
│                                                         │
│  4. Route Handler access:                               │
│     const session = await auth()  ← Auth.js helper     │
│     if (!session) return NextResponse.json({            │
│       error: 'UNAUTHORIZED' }, { status: 401 })         │
│     const userId = session.user.id                      │
│                                                         │
│  5. Authorization (row-level):                          │
│     All Prisma queries include WHERE userId = session.userId │
│     Users can ONLY read/write their own data            │
│     Friend data: only accessible after friendship confirmed │
│     Leaderboard: only friends' data visible             │
└─────────────────────────────────────────────────────────┘
```

---

### 2.5 Real-Time & Async Patterns

| Pattern | Mechanism | Used For |
|---|---|---|
| **Optimistic updates** | TanStack Query `useMutation` + `optimisticData` | Expense create/edit/delete; goal progress; subscription add |
| **Polling** | TanStack Query `refetchInterval: 30_000` | Badge notifications (poll `/api/badges/pending` every 30s) |
| **Background revalidation** | TanStack Query `staleTime` + `refetchOnWindowFocus` | Dashboard data refreshed when user returns to tab |
| **Async job queue** | BullMQ + Upstash Redis | Badge evaluation, leaderboard scoring, streak resets, recap generation |
| **Cron scheduling** | BullMQ `QueueScheduler` with `repeat` option | Weekly recap (Sun 11 PM), streak reset (daily midnight), leaderboard refresh (hourly) |
| **Service worker sync** | Background Sync API | Expense entries queued in IndexedDB when offline; synced via SW when connection restores |
| **Cache invalidation** | TanStack Query `queryClient.invalidateQueries` | After mutations; after badge poll returns new badge |

> **Note:** WebSockets / Server-Sent Events are NOT used in Phase 1. The polling approach (30s for badges, window-focus refetch for dashboard) is sufficient for the engagement patterns described in the PRD and avoids persistent connection costs on Vercel's serverless infrastructure. SSE can be added in Phase 2 for real-time challenge updates.

---

## 3. Database Schema

### 3.1 Schema Design Principles

- All primary keys are **UUIDs** (`gen_random_uuid()`) for security (non-enumerable) and distribution
- All tables include `created_at` and `updated_at` timestamps with triggers for auto-update
- Soft deletes are NOT used for user data (GDPR compliance — account deletion must be hard delete); `archived_at` is used only for subscriptions (business "cancel" ≠ delete)
- All monetary amounts stored as **INTEGER cents** (e.g., $9.99 = 999) to avoid floating-point errors
- `streak_days` and `leaderboard_scores` are denormalized caches updated by workers for performance

---

### 3.2 Complete SQL Schema

```sql
-- =============================================
-- EXTENSIONS
-- =============================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";  -- gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "pg_trgm";   -- trigram indexes for search

-- =============================================
-- ENUMS
-- =============================================

CREATE TYPE expense_category AS ENUM (
  'food_and_drink',
  'fashion',
  'entertainment',
  'transport',
  'subscriptions',
  'health_and_beauty',
  'travel_and_experiences',
  'education',
  'other'
);

CREATE TYPE billing_frequency AS ENUM (
  'weekly',
  'monthly',
  'annual'
);

CREATE TYPE challenge_status AS ENUM (
  'pending',    -- invited, not yet accepted
  'active',     -- both accepted, in progress
  'completed',  -- ended naturally (time elapsed)
  'declined',   -- challengee declined
  'cancelled'   -- challenger cancelled before start
);

CREATE TYPE friendship_status AS ENUM (
  'pending',    -- request sent, not accepted
  'accepted',   -- mutual friends
  'blocked'     -- one party blocked the other
);

CREATE TYPE nudge_type AS ENUM (
  'category_budget_50pct',
  'category_budget_80pct',
  'category_budget_exceeded',
  'food_delivery_high',
  'no_log_3_days',
  'month_over_month_increase',
  'subscription_renewal_3_days'
);

-- =============================================
-- CORE USER TABLE
-- (Auth.js Prisma Adapter creates: accounts, sessions, verification_tokens)
-- We extend with SpendSpark-specific fields
-- =============================================

CREATE TABLE users (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email                 TEXT UNIQUE NOT NULL,
  email_verified        TIMESTAMPTZ,
  display_name          TEXT NOT NULL DEFAULT '',
  username              TEXT UNIQUE,                    -- @username for friend search
  avatar_url            TEXT,                           -- Supabase Storage URL or OAuth avatar
  monthly_budget_cents  INTEGER DEFAULT NULL,           -- NULL = no budget set
  
  -- Gamification denormalized state (updated by workers)
  current_streak_days   INTEGER NOT NULL DEFAULT 0,
  longest_streak_days   INTEGER NOT NULL DEFAULT 0,
  last_log_date         DATE DEFAULT NULL,              -- Last calendar date with an expense
  total_badges_earned   INTEGER NOT NULL DEFAULT 0,
  
  -- Privacy settings
  leaderboard_visible   BOOLEAN NOT NULL DEFAULT TRUE,
  profile_public        BOOLEAN NOT NULL DEFAULT TRUE,
  
  -- Notification preferences
  weekly_recap_enabled  BOOLEAN NOT NULL DEFAULT TRUE,
  nudges_enabled        BOOLEAN NOT NULL DEFAULT TRUE,
  
  -- Onboarding
  onboarding_completed  BOOLEAN NOT NULL DEFAULT FALSE,
  
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auth.js required tables (managed by Prisma Adapter)
CREATE TABLE accounts (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type                TEXT NOT NULL,
  provider            TEXT NOT NULL,                    -- 'google' | 'apple'
  provider_account_id TEXT NOT NULL,
  refresh_token       TEXT,
  access_token        TEXT,
  expires_at          INTEGER,
  token_type          TEXT,
  scope               TEXT,
  id_token            TEXT,
  session_state       TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(provider, provider_account_id)
);

CREATE TABLE sessions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_token TEXT UNIQUE NOT NULL,
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires       TIMESTAMPTZ NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE verification_tokens (
  identifier  TEXT NOT NULL,
  token       TEXT UNIQUE NOT NULL,
  expires     TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (identifier, token)
);

-- =============================================
-- USER CATEGORY PREFERENCES
-- Selected during onboarding (step 2)
-- =============================================

CREATE TABLE user_category_preferences (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category    expense_category NOT NULL,
  budget_cents INTEGER DEFAULT NULL,                   -- Per-category budget limit
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, category)
);

-- =============================================
-- EXPENSES
-- Core entity — manual entry only (no bank API)
-- =============================================

CREATE TABLE expenses (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount_cents  INTEGER NOT NULL CHECK (amount_cents >= 0),
  category      expense_category NOT NULL DEFAULT 'other',
  description   TEXT,                                  -- Merchant name or freeform note
  expense_date  DATE NOT NULL DEFAULT CURRENT_DATE,    -- User-selected date (can be future)
  is_future     BOOLEAN GENERATED ALWAYS AS (expense_date > CURRENT_DATE) STORED,
  
  -- Auto-categorization metadata
  auto_category_suggested  expense_category,           -- What the system suggested
  category_was_overridden  BOOLEAN NOT NULL DEFAULT FALSE,
  
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================
-- SUBSCRIPTIONS
-- =============================================

CREATE TABLE subscriptions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name              TEXT NOT NULL,
  amount_cents      INTEGER NOT NULL CHECK (amount_cents > 0),
  frequency         billing_frequency NOT NULL DEFAULT 'monthly',
  next_renewal_date DATE NOT NULL,
  category          expense_category NOT NULL DEFAULT 'subscriptions',
  
  -- For quick-add from pre-populated list
  preset_service_id TEXT DEFAULT NULL,                 -- e.g., 'spotify', 'netflix'
  
  -- Soft cancel (archive, not delete)
  archived_at       TIMESTAMPTZ DEFAULT NULL,
  
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Computed monthly equivalent cents (for annual/weekly → monthly display)
-- Stored as a function, not a column, to avoid sync issues
CREATE OR REPLACE FUNCTION monthly_equivalent_cents(
  amount_cents INTEGER, freq billing_frequency
) RETURNS INTEGER AS $$
  SELECT CASE freq
    WHEN 'monthly' THEN amount_cents
    WHEN 'annual'  THEN ROUND(amount_cents::NUMERIC / 12)::INTEGER
    WHEN 'weekly'  THEN ROUND(amount_cents::NUMERIC * 52 / 12)::INTEGER
  END;
$$ LANGUAGE SQL IMMUTABLE;

-- =============================================
-- SAVINGS GOALS
-- =============================================

CREATE TABLE savings_goals (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name                TEXT NOT NULL,
  target_amount_cents INTEGER NOT NULL CHECK (target_amount_cents > 0),
  current_amount_cents INTEGER NOT NULL DEFAULT 0 CHECK (current_amount_cents >= 0),
  deadline            DATE DEFAULT NULL,
  icon_emoji          TEXT DEFAULT NULL,               -- e.g., '✈️'
  
  -- Milestone tracking (which milestones have been celebrated)
  milestone_25_at     TIMESTAMPTZ DEFAULT NULL,
  milestone_50_at     TIMESTAMPTZ DEFAULT NULL,
  milestone_75_at     TIMESTAMPTZ DEFAULT NULL,
  milestone_100_at    TIMESTAMPTZ DEFAULT NULL,
  
  -- Archive completed goals
  completed_at        TIMESTAMPTZ DEFAULT NULL,
  deleted_at          TIMESTAMPTZ DEFAULT NULL,        -- Soft delete for goals only (badge retention)
  
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Goal contributions log (for timeline/history)
CREATE TABLE goal_contributions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id           UUID NOT NULL REFERENCES savings_goals(id) ON DELETE CASCADE,
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount_cents      INTEGER NOT NULL CHECK (amount_cents > 0),
  contribution_date DATE NOT NULL DEFAULT CURRENT_DATE,
  note              TEXT DEFAULT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================
-- BADGES
-- =============================================

-- Master badge catalog (seeded, not user-created)
CREATE TABLE badge_definitions (
  id              TEXT PRIMARY KEY,                    -- e.g., 'week_warrior', 'first_log'
  name            TEXT NOT NULL,
  description     TEXT NOT NULL,
  icon_emoji      TEXT NOT NULL,
  category        TEXT NOT NULL,                       -- 'streak' | 'milestone' | 'social' | ...
  unlock_condition TEXT NOT NULL,                      -- Human-readable for display
  sort_order      INTEGER NOT NULL DEFAULT 0
);

-- User badge awards
CREATE TABLE user_badges (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  badge_id        TEXT NOT NULL REFERENCES badge_definitions(id),
  earned_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- Notification state
  notification_shown BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE(user_id, badge_id)                           -- Cannot earn same badge twice
);

-- =============================================
-- SOCIAL: FRIENDSHIPS
-- =============================================

CREATE TABLE friendships (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  addressee_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status          friendship_status NOT NULL DEFAULT 'pending',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- Prevent duplicate pairs or self-friendship
  CHECK (requester_id <> addressee_id),
  UNIQUE(requester_id, addressee_id)
);

-- =============================================
-- SOCIAL: FRIEND CHALLENGES
-- =============================================

CREATE TABLE challenges (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  challenger_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  challengee_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status          challenge_status NOT NULL DEFAULT 'pending',
  challenge_type  TEXT NOT NULL DEFAULT '7_day_streak',  -- Extensible for future types
  start_date      DATE,
  end_date        DATE,
  
  -- Results
  winner_id       UUID REFERENCES users(id) ON DELETE SET NULL,
  
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (challenger_id <> challengee_id)
);

-- Daily check-ins for challenges
CREATE TABLE challenge_check_ins (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id    UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  check_in_date   DATE NOT NULL,
  has_logged      BOOLEAN NOT NULL DEFAULT FALSE,      -- Did they log an expense this day?
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(challenge_id, user_id, check_in_date)
);

-- =============================================
-- LEADERBOARD SCORES (Denormalized, worker-maintained)
-- =============================================

CREATE TABLE leaderboard_scores (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE UNIQUE,
  score           INTEGER NOT NULL DEFAULT 0,
  streak_component     INTEGER NOT NULL DEFAULT 0,
  goal_component       INTEGER NOT NULL DEFAULT 0,
  badge_component      INTEGER NOT NULL DEFAULT 0,
  score_week      TEXT NOT NULL,                       -- 'YYYY-WW' (ISO week identifier)
  previous_score  INTEGER DEFAULT NULL,                -- Last week's score for trend indicator
  computed_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================
-- WEEKLY RECAPS (Generated by worker, stored for 4-week archive)
-- =============================================

CREATE TABLE weekly_recaps (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  week_start_date     DATE NOT NULL,
  week_end_date       DATE NOT NULL,
  total_spend_cents   INTEGER NOT NULL DEFAULT 0,
  top_category        expense_category,
  top_category_cents  INTEGER DEFAULT 0,
  streak_at_time      INTEGER NOT NULL DEFAULT 0,
  badges_earned       TEXT[] DEFAULT '{}',             -- Array of badge_ids earned that week
  insight_text        TEXT,                            -- Computed insight sentence
  
  -- Notification state
  viewed_at           TIMESTAMPTZ DEFAULT NULL,
  
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, week_start_date)
);

-- =============================================
-- SPENDING NUDGES (Per-user, per-period dismissal tracking)
-- =============================================

CREATE TABLE nudge_dismissals (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  nudge_type      nudge_type NOT NULL,
  dismissed_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  period_key      TEXT NOT NULL,                       -- 'YYYY-MM' for monthly nudges
  UNIQUE(user_id, nudge_type, period_key)
);

-- =============================================
-- INVITE LINKS
-- =============================================

CREATE TABLE invite_links (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token           TEXT UNIQUE NOT NULL,                -- Random 12-char token
  expires_at      TIMESTAMPTZ NOT NULL,                -- 7 days
  used_by         UUID REFERENCES users(id),
  used_at         TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================
-- AUTO-UPDATE TRIGGERS
-- =============================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to all tables with updated_at
CREATE TRIGGER users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER accounts_updated_at BEFORE UPDATE ON accounts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER sessions_updated_at BEFORE UPDATE ON sessions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER expenses_updated_at BEFORE UPDATE ON expenses
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER subscriptions_updated_at BEFORE UPDATE ON subscriptions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER savings_goals_updated_at BEFORE UPDATE ON savings_goals
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER friendships_updated_at BEFORE UPDATE ON friendships
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER challenges_updated_at BEFORE UPDATE ON challenges
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
```

---

### 3.3 Index Strategy

```sql
-- =============================================
-- PERFORMANCE INDEXES
-- =============================================

-- users: username search (friend discovery), email lookup
CREATE INDEX idx_users_username ON users USING gin (username gin_trgm_ops);
CREATE INDEX idx_users_email ON users (email);

-- expenses: the most-queried table — per-user date-range aggregations
CREATE INDEX idx_expenses_user_date ON expenses (user_id, expense_date DESC);
CREATE INDEX idx_expenses_user_category ON expenses (user_id, category);
CREATE INDEX idx_expenses_user_created ON expenses (user_id, created_at DESC);
-- Composite for dashboard aggregation queries (covering index)
CREATE INDEX idx_expenses_dashboard ON expenses (user_id, expense_date, category, amount_cents);

-- subscriptions: per-user active subscriptions, renewal alerts
CREATE INDEX idx_subscriptions_user_active ON subscriptions (user_id, next_renewal_date)
  WHERE archived_at IS NULL;
CREATE INDEX idx_subscriptions_renewal ON subscriptions (next_renewal_date)
  WHERE archived_at IS NULL;

-- savings_goals: per-user active goals
CREATE INDEX idx_goals_user_active ON savings_goals (user_id, created_at)
  WHERE completed_at IS NULL AND deleted_at IS NULL;

-- goal_contributions: per-goal timeline
CREATE INDEX idx_contributions_goal ON goal_contributions (goal_id, contribution_date DESC);

-- user_badges: per-user collection, unshown notifications
CREATE INDEX idx_user_badges_user ON user_badges (user_id, earned_at DESC);
CREATE INDEX idx_user_badges_unshown ON user_badges (user_id)
  WHERE notification_shown = FALSE;

-- friendships: bidirectional lookup (requester OR addressee)
CREATE INDEX idx_friendships_requester ON friendships (requester_id, status);
CREATE INDEX idx_friendships_addressee ON friendships (addressee_id, status);

-- leaderboard_scores: per-user lookup (unique already indexed)
CREATE INDEX idx_leaderboard_score ON leaderboard_scores (score DESC);
CREATE INDEX idx_leaderboard_week ON leaderboard_scores (score_week, score DESC);

-- weekly_recaps: per-user, most recent first
CREATE INDEX idx_recaps_user ON weekly_recaps (user_id, week_start_date DESC);
CREATE INDEX idx_recaps_unviewed ON weekly_recaps (user_id)
  WHERE viewed_at IS NULL;

-- nudge_dismissals: per-user, per-period
CREATE INDEX idx_nudge_dismissals_user ON nudge_dismissals (user_id, period_key);

-- challenges: per-participant lookup
CREATE INDEX idx_challenges_challenger ON challenges (challenger_id, status);
CREATE INDEX idx_challenges_challengee ON challenges (challengee_id, status);

-- invite_links: token lookup
CREATE INDEX idx_invite_links_token ON invite_links (token);

-- user_category_preferences
CREATE INDEX idx_user_category_prefs ON user_category_preferences (user_id);
```

**Index rationale summary:**
- `idx_expenses_dashboard` is a **covering index** that satisfies the most common dashboard aggregation query without a table heap fetch
- Partial indexes on `subscriptions` (`WHERE archived_at IS NULL`) and `savings_goals` (`WHERE completed_at IS NULL AND deleted_at IS NULL`) reduce index size and keep only actionable records hot in memory
- Trigram index (`pg_trgm`) on `username` enables `ILIKE '%search%'` for friend discovery at acceptable performance
- Bidirectional friendship indexes are essential since a friendship row can be found by either participant

---

### 3.4 Entity Relationship Summary

```
users ──────────────────────────── accounts (1:many — OAuth providers)
  │                                sessions (1:many — active sessions)
  │
  ├──── expenses (1:many — user's expense log)
  │
  ├──── subscriptions (1:many — user's subscriptions)
  │
  ├──── savings_goals (1:many)
  │         └──── goal_contributions (1:many — contributions per goal)
  │
  ├──── user_badges (1:many — awarded badges)
  │         └──── badge_definitions (many:1 — badge catalog reference)
  │
  ├──── user_category_preferences (1:many — selected categories + budgets)
  │
  ├──── leaderboard_scores (1:1 — current week score)
  │
  ├──── weekly_recaps (1:many — 4-week archive)
  │
  ├──── nudge_dismissals (1:many — dismissed nudge tracking)
  │
  ├──── invite_links (1:many — generated invite links)
  │
  ├──── friendships AS requester (1:many)
  ├──── friendships AS addressee (1:many)
  │
  ├──── challenges AS challenger (1:many)
  └──── challenges AS challengee (1:many)
             └──── challenge_check_ins (1:many — daily logs per participant)
```

---

### 3.5 Migration Strategy

| Stage | Tool | Approach |
|---|---|---|
| **Schema creation** | `prisma migrate dev` | Generates SQL migration files from `schema.prisma`; applied locally and to staging |
| **Production deploy** | `prisma migrate deploy` | Run in GitHub Actions CD step before new Next.js deployment; non-destructive migrations only |
| **Seed data** | `prisma db seed` | Seeds `badge_definitions` catalog and preset subscription list |
| **Rollback** | Manual SQL revert scripts | Generated alongside each migration; stored in `prisma/migrations/rollbacks/` |
| **Zero-downtime** | Expand-then-contract pattern | Additive changes first; old columns deprecated over 2 deploy cycles before removal |

---

## 4. API Structure

### 4.1 Design Principles

- **REST-style Route Handlers** at `/app/api/` (not GraphQL — simpler, sufficient for this use case)
- All routes require authentication except: `/api/auth/[...nextauth]`, `/api/invite/[token]` (public invite link lookup)
- All request bodies validated with **Zod** before any DB access
- All responses follow a consistent envelope format
- **HTTP status codes** are semantic (201 for create, 204 for delete, 422 for validation error, 429 for rate limit)

### 4.2 Standard Response Envelope

```typescript
// Success
{ "data": T, "meta"?: { pagination?: PaginationMeta } }

// Error
{
  "error": {
    "code": string,      // Machine-readable: "VALIDATION_ERROR", "NOT_FOUND", etc.
    "message": string,   // Human-readable description
    "field"?: string     // For validation errors — which field failed
  }
}
```

### 4.3 Pagination Format (list endpoints)

```typescript
{
  "data": T[],
  "meta": {
    "pagination": {
      "page": number,
      "pageSize": number,
      "total": number,
      "totalPages": number,
      "hasNextPage": boolean
    }
  }
}
```

---

### 4.4 Authentication Middleware Pattern

Every protected route handler follows this pattern:

```typescript
// app/api/expenses/route.ts
import { auth } from '@/auth'
import { checkRateLimit } from '@/lib/rate-limit'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  // 1. Auth check
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
      { status: 401 }
    )
  }

  // 2. Rate limit check (via Upstash middleware — handled in middleware.ts for most routes)
  // Route-level rate limit only for high-sensitivity endpoints

  // 3. Parse + validate request
  // 4. Prisma query scoped to session.user.id
  // 5. Return response
}
```

---

### 4.5 Rate Limiting Strategy

Implemented in `middleware.ts` via `@upstash/ratelimit`:

| Endpoint Group | Algorithm | Limit | Window |
|---|---|---|---|
| `POST /api/expenses` | Sliding window | 60 req | per minute per user |
| `POST /api/subscriptions` | Sliding window | 20 req | per minute per user |
| `POST /api/goals` | Sliding window | 10 req | per minute per user |
| `GET /api/leaderboard` | Sliding window | 30 req | per minute per user |
| `POST /api/friends` (friend add) | Fixed window | 10 req | per hour per user |
| `POST /api/challenges` | Fixed window | 5 req | per hour per user |
| `POST /api/invite` (link generation) | Fixed window | 3 req | per day per user |
| All other `GET` | Sliding window | 120 req | per minute per user |
| Auth routes (`/api/auth/*`) | Fixed window | 10 req | per 5 min per IP |

Rate limit response:
```json
{ "error": { "code": "RATE_LIMITED", "message": "Too many requests. Please wait before trying again." } }
// HTTP 429 + Retry-After header
```

---

### 4.6 Full API Endpoint Reference

#### Authentication
```
POST   /api/auth/[...nextauth]    — Auth.js handler (Google + Apple OAuth)
DELETE /api/auth/session          — Sign out (clears httpOnly cookie)
```

#### Users & Profile
```
GET    /api/users/me                    — Get current user profile
PATCH  /api/users/me                    — Update display name, monthly budget, avatar URL
DELETE /api/users/me                    — Delete account + all data (GDPR)
GET    /api/users/me/stats              — Aggregated stats: total expenses, badges count, streak
PATCH  /api/users/me/settings           — Update privacy settings, notification preferences
GET    /api/users/search?q={username}   — Search users by username (friend discovery)
```

#### Onboarding
```
POST   /api/onboarding/complete         — Mark onboarding complete, set categories, trigger welcome badge
```

#### Expenses
```
GET    /api/expenses                    — List expenses (paginated, filterable)
POST   /api/expenses                    — Create expense
GET    /api/expenses/:id                — Get single expense
PATCH  /api/expenses/:id                — Update expense
DELETE /api/expenses/:id                — Delete expense
GET    /api/expenses/summary            — Aggregated totals by category + period
GET    /api/expenses/autocategorize?q={text} — Get auto-category suggestion for description
```

#### Subscriptions
```
GET    /api/subscriptions               — List active subscriptions
POST   /api/subscriptions               — Create subscription
GET    /api/subscriptions/:id           — Get single subscription
PATCH  /api/subscriptions/:id           — Update subscription
DELETE /api/subscriptions/:id           — Archive (cancel) subscription
GET    /api/subscriptions/summary       — Monthly total, annual total, renewal alerts
GET    /api/subscriptions/presets       — Pre-populated common services list
```

#### Savings Goals
```
GET    /api/goals                       — List active + completed goals
POST   /api/goals                       — Create savings goal
GET    /api/goals/:id                   — Get single goal with contributions
PATCH  /api/goals/:id                   — Update goal (name, target, deadline)
DELETE /api/goals/:id                   — Soft-delete goal
POST   /api/goals/:id/contributions     — Add progress contribution
DELETE /api/goals/:id/contributions/:cid — Remove a contribution
```

#### Gamification
```
GET    /api/badges                      — Get all badge definitions + user earned status
GET    /api/badges/pending              — Get badges earned but not yet shown (for polling)
PATCH  /api/badges/:badgeId/shown       — Mark badge notification as shown
GET    /api/streak                      — Get current streak + streak history
```

#### Social — Friends
```
GET    /api/friends                     — List accepted friends
POST   /api/friends/request             — Send friend request (by userId)
GET    /api/friends/requests            — List incoming pending requests
PATCH  /api/friends/requests/:id        — Accept or decline friend request
DELETE /api/friends/:friendshipId       — Remove friend
```

#### Social — Leaderboard
```
GET    /api/leaderboard                 — Friends leaderboard (current user + friends ranked by score)
```

#### Social — Challenges
```
GET    /api/challenges                  — List active + past challenges
POST   /api/challenges                  — Send a challenge
PATCH  /api/challenges/:id/respond      — Accept or decline challenge
GET    /api/challenges/:id              — Get challenge detail + check-in grid
```

#### Social — Invite Links
```
POST   /api/invite                      — Generate invite link
GET    /api/invite/:token               — Validate invite link (public)
POST   /api/invite/:token/accept        — Accept invite link (creates friendship after signup)
```

#### Weekly Recaps
```
GET    /api/recaps                      — List recaps (last 4 weeks)
GET    /api/recaps/:id                  — Get specific recap
PATCH  /api/recaps/:id/viewed           — Mark recap as viewed
```

#### Insights / Nudges
```
GET    /api/insights                    — Get active nudge cards for current user
DELETE /api/insights/:nudgeType         — Dismiss a nudge (records dismissal)
```

---

### 4.7 Key Request / Response Shapes

#### `POST /api/expenses` — Create Expense

**Request:**
```typescript
{
  amount_cents: number,          // Required. Must be > 0. Max: 99_999_99 ($99,999.99)
  category: ExpenseCategory,     // Required. One of the enum values
  description?: string,          // Optional. Max 100 chars
  expense_date?: string,         // Optional. ISO 8601 date string. Defaults to today
  auto_category_suggested?: ExpenseCategory,  // What system suggested (for analytics)
  category_was_overridden?: boolean           // Did user change the suggestion?
}
```

**Response 201:**
```typescript
{
  "data": {
    "id": "uuid",
    "user_id": "uuid",
    "amount_cents": 4750,
    "category": "fashion",
    "description": "Zara",
    "expense_date": "2025-01-13",
    "is_future": false,
    "auto_category_suggested": "fashion",
    "category_was_overridden": false,
    "created_at": "2025-01-13T14:32:00Z",
    "updated_at": "2025-01-13T14:32:00Z"
  }
}
```

#### `GET /api/expenses` — List Expenses (Filtered + Paginated)

**Query Parameters:**
```
?page=1
&pageSize=20
&category=food_and_drink,fashion  (comma-separated)
&startDate=2025-01-01              (ISO date)
&endDate=2025-01-31                (ISO date)
&minAmount=100                     (cents)
&maxAmount=50000                   (cents)
&sortBy=expense_date               (expense_date | created_at | amount_cents)
&sortDir=desc                      (asc | desc)
```

**Response 200:**
```typescript
{
  "data": Expense[],
  "meta": {
    "pagination": { "page": 1, "pageSize": 20, "total": 47, "totalPages": 3, "hasNextPage": true }
  }
}
```

#### `GET /api/expenses/summary` — Dashboard Aggregation

**Query Parameters:**
```
?period=monthly                    (weekly | monthly | custom)
&startDate=2025-01-01              (required for custom)
&endDate=2025-01-31                (required for custom)
```

**Response 200:**
```typescript
{
  "data": {
    "period": "monthly",
    "start_date": "2025-01-01",
    "end_date": "2025-01-31",
    "total_spend_cents": 124780,
    "monthly_budget_cents": 200000,
    "budget_utilization_pct": 62.4,
    "by_category": [
      {
        "category": "food_and_drink",
        "total_cents": 41200,
        "pct_of_total": 33.0,
        "pct_of_budget": 16.5,
        "budget_cents": 50000,
        "transaction_count": 12
      }
      // ... other categories
    ],
    "daily_trend": [
      { "date": "2025-01-01", "total_cents": 3200 },
      { "date": "2025-01-02", "total_cents": 0 }
      // ... 31 days
    ]
  }
}
```

#### `POST /api/goals/:id/contributions` — Add Goal Progress

**Request:**
```typescript
{
  amount_cents: number,          // Required. Must be > 0
  contribution_date?: string,    // Optional. Defaults to today
  note?: string                  // Optional. Max 100 chars
}
```

**Response 201:**
```typescript
{
  "data": {
    "contribution": {
      "id": "uuid",
      "goal_id": "uuid",
      "amount_cents": 15000,
      "contribution_date": "2025-01-13",
      "created_at": "2025-01-13T14:32:00Z"
    },
    "goal": {
      "id": "uuid",
      "current_amount_cents": 150000,
      "target_amount_cents": 300000,
      "progress_pct": 50.0,
      "milestone_crossed": "50"     // null | "25" | "50" | "75" | "100"
    }
  }
}
```

#### `GET /api/leaderboard` — Friend Leaderboard

**Response 200:**
```typescript
{
  "data": {
    "scores": [
      {
        "rank": 1,
        "user": {
          "id": "uuid",
          "display_name": "Priya K.",
          "username": "priyak",
          "avatar_url": "https://..."
        },
        "score": 142,
        "streak_days": 14,
        "trend": "up",             // "up" | "down" | "same"
        "is_current_user": false
      }
      // ...
    ],
    "current_user_rank": 3,
    "computed_at": "2025-01-13T13:00:00Z",
    "score_week": "2025-03"
  }
}
```

#### `GET /api/badges` — Badge Collection

**Response 200:**
```typescript
{
  "data": {
    "earned": [
      {
        "badge_id": "first_log",
        "name": "First Log",
        "description": "You logged your first expense!",
        "icon_emoji": "📝",
        "category": "milestone",
        "earned_at": "2025-01-13T14:32:00Z"
      }
    ],
    "locked": [
      {
        "badge_id": "week_warrior",
        "name": "Week Warrior",
        "description": "Log expenses 7 days in a row",
        "icon_emoji": "🔥🔥",
        "category": "streak",
        "unlock_condition": "Log expenses for 7 consecutive days"
      }
    ],
    "total_earned": 3,
    "total_available": 17
  }
}
```

---

### 4.8 Error Codes Reference

| HTTP Status | Code | When Used |
|---|---|---|
| 400 | `BAD_REQUEST` | Malformed request body (non-JSON, missing required fields) |
| 401 | `UNAUTHORIZED` | Missing or invalid session |
| 403 | `FORBIDDEN` | Authenticated but not permitted (e.g., accessing another user's data) |
| 404 | `NOT_FOUND` | Resource doesn't exist or doesn't belong to the user |
| 409 | `CONFLICT` | Duplicate resource (e.g., same badge already earned, duplicate username) |
| 422 | `VALIDATION_ERROR` | Request body fails Zod schema validation; `field` included |
| 429 | `RATE_LIMITED` | Too many requests; `Retry-After` header included |
| 500 | `INTERNAL_ERROR` | Unexpected server error; ID logged for support lookup |
| 503 | `SERVICE_UNAVAILABLE` | Database or Redis temporarily unreachable |

---

## 5. Work Breakdown

### 5.1 Module Overview

SpendSpark is broken into **7 discrete modules** (layers), each with a clear ownership boundary. Each developer agent handles one or more modules in dependency order.

```
┌─────────────────────────────────────────────────────────────┐
│  Module 7: Worker Layer (badge eval, leaderboard, recaps)   │
├─────────────────────────────────────────────────────────────┤
│  Module 6: Social Layer (friends, leaderboard, challenges)  │
├─────────────────────────────────────────────────────────────┤
│  Module 5: Gamification Layer (badges, streaks, recap card) │
├─────────────────────────────────────────────────────────────┤
│  Module 4: Feature Layer (subscriptions, goals, insights)   │
├─────────────────────────────────────────────────────────────┤
│  Module 3: API Layer (all route handlers + Zod validation)  │
├─────────────────────────────────────────────────────────────┤
│  Module 2: Frontend Layer (all pages + components + state)  │
├─────────────────────────────────────────────────────────────┤
│  Module 1: Foundation Layer (DB, auth, infra, shared types) │
└─────────────────────────────────────────────────────────────┘
```

---

### 5.2 Module Definitions & Developer Agent Assignment

---

#### MODULE 1 — Foundation Layer
**Handles:** Database setup, Auth.js config, Prisma schema + migrations, shared utilities, project scaffolding, environment config, middleware (auth + rate limiting), CI/CD pipeline

**Files owned:**
```
prisma/schema.prisma
prisma/migrations/
prisma/seed.ts
auth.ts                        (Auth.js config)
middleware.ts                  (auth guard + rate limiting)
lib/prisma.ts                  (singleton PrismaClient)
lib/rate-limit.ts              (Upstash ratelimit helpers)
lib/auth-helpers.ts            (session extraction helpers)
types/                         (all shared TypeScript types)
.env.example
.github/workflows/
```

**Complexity:** High — all other modules depend on this. Must be completed first.
**Estimated effort:** 3–4 days

---

#### MODULE 2 — Frontend Layer
**Handles:** All Next.js pages, layouts, navigation, design system implementation (Tailwind tokens, shadcn/ui component wrappers), Zustand store, TanStack Query setup, PWA config, animation system (Framer Motion), responsive layouts

**Files owned:**
```
app/layout.tsx
app/(auth)/page.tsx            (landing/login)
app/(auth)/onboarding/page.tsx
app/(app)/layout.tsx           (main app with bottom nav)
app/(app)/dashboard/page.tsx
app/(app)/expenses/page.tsx
app/(app)/subscriptions/page.tsx
app/(app)/goals/page.tsx
app/(app)/profile/page.tsx
app/(app)/friends/page.tsx
app/(app)/settings/page.tsx
components/ui/                 (shadcn/ui wrappers with design tokens)
components/layout/             (bottom nav, sidebar, header)
components/charts/             (Recharts wrappers: DonutChart, BarChart, ProgressBar)
components/modals/             (AddExpenseSheet, BadgeAwardOverlay, etc.)
store/                         (Zustand stores)
lib/query-client.ts            (TanStack Query setup)
public/manifest.json           (PWA manifest)
```

**Complexity:** High — most user-visible work; must implement all Design Spec components
**Estimated effort:** 6–8 days
**Dependency:** Module 1 (shared types + auth hooks)

---

#### MODULE 3 — API Layer
**Handles:** All Route Handlers (REST endpoints), Zod request/response schemas, error handling middleware, API unit tests

**Files owned:**
```
app/api/users/me/route.ts
app/api/users/me/stats/route.ts
app/api/users/me/settings/route.ts
app/api/users/search/route.ts
app/api/onboarding/complete/route.ts
app/api/expenses/route.ts
app/api/expenses/[id]/route.ts
app/api/expenses/summary/route.ts
app/api/expenses/autocategorize/route.ts
app/api/subscriptions/route.ts
app/api/subscriptions/[id]/route.ts
app/api/subscriptions/summary/route.ts
app/api/subscriptions/presets/route.ts
app/api/goals/route.ts
app/api/goals/[id]/route.ts
app/api/goals/[id]/contributions/route.ts
app/api/goals/[id]/contributions/[cid]/route.ts
app/api/badges/route.ts
app/api/badges/pending/route.ts
app/api/badges/[badgeId]/shown/route.ts
app/api/streak/route.ts
app/api/insights/route.ts
app/api/insights/[nudgeType]/route.ts
app/api/recaps/route.ts
app/api/recaps/[id]/route.ts
app/api/recaps/[id]/viewed/route.ts
lib/validation/                (Zod schemas for all endpoints)
lib/auto-categorize.ts         (keyword matching engine)
lib/errors.ts                  (standardized error response helpers)
```

**Complexity:** Medium-High — many endpoints; straightforward CRUD but requires careful Zod + Prisma integration
**Estimated effort:** 4–5 days
**Dependency:** Module 1 (Prisma schema + auth)

---

#### MODULE 4 — Feature Layer (Subscriptions + Goals + Insights)
**Handles:** Business logic for subscriptions (monthly equivalent calculation, renewal alerts), savings goals (milestone detection, timeline estimation), nudge generation logic, auto-categorization keyword engine

**Files owned:**
```
lib/subscriptions.ts           (monthly equivalent calc, renewal detection)
lib/goals.ts                   (milestone detection, pace estimation, completion logic)
lib/insights.ts                (nudge trigger evaluation, nudge generation)
lib/auto-categorize.ts         (keyword → category mapping, shared with API layer)
lib/streak.ts                  (streak calculation, last_log_date logic)
```

**Complexity:** Medium — pure business logic, highly testable
**Estimated effort:** 2–3 days
**Dependency:** Module 1 (types + Prisma)

---

#### MODULE 5 — Gamification Layer (Badges + Streaks + Recap Card)
**Handles:** Badge definitions seed data, badge evaluation conditions (all 17 badges), streak tracking logic, weekly recap data assembly, recap card visual component (html-to-image)

**Files owned:**
```
lib/badges/evaluate.ts         (badge condition checking per trigger type)
lib/badges/catalog.ts          (all badge definitions + conditions)
lib/badges/triggers.ts         (trigger types: expense_created, goal_milestone, etc.)
lib/recap/generate.ts          (weekly recap data assembly + insight text generation)
components/recap/RecapCard.tsx (shareable card component — html-to-image source element)
prisma/seed/badges.ts          (badge_definitions seed data)
```

**Complexity:** Medium — badge logic is rule-based; all conditions are in the PRD badge catalog
**Estimated effort:** 2–3 days
**Dependency:** Modules 1, 3, 4

---

#### MODULE 6 — Social Layer (Friends + Leaderboard + Challenges)
**Handles:** Friendship CRUD (request/accept/decline/remove), leaderboard score computation algorithm, friend challenge flow (create/accept/check-in), invite link generation and validation

**Files owned:**
```
app/api/friends/route.ts
app/api/friends/request/route.ts
app/api/friends/requests/route.ts
app/api/friends/requests/[id]/route.ts
app/api/friends/[friendshipId]/route.ts
app/api/leaderboard/route.ts
app/api/challenges/route.ts
app/api/challenges/[id]/route.ts
app/api/challenges/[id]/respond/route.ts
app/api/invite/route.ts
app/api/invite/[token]/route.ts
app/api/invite/[token]/accept/route.ts
lib/leaderboard.ts             (score formula, friend score retrieval)
lib/challenges.ts              (challenge state machine, check-in logic)
lib/invites.ts                 (token generation, expiry checking)
```

**Complexity:** Medium-High — bidirectional friendship queries, leaderboard score formula, challenge state machine
**Estimated effort:** 3–4 days
**Dependency:** Module 1, 3

---

#### MODULE 7 — Worker Layer (BullMQ Background Jobs)
**Handles:** Separate Node.js process on Railway; all BullMQ workers: badge evaluator, leaderboard scorer, streak reset checker, weekly recap generator; queue definitions + cron scheduling

**Files owned:**
```
workers/
  index.ts                     (worker process entrypoint)
  queues.ts                    (queue definitions + cron schedules)
  badge-evaluator.ts           (consumes badge-eval jobs)
  leaderboard-scorer.ts        (cron: hourly score recomputation)
  streak-reset.ts              (cron: daily streak reset checker)
  recap-generator.ts           (cron: Sunday 11 PM recap creation)
lib/queue.ts                   (BullMQ queue client, shared with API)
Dockerfile.worker              (Railway deployment)
```

**Complexity:** Medium — BullMQ is well-documented; logic reuses lib/ from other modules
**Estimated effort:** 2–3 days
**Dependency:** All other modules (consumes their lib/ business logic)

---

### 5.3 Build Order & Dependencies

```
Module 1 (Foundation)
    │
    ├──► Module 2 (Frontend)    ← parallel with Modules 3, 4
    ├──► Module 3 (API)         ← parallel with Modules 2, 4
    └──► Module 4 (Feature Logic)
              │
              ├──► Module 5 (Gamification)   ← depends on 1,3,4
              ├──► Module 6 (Social)         ← depends on 1,3
              └──► Module 7 (Workers)        ← depends on all
```

**Week 1:** Module 1 (all agents blocked until this is done)
**Week 2:** Modules 2, 3, 4 in parallel (3 developer agents)
**Week 3:** Modules 5, 6 in parallel; Module 7 starts
**Week 4:** Module 7 complete; integration testing; QA pass

---

### 5.4 Complexity Summary

| Module | Complexity | Effort | Risk |
|---|---|---|---|
| 1 — Foundation | High | 3–4 days | Medium (schema changes cascade everywhere) |
| 2 — Frontend | High | 6–8 days | High (animation complexity, responsive design, PWA) |
| 3 — API | Medium-High | 4–5 days | Low (well-defined, testable) |
| 4 — Feature Logic | Medium | 2–3 days | Low (pure functions, unit-testable) |
| 5 — Gamification | Medium | 2–3 days | Low (rule-based badge conditions) |
| 6 — Social | Medium-High | 3–4 days | Medium (bidirectional data, privacy rules) |
| 7 — Workers | Medium | 2–3 days | Medium (async reliability, cron accuracy) |

---

## 6. Shared Type Definitions

These TypeScript types are defined in `types/index.ts` and imported by both client and server code. They form the contract between all layers.

```typescript
// ============================================
// ENUMS
// ============================================

export enum ExpenseCategory {
  FOOD_AND_DRINK = 'food_and_drink',
  FASHION = 'fashion',
  ENTERTAINMENT = 'entertainment',
  TRANSPORT = 'transport',
  SUBSCRIPTIONS = 'subscriptions',
  HEALTH_AND_BEAUTY = 'health_and_beauty',
  TRAVEL_AND_EXPERIENCES = 'travel_and_experiences',
  EDUCATION = 'education',
  OTHER = 'other',
}

export enum BillingFrequency {
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
  ANNUAL = 'annual',
}

export enum FriendshipStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  BLOCKED = 'blocked',
}

export enum ChallengeStatus {
  PENDING = 'pending',
  ACTIVE = 'active',
  COMPLETED = 'completed',
  DECLINED = 'declined',
  CANCELLED = 'cancelled',
}

export enum NudgeType {
  CATEGORY_BUDGET_50PCT = 'category_budget_50pct',
  CATEGORY_BUDGET_80PCT = 'category_budget_80pct',
  CATEGORY_BUDGET_EXCEEDED = 'category_budget_exceeded',
  FOOD_DELIVERY_HIGH = 'food_delivery_high',
  NO_LOG_3_DAYS = 'no_log_3_days',
  MONTH_OVER_MONTH_INCREASE = 'month_over_month_increase',
  SUBSCRIPTION_RENEWAL_3_DAYS = 'subscription_renewal_3_days',
}

export enum BadgeTrigger {
  EXPENSE_CREATED = 'expense_created',
  STREAK_MILESTONE = 'streak_milestone',
  GOAL_CREATED = 'goal_created',
  GOAL_MILESTONE = 'goal_milestone',
  GOAL_COMPLETED = 'goal_completed',
  SUBSCRIPTION_ADDED = 'subscription_added',
  SUBSCRIPTION_CANCELLED = 'subscription_cancelled',
  FRIEND_ADDED = 'friend_added',
  CHALLENGE_ACCEPTED = 'challenge_accepted',
  CHALLENGE_WON = 'challenge_won',
  FRUGAL_WEEK = 'frugal_week',
  ONBOARDING_COMPLETE = 'onboarding_complete',
}

// ============================================
// CORE ENTITY TYPES
// ============================================

export interface User {
  id: string;
  email: string;
  displayName: string;
  username: string | null;
  avatarUrl: string | null;
  monthlyBudgetCents: number | null;
  currentStreakDays: number;
  longestStreakDays: number;
  lastLogDate: string | null;       // ISO date string 'YYYY-MM-DD'
  totalBadgesEarned: number;
  leaderboardVisible: boolean;
  profilePublic: boolean;
  weeklyRecapEnabled: boolean;
  nudgesEnabled: boolean;
  onboardingCompleted: boolean;
  createdAt: string;                // ISO datetime
  updatedAt: string;
}

export interface Expense {
  id: string;
  userId: string;
  amountCents: number;
  category: ExpenseCategory;
  description: string | null;
  expenseDate: string;              // 'YYYY-MM-DD'
  isFuture: boolean;
  autoCategorySuggested: ExpenseCategory | null;
  categoryWasOverridden: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Subscription {
  id: string;
  userId: string;
  name: string;
  amountCents: number;
  frequency: BillingFrequency;
  nextRenewalDate: string;          // 'YYYY-MM-DD'
  category: ExpenseCategory;
  presetServiceId: string | null;
  archivedAt: string | null;
  monthlyEquivalentCents: number;   // Computed by API
  createdAt: string;
  updatedAt: string;
}

export interface SavingsGoal {
  id: string;
  userId: string;
  name: string;
  targetAmountCents: number;
  currentAmountCents: number;
  progressPct: number;              // Computed: currentAmount / targetAmount * 100
  deadline: string | null;          // 'YYYY-MM-DD'
  iconEmoji: string | null;
  milestone25At: string | null;
  milestone50At: string | null;
  milestone75At: string | null;
  milestone100At: string | null;
  completedAt: string | null;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GoalContribution {
  id: string;
  goalId: string;
  userId: string;
  amountCents: number;
  contributionDate: string;         // 'YYYY-MM-DD'
  note: string | null;
  createdAt: string;
}

export interface BadgeDefinition {
  id: string;                       // e.g., 'week_warrior'
  name: string;
  description: string;
  iconEmoji: string;
  category: string;
  unlockCondition: string;
  sortOrder: number;
}

export interface UserBadge {
  badgeId: string;
  earnedAt: string;
  notificationShown: boolean;
}

export interface BadgeWithStatus extends BadgeDefinition {
  earned: boolean;
  earnedAt: string | null;
  notificationShown: boolean;
}

export interface Friendship {
  id: string;
  requesterId: string;
  addresseeId: string;
  status: FriendshipStatus;
  createdAt: string;
  updatedAt: string;
  // Populated in responses
  friend?: PublicUserProfile;
}

export interface Challenge {
  id: string;
  challengerId: string;
  challengeeId: string;
  status: ChallengeStatus;
  challengeType: string;
  startDate: string | null;
  endDate: string | null;
  winnerId: string | null;
  createdAt: string;
  updatedAt: string;
  // Populated in responses
  challenger?: PublicUserProfile;
  challengee?: PublicUserProfile;
  checkIns?: ChallengeCheckIn[];
}

export interface ChallengeCheckIn {
  id: string;
  challengeId: string;
  userId: string;
  checkInDate: string;
  hasLogged: boolean;
  createdAt: string;
}

export interface LeaderboardEntry {
  rank: number;
  user: PublicUserProfile;
  score: number;
  streakDays: number;
  trend: 'up' | 'down' | 'same';
  isCurrentUser: boolean;
}

export interface WeeklyRecap {
  id: string;
  userId: string;
  weekStartDate: string;
  weekEndDate: string;
  totalSpendCents: number;
  topCategory: ExpenseCategory | null;
  topCategoryCents: number;
  streakAtTime: number;
  badgesEarned: string[];
  insightText: string | null;
  viewedAt: string | null;
  createdAt: string;
}

// ============================================
// API RESPONSE TYPES
// ============================================

export interface ExpenseSummary {
  period: 'weekly' | 'monthly' | 'custom';
  startDate: string;
  endDate: string;
  totalSpendCents: number;
  monthlyBudgetCents: number | null;
  budgetUtilizationPct: number | null;
  byCategory: CategorySummary[];
  dailyTrend: DailyTrendPoint[];
}

export interface CategorySummary {
  category: ExpenseCategory;
  totalCents: number;
  pctOfTotal: number;
  pctOfBudget: number | null;
  budgetCents: number | null;
  transactionCount: number;
}

export interface DailyTrendPoint {
  date: string;                     // 'YYYY-MM-DD'
  totalCents: number;
}

export interface SubscriptionSummary {
  totalMonthlyEquivalentCents: number;
  totalAnnualEquivalentCents: number;
  activeCount: number;
  renewingIn7Days: Subscription[];
}

export interface UserStats {
  totalExpensesLogged: number;
  totalAmountTrackedCents: number;
  totalSavedTowardGoalsCents: number;
  badgesEarned: number;
  currentStreakDays: number;
  longestStreakDays: number;
}

// ============================================
// PUBLIC / PARTIAL TYPES (for friend-facing data)
// ============================================

export interface PublicUserProfile {
  id: string;
  displayName: string;
  username: string | null;
  avatarUrl: string | null;
  currentStreakDays: number;
  totalBadgesEarned: number;
  leaderboardVisible: boolean;
  profilePublic: boolean;
}

// ============================================
// PAGINATED RESPONSE WRAPPER
// ============================================

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: { pagination: PaginationMeta };
}

// ============================================
// API REQUEST TYPES (matching Zod schemas)
// ============================================

export interface CreateExpenseRequest {
  amount_cents: number;
  category: ExpenseCategory;
  description?: string;
  expense_date?: string;
  auto_category_suggested?: ExpenseCategory;
  category_was_overridden?: boolean;
}

export interface UpdateExpenseRequest {
  amount_cents?: number;
  category?: ExpenseCategory;
  description?: string;
  expense_date?: string;
}

export interface CreateSubscriptionRequest {
  name: string;
  amount_cents: number;
  frequency: BillingFrequency;
  next_renewal_date: string;
  category?: ExpenseCategory;
  preset_service_id?: string;
}

export interface CreateGoalRequest {
  name: string;
  target_amount_cents: number;
  deadline?: string;
  icon_emoji?: string;
}

export interface AddGoalContributionRequest {
  amount_cents: number;
  contribution_date?: string;
  note?: string;
}

export interface UpdateUserRequest {
  display_name?: string;
  monthly_budget_cents?: number | null;
  avatar_url?: string;
  username?: string;
}

export interface UpdateSettingsRequest {
  leaderboard_visible?: boolean;
  profile_public?: boolean;
  weekly_recap_enabled?: boolean;
  nudges_enabled?: boolean;
}

// ============================================
// NUDGE (INSIGHT) TYPES
// ============================================

export interface NudgeCard {
  type: NudgeType;
  message: string;
  category?: ExpenseCategory;
  periodKey: string;
}

// ============================================
// AUTO-CATEGORIZATION
// ============================================

export interface AutoCategorizeResult {
  suggested: ExpenseCategory;
  confidence: 'high' | 'medium' | 'low';
  matchedKeyword: string | null;
}

// ============================================
// QUEUE JOB TYPES (BullMQ job data shapes)
// ============================================

export interface BadgeEvalJobData {
  userId: string;
  trigger: BadgeTrigger;
  metadata?: Record<string, unknown>;  // e.g., { streakDays: 7 }
}

export interface LeaderboardScoreJobData {
  userId?: string;   // undefined = recompute all users
}

export interface RecapGenerationJobData {
  userId?: string;   // undefined = generate for all eligible users
  weekStartDate: string;
}

export interface StreakResetJobData {
  date: string;      // The date to check against (today in UTC)
}
```

---

## 7. E2B Template Recommendation

### Recommended Template: **`node`** (Node.js 22 LTS)

**Rationale:**

SpendSpark's backend is entirely Node.js-based (Next.js 16 App Router with Node.js runtime). The `node` E2B sandbox template provides:

1. **Node.js 22 LTS** — matches the production runtime for both the Next.js app and BullMQ workers
2. **npm/pnpm available** — for installing all project dependencies
3. **Environment variable support** — for DATABASE_URL, NEXTAUTH_SECRET, etc.
4. **TypeScript execution** — via `tsx` or `ts-node` for running server-side scripts

### Pre-installed Dependencies Needed

The following packages should be installed in the E2B sandbox (or added to the sandbox setup script):

```bash
# Core runtime
npm install -g pnpm
npm install -g tsx                    # TypeScript execution without compile step

# Install from package.json (full project)
pnpm install

# Key packages that must be present:
# next@16.x
# react@19.x react-dom@19.x
# typescript@5.x
# @prisma/client@7.x prisma@7.x
# next-auth@5.x @auth/prisma-adapter
# tailwindcss@4.x @tailwindcss/postcss
# zod@3.x
# date-fns@3.x
# bullmq@5.x
# @upstash/redis @upstash/ratelimit
# recharts@2.x
# framer-motion@11.x
# zustand@4.x
# @tanstack/react-query@5.x
# react-hook-form@7.x
# html-to-image@1.x
# @sentry/nextjs
```

### Environment Variables Required in Sandbox

```bash
# Database
DATABASE_URL="postgresql://..."           # Supabase connection string
DIRECT_URL="postgresql://..."            # Direct (non-pooled) for migrations

# Auth.js
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="..."                     # 32+ char random string

# Google OAuth
GOOGLE_CLIENT_ID="..."
GOOGLE_CLIENT_SECRET="..."

# Apple Sign-In
APPLE_ID="..."
APPLE_TEAM_ID="..."
APPLE_PRIVATE_KEY="..."
APPLE_KEY_ID="..."

# Upstash Redis
UPSTASH_REDIS_REST_URL="..."
UPSTASH_REDIS_REST_TOKEN="..."

# Supabase Storage
NEXT_PUBLIC_SUPABASE_URL="..."
SUPABASE_SERVICE_ROLE_KEY="..."

# Monitoring (optional in sandbox)
SENTRY_DSN="..."
NEXT_PUBLIC_POSTHOG_KEY="..."
```

### Alternative: Python Template (Not Recommended)

The Python E2B template is **not suitable** for SpendSpark. The entire stack is TypeScript/Node.js — no Python services are used. Switching to Python would require running a Node.js subprocess inside the Python sandbox, which is unnecessarily complex.

### Sandbox Start Command

```bash
# 1. Install dependencies
pnpm install

# 2. Generate Prisma client
pnpm prisma generate

# 3. Apply migrations (against sandbox DB or Supabase)
pnpm prisma migrate deploy

# 4. Seed badge definitions
pnpm prisma db seed

# 5. Start Next.js dev server
pnpm dev
```

---

*Architecture Design prepared by OFFICE Architect Agent*
*Based on: Project Brief, Market Research, Product Strategy, PRD v1.0, Design Spec v1.0*
*Document Version 1.0 — Reviewed against Next.js 16, Prisma 7, Auth.js v5, Tailwind v4.1, Recharts 2.x, BullMQ 5.x (July 2025)*


## API Specification
# SpendSpark — API Specification
### Version 1.0 | Status: Final | Prepared by OFFICE Architect Agent
### Format: OpenAPI-style REST Contract | Base URL: `https://spendspark.app/api`

---

## Table of Contents

1. [Global Conventions](#1-global-conventions)
2. [Authentication Endpoints](#2-authentication-endpoints)
3. [User & Profile Endpoints](#3-user--profile-endpoints)
4. [Expense Endpoints](#4-expense-endpoints)
5. [Dashboard Endpoints](#5-dashboard-endpoints)
6. [Subscription Endpoints](#6-subscription-endpoints)
7. [Savings Goal Endpoints](#7-savings-goal-endpoints)
8. [Badge Endpoints](#8-badge-endpoints)
9. [Gamification Endpoints](#9-gamification-endpoints)
10. [Social & Friends Endpoints](#10-social--friends-endpoints)
11. [Challenge Endpoints](#11-challenge-endpoints)
12. [Nudge Endpoints](#12-nudge-endpoints)
13. [Weekly Recap Endpoints](#13-weekly-recap-endpoints)
14. [Category Budget Endpoints](#14-category-budget-endpoints)
15. [Cron / Internal Endpoints](#15-cron--internal-endpoints)
16. [Health Check](#16-health-check)
17. [Error Reference](#17-error-reference)

---

## 1. Global Conventions

### 1.1 Base URL
```
Production:   https://spendspark.app/api
Development:  http://localhost:3000/api
```

### 1.2 Authentication
All endpoints except `/auth/**`, `/health`, and cron endpoints require an active session.
Sessions are carried via an httpOnly cookie (`next-auth.session-token`) set by Auth.js.
Clients should send `credentials: 'include'` on all fetch requests.

**Unauthorized response (no cookie or expired session):**
```json
HTTP 401
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required. Please sign in."
  },
  "status": 401
}
```

### 1.3 Content Type
- All request bodies: `Content-Type: application/json`
- File uploads (avatar): `Content-Type: multipart/form-data`
- All responses: `Content-Type: application/json`

### 1.4 Date Format
All dates use **ISO 8601**:
- Date-only fields: `"YYYY-MM-DD"` (e.g., `"2025-01-15"`)
- Timestamps: `"YYYY-MM-DDTHH:mm:ss.sssZ"` (UTC, e.g., `"2025-01-15T10:30:00.000Z"`)

### 1.5 Decimal / Money Fields
All monetary values are returned and accepted as **JavaScript numbers** with up to 2 decimal places. Example: `42.50` (not `"42.50"` string, not `4250` cents).

### 1.6 Pagination
List endpoints that support pagination use cursor-based or offset pagination:

**Query parameters:**
| Param | Type | Default | Description |
|---|---|---|---|
| `page` | integer | 1 | Page number (1-indexed) |
| `pageSize` | integer | 20 | Items per page (max: 100) |

**Paginated response envelope:**
```json
{
  "data": [ ... ],
  "meta": {
    "total": 142,
    "page": 1,
    "pageSize": 20,
    "hasMore": true
  }
}
```

### 1.7 Standard Error Envelope
```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable description",
    "field": "fieldName",
    "details": { }
  },
  "status": 422
}
```

### 1.8 Rate Limiting Headers
All responses include rate limit headers:
```
X-RateLimit-Limit: 60
X-RateLimit-Remaining: 47
X-RateLimit-Reset: 1705315200
```
When rate limit is exceeded: HTTP `429` with `Retry-After` header.

---

## 2. Authentication Endpoints

> Auth.js (NextAuth v5) manages all OAuth flows. These endpoints are auto-generated by Auth.js and documented here for reference.

---

### `GET /auth/session`
Returns the current authenticated user's session.

**Auth required:** No (returns `null` data if unauthenticated)

**Response 200 (authenticated):**
```json
{
  "user": {
    "id": "usr_01HXYZ",
    "email": "maya@example.com",
    "name": "Maya Johnson",
    "image": "https://lh3.googleusercontent.com/a/..."
  },
  "expires": "2025-02-15T10:30:00.000Z"
}
```

**Response 200 (unauthenticated):**
```json
null
```

---

### `GET /auth/signin`
Redirects to the sign-in page. Not a JSON endpoint.

---

### `GET /auth/signout`
Invalidates the session and clears the cookie. Redirects to `/`.

---

### `GET /auth/callback/google`
Google OAuth redirect handler. Auto-managed by Auth.js.

**On first sign-in:** Creates user → redirects to `/onboarding`
**On returning sign-in:** Updates `last_login` → redirects to `/dashboard`

---

### `GET /auth/callback/apple`
Apple Sign-In redirect handler. Auto-managed by Auth.js.

Same behavior as Google callback. Handles Apple's email relay addresses.

---

## 3. User & Profile Endpoints

---

### `GET /users/me`
Returns the current authenticated user's full profile.

**Auth required:** Yes

**Response 200:**
```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "email": "maya@example.com",
  "displayName": "Maya Johnson",
  "username": "maya_j",
  "avatarUrl": "https://storage.supabase.co/avatars/a1b2c3d4.jpg",
  "monthlyBudget": 2000.00,
  "currentStreak": 7,
  "longestStreak": 14,
  "leaderboardOptOut": false,
  "profilePublic": true,
  "onboardingComplete": true,
  "createdAt": "2025-01-01T09:00:00.000Z"
}
```

---

### `PATCH /users/me`
Updates the current user's profile fields. Only provided fields are updated (partial update).

**Auth required:** Yes

**Request body:**
```json
{
  "displayName": "Maya J.",
  "monthlyBudget": 1800.00
}
```

**Validation rules:**
| Field | Type | Constraints |
|---|---|---|
| `displayName` | string | Optional; 1–30 characters |
| `monthlyBudget` | number \| null | Optional; ≥ 0; null removes budget |

**Response 200:** Returns updated user object (same shape as `GET /users/me`)

**Error 422 (validation):**
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Display name must be between 1 and 30 characters",
    "field": "displayName"
  },
  "status": 422
}
```

---

### `DELETE /users/me`
Permanently deletes the account and all associated data (GDPR compliance).

**Auth required:** Yes

**Request body:**
```json
{
  "confirmationText": "DELETE"
}
```

**Validation:** `confirmationText` must exactly equal `"DELETE"`.

**Response 200:**
```json
{
  "message": "Account and all data permanently deleted."
}
```

**Error 400:**
```json
{
  "error": {
    "code": "BAD_REQUEST",
    "message": "Please type DELETE to confirm account deletion.",
    "field": "confirmationText"
  },
  "status": 400
}
```

---

### `GET /users/search`
Search for other users by username or display name (for friend requests).

**Auth required:** Yes

**Query parameters:**
| Param | Type | Required | Description |
|---|---|---|---|
| `q` | string | Yes | Search query; minimum 2 characters |

**Example:** `GET /users/search?q=maya`

**Response 200:**
```json
{
  "data": [
    {
      "id": "a1b2c3d4-...",
      "displayName": "Maya Johnson",
      "username": "maya_j",
      "avatarUrl": "https://...",
      "friendshipStatus": null
    },
    {
      "id": "b2c3d4e5-...",
      "displayName": "Maya Rivera",
      "username": "maya_r",
      "avatarUrl": null,
      "friendshipStatus": "PENDING"
    }
  ]
}
```

**Notes:**
- Returns max 10 results per search
- Excludes the current user from results
- `friendshipStatus`: `null` (no relationship), `"PENDING"`, `"ACCEPTED"`, or `"BLOCKED"`
- Only returns users with `profilePublic: true`

---

### `PATCH /users/me/settings`
Update privacy and notification settings.

**Auth required:** Yes

**Request body:**
```json
{
  "leaderboardOptOut": false,
  "profilePublic": true
}
```

**Validation rules:**
| Field | Type | Description |
|---|---|---|
| `leaderboardOptOut` | boolean | Opt out of friend leaderboard |
| `profilePublic` | boolean | Whether profile appears in user search |

**Response 200:** Returns updated user object.

---

### `POST /users/me/avatar`
Upload a new profile avatar.

**Auth required:** Yes
**Content-Type:** `multipart/form-data`

**Form fields:**
| Field | Type | Constraints |
|---|---|---|
| `avatar` | file | Required; JPEG or PNG; max 5MB; will be resized to 512×512px |

**Response 200:**
```json
{
  "avatarUrl": "https://storage.supabase.co/avatars/a1b2c3d4.jpg"
}
```

**Error 422:**
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "File must be JPEG or PNG and under 5MB.",
    "field": "avatar"
  },
  "status": 422
}
```

---

## 4. Expense Endpoints

---

### `POST /expenses`
Create a new expense. Triggers auto-categorization check, badge evaluation, streak update, nudge evaluation, and leaderboard score update asynchronously.

**Auth required:** Yes

**Request body:**
```json
{
  "amount": 47.50,
  "description": "Zara",
  "category": "FASHION",
  "expenseDate": "2025-01-15"
}
```

**Validation rules:**
| Field | Type | Required | Constraints |
|---|---|---|---|
| `amount` | number | Yes | > 0; max 999999.99 |
| `description` | string | No | Max 100 characters |
| `category` | ExpenseCategory | Yes | Must be a valid enum value |
| `expenseDate` | string | No | YYYY-MM-DD; defaults to today; future dates allowed |

**Response 201:**
```json
{
  "expense": {
    "id": "exp_01HXYZ123",
    "userId": "a1b2c3d4-...",
    "amount": 47.50,
    "description": "Zara",
    "category": "FASHION",
    "expenseDate": "2025-01-15",
    "isFuture": false,
    "createdAt": "2025-01-15T14:30:00.000Z",
    "updatedAt": "2025-01-15T14:30:00.000Z"
  },
  "badgesAwarded": [
    {
      "id": "badge_01",
      "slug": "first-log",
      "name": "First Log",
      "description": "You logged your first expense!",
      "iconEmoji": "📝",
      "category": "MILESTONE",
      "earnedAt": "2025-01-15T14:30:00.000Z"
    }
  ],
  "streakUpdated": true,
  "newStreakCount": 1
}
```

**Notes:**
- `badgesAwarded` is an array (may be empty `[]` on most requests; includes badge(s) if newly earned)
- Streak is updated synchronously; leaderboard and nudge jobs are enqueued asynchronously

**Error 422 (invalid amount):**
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Amount must be greater than 0.",
    "field": "amount"
  },
  "status": 422
}
```

---

### `GET /expenses`
List expenses for the current user with filtering and pagination.

**Auth required:** Yes

**Query parameters:**
| Param | Type | Default | Description |
|---|---|---|---|
| `page` | integer | 1 | Page number |
| `pageSize` | integer | 20 | Items per page (max 100) |
| `category` | string (CSV) | — | Filter by category/categories; e.g., `FASHION,FOOD_AND_DRINK` |
| `from` | string | — | Start date (YYYY-MM-DD inclusive) |
| `to` | string | — | End date (YYYY-MM-DD inclusive) |
| `minAmount` | number | — | Minimum expense amount |
| `maxAmount` | number | — | Maximum expense amount |
| `sortBy` | string | `date` | `date` \| `amount` |
| `sortOrder` | string | `desc` | `asc` \| `desc` |

**Example:** `GET /expenses?category=FASHION&from=2025-01-01&to=2025-01-31&page=1&pageSize=20`

**Response 200:**
```json
{
  "data": [
    {
      "id": "exp_01HXYZ123",
      "userId": "a1b2c3d4-...",
      "amount": 47.50,
      "description": "Zara",
      "category": "FASHION",
      "expenseDate": "2025-01-15",
      "isFuture": false,
      "createdAt": "2025-01-15T14:30:00.000Z",
      "updatedAt": "2025-01-15T14:30:00.000Z"
    }
  ],
  "meta": {
    "total": 48,
    "page": 1,
    "pageSize": 20,
    "hasMore": true
  }
}
```

---

### `GET /expenses/:id`
Get a single expense by ID.

**Auth required:** Yes

**Path parameters:**
| Param | Description |
|---|---|
| `id` | Expense UUID |

**Response 200:** Single expense object (same shape as list item above)

**Error 404:**
```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Expense not found."
  },
  "status": 404
}
```

**Error 403:** Returned if the expense belongs to a different user.

---

### `PATCH /expenses/:id`
Update an existing expense.

**Auth required:** Yes

**Request body:** (all fields optional — only provided fields updated)
```json
{
  "amount": 52.00,
  "description": "Zara jacket",
  "category": "FASHION",
  "expenseDate": "2025-01-15"
}
```

**Response 200:** Updated expense object.

**Notes:** If editing changes category or amount, dashboard aggregates are invalidated. Badge revocation does NOT occur on edit (per PRD — badges are retained).

---

### `DELETE /expenses/:id`
Delete an expense permanently.

**Auth required:** Yes

**Response 200:**
```json
{
  "message": "Expense deleted successfully.",
  "id": "exp_01HXYZ123"
}
```

**Error 404:** Expense not found or not owned by user.

---

### `GET /expenses/categorize`
Get an auto-categorization suggestion for a given merchant name or description. Used by the expense form as the user types.

**Auth required:** Yes

**Query parameters:**
| Param | Type | Required | Description |
|---|---|---|---|
| `q` | string | Yes | Merchant name / description text |

**Example:** `GET /expenses/categorize?q=Uber+Eats`

**Response 200:**
```json
{
  "category": "FOOD_AND_DRINK",
  "confidence": "high",
  "matchedKeyword": "uber eats"
}
```

**Response 200 (no match):**
```json
{
  "category": "OTHER",
  "confidence": "none",
  "matchedKeyword": null
}
```

**Notes:** This endpoint is lightweight, read-only, and not rate-limited aggressively. Backed by the `categorization_rules` table with trigram matching.

---

## 5. Dashboard Endpoints

---

### `GET /dashboard`
Returns all aggregated data needed to render the spending dashboard for a given time period.

**Auth required:** Yes

**Query parameters:**
| Param | Type | Required | Default | Description |
|---|---|---|---|---|
| `period` | string | No | `month` | `week` \| `month` \| `custom` |
| `date` | string | No | current | For `month`: `YYYY-MM` (e.g., `2025-01`). For `week`: any date in the week `YYYY-MM-DD`. |
| `from` | string | Conditional | — | Required when `period=custom`. YYYY-MM-DD |
| `to` | string | Conditional | — | Required when `period=custom`. YYYY-MM-DD |

**Example:** `GET /dashboard?period=month&date=2025-01`

**Response 200:**
```json
{
  "period": "month",
  "periodLabel": "January 2025",
  "periodStart": "2025-01-01",
  "periodEnd": "2025-01-31",
  "totalSpend": 1247.80,
  "totalBudget": 2000.00,
  "budgetRemaining": 752.20,
  "budgetUtilizationPct": 62.39,
  "currentStreak": 7,
  "categoryBreakdown": [
    {
      "category": "FOOD_AND_DRINK",
      "totalSpend": 412.00,
      "percentOfTotal": 33.02,
      "budgetLimit": 300.00,
      "budgetUsedPct": 137.33,
      "budgetStatus": "over",
      "recentExpenses": [
        {
          "id": "exp_01",
          "amount": 45.00,
          "description": "Uber Eats",
          "expenseDate": "2025-01-15"
        }
      ]
    },
    {
      "category": "FASHION",
      "totalSpend": 380.00,
      "percentOfTotal": 30.45,
      "budgetLimit": null,
      "budgetUsedPct": null,
      "budgetStatus": null,
      "recentExpenses": []
    }
  ],
  "dailyTrend": [
    { "date": "2025-01-01", "totalSpend": 25.00 },
    { "date": "2025-01-02", "totalSpend": 0.00 },
    { "date": "2025-01-03", "totalSpend": 112.50 }
  ],
  "activeNudgesCount": 2
}
```

**Notes:**
- `categoryBreakdown` is sorted by `totalSpend` descending
- `budgetStatus`: `"ok"` (< 80%), `"warning"` (80–99%), `"over"` (≥ 100%), `null` (no budget set)
- `dailyTrend` contains one entry per day in the selected period, including `0.00` days
- For `week` period, `dailyTrend` covers Mon–Sun of the selected week
- `recentExpenses` per category: last 3 expenses only

---

## 6. Subscription Endpoints

---

### `POST /subscriptions`
Add a new subscription.

**Auth required:** Yes

**Request body:**
```json
{
  "name": "Spotify Premium",
  "amount": 9.99,
  "billingFrequency": "MONTHLY",
  "nextRenewalDate": "2025-01-28",
  "category": "SUBSCRIPTIONS",
  "serviceLogoUrl": "https://cdn.spendspark.app/logos/spotify.png"
}
```

**Validation rules:**
| Field | Type | Required | Constraints |
|---|---|---|---|
| `name` | string | Yes | 1–100 characters |
| `amount` | number | Yes | > 0 |
| `billingFrequency` | BillingFrequency | Yes | `WEEKLY` \| `MONTHLY` \| `ANNUAL` |
| `nextRenewalDate` | string | Yes | YYYY-MM-DD; must be today or future |
| `category` | ExpenseCategory | No | Defaults to `SUBSCRIPTIONS` |
| `serviceLogoUrl` | string | No | URL from catalog; null for custom |

**Response 201:**
```json
{
  "subscription": {
    "id": "sub_01HXYZ",
    "userId": "a1b2c3d4-...",
    "name": "Spotify Premium",
    "amount": 9.99,
    "billingFrequency": "MONTHLY",
    "nextRenewalDate": "2025-01-28",
    "category": "SUBSCRIPTIONS",
    "isCancelled": false,
    "cancelledAt": null,
    "serviceLogoUrl": "https://cdn.spendspark.app/logos/spotify.png",
    "monthlyEquivalent": 9.99,
    "createdAt": "2025-01-15T10:00:00.000Z",
    "updatedAt": "2025-01-15T10:00:00.000Z"
  },
  "badgesAwarded": [
    {
      "slug": "sub-spotter",
      "name": "Sub Spotter",
      "iconEmoji": "👀"
    }
  ]
}
```

**Notes:** `monthlyEquivalent` is computed server-side:
- `MONTHLY`: `amount`
- `ANNUAL`: `amount / 12`
- `WEEKLY`: `amount * 52 / 12`

---

### `GET /subscriptions`
List all subscriptions for the current user.

**Auth required:** Yes

**Query parameters:**
| Param | Type | Default | Description |
|---|---|---|---|
| `status` | string | `active` | `active` \| `cancelled` \| `all` |

**Response 200:**
```json
{
  "data": [
    {
      "id": "sub_01HXYZ",
      "name": "Spotify Premium",
      "amount": 9.99,
      "billingFrequency": "MONTHLY",
      "nextRenewalDate": "2025-01-28",
      "category": "SUBSCRIPTIONS",
      "isCancelled": false,
      "cancelledAt": null,
      "serviceLogoUrl": "https://cdn.spendspark.app/logos/spotify.png",
      "monthlyEquivalent": 9.99,
      "daysUntilRenewal": 13,
      "isRenewingSoon": false,
      "createdAt": "2025-01-15T10:00:00.000Z",
      "updatedAt": "2025-01-15T10:00:00.000Z"
    }
  ],
  "meta": {
    "total": 7,
    "page": 1,
    "pageSize": 50,
    "hasMore": false
  }
}
```

**Notes:**
- `daysUntilRenewal`: integer days until `nextRenewalDate`; can be negative (overdue)
- `isRenewingSoon`: `true` if `daysUntilRenewal` is between 0 and 7

---

### `GET /subscriptions/summary`
Get aggregated subscription cost summary.

**Auth required:** Yes

**Response 200:**
```json
{
  "activeCount": 7,
  "monthlyTotal": 89.97,
  "annualTotal": 1079.64,
  "renewingSoonCount": 2,
  "renewingSoonItems": [
    {
      "id": "sub_01HXYZ",
      "name": "Spotify Premium",
      "amount": 9.99,
      "billingFrequency": "MONTHLY",
      "nextRenewalDate": "2025-01-18",
      "daysUntilRenewal": 3
    }
  ]
}
```

---

### `GET /subscriptions/catalog`
Get the pre-populated list of common subscription services for quick-add.

**Auth required:** Yes

**Response 200:**
```json
{
  "data": [
    {
      "name": "Spotify Premium",
      "defaultAmount": 9.99,
      "defaultFrequency": "MONTHLY",
      "category": "SUBSCRIPTIONS",
      "logoUrl": "https://cdn.spendspark.app/logos/spotify.png"
    },
    {
      "name": "Netflix",
      "defaultAmount": 15.49,
      "defaultFrequency": "MONTHLY",
      "category": "ENTERTAINMENT",
      "logoUrl": "https://cdn.spendspark.app/logos/netflix.png"
    },
    {
      "name": "Hulu",
      "defaultAmount": 7.99,
      "defaultFrequency": "MONTHLY",
      "category": "ENTERTAINMENT",
      "logoUrl": "https://cdn.spendspark.app/logos/hulu.png"
    },
    {
      "name": "Apple Music",
      "defaultAmount": 10.99,
      "defaultFrequency": "MONTHLY",
      "category": "SUBSCRIPTIONS",
      "logoUrl": "https://cdn.spendspark.app/logos/apple-music.png"
    },
    {
      "name": "Disney+",
      "defaultAmount": 7.99,
      "defaultFrequency": "MONTHLY",
      "category": "ENTERTAINMENT",
      "logoUrl": "https://cdn.spendspark.app/logos/disney-plus.png"
    }
  ]
}
```

---

### `PATCH /subscriptions/:id`
Update a subscription's details.

**Auth required:** Yes

**Request body:** (all fields optional)
```json
{
  "name": "Spotify Premium Family",
  "amount": 16.99,
  "billingFrequency": "MONTHLY",
  "nextRenewalDate": "2025-02-05"
}
```

**Response 200:** Updated subscription object.

---

### `PATCH /subscriptions/:id/cancel`
Cancel (archive) a subscription. Does not delete — keeps history.

**Auth required:** Yes

**Request body:** None required.

**Response 200:**
```json
{
  "subscription": {
    "id": "sub_01HXYZ",
    "name": "Spotify Premium",
    "isCancelled": true,
    "cancelledAt": "2025-01-15T14:00:00.000Z"
  },
  "badgesAwarded": [
    {
      "slug": "sub-slayer",
      "name": "Sub Slayer",
      "iconEmoji": "✂️"
    }
  ]
}
```

---

### `PATCH /subscriptions/:id/reactivate`
Reactivate a previously cancelled subscription.

**Auth required:** Yes

**Request body:**
```json
{
  "nextRenewalDate": "2025-02-01"
}
```

**Response 200:** Updated subscription object with `isCancelled: false`.

---

### `DELETE /subscriptions/:id`
Permanently delete a subscription and its history.

**Auth required:** Yes

**Response 200:**
```json
{
  "message": "Subscription deleted successfully.",
  "id": "sub_01HXYZ"
}
```

---

## 7. Savings Goal Endpoints

---

### `POST /goals`
Create a new savings goal.

**Auth required:** Yes

**Request body:**
```json
{
  "name": "Southeast Asia Trip ✈️",
  "targetAmount": 3000.00,
  "deadline": "2025-08-01",
  "iconEmoji": "✈️"
}
```

**Validation rules:**
| Field | Type | Required | Constraints |
|---|---|---|---|
| `name` | string | Yes | 1–40 characters |
| `targetAmount` | number | Yes | > 0 |
| `deadline` | string | No | YYYY-MM-DD; must be in the future |
| `iconEmoji` | string | No | Single emoji; max 10 chars; defaults to `"🎯"` |

**Error 422 (goal limit reached):**
```json
{
  "error": {
    "code": "GOAL_LIMIT_REACHED",
    "message": "Free tier allows up to 5 active goals. Archive a goal to create a new one.",
    "field": null
  },
  "status": 422
}
```

**Response 201:**
```json
{
  "goal": {
    "id": "goal_01HXYZ",
    "userId": "a1b2c3d4-...",
    "name": "Southeast Asia Trip ✈️",
    "targetAmount": 3000.00,
    "currentAmount": 0.00,
    "deadline": "2025-08-01",
    "iconEmoji": "✈️",
    "isCompleted": false,
    "completedAt": null,
    "isArchived": false,
    "milestonesAwarded": [],
    "progressPercent": 0.00,
    "estimatedCompletionDate": null,
    "isOnTrack": null,
    "createdAt": "2025-01-15T10:00:00.000Z",
    "updatedAt": "2025-01-15T10:00:00.000Z"
  },
  "badgesAwarded": [
    {
      "slug": "goal-setter",
      "name": "Goal Setter",
      "iconEmoji": "🎯"
    }
  ]
}
```

---

### `GET /goals`
List savings goals for the current user.

**Auth required:** Yes

**Query parameters:**
| Param | Type | Default | Description |
|---|---|---|---|
| `status` | string | `active` | `active` \| `completed` \| `archived` \| `all` |

**Response 200:**
```json
{
  "data": [
    {
      "id": "goal_01HXYZ",
      "name": "Southeast Asia Trip ✈️",
      "targetAmount": 3000.00,
      "currentAmount": 1500.00,
      "deadline": "2025-08-01",
      "iconEmoji": "✈️",
      "isCompleted": false,
      "completedAt": null,
      "isArchived": false,
      "milestonesAwarded": [25, 50],
      "progressPercent": 50.00,
      "estimatedCompletionDate": "2025-07-15",
      "isOnTrack": true,
      "daysRemaining": 198,
      "createdAt": "2025-01-15T10:00:00.000Z",
      "updatedAt": "2025-01-20T10:00:00.000Z"
    }
  ],
  "meta": {
    "total": 2,
    "page": 1,
    "pageSize": 20,
    "hasMore": false
  }
}
```

---

### `GET /goals/:id`
Get a single goal with full contribution history.

**Auth required:** Yes

**Response 200:**
```json
{
  "goal": {
    "id": "goal_01HXYZ",
    "name": "Southeast Asia Trip ✈️",
    "targetAmount": 3000.00,
    "currentAmount": 1500.00,
    "deadline": "2025-08-01",
    "iconEmoji": "✈️",
    "isCompleted": false,
    "milestonesAwarded": [25, 50],
    "progressPercent": 50.00,
    "estimatedCompletionDate": "2025-07-15",
    "isOnTrack": true,
    "daysRemaining": 198,
    "createdAt": "2025-01-15T10:00:00.000Z"
  },
  "contributions": [
    {
      "id": "contrib_01",
      "amount": 500.00,
      "contributedAt": "2025-01-20",
      "note": "Birthday money",
      "createdAt": "2025-01-20T11:00:00.000Z"
    },
    {
      "id": "contrib_02",
      "amount": 1000.00,
      "contributedAt": "2025-01-15",
      "note": null,
      "createdAt": "2025-01-15T10:05:00.000Z"
    }
  ]
}
```

---

### `PATCH /goals/:id`
Update goal details.

**Auth required:** Yes

**Request body:** (all fields optional)
```json
{
  "name": "SEA Trip ✈️",
  "targetAmount": 3500.00,
  "deadline": "2025-09-01",
  "iconEmoji": "🌏"
}
```

**Response 200:** Updated goal object.

---

### `DELETE /goals/:id`
Delete a goal and all its contributions.

**Auth required:** Yes

**Request body:**
```json
{
  "confirm": true
}
```

**Response 200:**
```json
{
  "message": "Goal deleted. Any badges earned for this goal have been retained."
}
```

---

### `POST /goals/:id/contributions`
Log a contribution (savings deposit) toward a goal.

**Auth required:** Yes

**Request body:**
```json
{
  "amount": 250.00,
  "contributedAt": "2025-01-20",
  "note": "Skipped coffee shop this week!"
}
```

**Validation rules:**
| Field | Type | Required | Constraints |
|---|---|---|---|
| `amount` | number | Yes | > 0 |
| `contributedAt` | string | No | YYYY-MM-DD; defaults to today |
| `note` | string | No | Max 100 characters |

**Response 201:**
```json
{
  "contribution": {
    "id": "contrib_03",
    "goalId": "goal_01HXYZ",
    "amount": 250.00,
    "contributedAt": "2025-01-20",
    "note": "Skipped coffee shop this week!",
    "createdAt": "2025-01-20T15:00:00.000Z"
  },
  "updatedGoal": {
    "currentAmount": 1750.00,
    "progressPercent": 58.33,
    "isCompleted": false,
    "newMilestoneAwarded": null
  },
  "badgesAwarded": []
}
```

**Notes:**
- `newMilestoneAwarded`: integer (25, 50, 75, or 100) if this contribution crossed a milestone; `null` otherwise
- If contribution completes goal (`progressPercent >= 100`): `isCompleted: true`, `badgesAwarded` includes `"goal-crusher"` badge

---

### `DELETE /goals/:id/contributions/:contributionId`
Delete a specific contribution from a goal.

**Auth required:** Yes

**Response 200:**
```json
{
  "message": "Contribution removed.",
  "updatedGoal": {
    "currentAmount": 1500.00,
    "progressPercent": 50.00
  }
}
```

---

## 8. Badge Endpoints

---

### `GET /badges`
Get the full badge catalog with earned/locked status for the current user.

**Auth required:** Yes

**Response 200:**
```json
{
  "data": [
    {
      "id": "badge_01",
      "slug": "welcome-spark",
      "name": "Welcome Spark",
      "description": "You completed onboarding and joined SpendSpark!",
      "iconEmoji": "🎉",
      "category": "ONBOARDING",
      "unlockCondition": "Complete the onboarding flow",
      "sortOrder": 1,
      "earned": true,
      "earnedAt": "2025-01-01T09:05:00.000Z"
    },
    {
      "id": "badge_05",
      "slug": "week-warrior",
      "name": "Week Warrior",
      "description": "You logged expenses 7 days in a row. You're on fire!",
      "iconEmoji": "🔥🔥",
      "category": "STREAK",
      "unlockCondition": "Log expenses for 7 days in a row",
      "sortOrder": 5,
      "earned": false,
      "earnedAt": null
    }
  ]
}
```

---

### `GET /badges/earned`
Get only the badges the current user has earned, sorted by most recently earned.

**Auth required:** Yes

**Response 200:**
```json
{
  "data": [
    {
      "id": "badge_02",
      "slug": "first-log",
      "name": "First Log",
      "iconEmoji": "📝",
      "category": "MILESTONE",
      "earnedAt": "2025-01-01T09:07:00.000Z"
    }
  ],
  "totalEarned": 3
}
```

---

## 9. Gamification Endpoints

---

### `GET /gamification/streak`
Get the current user's streak information.

**Auth required:** Yes

**Response 200:**
```json
{
  "currentStreak": 7,
  "longestStreak": 14,
  "lastLoggedDate": "2025-01-15",
  "isStreakActiveToday": true,
  "streakBroken": false,
  "nextMilestone": 14,
  "daysToNextMilestone": 7
}
```

**Notes:**
- `isStreakActiveToday`: `true` if user has already logged at least one expense today
- `streakBroken`: `true` if the streak was reset due to a missed day (for showing the encouraging message)
- `nextMilestone`: next streak badge threshold (3, 7, 14, 30)

---

### `GET /gamification/leaderboard`
Get the friend leaderboard for the current user.

**Auth required:** Yes

**Response 200:**
```json
{
  "updatedAt": "2025-01-15T08:00:00.000Z",
  "entries": [
    {
      "rank": 1,
      "user": {
        "id": "usr_priya",
        "displayName": "Priya K.",
        "username": "priya_k",
        "avatarUrl": "https://..."
      },
      "score": 142,
      "streakPoints": 63,
      "goalPoints": 44,
      "badgePoints": 35,
      "trendDirection": "up",
      "isCurrentUser": false
    },
    {
      "rank": 3,
      "user": {
        "id": "usr_maya",
        "displayName": "Maya J.",
        "username": "maya_j",
        "avatarUrl": "https://..."
      },
      "score": 115,
      "streakPoints": 21,
      "goalPoints": 44,
      "badgePoints": 50,
      "trendDirection": "up",
      "isCurrentUser": true
    }
  ],
  "currentUserRank": 3,
  "totalFriends": 5
}
```

**Notes:**
- Score formula: `(currentStreak × 3) + (avgGoalProgressPct × 2) + (badgesEarned × 5)`
- Users with `leaderboardOptOut: true` are excluded from the list
- `trendDirection`: compared to the score from 7 days ago; `"up"`, `"down"`, or `"same"`

---

## 10. Social & Friends Endpoints

---

### `GET /social/friends`
List all accepted friends for the current user.

**Auth required:** Yes

**Response 200:**
```json
{
  "data": [
    {
      "id": "friendship_01",
      "friend": {
        "id": "usr_priya",
        "displayName": "Priya K.",
        "username": "priya_k",
        "avatarUrl": "https://...",
        "currentStreak": 21
      },
      "since": "2025-01-05T10:00:00.000Z"
    }
  ],
  "pendingRequests": [
    {
      "id": "friendship_02",
      "from": {
        "id": "usr_jordan",
        "displayName": "Jordan M.",
        "username": "jordan_m",
        "avatarUrl": null
      },
      "sentAt": "2025-01-14T15:00:00.000Z"
    }
  ],
  "totalFriends": 4,
  "pendingCount": 1
}
```

---

### `POST /social/friends/request`
Send a friend request to another user.

**Auth required:** Yes

**Request body:**
```json
{
  "userId": "usr_priya"
}
```

**Response 201:**
```json
{
  "friendship": {
    "id": "friendship_03",
    "requesterId": "usr_maya",
    "addresseeId": "usr_priya",
    "status": "PENDING",
    "createdAt": "2025-01-15T12:00:00.000Z"
  }
}
```

**Error 409 (already friends):**
```json
{
  "error": {
    "code": "CONFLICT",
    "message": "A friend request already exists between these users."
  },
  "status": 409
}
```

---

### `PATCH /social/friends/:friendshipId/accept`
Accept a pending friend request.

**Auth required:** Yes (must be the addressee)

**Response 200:**
```json
{
  "friendship": {
    "id": "friendship_02",
    "status": "ACCEPTED",
    "updatedAt": "2025-01-15T12:05:00.000Z"
  },
  "badgesAwarded": [
    {
      "slug": "social-spark",
      "name": "Social Spark",
      "iconEmoji": "👫"
    }
  ]
}
```

---

### `PATCH /social/friends/:friendshipId/decline`
Decline a pending friend request.

**Auth required:** Yes (must be the addressee)

**Response 200:**
```json
{
  "message": "Friend request declined."
}
```

---

### `DELETE /social/friends/:friendshipId`
Remove an existing friend (both parties removed from each other's leaderboard).

**Auth required:** Yes (must be one of the two parties)

**Response 200:**
```json
{
  "message": "Friend removed successfully."
}
```

---

### `POST /social/invite`
Generate a shareable invite link (valid for 7 days).

**Auth required:** Yes

**Request body:** None required.

**Response 201:**
```json
{
  "inviteLink": "https://spendspark.app/join/abc123def456",
  "token": "abc123def456",
  "expiresAt": "2025-01-22T12:00:00.000Z"
}
```

---

### `GET /social/invite/:token`
Resolve an invite token to get the inviter's info (used on the join landing page).

**Auth required:** No (public endpoint — needed before sign-in)

**Path parameters:**
| Param | Description |
|---|---|
| `token` | Invite link token |

**Response 200:**
```json
{
  "inviter": {
    "displayName": "Maya J.",
    "avatarUrl": "https://...",
    "currentStreak": 7,
    "badgesEarned": 5
  },
  "valid": true,
  "expiresAt": "2025-01-22T12:00:00.000Z"
}
```

**Error 404 (invalid or expired token):**
```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "This invite link is invalid or has expired."
  },
  "status": 404
}
```

---

## 11. Challenge Endpoints

---

### `POST /challenges`
Send a challenge to a friend.

**Auth required:** Yes

**Request body:**
```json
{
  "challengedUserId": "usr_jordan",
  "challengeType": "7_DAY_STREAK"
}
```

**Validation rules:**
| Field | Type | Required | Constraints |
|---|---|---|---|
| `challengedUserId` | string | Yes | Must be an accepted friend |
| `challengeType` | string | No | Defaults to `"7_DAY_STREAK"` (only type at MVP) |

**Response 201:**
```json
{
  "challenge": {
    "id": "chal_01HXYZ",
    "challengerId": "usr_maya",
    "challengedId": "usr_jordan",
    "challengeType": "7_DAY_STREAK",
    "status": "PENDING",
    "startedAt": null,
    "endsAt": null,
    "createdAt": "2025-01-15T10:00:00.000Z"
  }
}
```

**Error 403:** `challengedUserId` is not an accepted friend.
**Error 409:** Active challenge already exists between these users.

---

### `GET /challenges`
List all challenges involving the current user.

**Auth required:** Yes

**Query parameters:**
| Param | Type | Default | Description |
|---|---|---|---|
| `status` | string | `active` | `pending` \| `active` \| `completed` \| `all` |

**Response 200:**
```json
{
  "data": [
    {
      "id": "chal_01HXYZ",
      "challengeType": "7_DAY_STREAK",
      "status": "ACTIVE",
      "startedAt": "2025-01-15T10:05:00.000Z",
      "endsAt": "2025-01-22T10:05:00.000Z",
      "daysRemaining": 3,
      "winnerId": null,
      "challenger": {
        "id": "usr_maya",
        "displayName": "Maya J.",
        "avatarUrl": "https://..."
      },
      "challenged": {
        "id": "usr_jordan",
        "displayName": "Jordan M.",
        "avatarUrl": null
      },
      "checkins": [
        { "userId": "usr_maya",   "checkDate": "2025-01-15", "logged": true },
        { "userId": "usr_maya",   "checkDate": "2025-01-16", "logged": true },
        { "userId": "usr_jordan", "checkDate": "2025-01-15", "logged": true },
        { "userId": "usr_jordan", "checkDate": "2025-01-16", "logged": false }
      ],
      "currentUserLoggedToday": true
    }
  ]
}
```

---

### `GET /challenges/:id`
Get detailed view of a specific challenge.

**Auth required:** Yes

**Response 200:** Single challenge object (same shape as list item above, with full checkins array).

---

### `PATCH /challenges/:id/accept`
Accept a pending challenge.

**Auth required:** Yes (must be the challenged user)

**Response 200:**
```json
{
  "challenge": {
    "id": "chal_01HXYZ",
    "status": "ACTIVE",
    "startedAt": "2025-01-15T10:05:00.000Z",
    "endsAt": "2025-01-22T10:05:00.000Z"
  },
  "badgesAwarded": [
    {
      "slug": "challenge-accepted",
      "name": "Challenge Accepted",
      "iconEmoji": "🥊"
    }
  ]
}
```

---

### `PATCH /challenges/:id/decline`
Decline a pending challenge.

**Auth required:** Yes (must be the challenged user)

**Response 200:**
```json
{
  "challenge": {
    "id": "chal_01HXYZ",
    "status": "DECLINED"
  }
}
```

---

## 12. Nudge Endpoints

---

### `GET /nudges`
Get all active (undismissed) nudge cards for the current user's dashboard.

**Auth required:** Yes

**Response 200:**
```json
{
  "data": [
    {
      "id": "nudge_01",
      "message": "Heads up — you've used 80% of your Fashion budget already this month 👀",
      "triggerType": "CATEGORY_OVER_80_PCT",
      "category": "FASHION",
      "createdAt": "2025-01-15T08:00:00.000Z"
    },
    {
      "id": "nudge_02",
      "message": "Spotify renews in 3 days ($9.99) — still using it?",
      "triggerType": "SUBSCRIPTION_RENEWAL_SOON",
      "category": "SUBSCRIPTIONS",
      "createdAt": "2025-01-15T09:00:00.000Z"
    }
  ],
  "total": 2
}
```

**Notes:** Max 2 nudges returned (oldest dismissed first server-side). Client does not need to filter.

---

### `PATCH /nudges/:id/dismiss`
Dismiss a nudge card (prevents it from reappearing this period).

**Auth required:** Yes

**Response 200:**
```json
{
  "message": "Nudge dismissed.",
  "id": "nudge_01"
}
```

---

## 13. Weekly Recap Endpoints

---

### `GET /recaps/latest`
Get the most recently generated weekly recap for the current user.

**Auth required:** Yes

**Response 200:**
```json
{
  "recap": {
    "id": "recap_01",
    "weekStartDate": "2025-01-13",
    "weekEndDate": "2025-01-19",
    "totalSpend": 287.40,
    "topCategory": "FOOD_AND_DRINK",
    "topCategorySpend": 112.50,
    "streakAtEnd": 7,
    "badgeEarned": {
      "slug": "week-warrior",
      "name": "Week Warrior",
      "iconEmoji": "🔥🔥"
    },
    "insightText": "You spent 18% less than last week. Keep it up! 🎉",
    "createdAt": "2025-01-19T23:15:00.000Z"
  }
}
```

**Response 200 (no recap yet):**
```json
{
  "recap": null
}
```

---

### `GET /recaps`
Get the past 4 weeks of recaps for the current user.

**Auth required:** Yes

**Response 200:**
```json
{
  "data": [
    {
      "id": "recap_01",
      "weekStartDate": "2025-01-13",
      "weekEndDate": "2025-01-19",
      "totalSpend": 287.40,
      "topCategory": "FOOD_AND_DRINK",
      "streakAtEnd": 7,
      "insightText": "You spent 18% less than last week. Keep it up! 🎉",
      "createdAt": "2025-01-19T23:15:00.000Z"
    }
  ]
}
```

---

## 14. Category Budget Endpoints

---

### `GET /budgets`
Get all category budgets set by the current user.

**Auth required:** Yes

**Response 200:**
```json
{
  "data": [
    {
      "category": "FOOD_AND_DRINK",
      "amount": 300.00,
      "updatedAt": "2025-01-01T10:00:00.000Z"
    },
    {
      "category": "FASHION",
      "amount": 150.00,
      "updatedAt": "2025-01-01T10:01:00.000Z"
    }
  ],
  "monthlyBudgetOverall": 2000.00
}
```

---

### `PUT /budgets/:category`
Set or update the budget for a specific category. Uses PUT (idempotent upsert).

**Auth required:** Yes

**Path parameters:**
| Param | Description |
|---|---|
| `category` | A valid `ExpenseCategory` enum value (e.g., `FOOD_AND_DRINK`) |

**Request body:**
```json
{
  "amount": 300.00
}
```

**Validation rules:**
| Field | Type | Required | Constraints |
|---|---|---|---|
| `amount` | number | Yes | > 0; max 999999.99 |

**Response 200:**
```json
{
  "category": "FOOD_AND_DRINK",
  "amount": 300.00,
  "updatedAt": "2025-01-15T12:00:00.000Z"
}
```

---

### `DELETE /budgets/:category`
Remove the budget limit for a specific category.

**Auth required:** Yes

**Response 200:**
```json
{
  "message": "Budget for FOOD_AND_DRINK removed."
}
```

---

## 15. Cron / Internal Endpoints

> These endpoints are triggered by Vercel Cron Jobs and are protected by the `Authorization: Bearer {CRON_SECRET}` header. They enqueue BullMQ jobs — they are not long-running themselves.

---

### `POST /cron/weekly-recap`
Trigger weekly recap generation for all active users.

**Auth:** `Authorization: Bearer {CRON_SECRET}` header

**Schedule:** Every Sunday at 23:00 UTC

**Response 200:**
```json
{
  "message": "Weekly recap jobs enqueued.",
  "usersEnqueued": 8432
}
```

---

### `POST /cron/streak-check`
Identify users whose streaks have been broken (no log yesterday) and reset their streak count.

**Auth:** `Authorization: Bearer {CRON_SECRET}` header

**Schedule:** Daily at 08:00 UTC

**Response 200:**
```json
{
  "message": "Streak check complete.",
  "streaksReset": 124,
  "usersChecked": 8432
}
```

---

### `POST /cron/renewal-alerts`
Generate nudges for subscriptions renewing within the next 7 days.

**Auth:** `Authorization: Bearer {CRON_SECRET}` header

**Schedule:** Daily at 09:00 UTC

**Response 200:**
```json
{
  "message": "Renewal alerts processed.",
  "nudgesCreated": 312
}
```

---

## 16. Health Check

---

### `GET /health`
Public health check endpoint — no authentication required. Used by monitoring and load balancers.

**Auth required:** No

**Response 200:**
```json
{
  "status": "ok",
  "version": "1.0.0",
  "timestamp": "2025-01-15T14:30:00.000Z",
  "services": {
    "database": "ok",
    "redis": "ok"
  }
}
```

**Response 503 (degraded):**
```json
{
  "status": "degraded",
  "services": {
    "database": "ok",
    "redis": "error"
  }
}
```

---

## 17. Error Reference

### HTTP Status Codes Used

| Status | Code | When Used |
|---|---|---|
| `200` | — | Successful GET, PATCH, DELETE |
| `201` | — | Successful POST (resource created) |
| `400` | `BAD_REQUEST` | Malformed request body, missing required headers |
| `401` | `UNAUTHORIZED` | No valid session cookie |
| `403` | `FORBIDDEN` | Authenticated but attempting to access another user's resource |
| `404` | `NOT_FOUND` | Resource does not exist or belongs to another user |
| `409` | `CONFLICT` | Attempting to create a duplicate resource |
| `422` | `VALIDATION_ERROR` | Zod schema validation failed (field-level errors) |
| `422` | `GOAL_LIMIT_REACHED` | Attempting to exceed the 5 active goal limit on free tier |
| `429` | `RATE_LIMITED` | Too many requests in the sliding window |
| `500` | `INTERNAL_ERROR` | Unexpected server error (logged to Sentry) |
| `503` | `SERVICE_UNAVAILABLE` | Database or critical dependency is down |

### Application-Level Error Codes

| Code | HTTP Status | Description |
|---|---|---|
| `UNAUTHORIZED` | 401 | No valid session |
| `FORBIDDEN` | 403 | Resource belongs to another user |
| `NOT_FOUND` | 404 | Resource not found |
| `VALIDATION_ERROR` | 422 | Input validation failed |
| `BAD_REQUEST` | 400 | Malformed request |
| `CONFLICT` | 409 | Duplicate resource or state conflict |
| `GOAL_LIMIT_REACHED` | 422 | Free tier goal count exceeded |
| `FRIEND_LIMIT_REACHED` | 422 | Free tier friend count exceeded (50) |
| `RATE_LIMITED` | 429 | Too many requests |
| `ALREADY_FRIENDS` | 409 | Friendship already exists |
| `NOT_A_FRIEND` | 403 | Action requires friendship |
| `INVALID_INVITE` | 404 | Invite link expired or not found |
| `CHALLENGE_ACTIVE` | 409 | Active challenge already exists between users |
| `INTERNAL_ERROR` | 500 | Unhandled exception |

### Validation Error Shape (Field-Level)

When a Zod schema validation fails with multiple field errors, the `details` object contains all field errors:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "field": null,
    "details": {
      "amount": ["Amount must be greater than 0"],
      "description": ["Description cannot exceed 100 characters"]
    }
  },
  "status": 422
}
```

---

## Appendix: Badge Slugs Reference

| Slug | Name | Trigger |
|---|---|---|
| `welcome-spark` | Welcome Spark 🎉 | Complete onboarding |
| `first-log` | First Log 📝 | Log first expense |
| `three-day-streak` | 3-Day Streak 🔥 | 3 consecutive days logged |
| `week-warrior` | Week Warrior 🔥🔥 | 7 consecutive days logged |
| `two-week-grind` | Two-Week Grind 💪 | 14 consecutive days logged |
| `month-master` | Month Master 🏅 | 30 consecutive days logged |
| `sub-spotter` | Sub Spotter 👀 | Add first subscription |
| `sub-slayer` | Sub Slayer ✂️ | Cancel first subscription |
| `goal-setter` | Goal Setter 🎯 | Create first savings goal |
| `halfway-there` | Halfway There 🚀 | Reach 50% on any savings goal |
| `goal-crusher` | Goal Crusher 🏆 | Complete a savings goal |
| `social-spark` | Social Spark 👫 | Add first friend |
| `challenge-accepted` | Challenge Accepted 🥊 | Accept a friend challenge |
| `challenge-winner` | Challenge Winner 🏆 | Win a friend challenge |
| `frugal-week` | Frugal Week 💚 | Under budget all categories for 7 days |
| `food-watcher` | Food Watcher 🍕 | Log food expenses 7 consecutive days |
| `traveler` | Traveler ✈️ | Log a Travel & Experiences expense |

---

## Appendix: Expense Category Enum Values

| Enum Value | Display Label |
|---|---|
| `FOOD_AND_DRINK` | Food & Drink |
| `FASHION` | Fashion |
| `ENTERTAINMENT` | Entertainment |
| `TRANSPORT` | Transport |
| `SUBSCRIPTIONS` | Subscriptions |
| `HEALTH_AND_BEAUTY` | Health & Beauty |
| `TRAVEL_AND_EXPERIENCES` | Travel & Experiences |
| `EDUCATION` | Education |
| `OTHER` | Other |

---

*API Specification prepared by OFFICE Architect Agent*
*Complements the SpendSpark Architecture Design v1.0*
*Document version 1.0 — Authoritative contract for all developer agents*


## Design Specification
# SpendSpark — Design Specification
### Version 1.0 | Status: Draft | Prepared by OFFICE UX/Design Agent

---

## Table of Contents

1. [UI Approach & Design Philosophy](#1-ui-approach--design-philosophy)
2. [Design System](#2-design-system)
3. [Page Structure & Navigation](#3-page-structure--navigation)
4. [Wireframe Descriptions](#4-wireframe-descriptions)
5. [Interaction Patterns](#5-interaction-patterns)
6. [Accessibility & Motion Contracts](#6-accessibility--motion-contracts)
7. [Responsive Strategy](#7-responsive-strategy)

---

## 1. UI Approach & Design Philosophy

### 1.1 Core Design Principles

SpendSpark is designed for **Maya** (the aesthetic-driven impulse buyer), **Jordan** (the streak-motivated experience collector), and **Priya** (the goal-oriented saver). Every design decision must serve at least one of these personas. The overarching mandate from the brief: *"Minimal, vibrant, and modern — inspired by Figma, Apple, and Pinterest. Clean and polished with energetic colors and gamified visual elements."*

The five design pillars are:

| Pillar | Description | Persona It Serves |
|---|---|---|
| **Visually Addictive** | Charts, animations, and cards must feel as satisfying to look at as an Instagram feed | Maya |
| **Radically Frictionless** | Every key action reachable in ≤2 taps; forms are minimal and smart | Jordan |
| **Celebratory, Never Punishing** | Tone and visual language reward progress; error states are encouraging, never shaming | All |
| **Social & Shareable** | UI elements are designed to look great as screenshots; recap cards are native share artifacts | Maya, Jordan |
| **Progressive Disclosure** | Show the right amount of information at the right time; power features reveal themselves as users grow | Priya |

---

### 1.2 Overall Design Philosophy

**Aesthetic Direction: "Vibrant Minimal"**

Think of the intersection of Apple's precision, Duolingo's joyfulness, and Figma's design-tool cleanliness — applied to personal finance. The UI should feel like a premium consumer app, not a fintech dashboard.

- **Minimal scaffolding:** No heavy chrome, no sidebar menus on mobile, no dense tables. White space is generous and intentional.
- **Color does the work:** Vibrant, saturated category colors carry meaning without needing explanatory labels everywhere.
- **Motion is the voice:** Animations are not decorative — they confirm actions, celebrate milestones, and guide attention. Every animation has a purpose.
- **Typography is bold:** Numbers are large and confident. Gen Z responds to big, readable figures that can be read at a glance.

---

### 1.3 Layout Strategy

**Mobile-first Progressive Enhancement.** The app is a responsive webapp with PWA capabilities. The primary use context is a user logging an expense on their phone mid-transaction.

| Context | Layout Pattern |
|---|---|
| **Mobile (320px–767px)** | Bottom navigation bar, full-width cards, bottom sheets for forms, stacked content |
| **Tablet (768px–1023px)** | Bottom nav retained, 2-column card grid, side panel for forms |
| **Desktop (1024px+)** | Left sidebar navigation, 3-column content grid, modal dialogs for forms |

**Single-Page App (SPA) Architecture.** No full-page reloads. Navigation between tabs produces an instant, animated transition. The app should feel native even in a browser.

**Dashboard as Home.** The dashboard is the first-render screen post-login. It must load with perceived immediacy — skeleton states appear within 100ms, real data populates within 2.5s.

---

## 2. Design System

### 2.1 Color Palette

The palette is split into four layers: Brand, Category, Semantic, and Neutral.

#### Brand Colors
These are the primary brand expression colors, used for CTAs, key UI chrome, and the streak/gamification system.

| Token | Hex | Usage |
|---|---|---|
| `--brand-primary` | `#7C3AED` | Primary buttons, active nav, links, badge accents |
| `--brand-primary-light` | `#EDE9FE` | Button hover backgrounds, selected states, tag fills |
| `--brand-secondary` | `#F97316` | Streak fire icon, challenge highlights, "hot" indicators |
| `--brand-accent` | `#EC4899` | Celebration highlights, badge shimmer, viral share elements |
| `--brand-surface` | `#FAFAFA` | App background (off-white, not harsh white) |
| `--brand-surface-card` | `#FFFFFF` | Card backgrounds |

**Rationale:** Deep violet (`#7C3AED`) is modern, Gen Z-coded (used in trending apps and aesthetics), and stands apart from the green/blue of legacy finance apps. Orange and pink accents inject energy without compromising readability.

#### Category Colors
Each spending category has a fixed, globally consistent color used in charts, tiles, and tags.

| Category | Hex | Emoji |
|---|---|---|
| Food & Drink | `#F97316` | 🍕 |
| Fashion | `#EC4899` | 👗 |
| Entertainment | `#8B5CF6` | 🎬 |
| Transport | `#3B82F6` | 🚌 |
| Subscriptions | `#06B6D4` | 📱 |
| Health & Beauty | `#10B981` | 💄 |
| Travel & Experiences | `#F59E0B` | ✈️ |
| Education | `#6366F1` | 📚 |
| Other | `#9CA3AF` | 📦 |

**Design rule:** These colors are *never* used arbitrarily elsewhere in the UI. A user who sees cyan knows instantly it means "Subscriptions." Color consistency is a core UX contract.

#### Semantic Colors
Used exclusively for system states — never for decoration.

| Token | Hex | Usage |
|---|---|---|
| `--semantic-success` | `#10B981` | Success toasts, checkmark animations, completed goals |
| `--semantic-warning` | `#F59E0B` | 80%+ budget warnings, renewal alerts, amber states |
| `--semantic-error` | `#EF4444` | Over-budget indicators, form errors, red state category tiles |
| `--semantic-info` | `#3B82F6` | Info nudge cards, tooltips, informational banners |

#### Neutral Palette

| Token | Hex | Usage |
|---|---|---|
| `--neutral-900` | `#111827` | Primary body text, headings |
| `--neutral-600` | `#4B5563` | Secondary labels, captions, helper text |
| `--neutral-400` | `#9CA3AF` | Placeholder text, disabled states, dividers |
| `--neutral-200` | `#E5E7EB` | Card borders, input borders (rest state) |
| `--neutral-100` | `#F3F4F6` | Skeleton/shimmer base, empty state backgrounds |
| `--neutral-50` | `#F9FAFB` | Alt surface (e.g., page backgrounds behind cards) |

---

### 2.2 Typography

**Font Pairing: Inter + Cal Sans**

- **Cal Sans** — Display / Hero numbers only. A geometric, slightly rounded sans-serif with personality. Used for large monetary figures on the dashboard, badge titles, and goal amounts. It conveys confidence without being corporate.
- **Inter** — All body copy, labels, navigation, buttons, forms, and supporting text. Chosen for exceptional legibility across sizes, system-level crispness on retina displays, and wide weight support.

#### Type Scale

| Role | Font | Weight | Size (mobile) | Size (desktop) | Line Height |
|---|---|---|---|---|---|
| **Hero Amount** | Cal Sans | 700 | 48px | 64px | 1.1 |
| **H1 — Page Title** | Inter | 700 | 28px | 36px | 1.2 |
| **H2 — Section Header** | Inter | 600 | 20px | 24px | 1.3 |
| **H3 — Card Title** | Inter | 600 | 16px | 18px | 1.4 |
| **Body / Default** | Inter | 400 | 15px | 16px | 1.5 |
| **Body Strong** | Inter | 500 | 15px | 16px | 1.5 |
| **Label / Caption** | Inter | 400 | 12px | 13px | 1.4 |
| **Button Label** | Inter | 600 | 14px | 15px | 1 |
| **Nudge / Toast Copy** | Inter | 400 | 14px | 14px | 1.5 |

**Numeric display rule:** All currency values and percentages on the dashboard use Cal Sans Bold in the appropriate scale. Supporting labels (e.g., "spent this month") use Inter Regular at Caption size.

---

### 2.3 Spacing System

SpendSpark uses an **8px base grid**. All spacing values are multiples of 4px (half-grid allowed for fine adjustments only).

| Token | Value | Typical Use |
|---|---|---|
| `--space-1` | 4px | Icon-to-label gap, fine adjustments |
| `--space-2` | 8px | Inline padding, small gaps between related elements |
| `--space-3` | 12px | Inner card padding (compact), button vertical padding |
| `--space-4` | 16px | Standard component inner padding, list item gaps |
| `--space-5` | 20px | Card padding (default), form field gaps |
| `--space-6` | 24px | Section padding, between-card gaps |
| `--space-8` | 32px | Page section margins, large component spacing |
| `--space-10` | 40px | Hero section padding, empty state vertical centering |
| `--space-12` | 48px | Page-level top padding (below header), modal padding |

**Component padding conventions:**
- **Cards:** 20px horizontal, 20px vertical (`--space-5`)
- **Buttons (default):** 14px vertical, 24px horizontal
- **Buttons (compact):** 10px vertical, 16px horizontal
- **Input fields:** 12px vertical, 16px horizontal, 8px gap between label and input
- **Bottom nav bar:** 12px vertical padding, icons centered
- **Bottom sheets / Modals:** 24px horizontal, 24px top, 32px bottom (safe area compliant)
- **Page horizontal margin (mobile):** 16px
- **Page horizontal margin (desktop):** 40px (within main content area)

---

### 2.4 Border Radius

SpendSpark uses consistently rounded corners to feel friendly, not corporate.

| Token | Value | Usage |
|---|---|---|
| `--radius-sm` | 8px | Badges, tags, small chips |
| `--radius-md` | 12px | Input fields, compact buttons |
| `--radius-lg` | 16px | Cards, bottom sheet top corners, larger buttons |
| `--radius-xl` | 24px | Modal dialogs, full-width hero cards |
| `--radius-full` | 9999px | Pill buttons, avatar frames, streak counter |

---

### 2.5 Elevation & Shadow

Shadows communicate hierarchy and layering. Used sparingly — only where an element truly "floats" above the canvas.

| Level | CSS Shadow | Usage |
|---|---|---|
| **Flat** | none | Standard cards on `--brand-surface` |
| **Raised** | `0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.06)` | Active/hover card states |
| **Floating** | `0 4px 16px rgba(0,0,0,0.10), 0 2px 8px rgba(0,0,0,0.08)` | FAB button, bottom sheet drag handle zone |
| **Modal** | `0 20px 60px rgba(0,0,0,0.20)` | Modal dialogs, badge award overlay |

---

### 2.6 Component Patterns

#### Cards
The primary UI container for expenses, goals, subscriptions, and badges.

- **Style:** White background, `--radius-lg` (16px), flat shadow by default, Raised shadow on hover/press
- **Structure (top-to-bottom):** Optional icon/emoji row → Title + Subtitle → Primary metric (Cal Sans) → Supporting text/labels → Optional action row (text link or compact button)
- **Category tiles (dashboard):** Left-edge color bar in category color, 4px wide, full-height of the card
- **Goal cards:** Full-width animated progress bar at the bottom of the card
- **Subscription cards:** Right-aligned "Renewing in X days" chip when applicable

#### Buttons

| Variant | Style | Usage |
|---|---|---|
| **Primary** | Solid `--brand-primary` fill, white text, `--radius-lg` | Main CTA (Save, Confirm, Create Goal) |
| **Secondary** | `--brand-primary-light` fill, `--brand-primary` text | Supporting actions (Edit, View Details) |
| **Destructive** | Solid `--semantic-error` fill, white text | Delete, Cancel Subscription |
| **Ghost** | Transparent, `--neutral-600` text, border on hover | Dismiss, Skip, Cancel |
| **Icon Button (FAB)** | Circular, `--brand-primary`, white icon, Floating shadow | Global "+" Add Expense action |
| **Chip / Tag** | Pill shape (`--radius-full`), category-colored background (light tint), category-colored text | Category selectors, filter tags |

**Disabled state for all buttons:** 40% opacity, `cursor: not-allowed`, no shadow.

#### Forms & Inputs

- **Text inputs:** White background, `--neutral-200` 1px border at rest, `--brand-primary` 2px border on focus, `--semantic-error` 2px border on error
- **Label:** Inter Medium, 13px, `--neutral-600`, 6px above input
- **Helper text:** Inter Regular, 12px, appears below input — `--neutral-600` normally, `--semantic-error` on error
- **Amount input (special):** Large Cal Sans 36px, center-aligned, minimal chrome — feels like a native calculator
- **Category selector:** A horizontally scrollable row of emoji+label chips; selected chip is filled with category color (light), unselected is outlined
- **Date input:** Native date picker triggered via a styled button showing "Today" or the formatted date; never a raw `<input type="date">`

#### Charts

- **Donut / Pie Chart:** Built with an animated SVG or Canvas library (e.g., Recharts or Chart.js). Segments use category colors. Inner label shows total spend in Cal Sans. Clickable segments.
- **Bar Chart:** Horizontal bars for category comparison; vertical bars for date-range trend view. Rounded bar caps (`border-radius: 4px`). Animated fill on render.
- **Progress Bars:** Full-width, pill-shaped (`--radius-full`), animated fill. Color tracks category color (goals use `--brand-primary`). 6px height for compact, 12px for goal cards.

#### Modals & Bottom Sheets

- **Mobile:** Bottom sheet with drag handle at top. Slides up from bottom over a darkened, blurred backdrop. Top corners use `--radius-xl` (24px). Never full-screen unless it's a badge celebration or recap view.
- **Desktop:** Centered modal dialog with `--radius-xl`, `Modal` shadow, max-width 520px. Backdrop is semi-transparent `rgba(0,0,0,0.4)`.
- **Badge Celebration:** Full-screen overlay with centered content. Dark gradient backdrop (`rgba(17,24,39,0.95)`). Badge icon centered with glow animation. Cannot be accidentally dismissed — requires explicit "Nice!" button tap.

#### Navigation

- **Mobile:** Fixed bottom navigation bar, 5 items max, icon + label. Active item in `--brand-primary`, inactive in `--neutral-400`. Subtle top border in `--neutral-200`.
- **Desktop:** Left sidebar, 240px wide, collapsed to 72px on medium screens. App logo at top. Nav items are icon + label rows, active state has `--brand-primary-light` background fill.
- **Floating Action Button (FAB):** Circular, 56px diameter, `--brand-primary` background, white "+" icon. Positioned 16px from bottom and 16px from right (mobile), 24px from bottom-right (desktop). Always visible on main screens.

#### Toasts & Notifications

- **Success toast:** Slides down from top (or up from bottom on mobile). Green left-border accent. Auto-dismisses after 3 seconds. Contains checkmark icon + message.
- **Info nudge card:** Appears inline on the dashboard as a dismissible card (not a floating toast). Light `--semantic-info` tinted background. X button in top-right to dismiss.
- **Error state:** Inline below the relevant field — never a blocking alert.
- **Undo toast:** Slides up from bottom, contains action copy ("Subscription archived") + "Undo" text button. 5 second timer with progress bar.

#### Badges & Achievement Chips

- **Earned badge:** Full-color icon (64px for collection view, 48px for profile grid), category/type name below in Inter Medium.
- **Locked badge:** Same icon but desaturated (grayscale), 60% opacity, lock icon overlay. Tooltip/tap reveals unlock condition.
- **Streak counter:** Pill-shaped chip with fire emoji + number + "day streak" label. `--brand-secondary` (orange) background. Placed prominently on dashboard.
- **Leaderboard rank medal:** 🥇🥈🥉 emoji for top 3; numeric rank for others in `--neutral-600` body font.

---

## 3. Page Structure & Navigation

### 3.1 Navigation Architecture

```
SpendSpark
├── Auth Flow (unauthenticated)
│   ├── Landing / Login Page
│   └── Onboarding Flow (3 steps)
│
├── Main App (authenticated) — Bottom Nav / Left Sidebar
│   ├── [1] Dashboard (Home)
│   ├── [2] Expenses (History & Log)
│   ├── [+] Add Expense (FAB — triggers sheet, not a page)
│   ├── [3] Subscriptions
│   ├── [4] Goals
│   └── [5] Profile / Social
│       ├── Profile & Badges
│       ├── Friends & Leaderboard
│       └── Settings
│
└── Overlays & Sheets (context-triggered, not nav items)
    ├── Add Expense Sheet
    ├── Edit Expense Sheet
    ├── Add Subscription Sheet
    ├── Add Goal Sheet
    ├── Badge Award Overlay
    ├── Weekly Recap Full View
    └── Challenge Flow Sheet
```

### 3.2 Page Inventory

---

#### PAGE 1: Landing / Login Page

**Purpose:** First impression for unauthenticated users. Convert visitors to sign-ups. Must establish brand in under 3 seconds.

**Key Components:**
- SpendSpark logo + wordmark (top-left)
- Hero headline: "Know where it went. Actually." (large, bold)
- Hero subline: "The expense tracker that finally gets how Gen Z spends."
- App screenshot / mockup (hero visual — the dashboard or badge celebration)
- "Continue with Google" button (prominent, full-width on mobile)
- "Continue with Apple" button (black, Apple HIG-compliant)
- Fine print: "By signing up, you agree to our Privacy Policy." (link)
- 3 value-prop tiles below fold: See It Instantly / Feel Rewarded / Stay Social
- Subtle social proof: "Join 10,000+ students tracking smarter"

**Navigation Flow:**
- User arrives via direct URL, shared invite link, or marketing link
- Google/Apple OAuth → if new user → Onboarding Flow
- Google/Apple OAuth → if existing user → Dashboard

---

#### PAGE 2: Onboarding Flow (3-Step Stepper)

**Purpose:** Personalize the app and ensure the user logs their first expense within 60 seconds of account creation. Earn the "Welcome Spark" badge.

**Step 1 — Profile Setup**
- Key components: Avatar (auto-filled from Google/Apple), editable display name input, optional monthly budget amount input, "Continue" button
- Optional fields clearly labeled "optional"

**Step 2 — Pick Your Categories**
- Key components: Step indicator (2 of 3), heading "What do you spend on?", grid of category emoji tiles (multi-select, 2–4 required), "Continue" + "Skip" button
- Pre-selected defaults: Food, Fashion, Entertainment, Transport

**Step 3 — Log Your First Expense (or Skip)**
- Key components: Step indicator (3 of 3), motivational heading "Let's log something! 🎉", simplified expense form (amount + description only — category auto-suggested), "Save & Go to Dashboard" CTA, "Skip for now" link
- On save: Welcome Spark + First Log badges awarded simultaneously, routed to Dashboard

**Navigation Flow:**
- Entry: Immediately after OAuth success (new user only)
- Exit: Dashboard (after Step 3 save or skip)
- Step indicator at top shows progress; back button on Steps 2 and 3

---

#### PAGE 3: Dashboard (Home)

**Purpose:** The app's "wow moment." The central hub for spending awareness. Default screen post-login. Serves Maya (visual impact), Jordan (streak + quick scan), and Priya (progress tracking).

**Key Components:**
1. **Header bar:** SpendSpark logo (small), greeting ("Hey Maya 👋"), notification bell icon (badge if unread)
2. **Period selector:** Segmented control — "This Week" | "This Month" | "Custom"
3. **Budget summary bar:** Total Spent (Cal Sans, large) / Total Budget / Remaining — displayed as 3 stacked labels
4. **Budget utilization progress bar:** Full-width, color-coded (green → amber → red as % increases)
5. **Streak chip:** 🔥 7-day streak — pill-shaped, orange, below the summary bar
6. **Donut/Pie chart:** 280px diameter on mobile, 360px on desktop. Interactive segments.
7. **Category tile grid:** 2-column grid on mobile, 3-column on desktop. Cards with left-edge color bar, emoji, name, spend, % of total, mini progress bar
8. **Bar chart (trend):** Full-width, shows daily/weekly spending bars for the selected period
9. **Nudge cards:** 0–2 dismissible insight cards, inline below the bar chart
10. **Weekly Recap card:** Appears on Mondays — "Your week in review" entry card
11. **FAB (Add Expense):** Always visible in bottom-right

**Navigation Flow:**
- Entry: Default after login; Bottom nav "Home" tab
- Tapping category tile → Expense History filtered to that category
- Tapping chart segment → highlights tile + scrolls to it (same page)
- Tapping nudge card "Learn more" → Insights detail (Phase 2)
- Tapping streak chip → Profile (badge/streak view)
- Tapping notification bell → Notifications panel (slide in from right)
- FAB → Add Expense Bottom Sheet

---

#### PAGE 4: Expense History & Filtering

**Purpose:** Full chronological log of all expenses. Search, filter, and manage entries. Serves Priya (pattern-finding) and Jordan (quick verification).

**Key Components:**
1. **Header:** "My Expenses" title, search icon, filter icon (with active-filter badge count)
2. **Active filter chips:** Horizontal scroll row of dismissible chips (e.g., "🍕 Food & Drink ×", "This Month ×") — only shown when filters are active
3. **Total for filtered period:** Bold amount shown when filters are applied ("12 expenses · $342.80")
4. **Date-grouped list:** Expenses grouped by date header ("Today," "Yesterday," "Mon, Jan 13"), newest first
5. **Expense list item:** Category emoji + merchant/description (Body Strong) + amount (right-aligned, Body Strong) + category chip (small pill) + date (Caption, `--neutral-600`)
6. **Load more / Infinite scroll:** 20 items per page; "Load more" button at bottom or auto-load on scroll
7. **Empty state:** Friendly illustration + "No expenses found" + "Clear filters" button or "Log your first expense" CTA

**Navigation Flow:**
- Entry: Bottom nav "Expenses" tab; or tapping a category tile on Dashboard
- Tapping an expense → Edit Expense Bottom Sheet
- Filter icon → Filter Panel (slide-in from right, or bottom sheet on mobile)
- FAB always visible → Add Expense Bottom Sheet

---

#### PAGE 5: Subscription Tracker

**Purpose:** Surface all recurring charges, reveal forgotten costs, and motivate cancellations. High-value instant win for Maya and Jordan.

**Key Components:**
1. **Header:** "Subscriptions" title + "+ Add" button (top-right)
2. **Hero cost summary card:** Full-width, brand-gradient card. Large Cal Sans: "$X/month" and "$Y/year on N subscriptions"
3. **"Renewing Soon" section:** Shows subscriptions renewing within 7 days, with amber "Renewing in X days" badge. Shown only when applicable.
4. **Active subscriptions list:** Sorted by next renewal date (soonest first). Each item: service logo/emoji + name + amount + frequency + "Next: [Date]" label + right-arrow or expand indicator.
5. **Monthly equivalent label:** For annual plans, show "(≈ $X.XX/mo)" in Caption size
6. **"Cancelled" tab:** Archived subscriptions; muted styling, "Reactivate" action
7. **Quick-add search bar:** When adding, shows pre-populated list of common services
8. **Empty state:** "Most people have 6+ subscriptions. Let's find yours 👀" + Add button
9. **FAB** (same global FAB — adds expense, not subscription; subscription-add is via header button)

**Navigation Flow:**
- Entry: Bottom nav "Subscriptions" tab
- Tapping a subscription → Edit/View Subscription Sheet (expand/inline or bottom sheet)
- "+ Add" → Add Subscription Bottom Sheet
- "Renewing Soon" item → expand to show cancel option inline
- Annual cost banner → Breakdown detail (inline expand or sheet)

---

#### PAGE 6: Savings Goals

**Purpose:** Visual, emotionally engaging savings progress. Priya's primary home. Creates daily return motivation.

**Key Components:**
1. **Header:** "My Goals" title + "+ New Goal" button
2. **Active goals section:** Vertically stacked goal cards (or 2-col grid on tablet+)
3. **Goal card:** Goal emoji + name (H3) + current amount / target amount (Cal Sans) + % complete label + animated progress bar + "Add Progress" compact button + "On track / Behind" label (if deadline set) + deadline countdown ("42 days left")
4. **Milestone animation zone:** Inline confetti burst at 25/50/75/100% milestones (triggered once per milestone, never again)
5. **"Completed Goals" section:** Collapsed accordion at bottom, shows archived goals with completion date + earned badge icon
6. **Empty state:** "Set your first goal and start making it happen ✨" + large "+ New Goal" CTA
7. **Free tier limit indicator:** When at 4/5 goals: "1 goal slot remaining" subtle label. At 5/5: disabled "+ New Goal" with upgrade nudge.

**Navigation Flow:**
- Entry: Bottom nav "Goals" tab
- "+ New Goal" → Create Goal Bottom Sheet
- "Add Progress" on a card → Inline input (animated expand within card) or compact sheet
- Completed goal → Badge award overlay triggered if first completion
- Archived goal → tap to view contribution history (read-only sheet)

---

#### PAGE 7: Profile & Badges

**Purpose:** Identity hub and achievement showcase. Motivates ongoing engagement for all personas. Social visibility for Maya.

**Key Components:**
1. **Profile header:** Large avatar (circular, 88px), display name (H1), "@username" (Caption, `--neutral-600`), edit icon
2. **Streak section:** Prominent streak chip (🔥 N-day streak), "Best streak: X days" secondary label
3. **Stats row:** 3-column stat strip: Total Expenses Logged | Total Saved Toward Goals | Badges Earned
4. **Badge collection:** Section header "Badges" + grid (3 per row on mobile, 4 on desktop). Earned badges: full-color. Unearned: grayscale with lock icon overlay.
5. **Locked badge tooltip/tap:** Shows unlock condition ("Log expenses for 7 days in a row")
6. **Friends section:** "Friends (N)" with a horizontal scroll of friend avatars + "Add Friends" chip
7. **Settings link:** Gear icon in header top-right → Settings page
8. **Log out:** In Settings, not on the main profile view

**Navigation Flow:**
- Entry: Bottom nav "Profile" tab; or streak chip on Dashboard; or friend's mini-profile tap from Leaderboard
- Edit profile → Inline editing or edit sheet
- Friend avatar → Mini-profile sheet
- "Add Friends" → Friend Search sheet
- Settings gear → Settings page

---

#### PAGE 8: Friends & Leaderboard

**Purpose:** Social competition and accountability. Jordan's primary motivation engine and viral growth mechanic.

**Key Components:**
1. **Header:** "Friends" title + "Invite Friends" button (top-right, generates link)
2. **Leaderboard section header:** "This Week's Rankings" + "Updated X min ago" caption
3. **Leaderboard list:** Rank medal/number → Avatar → Display name → Score → Trend indicator (↑↓). Current user row: highlighted with `--brand-primary-light` background, pinned at bottom if outside top 5.
4. **Friend row actions:** Tap a friend → mini-profile sheet with "Challenge" button
5. **Active challenge card:** If user is in an active challenge, this card appears at top of Friends tab: both avatars + challenge progress grid + "X days remaining"
6. **Empty state (no friends):** "The leaderboard gets fun with friends. Invite yours! 🎉" + Invite link CTA
7. **"Invite Friends" sheet:** Generated invite link with copy-to-clipboard + WhatsApp/Messages share shortcuts
8. **Friend request notifications:** Pending requests shown as a banner above the leaderboard with Accept/Decline

**Navigation Flow:**
- Entry: Bottom nav "Profile" → Friends tab, or from Profile page friends section
- Tap friend → Mini-profile sheet → "Challenge" → Challenge invite flow
- "Invite Friends" → Share sheet
- Friend request banner → Accept/Decline inline

---

#### PAGE 9: Settings

**Purpose:** Account management, privacy controls, and preference configuration.

**Key Components:**
1. **Header:** Back arrow + "Settings" title
2. **Account section:** Edit display name, Edit avatar, Change monthly budget
3. **Privacy section:** Leaderboard visibility toggle (on/off), Profile visibility (public/private), Delete account (destructive, at bottom with confirmation flow)
4. **Category Budgets section:** List of active categories with editable budget input per category
5. **Notifications section:** Weekly recap toggle, Nudge notifications toggle
6. **About section:** Privacy policy link, Terms of service link, App version
7. **Log out button:** Ghost/destructive style, full-width, bottom of screen

**Navigation Flow:**
- Entry: Profile page settings gear icon
- All changes save inline (no "Save" page button — individual field toggles/inputs auto-save)
- Delete account → Confirmation modal (type "DELETE" to confirm) → logout + data deletion
- Back arrow → Returns to Profile page

---

#### OVERLAY: Add Expense (Bottom Sheet / Modal)

**Purpose:** The most-used flow in the app. Must be under 30 seconds, beginning to end. Accessible from FAB on every main screen.

**Key Components:**
1. **Drag handle** (mobile only) at top center
2. **Title:** "Log Expense" (H2)
3. **Amount input:** Full-width, Cal Sans 36px, centered, "$0.00" placeholder. Auto-focuses and opens numeric keyboard on mobile.
4. **Description/Merchant field:** Text input below amount. "Where'd it go? (optional)" placeholder. Auto-categorization fires as user types.
5. **Category row:** Horizontal chip selector, pre-populated with auto-suggested category highlighted. Tapping opens full category grid.
6. **Date selector:** Defaults to "Today" — styled button showing formatted date. Tapping opens date picker.
7. **Save button:** Full-width Primary button, disabled until amount > 0. "Save Expense" label.
8. **Cancel:** "Cancel" Ghost button below Save, or drag-down gesture on mobile.

**Interaction states:**
- Amount = 0 → Save disabled, no error shown until user tries to submit
- Auto-category suggestion: category chip updates in real-time as description is typed, with subtle pulse animation on update
- Successful save: bottom sheet dismisses with slide-down; success micro-animation (checkmark burst) plays on underlying dashboard

---

#### OVERLAY: Badge Award Celebration

**Purpose:** The dopamine hit. Triggered automatically when a badge is earned. Full-screen, unmissable, celebratory.

**Key Components:**
1. **Full-screen dark overlay** (`rgba(17,24,39,0.95)`)
2. **Animated badge icon:** 120px, animated spin + scale-up + glow effect (1.5 seconds)
3. **"New Badge!" label:** Brand-accent color, Caption size, above the badge
4. **Badge name:** H1, white, bold
5. **Badge description:** Body, `--neutral-400`, below the name
6. **"Share" button:** Secondary (outlined, white border) — generates shareable badge image
7. **"Nice! 🎉" dismiss button:** Primary button, full-width at bottom
8. **Multiple badges:** If 2+ badges earned simultaneously, a "1 of 2" indicator shows at bottom; tapping "Nice!" advances to the next badge

**Navigation Flow:**
- Auto-triggered anywhere in the app when badge condition met
- "Share" → OS share sheet with pre-generated badge image
- "Nice!" → dismisses overlay; returns user to exactly where they were

---

#### OVERLAY: Weekly Recap Full View

**Purpose:** The primary organic-sharing moment. Auto-generated weekly. Shareable to Instagram/TikTok.

**Key Components:**
1. **Full-width "recap card" visual:** Visually polished, square format. Contains: avatar + username, "Week of [dates]", large total spend in Cal Sans, top category with icon and amount, streak flame + count, badge earned (if any), one-line insight.
2. **Accent color:** Uses the most-active category's color as the card's accent/highlight color
3. **Share button row:** "Download Image" | "Share to Instagram" | "Copy Link"
4. **"Past Recaps" link:** Text link below, opens a list of past recap cards (4-week archive)
5. **SpendSpark watermark:** Subtle, bottom of the card: "spendspark.app"

**Navigation Flow:**
- Entry: Dashboard notification card tap (Monday morning) or Profile → Past Recaps
- Share → OS native share sheet with the image pre-attached
- Dismiss → back to Dashboard

---

## 4. Wireframe Descriptions

> All wireframes are described text-based, top-to-bottom, left-to-right. Dimensions are indicative for mobile (375px wide) unless noted. Each section describes the spatial layout and key element placement.

---

### WF-01: Landing / Login Page (Mobile)

```
┌─────────────────────────────────┐
│  [SpendSpark logo + wordmark]   │  ← 40px top padding, left-aligned
│                                 │
│  [App screenshot / hero image]  │  ← Full-width, ~220px tall, rounded
│         (Dashboard mock)        │     corners; subtle drop shadow
│                                 │
│  "Know where it went.           │  ← H1, 28px, bold, left-aligned
│   Actually."                    │     16px left/right margin
│                                 │
│  "The expense tracker that      │  ← Body, 15px, neutral-600
│   finally gets Gen Z."          │
│                                 │
│  [Continue with Google]         │  ← Full-width, white bg, border,
│                                 │     Google icon + label, 52px tall
│  [Continue with Apple]          │  ← Full-width, black bg, white text,
│                                 │     Apple icon + label, 52px tall
│                                 │
│  "By signing up, you agree..."  │  ← Caption, centered, neutral-400
│                                 │
│ ─────────────────────────────── │  ← Divider
│                                 │
│  [🚀 See It Instantly]          │  ← 3 value props in a scroll row
│  [🏅 Feel Rewarded]             │     Each: emoji + short label
│  [👫 Stay Social]               │     Horizontal scroll (overflow)
│                                 │
│  "Join 10,000+ students →"      │  ← Social proof, Caption, centered
└─────────────────────────────────┘
```

---

### WF-02: Onboarding — Step 2 (Category Selection)

```
┌─────────────────────────────────┐
│  [← Back]          [Step 2/3]  │  ← Back arrow (left) + step pills
│                                 │     Step pills: ●●○ (filled/empty)
│  "What do you spend on? 🛍️"    │  ← H1, 28px, 16px margin
│  "Pick what fits your life."    │  ← Body, neutral-600
│                                 │
│  ┌──────────┐  ┌──────────┐    │  ← 2-column grid, 16px gap
│  │ 🍕 Food  │  │ 👗 Fashion│    │     Each tile: 160px wide,
│  │ & Drink  │  │          │    │     72px tall, --radius-lg
│  │ ✓ Selected│  │ ✓ Selected│    │     Selected: brand-primary-light
│  └──────────┘  └──────────┘    │     bg + brand-primary border
│  ┌──────────┐  ┌──────────┐    │
│  │🎬 Entmt  │  │ 🚌 Transport│   │
│  │          │  │          │    │
│  └──────────┘  └──────────┘    │
│  ┌──────────┐  ┌──────────┐    │
│  │📱 Subs   │  │💄 Health  │    │
│  └──────────┘  └──────────┘    │
│  ┌──────────┐  ┌──────────┐    │
│  │✈️ Travel  │  │📚 Education│  │
│  └──────────┘  └──────────┘    │
│                                 │
│  [Continue →]                   │  ← Primary button, full-width
│  [Skip for now]                 │  ← Ghost text link, centered
└─────────────────────────────────┘
```

---

### WF-03: Dashboard / Home (Mobile)

```
┌─────────────────────────────────┐
│  🌟 SpendSpark    [🔔] (badge)  │  ← Header bar, 56px tall
│                                 │
│  Hey Maya 👋                    │  ← Body Strong, neutral-600
│  January 2025                   │  ← Caption
│                                 │
│  [This Week] [This Month] [Custom]│ ← Segmented control, full-width
│               ^^^ active         │
│                                 │
│  ┌─────────────────────────────┐│
│  │  $1,247.80                  ││  ← Cal Sans 48px, total spent
│  │  of $2,000 budget           ││  ← Caption, neutral-600
│  │  ████████████░░░░  62%     ││  ← Progress bar, warning-amber at 80%
│  │  🔥 7-day streak            ││  ← Streak chip, orange pill
│  └─────────────────────────────┘│
│                                 │
│  ┌──────────── Donut ──────────┐│
│  │         ╭───────╮          ││  ← 280px diameter, centered
│  │     ╭───┤$1,247 ├───╮      ││  ← Inner label: Cal Sans total
│  │     │   ╰───────╯   │      ││
│  │     ╰───────────────╯      ││  ← Segments in category colors
│  │  🍕  👗  🎬  🚌  📱  Other  ││  ← Color key dots + emoji row
│  └─────────────────────────────┘│
│                                 │
│  ── Spending by Category ──     │  ← Section header, H3
│                                 │
│  ┌─────────────────────────────┐│
│  │█ 🍕 Food & Drink            ││  ← Category tile
│  │  $412.00         33% ████░  ││  ← Left bar = orange, amount + %
│  └─────────────────────────────┘│
│  ┌─────────────────────────────┐│
│  │█ 👗 Fashion                 ││  ← Pink left bar
│  │  $380.00         30% ████░  ││
│  └─────────────────────────────┘│
│  ┌─────────────────────────────┐│
│  │█ 🎬 Entertainment           ││
│  │  $210.00         17% ███░░  ││
│  └─────────────────────────────┘│
│  [+ 3 more categories]          │  ← Ghost expand link
│                                 │
│  ── This Week's Trend ──        │  ← Section header
│                                 │
│  [Bar chart — 7 bars, M-Su]     │  ← Full-width, 120px tall
│                                 │
│  ── Heads Up 👀 ─────────────── │  ← Nudge card (if applicable)
│  │ You've used 80% of your     ││
│  │ Fashion budget this month.  ││
│  │ $88 remaining.         [✕] ││  ← Dismissible X
│  └─────────────────────────────┘│
│                                 │
│ ─────────────────────────────── │
│ [🏠] [📋] [    ✚    ] [💳] [👤]│  ← Bottom nav (Home/Expenses/FAB/
└─────────────────────────────────┘    Subs/Profile). FAB is oversized.
```

---

### WF-04: Add Expense Bottom Sheet (Mobile)

```
┌─────────────────────────────────┐
│          (dim backdrop)         │
│                                 │
│                                 │
│                                 │
├─────────────────────────────────┤  ← Sheet slides up from here
│          ────                   │  ← Drag handle (4px pill)
│                                 │
│  Log Expense                    │  ← H2, left-aligned
│                                 │
│         $ 47.50                 │  ← Cal Sans 36px, centered
│  ─────────────────────────────  │  ← Bottom-only border input
│  (amount field — auto-focused)  │
│                                 │
│  [Zara                        ] │  ← Text input, description
│  "Where'd it go? (optional)"   │  ← Placeholder
│                                 │
│  Category                       │  ← Label, 13px
│  [🍕Food][👗Fashion✓][🎬Entmt] →│  ← Horizontal chip row, auto-scroll
│   ↑ fashion auto-selected       │     Selected chip filled in pink
│                                 │
│  Date                           │  ← Label
│  [📅 Today, Jan 13]             │  ← Styled date button
│                                 │
│  [        Save Expense       ]  │  ← Primary button, full-width
│  [           Cancel          ]  │  ← Ghost button
│                                 │
└─────────────────────────────────┘
```

---

### WF-05: Subscription Tracker (Mobile)

```
┌─────────────────────────────────┐
│  Subscriptions          [+ Add] │  ← Header, add button top-right
│                                 │
│  ┌─────────────────────────────┐│
│  │ 💳 $89.97/month             ││  ← Hero card: brand gradient bg
│  │ $1,079.64/year              ││  ← Cal Sans, white text
│  │ across 7 subscriptions      ││  ← Caption, white/70%
│  └─────────────────────────────┘│
│                                 │
│  ⚠️ Renewing Soon               │  ← Amber section header
│  ┌─────────────────────────────┐│
│  │ 🎵 Spotify Premium          ││  ← Subscription item
│  │    $9.99/mo  · Renewing in 3d││  ← Amount + amber chip
│  │    [Cancel]                 ││  ← Ghost action link
│  └─────────────────────────────┘│
│                                 │
│  Active Subscriptions           │  ← Section header
│  ┌─────────────────────────────┐│
│  │ 📺 Netflix                  ││
│  │    $15.49/mo · Feb 1        ││
│  └─────────────────────────────┘│
│  ┌─────────────────────────────┐│
│  │ 🎬 Hulu                     ││
│  │    $7.99/mo · Feb 8         ││
│  └─────────────────────────────┘│
│  ┌─────────────────────────────┐│
│  │ 🏋️ Fitness App              ││  ← Custom subscription
│  │    $12.99/mo · Feb 14       ││
│  └─────────────────────────────┘│
│  [Cancelled (2)] tab ──────────  │  ← Tab toggle for archived
│                                 │
│ [🏠] [📋] [  ✚  ] [💳] [👤]   │
└─────────────────────────────────┘
```

---

### WF-06: Savings Goals (Mobile)

```
┌─────────────────────────────────┐
│  My Goals              [+ New]  │  ← Header, new goal button
│                                 │
│  ┌─────────────────────────────┐│
│  │ ✈️ Southeast Asia Trip       ││  ← Goal card
│  │ $1,500 / $3,000  ·  50%     ││  ← Cal Sans amounts, % label
│  │ ████████████░░░░░░░░        ││  ← Animated progress bar (brand-primary)
│  │ On track · 84 days left     ││  ← Status + countdown
│  │                  [Add Progress]│  ← Compact secondary button
│  └─────────────────────────────┘│
│                                 │
│  ┌─────────────────────────────┐│
│  │ 💻 New Laptop               ││
│  │ $200 / $1,200  ·  17%       ││
│  │ ███░░░░░░░░░░░░░░░░         ││
│  │ ~8 months at current pace   ││  ← Estimated completion (no deadline)
│  │                  [Add Progress]│
│  └─────────────────────────────┘│
│                                 │
│  ┌─────────────────────────────┐│
│  │ + Create a new goal         ││  ← Ghost/dashed card CTA
│  │ "What are you saving for?"  ││  ← When slots remain
│  └─────────────────────────────┘│
│                                 │
│  Completed Goals (1) ▼          │  ← Collapsed accordion
│                                 │
│ [🏠] [📋] [  ✚  ] [💳] [👤]   │
└─────────────────────────────────┘
```

---

### WF-07: Friend Leaderboard (Mobile)

```
┌─────────────────────────────────┐
│  Friends             [Invite +] │  ← Header, invite button
│                                 │
│  ┌─────────────────────────────┐│
│  │ 🥊 Active Challenge!        ││  ← Challenge card, amber border
│  │ You vs. Marcus · Day 4/7   ││
│  │ You: ✅✅✅✅  Marcus: ✅✅✅❌ ││  ← Daily check-in grid
│  │ You're winning! 🎉          ││
│  └─────────────────────────────┘│
│                                 │
│  This Week's Rankings           │  ← Section H3
│  Updated 12 min ago             │  ← Caption, neutral-400
│                                 │
│  ┌─────────────────────────────┐│
│  │ 🥇 [avatar] Priya K.  142  ↑││  ← Rank / avatar / name / score / trend
│  └─────────────────────────────┘│
│  ┌─────────────────────────────┐│
│  │ 🥈 [avatar] Sarah L.  128  ─││
│  └─────────────────────────────┘│
│  ┌─────────────────────────────┐│  ← Current user row
│  │ 🥉 [avatar] Maya (you) 115 ↑││  ← brand-primary-light bg highlight
│  └─────────────────────────────┘│
│  ┌─────────────────────────────┐│
│  │  4  [avatar] Jordan   98   ↓││
│  └─────────────────────────────┘│
│  ┌─────────────────────────────┐│
│  │  5  [avatar] Marcus   87   ─││
│  └─────────────────────────────┘│
│                                 │
│ [🏠] [📋] [  ✚  ] [💳] [👤]   │
└─────────────────────────────────┘
```

---

### WF-08: Badge Celebration Overlay

```
┌─────────────────────────────────┐
│                                 │
│  (Full-screen dark overlay      │
│   rgba(17,24,39,0.95))          │
│                                 │
│                                 │
│         New Badge! 🎉           │  ← Caption, brand-accent pink, centered
│                                 │
│         ┌─────────┐             │
│         │  🔥🔥   │             │  ← 120px badge icon, spin+glow anim
│         │ [badge] │             │
│         └─────────┘             │
│                                 │
│       Week Warrior              │  ← H1, white, centered
│                                 │
│  "You logged expenses 7 days    │  ← Body, neutral-400, centered,
│   in a row. You're on fire!"   │     max 260px wide
│                                 │
│                                 │
│   [        Share 📤         ]   │  ← Secondary outlined white button
│   [       Nice! 🎉          ]   │  ← Primary brand-primary button
│                                 │
│            (1 of 2)             │  ← If multiple badges, page indicator
│                                 │
└─────────────────────────────────┘
```

---

### WF-09: Dashboard — Desktop Layout (1280px)

```
┌──────────┬──────────────────────────────────────────────────────────────┐
│          │  Hey Maya 👋  January 2025        [🔔]  [🔥 7d streak]      │
│ 🌟       ├──────────────────────────────────────────────────────────────┤
│ SpendSpk │                                                              │
│          │  [This Week] [This Month ●] [Custom]                        │
│ ──────── │                                                              │
│          │  ┌──────────────────────────┐  ┌────────────────────────┐   │
│ 🏠 Home  │  │  $1,247.80 spent         │  │   [Donut Chart 320px]  │   │
│          │  │  of $2,000 budget        │  │                        │   │
│ 📋 Exps  │  │  ████████████░░  62%    │  │  🍕 33%  👗 30%       │   │
│          │  │  $752.20 remaining       │  │  🎬 17%  Other 20%    │   │
│ 💳 Subs  │  └──────────────────────────┘  └────────────────────────┘   │
│          │                                                              │
│ 🎯 Goals │  ── Category Breakdown ───────────────────────────────────── │
│          │                                                              │
│ 👤 Profile│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐        │
│          │  │█ 🍕 Food    │  │█ 👗 Fashion │  │█ 🎬 Entmt  │        │
│          │  │  $412.00    │  │  $380.00    │  │  $210.00    │        │
│          │  │  33% ████░  │  │  30% ████░  │  │  17% ██░░░  │        │
│          │  └─────────────┘  └─────────────┘  └─────────────┘        │
│          │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐        │
│          │  │█ 🚌 Transport│  │█ 📱 Subs   │  │█ Other      │        │
│          │  │  $98.00     │  │  $89.97     │  │  $57.83     │        │
│          │  └─────────────┘  └─────────────┘  └─────────────┘        │
│          │                                                              │
│          │  ── This Week's Trend ─────────────────────────────────────  │
│          │  [Full-width bar chart, 7 bars, M–Su, 160px tall]           │
│          │                                                              │
│          │  ── Nudge ─────────────────────────────────────────────────  │
│          │  👀 You've used 80% of your Fashion budget.  $88 left. [✕]  │
│          │                                                              │
└──────────┴──────────────────────────────────────────────────────────────┘
                                                           [FAB ✚ 56px]
```

---

## 5. Interaction Patterns

### 5.1 Page & Screen Transitions

| Transition | Pattern | Duration | Easing |
|---|---|---|---|
| Bottom nav tab switch | Content cross-fades; no slide (reduces motion sickness) | 200ms | ease-out |
| Dashboard period toggle | Charts and numbers morph/count-up to new values | 400ms | ease-in-out |
| Sheet open (mobile) | Slide up from bottom, backdrop fades in | 320ms | cubic-bezier(0.32, 0.72, 0, 1) |
| Sheet close (mobile) | Slide down, backdrop fades out | 260ms | ease-in |
| Modal open (desktop) | Scale from 0.95 → 1.0 + fade in | 220ms | ease-out |
| Modal close (desktop) | Scale to 0.95 + fade out | 180ms | ease-in |
| Badge overlay appear | Fade in dark backdrop → badge icon spins in | 600ms total | ease-out for fade, spring for icon |
| Page-level navigation (push) | Slide in from right (mobile); fade (desktop) | 280ms | ease-out |
| Page-level back | Slide out to right (mobile); fade (desktop) | 240ms | ease-in |

**All transitions must respect `prefers-reduced-motion`.** When the user has this preference set:
- All slide/scale transitions are replaced by instant opacity fades (100ms)
- Chart animations are replaced by immediate final state renders
- Badge celebration shows static image instead of animated sequence
- Progress bar fills instantly instead of animating

---

### 5.2 Chart & Data Animations

| Animation | Behavior | Duration |
|---|---|---|
| Donut chart entrance | Segments draw in clockwise from 12 o'clock simultaneously | 600ms |
| Donut chart data update | Segments morph to new sizes (arc interpolation) | 400ms |
| Bar chart entrance | Bars grow upward from baseline, staggered 30ms per bar | 500ms total |
| Bar chart hover | Bar darkens slightly; tooltip fades in above the bar | 150ms |
| Progress bar fill | Fills left-to-right with ease-out, plays on first render and on update | 700ms |
| Milestone celebration (goal) | Progress bar "bounces" at milestone point then confetti bursts from bar end | 1200ms |
| Number count-up | When dashboard period changes, numbers count up from previous to new value | 400ms |
| Category tile entrance | Staggered fade-in + slight upward translate (8px → 0), 60ms delay per tile | Staggered |
| Streak counter increment | Scale-up pulse (1.0 → 1.15 → 1.0) + color flash | 300ms |

---

### 5.3 Micro-Interactions & Feedback

| Trigger | Response |
|---|---|
| Expense saved successfully | Bottom sheet slides down; a checkmark icon bursts (scale 0→1.3→1) on the dashboard, then fades after 1.5s |
| Category chip auto-updated | Chip pulses (brief scale-up) to draw attention to the change; color transitions smoothly |
| Button tap (primary) | Subtle scale-down (1.0 → 0.97) on press; scale back on release |
| Card tap | Background lightens on press (200ms), returns on release — native-feel tap feedback |
| FAB tap | FAB rotates 45° (+ → ×) as sheet opens; rotates back as sheet closes |
| Goal "Add Progress" submit | Progress bar animates to new value; if milestone hit, confetti burst from bar tip |
| Badge earned | Overlay appears mid-session; all background interaction is locked until dismissed |
| Streak broken | Streak counter shows 0 with a gentle "shake" animation (3 oscillations); encouraging toast appears |
| Subscription cancelled | Row slides out with archive animation; undo toast appears with 5s countdown |
| Friend challenge received | Notification badge pulses on Friends nav item; in-app banner slides down |
| Error in form field | Field border transitions to `--semantic-error` red; helper text slides in from below (8px → 0 translate) |

---

### 5.4 Loading States

SpendSpark must never show a blank white screen. Every data-loading moment has an intentional placeholder state.

| Context | Loading Treatment |
|---|---|
| Dashboard initial load | Skeleton shimmer for: budget summary bar, donut chart circle, 4 category tile skeletons, bar chart bar skeletons |
| Expense history list | Skeleton rows (3 lines each, varying widths) for first 5 items |
| Leaderboard | Skeleton avatar circles + text lines for each rank row |
| Goals page | Skeleton goal card with shimmer progress bar |
| Subscription list | Skeleton rows for each subscription item |
| Badge award modal | Spinner on dark backdrop while badge image loads; badge image fades in on ready |
| Weekly recap card | Skeleton card with shimmer; card fades in when generated |

**Skeleton style:** Background `--neutral-100`, shimmer gradient sweeps left-to-right every 1.5s in a loop. Border radius matches the real content element's `--radius` value.

**Offline state:** A top banner ("You're offline — changes will sync when you reconnect") persists while offline. Expense logs queue locally. Previously-loaded data remains visible and usable.

---

### 5.5 Navigation Patterns

#### Bottom Navigation (Mobile)

5 items: Home (🏠) | Expenses (📋) | [FAB ✚ center] | Subscriptions (💳) | Profile (👤)

- The FAB is visually prominent — oversized (56px, extends above nav bar) in brand-primary
- Active nav item shows icon in `--brand-primary` + label below; inactive items in `--neutral-400`
- Navigation between tabs does NOT push to a stack — it switches in place (no back gesture between tabs)
- Within a tab, navigating deeper (e.g., expense detail) uses a push pattern with a back arrow in the header

#### Left Sidebar (Desktop)

- Logo at top (32px logo mark, 120px wordmark)
- Nav items: Dashboard | Expenses | Subscriptions | Goals | Friends | Profile | Settings
- Active item: `--brand-primary-light` background row, `--brand-primary` icon and label
- FAB equivalent: A persistent "+ Log Expense" button at the bottom of the sidebar, above the user avatar

#### Breadcrumbs (Desktop only, for deep pages)

- Shown on: Settings sub-pages, individual goal detail, badge collection
- Format: `Profile > Badges > Badge Name` — plain text links in Caption size, `>` separator
- Not shown on main tab-level pages

#### Back Buttons (Mobile)

- All sub-pages (e.g., Settings, Edit Expense) show a `←` icon button in the header, left-aligned
- Back navigates to the parent within the same tab
- Swipe-right gesture (on supported browsers) also triggers back navigation

#### Step Indicator (Onboarding)

- 3 pill indicators at top of each onboarding step
- Active step: filled, `--brand-primary` color, slightly wider
- Completed step: filled, `--brand-primary` but slightly muted
- Upcoming step: empty, `--neutral-200`
- Tapping a completed step indicator navigates back to that step (non-linear onboarding navigation allowed backward, not forward)

---

### 5.6 Form Interaction Patterns

| Pattern | Detail |
|---|---|
| **Keyboard management** | Amount field auto-focuses on sheet open; triggers numeric keypad on mobile; Tab order follows visual order |
| **Real-time validation** | Errors appear only after a field is touched and blurred (not on first render) — "pristine" state shows no error |
| **Submit disabled guard** | Primary submit button is disabled (greyed, not hidden) until minimum required fields are filled |
| **Auto-save (settings)** | Toggle inputs in Settings auto-save on change with a brief "Saved ✓" inline confirmation |
| **Optimistic updates** | After saving an expense, the UI updates immediately without waiting for server confirmation; if server fails, the entry is rolled back with an error toast |
| **Confirmation dialogs** | Used for: deleting an expense, deleting an account, cancelling a subscription (each has custom copy relevant to the action) |
| **Character limits** | Expense description: 100 chars. Goal name: 40 chars. Display name: 30 chars. Live character counter appears when > 80% of limit used |

---

### 5.7 Notification & Alert Hierarchy

SpendSpark uses a strict notification hierarchy to avoid overwhelming the user. More intrusive = higher priority; higher priority must be used rarely.

| Level | Pattern | Max Concurrent | Dismissal |
|---|---|---|---|
| **L1 — Badge Award** | Full-screen overlay, blocks all interaction | 1 (others queued) | Explicit "Nice!" button only |
| **L2 — Celebration Animation** | Milestone confetti burst (goal progress) — does NOT block | 1 per event | Auto-dismisses after 3s |
| **L3 — Toast notification** | Slides in from top/bottom, overlays content | 1 at a time | Auto-dismisses after 3s; swipe to dismiss early |
| **L4 — Undo toast** | Slides up from bottom with countdown | 1 at a time | 5s countdown + manual dismiss; "Undo" action available |
| **L5 — Nudge cards** | Inline on dashboard, part of scroll flow | Max 2 visible | Tap × to dismiss; does not return same session |
| **L6 — Inline form errors** | Below input field, never floating | 1 per field | Auto-clears when field is corrected |
| **L7 — Info banners** | Below header, full-width | 1 at a time (offline, etc.) | Manual dismiss or condition-resolves |

---

## 6. Accessibility & Motion Contracts

### 6.1 WCAG 2.1 AA Requirements

| Requirement | Implementation |
|---|---|
| **Color contrast — text** | All body text on white: minimum 4.5:1 ratio. `--neutral-900` on white = 16.75:1 ✓. `--neutral-600` on white = 7.09:1 ✓ |
| **Color contrast — interactive** | All button labels, links, and active nav items meet 4.5:1 on their backgrounds |
| **Color not as sole indicator** | Category colors are always paired with emoji icons and text labels — never used as the sole data encoding |
| **Focus indicators** | All interactive elements have a visible focus ring: 2px solid `--brand-primary`, 2px offset. Never suppressed globally (only suppressed on mouse interaction via `:focus-visible`) |
| **Target sizes** | All tap targets are minimum 44×44px, per WCAG 2.5.5 |
| **Chart accessibility** | All charts include a visually hidden `<table>` with the same data, readable by screen readers |
| **Keyboard navigation** | Full app navigable via Tab, Shift+Tab, Enter, Space, Escape, Arrow keys (for segmented controls, chip selectors) |
| **ARIA roles** | Bottom sheet: `role="dialog"` with `aria-modal="true"` and `aria-labelledby`. Overlays trap focus. Charts labeled via `aria-label`. |
| **Skip link** | A "Skip to main content" link is the first focusable element on every page (visible only on keyboard focus) |
| **Error identification** | All form errors include both a color change AND a text description AND an icon — never color-only |

### 6.2 Reduced Motion Contract

When `prefers-reduced-motion: reduce` is detected:

- All CSS transitions reduced to `opacity` changes only, max 100ms
- Donut chart renders in final state immediately (no draw animation)
- Progress bars fill instantly, no ease
- Badge award: static badge image displayed; no spin, no glow
- Confetti effects: replaced by a simple ✅ icon with a success toast
- Skeleton shimmer: replaced by a static, non-animated grey placeholder
- Count-up number animations: disabled; final number shown immediately
- Streak counter pulse: disabled

This behavior is implemented via a CSS class `.reduced-motion` applied to `<html>` based on the media query, and via JavaScript animation duration overrides in the chart library.

---

## 7. Responsive Strategy

### 7.1 Breakpoints

| Name | Min Width | Max Width | Layout |
|---|---|---|---|
| `xs` | 320px | 374px | Single column; compact spacing |
| `sm` | 375px | 767px | Single column; standard mobile layout |
| `md` | 768px | 1023px | 2-column grids; bottom nav retained |
| `lg` | 1024px | 1279px | Left sidebar (72px collapsed); 2–3 column content |
| `xl` | 1280px | 1440px | Left sidebar (240px); 3-column content grid |
| `2xl` | 1441px+ | — | Max content width 1440px; centered with auto margins |

### 7.2 Key Responsive Behaviors

| Component | Mobile | Tablet | Desktop |
|---|---|---|---|
| Navigation | Bottom tab bar (5 items + FAB) | Bottom tab bar (same) | Left sidebar (collapsed/expanded) |
| Dashboard chart | Donut: 280px centered | Donut: 320px, side-by-side with budget summary | Donut: 360px, right of budget summary |
| Category tiles | 1-column (full-width cards) | 2-column grid | 3-column grid |
| Expense history | Single-column list | Single-column list (wider) | List with filter panel as persistent right panel |
| Goals | Single-column stacked cards | 2-column grid | 2-column grid, max 3 cols |
| Subscription list | Single-column | Single-column (wider) | 2-column |
| Forms | Bottom sheet (full-width) | Bottom sheet (max 480px centered) | Modal dialog (max 520px centered) |
| Leaderboard | Single-column | Single-column | Two-panel: leaderboard left, friend detail right |
| Badge grid | 3 per row | 4 per row | 5 per row |
| FAB | Fixed bottom-right, 16px margins | Fixed bottom-right, 24px margins | Fixed bottom-right within content area, 24px margins |

### 7.3 PWA Considerations

- **Install prompt:** On the third visit or after 5 expenses logged, show an in-app banner: "Add SpendSpark to your home screen for the best experience" with an "Add to Home Screen" CTA.
- **Splash screen:** Brand-colored (`--brand-primary`) screen with SpendSpark logo centered. Shown on PWA launch while app hydrates.
- **Status bar:** On iOS, `meta[name="apple-mobile-web-app-status-bar-style"]` set to `black-translucent` to extend brand color behind the status bar.
- **Safe areas:** All fixed bottom elements (bottom nav, FAB, toasts) respect `env(safe-area-inset-bottom)` for iPhone notched models.
- **Offline support:** Service worker caches all static assets and last-loaded dashboard data. Expense logs queue in IndexedDB and sync when connection restores.

---

*Design Specification prepared by OFFICE UX/Design Agent*
*Grounded in SpendSpark PRD v1.0, Product Strategy, and Project Brief*
*Document version 1.0 — To be reviewed alongside Engineering and Product*


## Product Requirements Document
# SpendSpark — Product Requirements Document (PRD)
### Version 1.0 | Status: Draft | Prepared by OFFICE PM Agent

---

## Table of Contents

1. [Product Overview](#1-product-overview)
2. [User Personas Summary](#2-user-personas-summary)
3. [Product Requirements](#3-product-requirements)
   - 3.1 Functional Requirements
   - 3.2 Non-Functional Requirements
4. [User Stories & Acceptance Criteria](#4-user-stories--acceptance-criteria)
5. [Feature Specifications](#5-feature-specifications)
6. [Success Metrics](#6-success-metrics)
7. [Out of Scope (v1)](#7-out-of-scope-v1)

---

## 1. Product Overview

### 1.1 Product Vision
SpendSpark is a gamified expense tracking web application designed exclusively for students and young adults aged 18–25. It transforms the typically tedious act of budgeting into a visually addictive, socially competitive experience that meets Gen Z where their psychology and aesthetics live.

### 1.2 Problem Statement
Young adults aged 18–25 consistently abandon traditional budgeting apps (YNAB, Mint, Monarch Money) because those tools are visually clinical, feature-heavy, require bank linking, and were designed for older, financially disciplined users. This demographic has no dominant platform serving their specific behavioral traits: visual-first consumption, social motivation, short attention spans, and a preference for rewards over lectures.

### 1.3 Solution Summary
SpendSpark provides:
- **Manual expense logging** with instant auto-categorization
- **An animated, beautiful spending dashboard** with charts and category breakdowns
- **A subscription tracker** to surface forgotten recurring costs
- **Savings goals** with progress animations
- **Social gamification** — badges, streaks, and friend leaderboards — to make financial awareness feel as rewarding as the social apps Gen Z already uses daily

### 1.4 Platform
Webapp-first, fully responsive (mobile and desktop). No native app required at launch. Progressive Web App (PWA) architecture recommended for mobile-feel performance.

### 1.5 Phased Delivery
| Phase | Timeline | Focus |
|---|---|---|
| **Phase 1 — MVP** | Launch | Core tracking, dashboard, subscriptions, badges, social login |
| **Phase 2 — Growth** | Month 2–4 | Leaderboards, savings goals, weekly recap, streaks |
| **Phase 3 — Scale** | Month 4–6+ | AI coach, group challenges, merchant insights, Pro tier |

---

## 2. User Personas Summary

| Persona | Age | Key Trait | Primary Feature Need |
|---|---|---|---|
| **Maya** — Fashion-First Spender | 21 | Impulse buyer; aesthetic-driven | Dashboard + Subscription Tracker |
| **Jordan** — Experience Collector | 19 | Streak/points motivated; low patience | Quick log + Leaderboard + Streaks |
| **Priya** — Goal-Oriented Saver | 23 | Financially aware; wants visual progress | Savings Goals + Insights |

All features must be evaluated against at least one of these personas. Features that serve no persona should be deprioritized.

---

## 3. Product Requirements

### 3.1 Functional Requirements

#### FR-01: Authentication & Account Management
- **FR-01.1** The system must support Google OAuth 2.0 sign-in.
- **FR-01.2** The system must support Apple Sign-In.
- **FR-01.3** Users must be able to create and manage a personal profile (display name, avatar, optional monthly budget).
- **FR-01.4** Users must be able to log out from any screen.
- **FR-01.5** The system must persist user sessions across browser closes (refresh token / remember me).
- **FR-01.6** Users must be able to delete their account and all associated data permanently.

#### FR-02: Expense Input & Management
- **FR-02.1** Users must be able to manually log an expense with: amount, date, optional note/merchant name, and category.
- **FR-02.2** The system must auto-suggest a category based on the merchant name or description entered (using keyword/rule-based matching at MVP; ML-enhanced in Phase 2).
- **FR-02.3** Users must be able to override the auto-suggested category.
- **FR-02.4** Default categories must include: Food & Drink, Fashion, Entertainment, Transport, Subscriptions, Health & Beauty, Travel & Experiences, Education, Other.
- **FR-02.5** Users must be able to edit or delete any previously logged expense.
- **FR-02.6** The system must display a chronological expense history list, filterable by category and date range.
- **FR-02.7** The expense log form must be accessible within 2 taps/clicks from any screen in the app.

#### FR-03: Spending Dashboard
- **FR-03.1** The dashboard must display total spend for the current month by default.
- **FR-03.2** The dashboard must render an animated pie chart or donut chart showing spending breakdown by category.
- **FR-03.3** The dashboard must render an animated bar chart showing daily or weekly spending trend for the current period.
- **FR-03.4** Each category tile must display: category name, icon, total spend, and percentage of total budget.
- **FR-03.5** Users must be able to toggle between monthly, weekly, and custom date range views.
- **FR-03.6** Charts and tiles must use entrance animations on first render (fade-in, scale-up) and update animations when data changes.
- **FR-03.7** The dashboard must provide a budget utilization indicator (e.g., "You've used 67% of your monthly budget").
- **FR-03.8** Category tiles that exceed budget thresholds must be visually highlighted (e.g., color shift to red/amber).

#### FR-04: Subscription Tracker
- **FR-04.1** Users must be able to add a subscription with: name, amount, billing frequency (monthly/annual/weekly), next renewal date, and category.
- **FR-04.2** The system must display a consolidated subscription list showing total monthly subscription cost.
- **FR-04.3** The system must surface subscriptions renewing within the next 7 days with a visual alert.
- **FR-04.4** Users must be able to mark a subscription as "cancelled" (archived, not deleted).
- **FR-04.5** The system must offer a pre-populated list of common subscriptions (Spotify, Netflix, Hulu, Apple Music, Disney+, etc.) for quick-add via search.
- **FR-04.6** Total subscription cost must be automatically reflected in the monthly spending dashboard.
- **FR-04.7** The tracker must display an annual cost projection ("You're spending $X/year on subscriptions").

#### FR-05: Savings Goals
- **FR-05.1** Users must be able to create a savings goal with: name, target amount, optional deadline, and an optional icon/emoji.
- **FR-05.2** The system must display goal progress as an animated progress bar, showing amount saved vs. target.
- **FR-05.3** Users must be able to manually log contributions toward a goal.
- **FR-05.4** The system must calculate and display estimated time to goal completion based on current savings pace.
- **FR-05.5** When a goal reaches 25%, 50%, 75%, and 100%, the system must trigger a celebration animation and award a badge.
- **FR-05.6** Users must be able to have up to 5 active savings goals simultaneously (free tier).
- **FR-05.7** Completed goals must be archived and viewable in a "Completed Goals" section.

#### FR-06: Gamification — Badges & Achievements
- **FR-06.1** The system must award badges for defined achievement triggers (see Badge Catalog in Feature Spec section).
- **FR-06.2** When a badge is earned, the system must display a full-screen or modal celebration animation.
- **FR-06.3** Users must be able to view their full badge collection on their profile page.
- **FR-06.4** Badges not yet earned must be displayed as locked/greyed-out with the unlock condition shown.
- **FR-06.5** The system must support "streak" tracking — counting consecutive days or weeks with at least one expense logged.
- **FR-06.6** Streak count must be visible on the home dashboard and profile.
- **FR-06.7** A broken streak must trigger an encouraging (not shaming) message with a prompt to log an expense.

#### FR-07: Leaderboard & Social Features
- **FR-07.1** Users must be able to add friends via username search or shareable invite link.
- **FR-07.2** The leaderboard must rank friends by **savings consistency score** (based on logging streak + progress toward savings goals), NOT by raw spending amount.
- **FR-07.3** The leaderboard must refresh at minimum weekly.
- **FR-07.4** Users must be able to opt out of the leaderboard entirely (privacy setting).
- **FR-07.5** Users must be able to send a "challenge" to a friend (e.g., "I challenge you to log every day this week").
- **FR-07.6** Challenges must have a defined duration (default: 7 days) and an outcome (winner earns a special badge).
- **FR-07.7** Users must be able to control profile visibility (public within friend group / private).

#### FR-08: Weekly Spending Recap
- **FR-08.1** Every Sunday (or end of the user's defined week), the system must generate a visual "Weekly Recap" card.
- **FR-08.2** The recap card must display: total week spend, top spending category, badge earned this week (if any), and streak status.
- **FR-08.3** The recap card must be designed as a shareable image (1:1 and 9:16 formats for Instagram/Stories).
- **FR-08.4** Users must be able to download or share the recap card directly from the app.
- **FR-08.5** The recap must include a simple insight or nudge (e.g., "You spent 30% less on food than last week 🎉").

#### FR-09: Spending Insights & Nudges
- **FR-09.1** The system must generate automated spending nudges when category spend exceeds a defined threshold (e.g., >50% of budget on one category).
- **FR-09.2** Nudges must appear on the dashboard as dismissible notification cards — never as disruptive pop-ups.
- **FR-09.3** Nudges must be written in friendly, jargon-free Gen Z tone (e.g., "Heads up — you're on track to spend $200 on delivery this month 🍕").
- **FR-09.4** Users must be able to set category-level budget limits.
- **FR-09.5** The system must surface a "month-over-month" comparison when sufficient data exists (≥2 months of history).

---

### 3.2 Non-Functional Requirements

#### NFR-01: Performance
- **NFR-01.1** Page load time (Largest Contentful Paint) must be ≤ 2.5 seconds on a standard 4G connection.
- **NFR-01.2** Dashboard chart animations must render at ≥ 60fps on modern mobile browsers (Chrome Mobile, Safari iOS).
- **NFR-01.3** Expense log submission must return a success/failure response within ≤ 1 second.
- **NFR-01.4** The app must be fully functional on viewport widths from 320px (small mobile) to 1440px (desktop).

#### NFR-02: Security & Privacy
- **NFR-02.1** All data in transit must be encrypted via TLS 1.2+.
- **NFR-02.2** All data at rest must be encrypted at the database level.
- **NFR-02.3** No bank API or financial institution integration is required or permitted in v1 — only manual entry.
- **NFR-02.4** No personally identifiable financial data may be sold, shared, or used for advertising targeting.
- **NFR-02.5** OAuth tokens must be stored securely (httpOnly cookies; no localStorage for sensitive tokens).
- **NFR-02.6** The app must comply with GDPR (EU users) and CCPA (CA users) data privacy regulations.
- **NFR-02.7** Users must be presented with a clear, plain-language privacy policy before account creation.

#### NFR-03: Reliability & Availability
- **NFR-03.1** The system must maintain ≥ 99.5% uptime (measured monthly).
- **NFR-03.2** Planned maintenance windows must not exceed 2 hours/month and must occur during off-peak hours (2am–5am local time).
- **NFR-03.3** The system must handle graceful degradation — if analytics services fail, core expense logging must remain functional.
- **NFR-03.4** All user data must be backed up daily with a recovery point objective (RPO) of ≤ 24 hours.

#### NFR-04: Scalability
- **NFR-04.1** The system architecture must support horizontal scaling to handle 50,000 concurrent users without performance degradation.
- **NFR-04.2** The database schema must support efficient querying of expense records for users with up to 5 years of history (≈ 10,000+ expense records per user).
- **NFR-04.3** The leaderboard computation must not block user-facing API responses — leaderboard scores must be computed asynchronously.

#### NFR-05: Accessibility
- **NFR-05.1** The app must meet WCAG 2.1 Level AA compliance.
- **NFR-05.2** All interactive elements must be keyboard-navigable.
- **NFR-05.3** All charts must have accessible text alternatives (screen-reader-friendly data tables).
- **NFR-05.4** Animations must respect the `prefers-reduced-motion` media query — users who opt out of animations must get a static equivalent.

#### NFR-06: Browser & Device Support
- **NFR-06.1** Full functionality must be supported on: Chrome 110+, Safari 15+, Firefox 110+, Edge 110+.
- **NFR-06.2** The app must be installable as a PWA on iOS and Android.

---

## 4. User Stories & Acceptance Criteria

---

### EPIC 1: Authentication & Onboarding

#### US-001: Google Sign-In
**As a** new user, **I want to** sign up using my Google account, **so that** I can create an account in seconds without a separate password.

**Acceptance Criteria:**
- [ ] A "Continue with Google" button is prominently displayed on the landing/login page
- [ ] Clicking the button initiates Google OAuth flow in a popup or redirect
- [ ] On successful auth, the user is created in the system and redirected to the onboarding flow
- [ ] If the Google account already exists in the system, the user is logged in and redirected to the dashboard
- [ ] If the OAuth flow fails, a user-friendly error message is displayed with a retry option
- [ ] The user's Google display name and avatar are imported as defaults for their SpendSpark profile

#### US-002: Apple Sign-In
**As a** new user, **I want to** sign up using my Apple ID, **so that** I can use my existing credentials with privacy protection.

**Acceptance Criteria:**
- [ ] A "Continue with Apple" button is displayed alongside the Google option
- [ ] Apple Sign-In meets Apple's HIG guidelines (black button, correct icon)
- [ ] On first Apple sign-in, the user can choose to share or hide their email (both must work)
- [ ] Subsequent sign-ins with the same Apple ID link to the same SpendSpark account
- [ ] Session persists after browser close via secure refresh token

#### US-003: Onboarding Flow
**As a** newly authenticated user, **I want to** complete a quick setup, **so that** the app is personalized for me from day one.

**Acceptance Criteria:**
- [ ] Onboarding is limited to a maximum of 3 steps (no more)
- [ ] Step 1: Set display name and optional monthly budget amount
- [ ] Step 2: Select 2–4 spending categories most relevant to them (pre-selected defaults: Food, Fashion, Entertainment, Transport)
- [ ] Step 3: Optional — add first expense or skip to dashboard
- [ ] A user can complete the entire onboarding and log their first expense within 60 seconds of account creation
- [ ] A "skip" option is available on all optional steps
- [ ] On completion, an onboarding badge ("Welcome to SpendSpark! 🎉") is awarded

---

### EPIC 2: Expense Logging

#### US-004: Manual Expense Entry
**As a** user, **I want to** quickly log an expense by entering the amount and a short description, **so that** I can track my spending in under 30 seconds.

**Acceptance Criteria:**
- [ ] A prominent "+" or "Add Expense" button is accessible from every main screen
- [ ] The log form includes: Amount (required, numeric), Description/Merchant (optional text), Category (required, auto-suggested), Date (defaults to today, editable)
- [ ] Tapping the amount field opens the native numeric keyboard on mobile
- [ ] Auto-categorization fires as the user types a description, updating the category chip in real time
- [ ] The form can be submitted by pressing Enter/Return or tapping a "Save" button
- [ ] On successful save, a micro-animation (e.g., checkmark burst) confirms the entry
- [ ] The new expense appears immediately at the top of the expense history list

#### US-005: Edit and Delete Expense
**As a** user, **I want to** edit or delete an expense I logged incorrectly, **so that** my data stays accurate.

**Acceptance Criteria:**
- [ ] Tapping any expense in the history list opens an edit view pre-populated with current values
- [ ] All fields (amount, description, category, date) are editable
- [ ] A "Delete" option is available within the edit view, with a confirmation dialog before permanent deletion
- [ ] Saving edits updates the dashboard and all aggregates in real time
- [ ] Deleting an expense removes it from all views, recalculates totals, and potentially removes a badge if the qualifying transaction is deleted (with user notification)

#### US-006: Expense History & Filtering
**As a** user, **I want to** browse and filter my past expenses, **so that** I can find specific transactions and understand my patterns over time.

**Acceptance Criteria:**
- [ ] Expense history is displayed as a scrollable list, sorted by date (newest first by default)
- [ ] Users can filter by: category (multi-select), date range (presets: this week, this month, last month, custom), and minimum/maximum amount
- [ ] Applied filters are displayed as dismissible chips above the list
- [ ] An empty state (no results) shows a friendly illustration and prompt to clear filters or log an expense
- [ ] The list supports infinite scroll or pagination (load 20 items at a time)

---

### EPIC 3: Spending Dashboard

#### US-007: View Monthly Spending Overview
**As a** user, **I want to** see an animated, visual breakdown of where my money went this month, **so that** I can instantly understand my spending habits.

**Acceptance Criteria:**
- [ ] The dashboard is the default home screen after login
- [ ] An animated donut/pie chart renders on load showing spending by category
- [ ] Tapping a chart segment highlights that category and scrolls to its detail tile
- [ ] Category tiles show: icon, category name, total amount spent, % of total, and a mini progress bar vs. budget limit (if set)
- [ ] A summary bar at the top shows: total spent, total budget, and amount remaining
- [ ] Charts animate in on load; they do not re-animate on every scroll
- [ ] Data reflects all expenses logged in the selected time period

#### US-008: Switch Dashboard Time Period
**As a** user, **I want to** toggle between weekly, monthly, and custom date ranges on my dashboard, **so that** I can analyze my spending across different time horizons.

**Acceptance Criteria:**
- [ ] A segmented control or tab bar allows switching between "This Week," "This Month," and "Custom"
- [ ] Selecting "Custom" opens a date range picker
- [ ] Charts and all totals update instantly when the period changes
- [ ] The currently selected period is clearly indicated

#### US-009: Category Budget Alerts
**As a** user, **I want to** see a visual alert when I'm overspending in a category, **so that** I'm aware before I go further over budget.

**Acceptance Criteria:**
- [ ] Users can set a budget limit per category from the dashboard or settings
- [ ] When a category reaches 80% of its budget, the category tile changes color (amber/yellow)
- [ ] When a category exceeds 100% of its budget, the tile turns red and displays an "Over budget" label
- [ ] A non-intrusive nudge card appears on the dashboard (dismissible) with spending context
- [ ] No disruptive modal or blocking pop-up interrupts the user's flow

---

### EPIC 4: Subscription Tracker

#### US-010: Add a Subscription
**As a** user, **I want to** log my recurring subscriptions, **so that** I can see how much I'm spending on them each month and catch any I've forgotten.

**Acceptance Criteria:**
- [ ] The Subscription Tracker is accessible from the main navigation
- [ ] Users can add a subscription by searching a pre-populated list (Spotify, Netflix, etc.) or entering a custom name
- [ ] Required fields: name, amount, billing frequency (weekly/monthly/annual), next renewal date
- [ ] On save, the subscription appears in the tracker list sorted by next renewal date
- [ ] Monthly equivalent cost is calculated and displayed for annual/weekly subscriptions
- [ ] Total monthly subscription cost is shown prominently at the top of the tracker

#### US-011: Subscription Renewal Alerts
**As a** user, **I want to** be alerted when a subscription is about to renew, **so that** I can decide whether to cancel it before being charged.

**Acceptance Criteria:**
- [ ] Subscriptions renewing within the next 7 days are flagged with a visual "Renewing Soon" badge in the tracker list
- [ ] A summary alert appears at the top of the Subscription Tracker screen if any subscription renews in ≤ 7 days
- [ ] Users can mark a subscription as "cancelled" directly from the alert, which archives it
- [ ] Archived (cancelled) subscriptions are viewable in a separate "Cancelled" tab

#### US-012: View Annual Subscription Cost
**As a** user, **I want to** see how much I'm spending annually on subscriptions, **so that** I understand the full-year impact of my recurring costs.

**Acceptance Criteria:**
- [ ] The tracker displays a banner: "You're spending $[X]/year on [N] subscriptions"
- [ ] Annual cost is calculated as: sum of (monthly equivalent × 12) for all active subscriptions
- [ ] Tapping the banner shows a breakdown of each subscription's annual cost
- [ ] This figure updates immediately when subscriptions are added, edited, or cancelled

---

### EPIC 5: Savings Goals

#### US-013: Create a Savings Goal
**As a** user, **I want to** set a savings goal with a target amount and deadline, **so that** I have a tangible, motivating target to work toward.

**Acceptance Criteria:**
- [ ] Users can access goal creation from the Goals tab in the main navigation
- [ ] Required fields: goal name, target amount
- [ ] Optional fields: deadline date, icon/emoji selector
- [ ] On save, an animated goal card appears on the Goals screen with a 0% progress bar
- [ ] Users can have up to 5 active goals simultaneously (free tier)
- [ ] Attempting to add a 6th goal on the free tier shows a friendly upgrade prompt (Phase 3)

#### US-014: Log Progress Toward a Goal
**As a** user, **I want to** manually add money I've saved toward a goal, **so that** I can watch my progress bar grow.

**Acceptance Criteria:**
- [ ] A "Add Progress" button on each goal card opens a simple input for the contribution amount and optional date
- [ ] The progress bar animates smoothly to the new percentage after each contribution
- [ ] The goal card displays: current amount, target amount, percentage complete, and days remaining (if deadline set)
- [ ] Reaching 25%, 50%, 75%, and 100% milestones triggers a celebration animation
- [ ] A goal at 100% is marked "Complete!" and triggers a full-screen confetti/celebration animation + badge award

#### US-015: View Savings Timeline
**As a** user, **I want to** see an estimated completion date for my goal, **so that** I know whether I'm on track.

**Acceptance Criteria:**
- [ ] If a deadline is set: display "On track" or "Behind schedule" based on current contribution pace
- [ ] If no deadline is set: display estimated completion date based on average monthly contributions
- [ ] If insufficient data exists (< 2 contributions), display a prompt to log more progress to see the estimate
- [ ] The estimate updates each time a new contribution is logged

---

### EPIC 6: Gamification

#### US-016: Earn Badges
**As a** user, **I want to** earn badges for financial milestones and usage habits, **so that** I feel rewarded and motivated to keep engaging.

**Acceptance Criteria:**
- [ ] The system automatically awards badges when conditions are met (see Badge Catalog in Section 5)
- [ ] Badge awards trigger a full-screen or modal celebration animation with the badge name and description
- [ ] Users can dismiss the badge award screen with a tap/click
- [ ] All earned badges are visible on the user's profile page with earned date
- [ ] Unearned badges are visible but greyed out, with unlock condition shown on hover/tap
- [ ] Badge awards persist even if the qualifying action is later edited (exception: account deletion)

#### US-017: Maintain a Logging Streak
**As a** user, **I want to** see my current logging streak and be motivated to maintain it, **so that** I build a consistent habit of tracking expenses.

**Acceptance Criteria:**
- [ ] A streak counter (e.g., "🔥 7-day streak") is visible on the dashboard home screen
- [ ] A streak increments for each calendar day that contains at least one logged expense
- [ ] If a user misses a day, the streak resets to 0 with an encouraging message (e.g., "Start a new streak today! You've got this 💪")
- [ ] Streak milestones (3, 7, 14, 30 days) award specific badges
- [ ] Users are not shamed for broken streaks — tone is always encouraging

#### US-018: View Friend Leaderboard
**As a** user, **I want to** see how my savings consistency compares to my friends', **so that** I'm motivated to keep up and improve.

**Acceptance Criteria:**
- [ ] The Leaderboard tab displays friends ranked by "savings consistency score" (logging streak + goal progress)
- [ ] Each leaderboard entry shows: rank, avatar, display name, and score
- [ ] The current user's own position is always visible (pinned at bottom if outside top 10)
- [ ] Users can opt out of the leaderboard from privacy settings, which removes them from all friends' leaderboards
- [ ] If a user has no friends added, the leaderboard shows an empty state with a prompt to invite friends
- [ ] The leaderboard score is NEVER based solely on total spending amount

#### US-019: Add Friends & Send Invites
**As a** user, **I want to** find friends on SpendSpark and invite new ones, **so that** I can use the social features with people I know.

**Acceptance Criteria:**
- [ ] Users can search for friends by SpendSpark username
- [ ] Users can generate a unique shareable invite link (valid for 7 days)
- [ ] Incoming friend requests appear as a notification badge on the profile/friends icon
- [ ] Users can accept or decline friend requests
- [ ] A user can have up to 50 friends on the free tier
- [ ] Users can remove a friend at any time, which removes both parties from each other's leaderboard

#### US-020: Send a Friend Challenge
**As a** user, **I want to** challenge a friend to a logging streak duel, **so that** we can motivate each other competitively.

**Acceptance Criteria:**
- [ ] A "Challenge" button is accessible from the leaderboard or a friend's profile
- [ ] Challenge type at MVP: "Log an expense every day for 7 days"
- [ ] The challenged friend receives an in-app notification and can accept or decline
- [ ] A progress tracker shows both participants' daily check-ins during the challenge
- [ ] At challenge end, the winner (most days logged) is declared and earns a "Challenge Winner 🏆" badge
- [ ] In case of a tie, both users earn the badge

---

### EPIC 7: Weekly Recap & Sharing

#### US-021: Receive Weekly Spending Recap
**As a** user, **I want to** receive a visual summary of my week's spending every week, **so that** I can reflect on my habits and share my progress.

**Acceptance Criteria:**
- [ ] A "Weekly Recap" card is generated automatically at week's end (Sunday midnight or Monday morning)
- [ ] The card is accessible from the dashboard as a notification or dedicated "Recap" section
- [ ] The card includes: total spend for the week, top category, streak status, any badge earned, and a personalized insight line
- [ ] The card is visually polished, on-brand, and formatted for mobile sharing (1:1 ratio minimum)
- [ ] Users can tap "Share" to download the card as an image or share directly to Instagram/TikTok/Messages
- [ ] Users who have not logged any expenses that week see an encouraging card prompting them to start

---

## 5. Feature Specifications

---

### FS-01: Manual Expense Input with Auto-Categorization
**Priority:** 🔴 Must-Have (Phase 1)

**Description:**
The core data entry mechanism. Must be fast, frictionless, and intelligent enough to reduce the cognitive load of categorizing expenses.

**User Flow:**
1. User taps the floating "+" action button (visible on all main screens)
2. A bottom sheet (mobile) or modal (desktop) slides up with the expense form
3. User enters the amount using the native numeric keypad
4. User optionally types a merchant/description (e.g., "Zara")
5. As they type, the category field auto-updates to the best-matched category (e.g., "Fashion")
6. User confirms or overrides the category by tapping the category chip
7. Date defaults to today; user can tap to change
8. User taps "Save" (or presses Enter)
9. A success micro-animation plays; the sheet dismisses
10. The new expense appears at the top of the expense list; dashboard totals update

**Auto-Categorization Logic (MVP):**
| Keyword/Merchant Pattern | Category |
|---|---|
| Zara, H&M, SHEIN, ASOS, Depop, Nike, Adidas | Fashion |
| Uber Eats, DoorDash, McDonald's, Starbucks, Chipotle | Food & Drink |
| Spotify, Netflix, Hulu, Apple TV, Disney+ | Subscriptions |
| Uber, Lyft, Metro, Bus, Gas | Transport |
| Sephora, Ulta, CVS Pharmacy | Health & Beauty |
| Concert, Event, Movie, Theater | Entertainment |
| Airbnb, Hotel, Flight, Trip | Travel & Experiences |

**Edge Cases & Error Handling:**
- **Empty amount:** Save button is disabled; field border turns red with "Please enter an amount" helper text
- **Amount = $0:** Warn with a confirmation: "Are you sure you want to log $0.00?"
- **Future date:** Allow (useful for scheduling) but show a subtle "Future date" label on the expense card
- **Unrecognized description:** Default to "Other" category with a nudge to set category manually
- **Very large amount (>$10,000):** Show a soft confirmation: "Just confirming — you're logging $[X]?"
- **No internet connection:** Queue the expense locally and sync when connection restores; show an "Offline — will sync" indicator

---

### FS-02: Animated Spending Dashboard
**Priority:** 🔴 Must-Have (Phase 1)

**Description:**
The "wow moment" of SpendSpark. The first screen a user sees after login. Must be visually stunning, immediately informative, and fast.

**User Flow:**
1. User logs in → lands on Dashboard
2. Header shows: greeting ("Hey Maya 👋"), current month name, total spent / total budget
3. Animated donut chart fades in and rotates to final state (600ms animation, respects `prefers-reduced-motion`)
4. Category tiles animate in sequentially below the chart (staggered entrance, 100ms delay each)
5. User taps a category tile → chart segment highlights; tile expands to show recent transactions in that category
6. User taps "This Week" tab → chart and tiles transition to weekly data with a smooth morph animation
7. User taps a specific bar in the bar chart → sees a tooltip with spend total for that day

**Visual Design Specifications:**
- Donut chart: vibrant, brand-consistent color palette per category (consistent colors used everywhere)
- Category tiles: card-based, with emoji icon, category name, amount, and % bar
- Over-budget categories: amber at 80%+, red at 100%+
- Typography: large, bold amount figures; smaller secondary labels

**Edge Cases & Error Handling:**
- **No expenses logged yet:** Show an inviting empty state illustration ("Your spending story starts here ✨") with a large CTA to log first expense; no broken/empty charts
- **Single category = 100% of spend:** Donut chart shows a full circle in that category's color — still renders correctly
- **Budget not set:** Hide the "% of budget used" indicator; show a subtle prompt "Set a monthly budget to unlock insights →"
- **Very many categories:** Limit chart to top 6 categories; group remaining as "Other" with a drill-down option
- **Slow data load:** Skeleton/shimmer loading state for all chart and tile areas — never blank white space

---

### FS-03: Subscription Tracker
**Priority:** 🔴 Must-Have (Phase 1)

**Description:**
A dedicated screen to surface all recurring charges. One of the highest-value instant wins for the target audience, who research shows spends $50–$150/month on forgotten subscriptions.

**User Flow:**
1. User navigates to "Subscriptions" tab from bottom nav
2. Hero section shows: "You're spending $[X]/month · $[Y]/year on [N] subscriptions"
3. Subscriptions are listed sorted by next renewal date (soonest first)
4. Subscriptions renewing in ≤7 days are grouped at the top under a "Renewing Soon" header with amber accent
5. User taps "+ Add Subscription"
6. Search bar pre-populates with common services; user selects or types custom
7. User fills in amount, frequency, next renewal date → saves
8. The new subscription appears in the list with a gentle slide-in animation
9. User taps an existing subscription → expand/edit view with option to cancel (archive)

**Edge Cases & Error Handling:**
- **No subscriptions added:** Empty state with copy like "You have no subscriptions tracked. Most people have 6+ — let's find yours 👀" + Add button
- **Annual billing frequency:** Display monthly equivalent in parentheses: "$99/year ($8.25/month)"
- **Subscription already past renewal date:** Flag as "Renewal Overdue?" with a prompt to update the date or cancel
- **Duplicate subscription name:** Warn "You already have a 'Spotify' subscription — add another one?" (some users share accounts or have multiple)
- **Cancelled subscription accidentally:** Provide a 5-second undo toast before archiving is finalized

---

### FS-04: Savings Goals with Progress Animations
**Priority:** 🟡 Should-Have (Phase 2)

**Description:**
The bridge between expense awareness and behavioral change. Savings goals create emotional investment in the app and give Priya-type users a core reason to return daily.

**User Flow:**
1. User navigates to "Goals" from bottom nav
2. Active goals are displayed as animated cards with progress bars
3. User taps "+ New Goal"
4. Enters: goal name (e.g., "Southeast Asia Trip ✈️"), target amount ($3,000), optional deadline
5. Goal card appears with 0% progress bar and a motivational sub-line ("$3,000 to go!")
6. User taps "Add Progress" on a goal card
7. Enters contribution amount → progress bar animates to new %
8. At 50% milestone: confetti burst animation + "Halfway there! 🎉" badge award
9. At 100%: full-screen celebration animation + "Goal Achieved! 🏆" badge + card moves to "Completed" archive

**Edge Cases & Error Handling:**
- **Contribution exceeds remaining goal amount:** Ask "This takes you over your goal! Log $[remaining] to complete it?" — do not silently cap
- **Goal deadline has passed but not complete:** Mark goal card with "Deadline passed" in amber; do not auto-delete; prompt to extend or close
- **No contributions in 30 days:** Show a gentle nudge card on the goal: "Your Southeast Asia Trip goal misses you 😢 — any progress to add?"
- **User deletes a goal:** Require confirmation; warn that progress history will be lost; goal completion badges are retained

---

### FS-05: Badge & Achievement System
**Priority:** 🔴 Must-Have (Phase 1)

**Description:**
The dopamine engine of SpendSpark. Every badge must feel earned, celebratory, and shareable. Locked badge visibility creates aspirational motivation.

**Badge Catalog (v1):**

| Badge Name | Trigger | Category |
|---|---|---|
| 🎉 Welcome Spark | Complete onboarding | Onboarding |
| 📝 First Log | Log your first expense | Milestone |
| 🔥 3-Day Streak | Log expenses 3 days in a row | Streak |
| 🔥🔥 Week Warrior | Log expenses 7 days in a row | Streak |
| 💪 Two-Week Grind | 14-day logging streak | Streak |
| 🏅 Month Master | 30-day logging streak | Streak |
| 👀 Sub Spotter | Add your first subscription | Subscriptions |
| ✂️ Sub Slayer | Cancel your first subscription | Subscriptions |
| 🎯 Goal Setter | Create your first savings goal | Goals |
| 🚀 Halfway There | Reach 50% on any savings goal | Goals |
| 🏆 Goal Crusher | Complete a savings goal | Goals |
| 👫 Social Spark | Add your first friend | Social |
| 🥊 Challenge Accepted | Accept a friend challenge | Social |
| 🏆 Challenge Winner | Win a friend challenge | Social |
| 💚 Frugal Week | Spend under budget in all categories for 7 days | Insights |
| 🍕 Food Watcher | Log food expenses for 7 consecutive days | Category |
| ✈️ Traveler | Log a Travel & Experiences expense | Category |

**User Flow (Badge Award):**
1. Trigger condition met (e.g., 7-day streak achieved)
2. A full-screen modal overlay appears with:
   - Animated badge icon (spin + glow effect, 1.5 seconds)
   - Badge name and description
   - "Share" button (generates shareable image) and "Nice!" dismiss button
3. Badge added to profile collection with earned timestamp
4. Dismissed overlay returns user to where they were

**Edge Cases & Error Handling:**
- **Same badge cannot be earned twice** (streaks: only once per streak tier, not re-earnable after reset)
- **Badge animation fails to load:** Fall back to a static badge image — never a broken/empty modal
- **User earns multiple badges simultaneously** (e.g., completes onboarding AND logs first expense): Queue badge modals and display them sequentially with a "2 new badges!" teaser

---

### FS-06: Friend Leaderboard & Challenges
**Priority:** 🟡 Should-Have (Phase 2)

**Description:**
The viral and retention engine of SpendSpark. Social competition drives word-of-mouth growth and weekly return visits. Must be carefully framed to never shame users.

**Leaderboard Scoring Algorithm:**
```
Score = (Current Streak Days × 3) + (Avg. Goal Progress % across active goals × 2) + (Badges Earned × 5)
```
*Note: Raw spending amount is NEVER part of the score. This is explicitly by design.*

**User Flow (Leaderboard):**
1. User navigates to "Friends" tab
2. Leaderboard renders with friends sorted by score, highest first
3. Each row: rank medal (🥇🥈🥉 for top 3), avatar, name, score, and a small trend indicator (↑↓ since last week)
4. User's own row is highlighted and pinned to bottom if outside top 5
5. User taps a friend's row → mini profile view with their public badges and current streak
6. User taps "Challenge" on a friend's row → challenge invite sent
7. User taps "Invite Friends" → generates shareable link with custom copy ("Join me on SpendSpark!")

**Challenge Flow:**
1. Challenger taps "Challenge [Friend Name]" — selects challenge type (default: 7-Day Streak Duel)
2. Friend receives in-app notification: "[Maya] challenged you to a 7-day logging streak! Accept?"
3. Friend accepts → challenge begins immediately; both see a shared challenge tracker
4. Challenge card shows: both avatars, daily check-in grid (✅/❌), days remaining, current leader
5. At day 7: winner declared with celebration animation + badge

**Edge Cases & Error Handling:**
- **Friend opts out of leaderboard:** They do not appear in the leaderboard but can still receive/send challenges (their score is hidden)
- **Challenge declined:** Challenger receives a notification "Challenge declined" — no shame, no further prompts
- **Tie on leaderboard score:** Sort tied users alphabetically; show "=" indicator instead of individual ranks
- **Leaderboard with only 1 friend:** Show a single-friend list with a strong prompt to invite more ("The more friends, the more fun — invite 3 more!")
- **Leaderboard computations lag:** Show last-computed scores with a subtle "Updated [X] min ago" timestamp; never show loading spinners blocking the entire leaderboard

---

### FS-07: Weekly Spending Recap Card
**Priority:** 🟡 Should-Have (Phase 2)

**Description:**
A shareable, visually beautiful summary of the user's week. The primary organic acquisition mechanic — every shared card is a SpendSpark ad.

**Card Design Spec:**
- Format: 1:1 square (shareable to feed) + optional 9:16 (Stories)
- Content: Username/avatar, week dates, total spend, top category (icon + amount), streak flame, any badge earned, a one-line insight, SpendSpark logo/watermark
- Colors: Use the user's most-active category's color as the accent
- Fonts: Bold numerics, clean sans-serif — matches in-app aesthetic

**User Flow:**
1. System generates recap card on Sunday night (or Monday morning)
2. User sees a "Your Week in Review" notification card on the dashboard
3. User taps → recap card expands to full view
4. User taps "Share" → bottom sheet with options: Download Image, Share to Instagram, Copy Link
5. Shared image includes watermark: "Track yours at spendspark.app"

**Edge Cases & Error Handling:**
- **No expenses logged that week:** Generate a card that shows $0 spend with a gentle message: "No spending logged this week. Is that accurate, or do you have some catching up to do? 😄"
- **Image generation fails:** Show a text-based fallback summary in-app; do not show a blank or broken card
- **User dismisses without sharing:** Card remains accessible in a "Past Recaps" archive for 4 weeks

---

### FS-08: Spending Insights & Nudges
**Priority:** 🟡 Should-Have (Phase 2)

**Description:**
Contextual, friendly push nudges that surface behavioral insights without overwhelming or lecturing. Must feel like a friend's text, not a bank alert.

**Nudge Trigger Rules:**
| Trigger Condition | Nudge Message |
|---|---|
| Category spend > 50% of budget | "Heads up — you've used 50% of your [category] budget already this month 👀" |
| Category spend > 80% of budget | "Almost at your [category] limit! $[X] left for the rest of the month" |
| Category spend > 100% of budget | "You're over your [category] budget for this month. No worries — new month incoming 💪" |
| Food delivery spend > $100/month (no budget set) | "You're on track to spend $[X] on food delivery this month 🍕 — just so you know!" |
| No expenses logged in 3 days | "Haven't seen you in a while! Log an expense to keep your streak alive 🔥" |
| Month-over-month spend increase > 25% in a category | "You've spent [X]% more on [category] than last month — anything special going on?" |
| Subscription renewing in 3 days | "Heads up: [Subscription] renews in 3 days ($[X]) — still using it?" |

**Edge Cases & Error Handling:**
- **Max 2 nudge cards visible on dashboard at once** — oldest dismissed first if queue exceeds 2
- **User dismisses a nudge:** Do not re-show the same nudge for that trigger until the next calendar period
- **User has no budget set:** Nudges using budget % are suppressed; absolute-amount nudges still fire
- **All nudges must be dismissible** — no persistent, blocking alerts

---

## 6. Success Metrics

### 6.1 Acquisition Metrics
| Metric | Target (90 Days Post-Launch) | How to Measure |
|---|---|---|
| Registered Users | ≥ 10,000 | Auth system user count |
| Organic Referral Rate | ≥ 20% of new signups from share links | Referral link attribution at signup |
| Weekly Recap Share Rate | ≥ 15% of active users share their recap | Share button tap events |
| Invite Link Conversion Rate | ≥ 30% of invite link clicks result in signup | Link UTM tracking |

### 6.2 Activation Metrics
| Metric | Target | How to Measure |
|---|---|---|
| Onboarding Completion Rate | ≥ 85% of signups complete all 3 steps | Funnel analytics |
| First Expense Logged Rate | ≥ 75% of signups log ≥ 1 expense within 24h | Event: `expense_created` within 24h of `user_created` |
| Time to First Expense | ≤ 60 seconds from account creation | Timestamp delta between `user_created` and first `expense_created` |
| First Badge Earned Rate | ≥ 90% of activated users earn at least 1 badge | Badge award events |

### 6.3 Retention Metrics
| Metric | Target | How to Measure |
|---|---|---|
| Day-7 Retention | ≥ 35% | Users who return and log ≥ 1 expense on Day 7 |
| Day-30 Retention | ≥ 20% | Users active in Week 4 post-signup |
| DAU/MAU Ratio | ≥ 25% | Daily active users / monthly active users |
| Avg. Expenses Logged / User / Week | ≥ 5 | Total expense events / active users / 7 days |
| 7-Day Streak Achievement Rate | ≥ 25% of active users | Badge award rate for "Week Warrior" |

### 6.4 Engagement Metrics (Feature-Specific)
| Feature | Metric | Target |
|---|---|---|
| Subscription Tracker | % of users who add ≥ 1 subscription | ≥ 50% within first week |
| Savings Goals | % of users who create ≥ 1 goal | ≥ 35% within first month |
| Leaderboard | % of users who add ≥ 1 friend | ≥ 40% within first month |
| Friend Challenges | % of leaderboard users who send ≥ 1 challenge | ≥ 30% in first 60 days |
| Badge System | Avg. badges earned per active user (30 days) | ≥ 4 badges |
| Weekly Recap | % of users who open the recap card | ≥ 60% of users who logged that week |

### 6.5 Dashboard & Core Feature Health
| Feature | Metric | Target |
|---|---|---|
| Dashboard Load Time | LCP on 4G mobile | ≤ 2.5 seconds |
| Expense Logging Success Rate | % of log attempts that succeed | ≥ 99.5% |
| Auto-Categorization Accuracy | % of categorizations accepted without override | ≥ 70% |
| Category Override Rate | % of auto-categorizations manually changed | ≤ 30% |
| App Crash Rate | Unhandled errors per session | < 0.5% of sessions |

### 6.6 Business Metrics (Phase 3 Reference)
| Metric | Target (6 Months) | Notes |
|---|---|---|
| Net Promoter Score (NPS) | ≥ 50 | Surveyed monthly from active users |
| Free-to-Pro Conversion Rate | ≥ 5% of MAU | Post-Pro tier launch |
| Monthly Recurring Revenue (MRR) | $15,000+ | Based on 500 Pro users at $3.99/mo at minimum |

---

## 7. Out of Scope (v1)

The following features are explicitly excluded from Phase 1 and Phase 2 to maintain focus and ship velocity:

| Feature | Reason | Future Phase |
|---|---|---|
| Bank API / Plaid Integration | Privacy concerns; added friction; not aligned with MVP value prop | Phase 3+ |
| AI Spending Coach | High engineering effort; not MVP-critical | Phase 3 |
| Push Notifications (native) | Requires PWA/native shell; Phase 2 web notifications acceptable | Phase 2–3 |
| Group / Dorm Challenges | High social coordination complexity | Phase 3 |
| Merchant-Level Spend Insights | Requires ML pipeline; Phase 1 uses keyword matching only | Phase 3 |
| CSV Export / Finance Reports | Low Gen Z priority; targets different user type | Phase 3 |
| Multi-currency Support | Single currency (USD) at launch; internationalization deferred | Phase 3+ |
| Dark Mode | Nice-to-have UX polish | Phase 2 (if time allows) |
| Native iOS / Android Apps | Webapp-first; PWA covers mobile use case at launch | Phase 3 |
| B2B Campus Plan (Institutional Sales) | Requires separate sales motion | Phase 3+ |

---

*PRD prepared by OFFICE PM Agent | Based on SpendSpark Project Brief and Product Strategy (2024–2025)*
*Document version 1.0 — Subject to revision based on eng estimation and stakeholder review*



## Build Workflow

### Phase 1: Database & Models
- Set up the database schema, models, and migrations
- Create seed data if appropriate

### Phase 2: Backend API
- Implement all API routes and middleware
- Follow the API specification exactly
- Ensure all endpoints are functional

### Phase 3: Frontend UI
- Implement all pages and components
- Connect to the backend API
- Follow the design specification for layout and styling

### Phase 4: Integration & Testing
- Run the full build (fix any TypeScript/compilation errors)
- Write and run tests for critical paths
- Fix any failing tests

### Phase 5: Finalize
- Write a test/QA report to /home/user/workspace/qa-report.json in this JSON format:
```json
{
  "summary": "Overall assessment in 1-2 sentences",
  "bugs": [
    {
      "severity": "critical|major|minor",
      "file": "path/to/file.ts",
      "description": "What is wrong",
      "expected": "What should happen",
      "actual": "What actually happens"
    }
  ],
  "testResults": { "total": 0, "passing": 0, "failing": 0 },
  "recommendation": "pass|fix-required"
}
```
- Commit all changes: git add -A && git commit -m "feat: implement full application" && git push origin HEAD

IMPORTANT: You MUST write /home/user/workspace/qa-report.json AND push to git before finishing.

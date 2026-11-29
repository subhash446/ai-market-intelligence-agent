# AI Market Intelligence Agent (AMIA)

[![CI](https://github.com/subhash446/ai-market-intelligence-agent/actions/workflows/ci.yml/badge.svg)](https://github.com/subhash446/ai-market-intelligence-agent/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/Node.js-20.x%20%7C%2022.x-339933?logo=node.js&logoColor=white)
![React + Vite](https://img.shields.io/badge/React%2019%20%2B%20Vite%208-Obsidian--Zinc-2563eb?logo=react&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0%2B-4479A1?logo=mysql&logoColor=white)
![License](https://img.shields.io/badge/License-Private-27272a)

> B2B raw-material price intelligence, multi-hop supply-chain impact analysis, and procurement automation SaaS for manufacturing SMEs.
>
> **Live Website:** https://business-market-monitor.pages.dev

---

## Core Product & Intelligence Capabilities

- **Automated Market & FX Ingestion:** Scheduled ingestion from **EIA Global Energy** (WTI / Brent crude proxies), **Agmarknet Indian Mandis** (`data.gov.in`), **GNews**, and **ECB / Frankfurter** official USD/INR exchange rates, paired with idempotent CSV bulk price uploads and spike-outlier guards.
- **Multi-Hop Supply Chain Impact Graph:** 1–4 hop upstream dependency tracing using MySQL 8.0 Recursive CTEs (`WITH RECURSIVE`), strictly separating structural knowledge-base propagation paths from empirical price and news evidence.
- **Grounded AI Procurement Signals & Price Outlook:** Google Gemini integration powered by structured data RAG, prompt-injection delimiter boundaries, strict response schema validation, automatic staleness downgrades (`ACCELERATE_PURCHASE`, `DELAY_PURCHASE`, `MAINTAIN_BUFFER`, `MONITOR_ONLY`), and 14-day / 30-day directional outlook bands.
- **Inventory-Aware Reorder Engine:** Computes Days-of-Cover from live stock and consumption profiles, enforces storage-capacity caps, and triggers `BUY_MINIMUM_BRIDGE` overrides so factory uptime always takes priority over market delay signals.
- **Live USD/INR Landed-Cost Parity & Auditable Savings ROI:** Normalizes cross-currency global benchmarks against domestic supplier quotes (freight, duty, unit conversions) and tracks monthly rupee savings without double-counting.
- **Two-Way WhatsApp Quote Copilot & Multi-Channel Digests:** Deterministic supplier quote parser, target counter-offer ranges, fail-closed HMAC-SHA256 Meta WhatsApp Cloud API webhooks, and scheduled Email (**Brevo** REST API / **Resend**) + WhatsApp price alerts and morning procurement digests.
- **Obsidian-Zinc Interface:** React 19 + Vite 8 application engineered for WCAG AA contrast, 100% deterministic SSR, `prefers-reduced-motion` safety, interactive SVG telemetry scrubbing, and playable landing-page crude shockwave and margin-leak simulators.

---

## Architecture & Tech Stack

```text
  External Market Feeds & Webhooks               Backend API & Schedulers (Express + node-cron)
 ┌───────────────────────────────────┐          ┌──────────────────────────────────────────────┐
 │ EIA Energy · Agmarknet · GNews    │─────────▶│ Ingestion & Currency Normalization Services  │
 │ ECB / Frankfurter FX · CSV Bulk   │          │ Multi-Hop CTE Impact & Reorder Engine        │
 │ Meta WhatsApp Cloud API (HMAC)    │◀────────▶│ WhatsApp Copilot Parser · Alert Evaluator    │
 └───────────────────────────────────┘          └──────────────────────┬───────────────────────┘
                                                                       │
                        ┌──────────────────────────────────────────────┴───────────────────────────┐
                        ▼                                                                          ▼
        ┌───────────────────────────────┐                                      ┌───────────────────────────────┐
        │ MySQL 8.0+ (Aiven TLS)        │                                      │ Intelligence & Delivery       │
        │ · 36 Migrations + Checksums   │                                      │ · Google Gemini RAG Signals   │
        │ · Parameterized mysql2 SQL    │                                      │ · Brevo / Resend HTTPS Mailer │
        │ · Strict business_id Isolation│                                      │ · WhatsApp Cloud API Alerts   │
        └───────────────┬───────────────┘                                      └───────────────┬───────────────┘
                        │                                                                      │
                        └──────────────────────────────┬───────────────────────────────────────┘
                                                       ▼
                                    ┌─────────────────────────────────────┐
                                    │ React 19 + Vite 8 SPA (CF Pages)    │
                                    │ · Interactive Telemetry & Simulators│
                                    │ · Multi-User RBAC Workspace UI      │
                                    └─────────────────────────────────────┘
```

| Layer | Technology & Architecture Highlights |
|---|---|
| **Frontend** | React 19, React Router 7, Vite 8, Chart.js 4, pure custom Obsidian-Zinc CSS (`prefers-reduced-motion`, WCAG AA, `360px+` responsive), hosted on **Cloudflare Pages** |
| **Backend** | Node.js (`>=18`, CI on `20.x` / `22.x`), Express 4, `node-cron`, rate-limited endpoints (`trust proxy: 1`), structured log rotation, graceful shutdown, hosted on **Render** |
| **Database** | MySQL 8.0+ (**Aiven Managed MySQL** with TLS), `mysql2/promise` strictly parameterized SQL, 36 idempotent migrations tracked by SHA-256 checksums in `schema_migrations` |
| **Auth & Security** | Native Node `crypto` RS256 Google OAuth verification, SHA-256 6-digit Email OTP via Brevo, short-lived JWT + refresh rotation, fail-closed HMAC-SHA256 WhatsApp webhooks, Multi-User RBAC (`OWNER`, `PURCHASE_MANAGER`, `VIEWER`) |
| **CI / CD** | GitHub Actions (`backend-ci`, `frontend-ci`, `hygiene-check`) across Node `20.x` and `22.x` running Jest, `node --test`, `oxlint`, Vite build, and `git diff --check` |

---

## Repository Structure

```text
ai-market-intelligence-agent/
├── .github/
│   └── workflows/
│       └── ci.yml                 # Node 20/22 CI matrix (tests, oxlint, Vite build, git diff --check)
├── backend/
│   ├── scripts/                   # Targeted & full migration runners, seeders, insight verification
│   ├── src/
│   │   ├── config/                # Centralized env loader & fail-fast boot validation
│   │   ├── constants/             # Domain enums & canonical units
│   │   ├── controllers/           # Thin HTTP & webhook request handlers
│   │   ├── database/              # MySQL connection pool & schema_migrations checksum ledger
│   │   ├── email/                 # Zero-dependency Brevo / Resend / SMTP / Console mailer + HTML templates
│   │   ├── jobs/                  # Opt-in node-cron schedulers (FX, Prices, News, AI, Alerts, Digest)
│   │   ├── middleware/            # JWT auth, RBAC business role guards, rate limiters, error handling
│   │   ├── migrations/            # 36 ordered schema migrations (001–036)
│   │   ├── providers/             # External REST adapters (EIA, Data.gov.in, GNews, FX, Gemini, WhatsApp)
│   │   ├── repositories/          # Parameterized mysql2/promise data access layer
│   │   ├── routes/                # Versioned REST routes (/api/v1/*)
│   │   ├── seeders/               # Idempotent Industry Knowledge Base seeders
│   │   └── services/              # Impact CTEs, Reorder engine, Landed-Cost parity, ROI, Copilot, Auth
│   ├── tests/                     # 65 Jest test suites (962 tests)
│   ├── .env.example               # Complete documented backend env template (placeholders only)
│   ├── package.json
│   └── server.js
├── frontend-react/
│   ├── public/                    # Static favicon and public assets
│   ├── src/
│   │   ├── api/                   # Fetch client with automatic JWT refresh & token storage
│   │   ├── components/            # Landing simulators, Obsidian-Zinc UI primitives, modals, billing, layout
│   │   ├── context/               # AuthContext & workspace state
│   │   ├── data/                  # Deterministic landing telemetry samples
│   │   ├── lib/                   # Pure SVG chart geometry helpers
│   │   ├── pages/                 # Public landing, 5 auth/invite flows, 8 logged-in workspace screens
│   │   └── styles/                # Obsidian-Zinc tokens, isolated .lp-* landing stylesheet, page styles
│   ├── tests/                     # 78 Node test suites (165 Vite SSR, RBAC, WCAG, and unit tests)
│   ├── .env.example               # Optional VITE_API_BASE_URL configuration
│   └── package.json
└── docs/                          # System architecture, SRS, database design, and API specs
```

---

## Local Development Setup

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/subhash446/ai-market-intelligence-agent.git
cd ai-market-intelligence-agent

npm --prefix backend install
npm --prefix frontend-react install
```

### 2. Configure Environment Variables

Create `backend/.env` from [`backend/.env.example`](backend/.env.example):

```bash
cp backend/.env.example backend/.env
```

Minimum required settings for local boot:
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` (MySQL 8.0.16+)
- `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` (distinct non-empty strings; server fails fast if missing)

Optional integrations (Email OTP via `BREVO_API_KEY` + `EMAIL_FROM`, Google OAuth via `GOOGLE_CLIENT_ID`, EIA, Agmarknet, GNews, Gemini AI, and WhatsApp Cloud API) remain disabled by default until configured.

For separated frontend builds, optionally copy `frontend-react/.env.example` to `frontend-react/.env` (`VITE_API_BASE_URL` defaults to `/api/v1` via Vite proxy in local dev).

### 3. Initialize Database & Seed Knowledge Base

```bash
# Apply all 36 schema migrations (idempotent)
npm --prefix backend run migrate

# Inspect ledger status or apply a single targeted migration from backend/
cd backend && node scripts/run_migration.js --status

# Seed industries, units, raw materials, cost drivers, and impact graph dependencies
npm --prefix backend run seed
```

### 4. Run Development Servers or Production Build

```bash
# Terminal 1 — Backend API (http://localhost:5000, health: /api/v1/health)
npm --prefix backend run dev

# Terminal 2 — Frontend Vite dev server (proxies /api/v1 -> :5000)
npm --prefix frontend-react run dev
```

To build the production SPA and serve it from Express:

```bash
npm --prefix backend run build
npm --prefix backend start
```

---

## Testing, Quality & Security Verification

Run the complete cross-stack verification suite before committing:

```bash
# Backend Jest suite (65 suites, 962 tests)
npm --prefix backend test

# Frontend Vite SSR, RBAC, accessibility & unit tests (78 suites, 165 tests)
npm --prefix frontend-react test

# Frontend static analysis (oxlint, 0 errors across 105 files)
npm --prefix frontend-react run lint

# Frontend production bundle (Vite)
npm --prefix frontend-react run build

# Repository whitespace & conflict-marker check
git diff --check
```

**Verified Automated Coverage:** **1,127 automated tests passing** (`962` backend Jest tests + `165` frontend Vite SSR/unit tests), `0` lint errors, strict parameterized SQL queries, business-scoped RBAC authorization, deterministic SSR hydration, and redacted error/credential logging across all external providers.

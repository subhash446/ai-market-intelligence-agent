# Release Notes — AI Market Intelligence Agent (AMIA)

> Complete product, intelligence, security, and UI changelog covering **v1.0.0** through **v3.2.0**.
>
> **Live Demo:** https://business-market-monitor.pages.dev

## Version Summary

| Version | Release Window | Migrations | Highlights |
|---|---|---|---|
| **v3.2.0** | 2026-11-27 – 2026-11-29 | — | Obsidian-Zinc 3-stage UI overhaul, interactive landing telemetry, AMIA rebrand, and repo docs |
| **v3.1.0** | 2026-11-23 – 2026-11-26 | `036` | Native RS256 Google OAuth, SHA-256 Email OTP, zero-dependency Brevo mailer, and SaaS pricing modal |
| **v3.0.0** | 2026-11-21 – 2026-11-23 | `031`–`035` | Inventory Reorder Engine, News Impact & Outlook, FX Landed-Cost Parity, WhatsApp Copilot, Savings ROI, RBAC & CI |
| **v2.0.0** | 2026-11-11 – 2026-11-17 | `026`–`030` | Checksum migration ledger, AI prompt hardening & signals, Multi-Hop CTE Impact Graph, WhatsApp alerts, Bulk CSV & Digests |
| **v1.0.0** | 2026-09-15 – 2026-09-30 | `001`–`025` | Initial Express/MySQL API baseline, 5-industry Knowledge Base, EIA/Agmarknet/GNews ingestion, Alerts & initial React SPA |

---

## `v3.2.0` — Obsidian-Zinc UI Overhaul, Brand Migration to AMIA & Documentation
*(2026-11-27 – 2026-11-29)*

### Rebrand & Repository Documentation
- **Complete Brand Migration (`AI Market Intelligence Agent` / `AMIA`):** Updated all user-facing brand references across frontend HTML/JSX/CSS (`LandingNav` with compact `< 480px` `AMIA` mark, `LandingFooter`, `DigestPreview`, all 5 auth/invite screens, `Sidebar`, `EarlyAccessPlanModal`, `NewsPage`) and backend communications (`mailer.js` default sender name, OTP/reset/alert/digest email templates, WhatsApp alerts/digests, Copilot replies, and API startup banner) while preserving all database names, storage keys, CSS class prefixes, and hosted URLs (`https://business-market-monitor.pages.dev`).
- **Documentation & Metadata Refresh:** Overhauled `README.md`, `backend/README.md`, `frontend-react/README.md`, `backend/.env.example`, `frontend-react/.env.example`, and `package.json` descriptions for AI Market Intelligence Agent (AMIA).

### Interactive Public Landing Experience
- **Kinetic Telemetry Canvas:** Added spatial cursor-spotlight cards, clamped 3D hardware depth (`DigestPreview`, `HeroWidget`), continuous `LandingTicker`, `RollingMetric` odometer transitions, live typing signal readout, desktop scroll telemetry HUD (`LandingScrollHud`), playable `+5%` Crude Shockwave 3-hop chain simulator (`ImpactFlow`), interactive SVG price-chart scrubbing, and a spend-synced Silent-Slope margin-leak calculator (`SilentSlope`).
- **Zero-Dependency & Deterministic SSR:** Built with zero new npm dependencies, 100% deterministic SSR hydration (identical initial server/client markup), `prefers-reduced-motion: reduce` safety, and zero horizontal overflow down to `360px`.

### Logged-In Workspace 3-Stage Overhaul & Bug Fixes
- **Stage A — App Shell, Design Tokens & Primitives:** Unified `variables.css` (`#09090b` obsidian canvas, `#111113` surfaces, `#9494a0` WCAG AA muted ink, `#2563eb` primary buttons), `Sidebar` / `AppLayout` role pills, shared `Modal` / `ConfirmDialog` / `Toast` / `EmptyState` / `ErrorState`, and `360px` responsive shell parity.
- **Stage B — Core Intelligence Screens:** Upgraded `DashboardPage`, `MaterialsPage` (+ `StockProfileModal`, `LandedCostModal`, `WhatsAppCopilotModal`), `TrendsPage`, `MaterialImpactPanel`, and `InsightCard`.
- **Stage C — Operations, Feeds, Admin & Onboarding:** Upgraded `AlertsPage`, `PricesPage`, `NewsPage` (Obsidian-Zinc Morning Digest modal), `SettingsPage`, `PricingPlansSection` / `EarlyAccessPlanModal`, `BusinessSettingsModal`, `OnboardingPage`, and `AcceptInvitePage`, enforcing full `VIEWER` read-only RBAC parity across workspace actions.
- **Resolved Runtime & Hydration Bugs:**
  1. `PricesPage` Bulk CSV Preview object-in-JSX crash fixed (`formatPriceDisplay({ price, currency }).text`).
  2. `TrendsPage` undefined `loadPriceHistory` ReferenceError fixed to invoke `_loadHistory`.
  3. `EarlyAccessPlanModal` backdrop z-index lowered to `var(--z-modal, 400)` (< `--z-toast: 1100`) so confirmation toasts render above the modal.
  4. `InsightCard` unguarded render-time `Date.now()` removed for deterministic SSR.

### Verified Quality Gate
- **1,127 automated tests passing:** **962** backend Jest tests (65 suites) + **165** frontend Node/Vite SSR & unit tests (78 suites), `0` lint errors (`oxlint`), clean Vite production build, and `git diff --check` exit 0.

---

## `v3.1.0` — Native Google OAuth, Passwordless Email OTP, Brevo Mailer & Pricing Experience
*(2026-11-23 – 2026-11-26 · Migration `036`)*

### Authentication & Transactional Email (`036_add_google_oauth_and_email_otp.js`)
- **Zero-Dependency Native Google OAuth:** Added `POST /api/v1/auth/google` verifying Google Identity Services ID tokens via Node's native `crypto` RS256 verification and cached Google public JWKs (`googleAuth.service.js`), auto-registering or safely linking existing local accounts.
- **6-Digit SHA-256 Email OTP:** Added passwordless OTP sign-in and 2-step OTP-verified registration using constant-time `crypto.timingSafeEqual`, 10-minute expiry, 45-second resend cooldown, and 5-attempt lockout protection.
- **Brevo Transactional Email Provider:** Added zero-dependency HTTPS Brevo REST API delivery (`POST https://api.brevo.com/v3/smtp/email`) with `EMAIL_PROVIDER` / automatic `BREVO_API_KEY` selection, sanitized secret redaction in errors/logs, and backward-compatible Resend / SMTP / console precedence.
- **Auth UX Polish:** Standardized default Email + Password sign-in view with password visibility toggles, secondary OTP trigger, and full-width `ResizeObserver`-measured Google button layout.

### SaaS Packaging & Early Access UX
- **3-Column Pricing Matrix & Early Access Modal:** Built reusable `PricingPlansSection` (`Starter`, `Growth`, `Enterprise` with Monthly/Annual 20% toggle) and accessible `EarlyAccessPlanModal` mounted on both Landing (`#access`) and Settings (`Plans & Billing`).

---

## `v3.0.0` — Autonomous Procurement Engine & Multi-User SaaS Layer
*(2026-11-21 – 2026-11-23 · Migrations `031`–`035`)*

- **V3-M1 (`031_add_inventory_profile_to_tracked_materials.js`):** Added **Inventory-Aware Buy Quantity & Timing Engine** calculating Days of Cover (`current_stock_qty` / `daily_consumption_rate`), supplier lead-time risk classification, max-storage capping, and a deterministic `BUY_MINIMUM_BRIDGE` override when impending stockout overrides delay signals.
- **V3-M2 (`032_add_news_impact_scoring_to_news_items.js`):** Implemented deterministic + AI **News Impact Scoring** (`COST_UP` / `COST_DOWN`, severity 1–5, lag-day estimation) and single-series **14-day / 30-day Directional Price Outlook Bands** with date-gap normalized volatility clamping.
- **V3-M3 (`033_add_fx_rates_and_landed_cost_config.js`):** Added scheduled **ECB / Frankfurter USD/INR FX ingestion** (`4:30 AM UTC`) and transparent **Landed-Cost Import Parity** normalization (`FX`, unit factor, duty/freight percentage, fixed spread) comparing global benchmarks against domestic supplier quotes.
- **V3-M4 (`034_create_whatsapp_inbound_messages_table.js`):** Shipped **Two-Way WhatsApp Quote Capture & Negotiation Copilot** with deterministic Indian SME quote text parsing (including unit normalization), counter-offer benchmark ranges, fail-closed `X-Hub-Signature-256` HMAC-SHA256 Meta webhook verification with `wamid` idempotency, and the in-app paste-to-negotiate `WhatsAppCopilotModal`.
- **V3-M5 (`035_create_business_members_table.js`):** Added **Auditable Procurement Savings ROI Tracker** (strictly zero double-counting, zero synthetic rupees), **Multi-User Workspace RBAC** (`OWNER`, `PURCHASE_MANAGER`, `VIEWER`) with single-use 256-bit SHA-256 invite tokens (`/accept-invite`), and the **GitHub Actions CI Pipeline** (Node `20.x` / `22.x` backend + frontend matrix).

---

## `v2.0.0` — AI Procurement Intelligence, Multi-Hop Supply Chain Graph & Multi-Channel Alerts
*(2026-11-11 – 2026-11-17 · Migrations `026`–`030`)*

- **T-03 Migration Safety (`026`, `027`):** Implemented `schema_migrations` ledger (`RUNNING` / `APPLIED` / `FAILED` with SHA-256 checksums), baseline schema validator, and targeted `scripts/run_migration.js` CLI alongside `026_widen_alert_rule_cooldown_hours.js` and `027_reconcile_commodity_symbols_metadata.js`.
- **T-04 AI Security & Prompt Hygiene:** Added strict prompt-injection boundary wrappers (`BEGIN_UNTRUSTED_CONTEXT_DATA`), PII/secret redaction, and strict schema validation for Google Gemini responses (`aiInsightValidation.js`).
- **V2-01C Grounded Procurement Signals (`028_add_procurement_recommendations_to_ai_insights.js`):** Added structured `ACCELERATE_PURCHASE`, `DELAY_PURCHASE`, `MAINTAIN_BUFFER`, and `MONITOR_ONLY` recommendations with automatic 30-day staleness downgrade guardrails.
- **T-05 Multi-Hop Supply Chain Impact Analysis:** Built 1–4 hop upstream dependency tracing using MySQL 8.0 `WITH RECURSIVE` CTEs, separating structural Knowledge Base paths from empirical price shifts and tagged news evidence, surfaced at `/materials/:materialId/impact`.
- **T-06 WhatsApp Alert Delivery (`029_add_whatsapp_alert_channel.js`):** Added Meta WhatsApp Cloud API delivery (`EMAIL`, `WHATSAPP`, `BOTH`) with E.164 phone validation and redacted delivery logging.
- **T-07 Bulk Price Ingestion & Multi-Currency Safety:** Added idempotent `/materials/prices/bulk` CSV upload API + client preview parser and mixed-currency comparison warnings on `TrendsPage`.
- **T-08 Periodic Digests & Supplier Guidance (`030_add_news_digest_enhancements.js`):** Added scheduled `DAILY` / `WEEKLY` / `MONTHLY` Email & WhatsApp procurement digests plus grounded `SupplierGuidanceCard` benchmarking.

---

## `v1.0.0` — Initial Production Baseline
*(2026-09-15 – 2026-09-30 · Migrations `001`–`025`)*

- **Core Platform Architecture:** Built Node.js / Express REST API backed by MySQL 8.0 (`mysql2/promise` strictly parameterized queries) across 25 initial migrations (`001`–`025`), strict `business_id` multi-tenant isolation, `bcrypt` + JWT access/refresh authentication, SHA-256 single-use password reset tokens (`FR-AUTH-07`), and production hardening (`validateEnv`, structured rotating logger, rate limiting, Aiven TLS SSL support, graceful `SIGTERM`/`SIGINT` shutdown).
- **Knowledge Base & Automated Market Feeds:** Seeded 5 industries (Packaged Drinking Water, Plastic Manufacturing, Food & Beverage, Dairy, FMCG) with raw materials, cost drivers, external factors, and keywords; integrated automated EIA Global Energy prices, Data.gov.in / Agmarknet mandi rates, GNews industry articles, Google Gemini insights, Resend email delivery, and `node-cron` schedulers.
- **Initial React Frontend & Cloud Deployment:** Shipped the React + Vite SPA (`Dashboard`, `Materials`, `Prices`, `Trends`, `Alerts`, `News`, `Settings`, `Onboarding`) deployed across Render (backend), Cloudflare Pages (frontend), and Aiven Managed MySQL.

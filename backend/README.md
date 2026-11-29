# AI Market Intelligence Agent (AMIA) — Backend

Node.js / Express REST API, scheduled intelligence pipelines, and multi-channel alerting engine for **AI Market Intelligence Agent (AMIA)**.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and set required values:
   ```bash
   cp .env.example .env
   ```
   - `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` are mandatory — [`src/config/validateEnv.js`](src/config/validateEnv.js) fails fast at boot if either is missing.
   - Never commit `.env` or real TLS certificates.
3. Initialize the database (MySQL 8.0.16+ required for recursive CTEs and `CHECK` constraints):
   ```bash
   npm run migrate
   npm run seed
   ```
4. Start the server:
   ```bash
   npm run dev     # development (nodemon)
   npm start       # production
   ```
5. Verify health: `GET http://localhost:5000/api/v1/health`

## Targeted Migration Ledger (`T-03`)

Inspect or run individual migrations safely with SHA-256 checksum verification via `schema_migrations`:

```bash
node scripts/run_migration.js --status
node scripts/run_migration.js --target=036_add_google_oauth_and_email_otp.js
node scripts/run_migration.js --baseline-up-to=036_add_google_oauth_and_email_otp.js
```

## Key Capabilities & Integrations

- **Email Delivery:** Zero-dependency HTTPS **Brevo Transactional Email REST API** (`EMAIL_PROVIDER=brevo`, or auto-selected when `BREVO_API_KEY` is configured), plus `resend`, `console`, and SMTP fallback.
- **Auth & Multi-User RBAC:** Native Node `crypto` RS256 Google Sign-In verification, SHA-256 6-digit Email OTP, password reset tokens, and workspace membership (`OWNER`, `PURCHASE_MANAGER`, `VIEWER`).
- **Opt-In Schedulers (`node-cron`):** Automated FX (`4:30 AM UTC`), EIA/Agmarknet market prices (`5:00 AM UTC`), AI Insights via Google Gemini (`6:00 AM UTC`), Periodic News Digests (`7:00 AM UTC`), GNews hourly polling, and 15-minute Alert Evaluation.
- **WhatsApp Cloud API & Copilot Webhooks:** Fail-closed HMAC-SHA256 webhook signature verification, deterministic quote extraction, landed-cost benchmark variance calculation, and counter-offer bands.
- **Database TLS:** Set `DB_SSL_ENABLED=true` (and optional `DB_SSL_CA_PATH` / `DB_SSL_REJECT_UNAUTHORIZED`) for managed MySQL providers such as Aiven.

## Verification

```bash
npm test
```

Runs 65 Jest suites (962 tests) in isolation using mocked providers/repositories where external keys are absent.

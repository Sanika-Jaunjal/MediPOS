# MediPOS Ecosystem — Production Deployment Guide (Phase 8)

## 1. Architecture (4 Independent Builds, 1 Shared Backend & DB)

| App | Folder | Dev Port | Hosting | Build Command | Output |
| :--- | :--- | :--- | :--- | :--- | :--- |
| MediPOS Pharmacy UI | `.` | `5173` | Netlify | `npm run build` | `dist/` |
| QuickMed Customer UI | `quickmed-frontend/` | `5174` | Netlify | `npm run build` | `dist/` |
| Delivery Partner UI | `delivery-frontend/` | `5175` | Netlify | `npm run build` | `dist/` |
| Spring Boot Backend | `backend-java/` | `8080` | Render (Docker) | `mvn clean package -DskipTests` | `target/medipos-backend-1.0.0.jar` |

## 2. Backend Deployment (Render via `render.yaml`)

1. Connect the repository to Render and apply `render.yaml` (uses `backend-java/Dockerfile`).
2. Provision a managed MySQL 8+ database with TLS/SSL enabled.
3. Configure environment variables:
   - `SPRING_PROFILES_ACTIVE=prod`
   - `SPRING_DATASOURCE_URL` (`jdbc:mysql://<host>:3306/medipos?useSSL=true&requireSSL=true&serverTimezone=Asia/Kolkata`)
   - `DB_USERNAME`, `DB_PASSWORD`
   - `JWT_SECRET` (minimum 32-byte random key)
   - `CORS_ALLOWED_ORIGINS` (exact HTTPS URLs for all 3 Netlify apps)
   - `PAYMENT_SECRET` (live Razorpay/gateway webhook secret)
   - `PAYMENT_SANDBOX=false`
   - `OSRM_ENABLED=true`, `OSRM_BASE_URL` (use a self-hosted OSRM or commercial routing API for production SLAs)
   - `PRESCRIPTIONS_DIR=/var/data/medipos/prescriptions` (backed by Render persistent disk or S3 storage adapter)
4. First deploy note: run `DDL_AUTO=update` once (or apply `V2__multi_pharmacy.sql`) to initialize tables and indexes, then switch `DDL_AUTO=validate`.
5. Verify health check: `GET https://<backend>/api/v1/health`.

## 3. Frontend Deployments (Netlify)

Create 3 independent Netlify sites pointing to the same repo using each app's `netlify.toml` (`_redirects` included for SPA routing):

- **MediPOS Pharmacy UI** (root):
  - `VITE_API_BASE_URL=https://<backend>/api/v1`
  - `VITE_USE_REMOTE_API=true`
- **QuickMed Customer UI** (`quickmed-frontend/`):
  - `VITE_API_BASE_URL=https://<backend>/api/v1`
  - `VITE_WS_URL=wss://<backend>/ws`
- **Delivery Partner UI** (`delivery-frontend/`):
  - `VITE_API_BASE_URL=https://<backend>/api/v1`
  - `VITE_WS_URL=wss://<backend>/ws`

*(Never place `JWT_SECRET`, `DB_PASSWORD`, or `PAYMENT_SECRET` in any frontend `.env`.)*

## 4. Security & Pre-Release Checklist

- [ ] Set `PAYMENT_SANDBOX=false` and configure live payment gateway webhook secret.
- [ ] Disable demo data seeding / default seeded passwords before live launch (`owner@medipos.ai` etc.).
- [ ] Enforce HTTPS / WSS across all domains and restrict `CORS_ALLOWED_ORIGINS`.
- [ ] Rotate `JWT_SECRET` and ensure `DDL_AUTO=validate` after initial schema migration.
- [ ] Replace public demo OSRM server (`router.project-osrm.org`) with a production SLA routing API or self-hosted OSRM container.
- [ ] Enable automated MySQL backups and prescription disk backups.

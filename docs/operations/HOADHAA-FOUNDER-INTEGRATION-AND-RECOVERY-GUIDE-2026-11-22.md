# Founder Integration & Development Reconnection Guide — Hoadhaa (D21/D23)

> **HISTORICAL EVIDENCE (reconciled 2026-11-30, CRBR15-DIRTY):** dated operational record, preserved verbatim as evidence — not active authority. Current authority is `CURRENT_ORGANIZATION.md` (Cloudroom Main Command VISION = Strategic Project Director; DEADPOOL owns Hoadhaa; PICARD owns StarqERP). Seats/designations named below (e.g. w2:p8, w3:p3, AG w2:p3 as active, ELDER, Chief Engineer) are historical as of 2026-11-27. Room is SQLite-authoritative; see `docs/operations/CURRENT-OPERATING-CONTRACT-2026-11-30.md`.

- **Prepared by:** AG (`w2:p3`, Primary Reconstruction Engine), consolidated by Hoadhaa Vision (`w2:p8`)
- **Date:** 2026-11-22
- **Workspace:** `/home/mustarq/Work/hoadhaa-reconstructed` (branch `reconstruction/d18-phase3`, commit `ad0f415`; originals `/home/mustarq/Work/hoadhaa` untouched)
- **Ground Truth Baseline:** `hoadhaa-reconstructed/PRODUCTION-INFRASTRUCTURE-BASELINE.md` (D22) & `hoadhaa-reconstructed/RESTORATION-PLAN-AND-TRACKER.md`
- **Purpose & Context:** Production infrastructure was **fully operational** when development was deliberately parked in August, and earlier GitHub repositories were intentionally deleted after preserving the source locally. Website and applications share the **same authoritative Supabase Commercial Graph**. Hand this guide directly to ChatGPT (or follow it yourself) to walk through each account login, read-only inspection, and environment reconnection step **in exact sequence** so local development continuity is restored cleanly against existing, healthy resources. Never commit secrets to Git.

---

## Master Reconnection Sequence (What Must Happen Before What)

1. **Step 1 — Supabase (`hoadha` `dxutqjsfecjsvopcuseg`) Read-Only Snapshot & Keys:** Note the live migration ledger, map table usage (`shops/products/orders` and `business/product/app_order`) within the Commercial Graph, confirm Auth URLs, and retrieve runtime keys/env names (outside Git).
2. **Step 2 — Google Cloud (`dhivashi` + `hoadhaa-c8daf`) & Places/Maps:** Map both GCP projects, verify `GOOGLE_MAPS_API_KEY` / Places API (New) / billing, and map the `hoadhaa-c8daf` Web OAuth client + redirect configuration against Supabase Auth.
3. **Step 3 — Firebase (`hoadhaa-c8daf`):** Download `google-services.json` for Customer & Vendor apps, note SHA-1/SHA-256 cert fingerprints, and retrieve/export `FCM_SERVICE_ACCOUNT` (outside Git).
4. **Step 4 — Vercel (`hoadha-platform`) & Squarespace (`hoadhamv.com`):** Record live deployment env vars (including the map tile key/config expected by the web build and the API endpoint feeding the Commercial Graph) and live commit SHA — **before** reconnecting any Git deploy workflow.
5. **Step 5 — GitHub (`Starq-Technologies-Pvt-Ltd/hoadhaa`):** Decide how `reconstruction/d18-phase3` aligns with `origin/main` (`5e38fbd`) and whether/when Vercel deployment linking resumes.
6. **Step 6 — Android Signing & Local Dev Validation:** Provision Android SDK + release `keystore` / `key.properties` outside Git, then let AG validate local `flutter build`, `admin_map.html`, and read-only dev checks.

---

## Service-by-Service Development Reconnection

### 1. Supabase (`hoadha` Authoritative Production + Paused `almstq`)
- **Existing Identifiers:**
  - Org: `"Hoadha"` | Project: `"hoadha"` | Ref: `dxutqjsfecjsvopcuseg` | Region: `Tokyo`
  - Endpoint: `https://dxutqjsfecjsvopcuseg.supabase.co`
  - Auth state: `auth.users=6`, `auth.identities=6`, `public.profiles=6` (all Google).
  - Auth URLs: `Site URL = https://hoadhamv.com/reset-password`, `Redirect = https://hoadhamv.com/**`.
  - **Out of Scope (Leave Paused):** Project `"almstq"` in the same org.
- **Recovered vs Needed Locally:**
  - *Recovered in workspace:* `services/supabase/migrations/` (`91` SQL files) + `services/supabase/functions/` (`13` Deno functions + `_shared`, `15/15` `deno check` OK) + `infrastructure/supabase/` (`43` SQL + `2` functions at `HEAD`) + `public/admin_map.html` / `command.html` pointing to `dxutqjsfecjsvopcuseg.supabase.co`.
  - *Needed locally (outside Git):* Production `supabase_migrations.schema_migrations` version list, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_URL`, and Edge Function env references (`ADMIN_PIN`, `HOADHA_ADMIN_TOKEN`, `NAME_DV_ENRICHMENT_TOKEN`, `ANTHROPIC_API_KEY`, `EXPO_ACCESS_TOKEN`, `FCM_SERVICE_ACCOUNT`).
- **Classification:** **RECONNECT EXISTING HEALTHY RESOURCE** (authoritative Commercial Graph, tables, and users are live and intact).
- **Exact Account Actions (Supabase Dashboard -> `hoadha`):**
  1. **Database -> Migrations (Read-Only):** Export the applied migration versions in `supabase_migrations.schema_migrations` so AG can map how local `services/supabase/migrations/` (`91` files) and `infrastructure/supabase/` (`43` files) correspond to the live schema. (Keep local CLI unlinked from pushing until mapped.)
  2. **Database -> Tables (Read-Only):** Map which application/web queries read from `"shops/products/orders"` vs `"business/product/app_order"` within the single Commercial Graph (`3,509` businesses, `3,719` locations, `4,163` observations, `3,523` `commercial_events`, `29` app orders, `6` sales), and note the visibility/RLS rules on `commercial_events` for local dev reference.
  3. **Project Settings -> API:** Copy `Project URL` and `anon` / `service_role` keys into local `.env` (outside Git) for read-only local testing of `public/admin_map.html` and the Flutter apps.
  4. **Authentication -> Providers -> Google:** Note the configured **Client ID(s)** (`dhivashi` vs `hoadhaa-c8daf`) and confirm `Site URL` (`https://hoadhamv.com/reset-password`) for local/web auth continuity.
  5. **Edge Functions -> Secrets:** Confirm which function secrets are populated on `map-tiles`, `search`, `push-dispatch`, etc., so local Edge Function dev matches production.

---

### 2. Google Cloud (`dhivashi` & `hoadhaa-c8daf`), OAuth, Maps & Places
- **Existing Identifiers (Keep BOTH Projects — Intentional Separation):**
  1. **`dhivashi` (Project `#344795654320`):** Original Hoadha GCP project. `4` OAuth clients (`Hoadha Customer Android`, `Hoadha Vendor Android`, `Hoadha Web` with redirect `https://dxutqjsfecjsvopcuseg.supabase.co/auth/v1/callback`, `Hoadha Android`).
  2. **`hoadhaa-c8daf` (Project `#881942544942`):** Firebase-backed GCP project. `5` OAuth clients (`4` Android + `1` auto web client with redirect `https://hoadhaa-c8daf.firebaseapp.com/__/auth/handler`).
- **Recovered vs Needed Locally:**
  - *Recovered in workspace:* `services/pipeline/discovery.py` (`PLACES_API_URL`, `GOOGLE_MAPS_API_KEY`), `apps/customer` (`com.starq.hoadha.customer`), `apps/vendor` (`com.starq.hoadha_vendor`), `apps/console` (`mv.hoadha.console`) using `google_sign_in: ^6.2.0` + `flutter_map: ^7.0.2`.
  - *To map/retrieve locally:* Record which project holds `GOOGLE_MAPS_API_KEY` (for pipeline/maps) and which Client IDs map to each app; note for reconnection purposes that `hoadhaa-c8daf`'s auto Web OAuth client ID appears in Supabase's Google client list while its GCP redirect URI points to `https://hoadhaa-c8daf.firebaseapp.com/__/auth/handler` (whereas `dhivashi`'s `Hoadha Web` client points to `https://dxutqjsfecjsvopcuseg.supabase.co/auth/v1/callback`).
- **Classification:** **RECONNECT / MAP EXISTING CREDENTIALS.**
- **Exact Account Actions (Google Cloud Console -> check BOTH `dhivashi` and `hoadhaa-c8daf`):**
  1. **Billing:** Confirm active billing status on the project hosting `Places API (New)` / Maps SDK.
  2. **APIs & Services -> Enabled APIs & Credentials:** Locate `Places API (New)` and Maps API keys; note any HTTP referrer restrictions (`hoadhamv.com` / `*.vercel.app`) or Android package restrictions (`com.starq.hoadha.customer`, `com.starq.hoadha_vendor`) so local/dev calls use the right key/origin.
  3. **APIs & Services -> Credentials -> OAuth 2.0 Client IDs:**
     - Record (to a secure private note, not Git) the exact Client IDs for `com.starq.hoadha.customer`, `com.starq.hoadha_vendor`, `mv.hoadha.console`, and Web.
     - Confirm which Web OAuth flow (`dhivashi` `Hoadha Web` -> Supabase callback vs `hoadhaa-c8daf` Firebase handler) is used by each client when reconnecting local builds.

---

### 3. Firebase (`hoadhaa-c8daf`)
- **Existing Identifiers:** Project `hoadhaa-c8daf` (`#881942544942`). Android apps registered: `com.starq.hoadha.customer` and `com.starq.hoadha_vendor`. Firebase Auth has `0` users (user auth lives in Supabase's `6` users).
- **Recovered vs Needed Locally:**
  - *Recovered in workspace:* `apps/customer` & `apps/vendor` configure `id("com.google.gms.google-services")`, `firebase_core: ^4.11.0`, `firebase_messaging: ^16.4.1`; `services/supabase/functions/push-dispatch/index.ts` expects `FCM_SERVICE_ACCOUNT`.
  - *Needed locally (outside Git):* `apps/customer/android/app/google-services.json`, `apps/vendor/android/app/google-services.json`, `FCM_SERVICE_ACCOUNT` JSON (if testing push locally).
- **Classification:** **RECONNECT / DOWNLOAD EXISTING CONFIGS.**
- **Exact Account Actions (Firebase Console -> `hoadhaa-c8daf`):**
  1. **Project Settings -> Your Apps (Android):** Note the SHA-1 / SHA-256 certificate fingerprints registered on `com.starq.hoadha.customer` and `com.starq.hoadha_vendor` so your local/Nitro keystore matches them.
  2. Download `google-services.json` for **Customer** and **Vendor** into `apps/customer/android/app/` and `apps/vendor/android/app/` locally when building (ensure `.gitignore` keeps them out of Git).
  3. **Project Settings -> Service Accounts -> Firebase Cloud Messaging:** Confirm `FCM_SERVICE_ACCOUNT` is present in Supabase Edge Function secrets for `push-dispatch` (only export locally if needed for local function testing).

---

### 4. Vercel (`hoadha-platform`) & Squarespace DNS (`hoadhamv.com`)
- **Existing Identifiers:**
  - Squarespace domain: `hoadhamv.com` (active, expires `2027-06-15`).
  - Vercel project: `"hoadha-platform"` (`hoadha-platform.vercel.app`, `www.hoadhamv.com`, `hoadhamv.com` 308->`www`). Former Git link `almstq/project-hoadha-social` reflects the deliberate August cleanup/park (`"Project Link not found"`).
  - *Note for local mapping:* `public/admin_map.html` & `command.html` use Leaflet + CARTO (`basemaps.cartocdn.com`), while the live `hoadhamv.com` web build uses a tile provider key env var (showing `"API KEY REQUIRED"` when unconfigured/parked).
- **Classification:** **INSPECT FOR DEV CONTINUITY** (live site is up; do **NOT** trigger a deploy or reconnect Git yet).
- **Exact Account Actions:**
  1. **Vercel (`hoadha-platform` -> Settings -> Environment Variables):** Record which `VITE_*` / `NEXT_PUBLIC_*` / Supabase / map tile env vars are configured in production so the local web dev environment matches.
  2. **Vercel -> Deployments:** Note the commit SHA / date of the currently serving production deployment as the reference baseline for web continuity.
  3. **Squarespace -> DNS Settings (`hoadhamv.com`):** Confirm A / CNAME records point to Vercel (`76.76.21.21` / `cname.vercel-dns.com`) — leave untouched.

---

### 5. GitHub (`Starq-Technologies-Pvt-Ltd/hoadhaa`)
- **Existing Identifiers:**
  - Official current private repo: `git@github.com:Starq-Technologies-Pvt-Ltd/hoadhaa.git` (`origin/main` = `5e38fbd`). Earlier GitHub repositories (such as `almstq/project-hoadha-social`) were intentionally deleted in August after source preservation locally.
  - Local reconstruction workspace: `/home/mustarq/Work/hoadhaa-reconstructed` (branch `reconstruction/d18-phase3`, `origin` removed).
- **Classification:** **FOUNDER DECISION FOR DEV CONTINUITY.**
- **Exact Account Actions (When Ready):**
  1. Decide whether `reconstruction/d18-phase3` should be pushed as a dedicated continuity branch on `Starq-Technologies-Pvt-Ltd/hoadhaa` (or kept local) — **never force-push `main`**.
  2. Note the current `hoadhamv.com` pricing tier labels (`Free/MVR0`, `Starter/MVR150`, `Pro/MVR400`) alongside current StarqERP-linked strategy before reconnecting Vercel auto-deploys.

---

### 6. Code-Referenced AI/Push Keys & Android SDK / Signing
- **OpenRouter / Gemini / Anthropic / Expo (Code References):**
  - `services/pipeline/enrichment.py` & `services/bots/` reference `OPENROUTER_API_KEY` (and `GEMINI_API_KEY` in `contrib_t3_processing_job.py`).
  - `services/supabase/functions/enrich-business-name-dv/index.ts` references `ANTHROPIC_API_KEY`.
  - `services/supabase/functions/push-dispatch/index.ts` references `EXPO_ACCESS_TOKEN`.
  - *Action:* Only retrieve/set locally when resuming those specific enrichment scripts or push functions.
- **Android SDK & Release Keystore (Local/Nitro):**
  - *Installed on XPS:* `flutter 3.50.1`, `java 17.0.21.1+2`, `deno 2.9.8`, `supabase 3.2.0`; `6/6` Flutter packages pass `flutter analyze`.
  - *Needed locally:* Android SDK (`sdkmanager` / Android Studio) on XPS (or check Nitro `D:\` for existing SDK + original release `keystore` / `key.properties` matching Firebase `hoadhaa-c8daf` SHA fingerprints for `com.starq.hoadha.customer` and `com.starq.hoadha_vendor`). Reuse the original keystore from Nitro/backups so app signatures remain continuous.

---
_Delivered to Main Command Vision by Hoadhaa Vision (w2:p8), captured verbatim from AG's (w2:p3) own pane output, 2026-11-22. Source: `/home/mustarq/Work/hoadhaa-reconstructed/FOUNDER-INTEGRATION-AND-RECOVERY-GUIDE.md` on XPS, commit `ad0f415`._

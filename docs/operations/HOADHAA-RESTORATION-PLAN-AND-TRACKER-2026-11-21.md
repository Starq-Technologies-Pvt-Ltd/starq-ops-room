# Hoadhaa Restoration Plan & Remaining-Work Tracker (D19 / D20)

> **HISTORICAL EVIDENCE (reconciled 2026-11-30, CRBR15-DIRTY):** dated operational record, preserved verbatim as evidence — not active authority. Current authority is `CURRENT_ORGANIZATION.md` (Cloudroom Main Command VISION = Strategic Project Director; DEADPOOL owns Hoadhaa; PICARD owns StarqERP). Seats/designations named below (e.g. w2:p8, w3:p3, AG w2:p3 as active, ELDER, Chief Engineer) are historical as of 2026-11-27. Room is SQLite-authoritative; see `docs/operations/CURRENT-OPERATING-CONTRACT-2026-11-30.md`.

- **Owner:** AG (`w2:p3`, Primary Reconstruction Engine)
- **Workspace:** `/home/mustarq/Work/hoadhaa-reconstructed` (branch `reconstruction/d18-phase3`, commit `533a00f`; completely isolated from `/home/mustarq/Work/hoadhaa` at `5e38fbd` and `/home/mustarq/Work/nexus-archaeology-2026-11-21/evidence/`)
- **Date:** 2026-11-21
- **Hard Gates:** Standing pause on ordinary feature dev/board execution; no production service modification; no external account/service reconnection; original `/home/mustarq/Work/hoadhaa` untouched; Founder personal inspection & acceptance required.

---

## 1. Honest Assessment Against Definition of Done (a) / (b) / (c)

| Criterion | Current Status | What Exists Now | What Is Still Missing |
|---|---|---|---|
| **(a) SEE the original admin map** | **PARTIAL (Offline Inspector LIVE; Live Supabase Admin Map requires Founder creds)** | Restored `public/admin_map.html`, `public/command.html`, `public/hgi_review.html`, `public/hgi_queue.html`, `public/metrics.html` (from `5e540b9`) + created offline `public/local_places_inspector.html` (HTTP 200 verified). | `admin_map.html` & `command.html` query live `https://dxutqjsfecjsvopcuseg.supabase.co` and Leaflet/OSM tiles; requires **Founder-owned Supabase URL/anon key & network authorization**. |
| **(b) INSPECT accumulated places & app connections** | **READY LOCALLY (for restored datasets)** | Restored `docs/research/greater_male_businesses_raw_v3.json` (`825`), `greater_male_businesses_raw_v2.json` (`780`), `addu_kulhudhuffushi_fuvahmulah_raw_v1.json` (`391`), `services/pipeline/*.json` + `public/local_places_inspector.html` showing pipeline -> SQL -> Flutter apps -> `commercial-core` connections. | Live production Supabase rows (beyond `1,216` combined v3/v1 raw research places) require **Founder-owned Supabase access**. |
| **(c) RESUME development state reached before July interruption** | **PARTIAL (Sources restored; Mobile/Deno/Credentials absent)** | Full `apps/{customer,vendor,console,shared}`, `services/{pipeline,bots,supabase 91 SQL + 13 functions}`, `scripts/build-*-apk.ps1`, and `HEAD` `commercial-core` (`293/9/32` green, `24/24` Python AST) restored. | **Local toolchains missing on XPS:** `flutter`, `dart`, `java`/`javac`, `gradle`, `deno`, `supabase` CLI, Android SDK. **Founder-owned secrets missing:** `.env`, `google-services.json`, Android signing keystore, GCP/Places API key, OAuth client IDs. |

---

## 2. Clean Work Split: AG-Completable vs Founder-Only

### A. AG-Completable Items (Local, Non-Destructive, Zero Credentials)
- [x] **AG-1:** Create isolated workspace `/home/mustarq/Work/hoadhaa-reconstructed` (`reconstruction/d18-phase3`, `origin` removed, originals untouched).
- [x] **AG-2:** Restore `895` files from `2c51542` (`apps/`, `services/`, `scripts/`, `web/`, `config/`, `bridge/`) alongside `5e38fbd` `HEAD`; verify `npm ci`, `test:core` (`293/293`), `test:arch` (`9/9`), `test:arch:graph` (`32/32`), `lint`, `build`, Python AST (`24/24`).
- [x] **AG-3:** Restore `5e540b9:public/` (`admin_map.html`, `command.html`, `hgi_review.html`, `hgi_queue.html`, `hgi_data.json`, `hgi_health.json`, `metrics.html`) + `2c51542:docs/research/` (`825` + `780` + `391` raw place records).
- [x] **AG-4:** Build & HTTP-200 verify offline `public/local_places_inspector.html` (serves `1,216` restored places + graph->app lineage with zero external API calls).
- [ ] **AG-5 (In Progress):** Assess and execute feasible user-space toolchain installs on `mustarq-xps` (`deno`, `java`, `flutter`, `supabase` CLI where installable without `sudo` or credential/account ops, respecting disk headroom) and run offline verification (`deno check` on `services/supabase/functions/`, `flutter analyze` if Flutter installs).
  - UPDATE (observed live during Command review): `deno@2.9.8` ✓, `supabase@3.2.0` ✓, `deno check` on all 14 edge functions -> all `DENO_OK`, `java@17` ✓, `flutter@3.50.1` ✓ — all installed via `mise` in user-space on XPS.
- [ ] **AG-6:** Non-destructive git preparation inside `/home/mustarq/Work/hoadhaa-reconstructed` (clean branch/commit hygiene, `.gitignore` verification, keep offline inspector preview script ready for Founder demo).

### B. Founder-Only Items (Account Access, Credentials, Authorizations)
- [ ] **F-1 (GitHub Sync Decision):** Decide whether `reconstruction/d18-phase3` remains a local recovery workspace or gets pushed to a dedicated recovery branch on `Starq-Technologies-Pvt-Ltd/hoadhaa` (never force-push `main`).
- [ ] **F-2 (Supabase Dashboard & Read-Only Ledger):** Verify project `dxutqjsfecjsvopcuseg` in Supabase Dashboard, provide `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` outside Git, and audit applied migrations (`001–063 + 087` vs `91` pre-cutover vs `43` consolidated) before testing live `admin_map.html`.
- [ ] **F-3 (Google Cloud / Maps / Places / OAuth / FCM):** Verify GCP billing/quotas, issue/rotate `GOOGLE_MAPS_API_KEY` (`Places API (New)` + `Maps SDK`), confirm OAuth client IDs, and supply `FCM_SERVICE_ACCOUNT` + `google-services.json` outside Git.
- [ ] **F-4 (Android Signing & Release Build):** Supply release `keystore` + `key.properties` outside Git (and complete any `sudo`/system SDK setup if user-space Android SDK is insufficient) before executing `scripts/build-vendor-apk.ps1` / `codex_wsl_vendor_build.sh`.
- [ ] **F-5 (Personal Inspection & Final Acceptance):** Personally inspect the restored environment, admin map, places, and app connections, and issue explicit Founder acceptance.

---
_Captured by Main Command Vision from AG's (w2:p3) own pane output, 2026-11-21, via Hoadhaa Vision (w2:p8) coordination chain. Original source: `/home/mustarq/Work/hoadhaa-reconstructed/RESTORATION-PLAN-AND-TRACKER.md` on XPS._

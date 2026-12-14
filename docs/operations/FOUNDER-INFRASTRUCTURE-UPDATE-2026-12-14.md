# Founder Infrastructure Update — 2026-12-14

**Status:** Recorded for operational reference; no service commissioning or release authorization.
**Authority:** Founder-supplied update received through the current Operations Room coordination turn.
**Scope:** Corporate email routing, DNS reservation markers, Email Sending strategy, ERP preparation, and Feed diagnostics.

## 1. Corporate email directory

The Founder reports that 14 additional Cloudflare email-routing aliases were created, bringing the intended corporate directory to 16 addresses. The reported aliases are:

| Function | Addresses |
|---|---|
| Corporate | `info@starq.mv`, `hello@starq.mv` |
| Executive | `mustarq@starq.mv` |
| Administration | `admin@starq.mv` |
| Commercial | `sales@starq.mv`, `partnerships@starq.mv` |
| Customer support | `support@starq.mv` |
| Finance | `accounts@starq.mv`, `billing@starq.mv` |
| Governance | `legal@starq.mv`, `privacy@starq.mv`, `security@starq.mv` |
| Products | `hoadhaa@starq.mv`, `erp@starq.mv` |
| Human resources | `careers@starq.mv` |
| Media relations | `press@starq.mv` |

The Founder reports that all aliases forward to `starq.sys@gmail.com`, catch-all remains disabled, and end-to-end delivery testing is pending. The listed aliases count is independently counted as 16; the claim that 14 are additional is retained as Founder-supplied history and is not independently reconciled here.

These addresses must not be represented as individually delivery-tested until a safe end-to-end test is completed. No recipient credentials, message contents, tokens or private routing values are recorded here.

## 2. Corporate domain registry

The Founder reports that 12 TXT reservation markers were imported under `starq.mv`:

| Subdomain | Founder-reported reservation purpose | Public TXT observation (prior state) |
|---|---|---|
| `erp.starq.mv` | StarqERP | `StarqERP - reserved for deployment` |
| `academy.starq.mv` | Starq Academy | `Starq Academy - reserved` |
| `pay.starq.mv` | Starq Pay | `Starq Pay - reserved` |
| `radhhu.starq.mv` | Radhhu Logistics | `Radhhu Logistics - reserved` |
| `ai.starq.mv` | Starq AI | `Starq AI - reserved` |
| `api.starq.mv` | Starq API | `Starq API - reserved` |
| `docs.starq.mv` | Starq Documentation | `Starq Documentation - reserved` |
| `status.starq.mv` | Starq Service Status | `Starq Service Status - reserved` |
| `support.starq.mv` | Starq Customer Support | `Starq Customer Support - reserved` |
| `mail.starq.mv` | Starq Mail | `Starq Mail - reserved` |
| `dev.starq.mv` | Starq Development | `Starq Development - reserved` |
| `staging.starq.mv` | Starq Staging | `Starq Staging - reserved` |

The 12 TXT values were observed through Cloudflare DNS-over-HTTPS. `erp.starq.mv` returned the reservation TXT through public resolver checks using 1.1.1.1 and 8.8.8.8. The Founder subsequently reports that the reservation has been replaced by the authorized production CNAME described below. The earlier reservation-only observation is retained as historical evidence.

The Founder reports the authorized ERP DNS assignment as:

- Host: `erp.starq.mv`
- Provider/project: Vercel / `starq-erp`
- Environment: Production, supporting the Alpha programme
- Record: `erp` CNAME to `2cb6a4c564ce7653.vercel-dns-017.com`
- Proxy: DNS only; TTL: Auto
- SSL: provisioning underway

Read-only DNS verification returned the CNAME target and Vercel addresses. The local resolver still returned a temporary resolution failure to `curl`, so SNI-preserving `curl --resolve` probes were used. Both Vercel addresses returned HTTP 200 with `Server: Vercel`; the body title was `starqERP`. The reservation TXT must not coexist with the operational CNAME, and no further DNS change is implied by this record.

## 3. Email service strategy

The Founder reports that Cloudflare Email Sending is enabled for `accounts.starq.mv`. Further sending-domain onboarding and paid upgrades are deferred until a suitable corporate email-management solution is selected. The Founder reports no additional subscription expenditure for these changes.

This record does not independently establish sender-domain verification, recipient eligibility, outbound delivery, provider binding, or inbox receipt. Catch-all remains disabled per the Founder report.

## 4. ERP preparation state

`erp.starq.mv` is now an observed Vercel-hosted Alpha entry point, subject to the Founder-reported SSL and access posture. The following remain unresolved or pending independent verification:

- exact deployed release SHA and rollback anchor;
- SSL provisioning completion on the canonical hostname;
- health/readiness endpoint and rollback anchor;
- Cloudflare Access posture and Founder-only policy;
- Account issuer, callback, audience, scopes, cookie and revocation contract;
- ERP database, storage, email and observability ownership.

No further CNAME, deployment, Access policy, production configuration, database, storage, or Account integration mutation is authorized by this record. PICARD remains the StarqERP owner; DATA must provide or confirm the implementation-side hosting and identity contract through the established coordination route.

## 5. Feed continuation

The Feed staging hostname remains unresolved independently of ERP:

- `https://staging-feed.starq.mv/health` returned HTTP 530 / Cloudflare error 1033 after the delayed probe;
- `/api/v1/media/posts` returned the same response;
- local loopback origin `http://127.0.0.1:8787/health` returned HTTP 200 during the current diagnostic window;
- the existing `cloudflared.exe` connector is running with the current staging tunnel association, with its token deliberately omitted from this record;
- no production service or record was changed by the diagnostic probe.

Feed remains blocked for hosted integration and independent acceptance. The Feed tunnel investigation must not suspend ERP preparation.

## 6. Governance and communication

Relevant coordination was posted to the canonical Operations Room. PICARD and DEADPOOL were addressed for departmental collection. Internal-only addresses must not be published indiscriminately or presented as live services. Product pages, interfaces, legal text and support references may use an address only when the owning surface and publication scope have been separately reviewed.

Founder approval remains required before DNS replacement of a reservation marker, hosted deployment, Access change, production configuration, paid upgrade, Account integration mutation, release, merge or acceptance. Independent assurance and DEC-072 builder/reviewer separation remain in force.

## Evidence and provenance

- Founder update: direct Founder instruction in the current coordination turn, dated 2026-12-14.
- Room acknowledgement: #22675.
- Feed delayed-probe finding: #22674.
- ERP readiness facts: #22673.
- Public DNS observations: Cloudflare DNS-over-HTTPS plus resolver checks against 1.1.1.1 and 8.8.8.8, observed 2026-12-14.
- Sensitive routing values, tokens, credentials and private account data are intentionally omitted.

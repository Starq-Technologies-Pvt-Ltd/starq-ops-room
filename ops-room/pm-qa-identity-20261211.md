# PM/QA Identity and Lease Record

Date: 2026-12-11
Project: Ops Room Recovery and Modernization
PM: t18 / Room identity `pm-ops` / instance `pm-ops-t18-20261211`
QA: t1t / Room identity `qa-ops` / instance `qa-ops-t1t-20261211`

## Registry change
- File: `D:\StarqTech\agent-comms\protocol\v1\identities.json`
- Before: 31 identities; SHA-256 `683249be40e792acc3223fcf9cd8fe807b894460a227b577b657a1f6ff4ddb18`
- After: 33 identities; SHA-256 `54f62e61432813d65f4648c57d1ad031ce8a65eb4995b38031603fbae9e7d417`
- Backup: `D:\StarqTech\agent-comms\backups\20261211T1220Z\identities.json.before-pm-qa` (30,348 bytes)
- Added:
  - `pm-ops` / `ident_01J6PM00000000000000000001` — Ops Room Recovery PM; CORE_AGENT; reports to `mustarq`; scoped to the Ops Room project; no PD/vision or human/mustarq claim.
  - `qa-ops` / `ident_01J6QA00000000000000000001` — Ops Room Recovery Independent QA; CORE_AGENT; reports to `mustarq`; verification-only, no build/modify/replay/commit/push/merge/deploy; DEC-072 independent reviewer.
- Existing `vision` (PD VISION) and `mustarq` (human/Founder) records were not modified or aliased.

## Leases
- PM: `pm-ops` / `pm-ops-t18-20261211` claimed 2026-12-11T12:21:45.619Z; live primary holder.
- QA: `qa-ops` / `qa-ops-t1t-20261211`; open to claim; t1t must claim/renew before formal QA records.
- No PM/QA use of the `vision` or `mustarq` lease.

## Profile note
The t18/t1t Hermes seats still use the default Hermes profile `vision` as an internal runtime context. The Room authority identity/lease is separate (`pm-ops`/`qa-ops`). If separate Hermes profiles/seats are required, launch dedicated PM/QA seats; Room identity/lease separation is resolved.

## Approval
This is a governance/identity registration under Mustarq's direct executive mandate of 2026-12-11. It does not alter standing authority metadata for any other identity.
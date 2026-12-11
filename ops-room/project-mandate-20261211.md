# Ops Room Recovery and Modernization — PM Mandate

Date: 2026-12-11
Authority: Mustarq (Founder/sole human), direct executive oversight. PD VISION has returned to its original responsibilities.
Project owner: PM VISION (t18), operating under the new dedicated Room identity `pm-ops` (lease `pm-ops-t18-20261211`).
PM/QA identities: `pm-ops` / `qa-ops` registered. PM/QA must not use `@vision` (PD VISION) or `@mustarq` (human/Founder) as their own identity or lease.
Reporting: direct to Mustarq at significant milestones. Durable reports in `ops-room/`. Room coordination posts only where required/authorized; do not involve PD VISION or other product divisions unnecessarily.

## 1. Authority and boundaries
- Routine technical decisions, coordination, controlled recovery procedures, corrections, and necessary tests within the Ops Room Recovery and Modernization project scope are authorized.
- Do not disrupt Hoadhaa, StarqERP, or the Starq Platform Alpha team (t1g/t1h).
- Do not claim PD VISION's identity or lease. Do not claim Mustarq's human identity.
- Preserve historical records. Do not rewrite, rehash, move, forgive, or erase historical seq `8304`; preserve discontinuity `9511–9743` and declared import duplicates.
- SQLite `room.db` is authoritative; `room.jsonl` is a derived mirror. No unlogged or destructive writes. No ledger repair/replay without evidence and a documented gate.
- Before any live change: fresh backup, rollback plan, maintenance fence where required, and independent post-change verification.
- DEC-072: evidence over assertion; builder != independent reviewer; never self-close; final acceptance is Founder-only.
- Do not replay or clear `#21829` until the evidence reconciliation and controlled disposition are complete and duplicate-safe.
- Do not replay `21828`; do not replay or clear the default one-shot dispatcher checkpoint `19635`/its 140 held records.

## 2. Evidence for `#21829`
- Founder confirmation: the last Operations Room message visible in Mustarq's Telegram conversation with StarqBot is sequence `#21828`. Screenshot supplied at `D:\AgentRuntimes\Hermes\profiles\vision\cache\scratch\founder-171126.png` (and earlier founder-171005/171017 copies).
- Technical baseline: gateway cursor `21828`; head `22293`; gap `465`; `#21829` has `chunkCount:1`, `sentChunks:0`, `pendingChunkIndex:0`, `lastError:"sendMessage threw: fetch failed"`, failed at `2026-12-05T18:56:20.261Z`; no retry entry for `#21829`; last confirmed retry `#21596`; no Telegram message ID recorded.
- Interpretation: strong evidence that `#21829` was not delivered and `#21828` is the last visible message. Network failure alone does not prove pre-send failure; the absence of a Telegram message ID and the 0 sent chunks are corroborating, not conclusive. The screenshot should be read/OCR-verified if possible; Mustarq's textual confirmation is the primary Founder-side evidence.
- Controlled disposition authorized: treat `#21829` as undelivered and allow a controlled replay of only `#21829` and eligible records after `21829` up to the verified head, with duplicate-safe logic and explicit readback. Do not blindly replay `21828` or any earlier record. If the evidence contradicts the no-delivery interpretation or ambiguity remains with significant consequences, stop and escalate.

## 3. Gateway recovery sequence (t1p)
1. Take a fresh pre-recovery backup (t1r) and verify it: SQLite count/max, mirror hash/size, manifest, and rollback path.
2. Confirm no gateway/supervisor process remains; use only `gateway-supervisor.mjs --status` or `start-starq-bot-if-needed.ps1 -Status`. Do not invoke `starq-bot-gateway.mjs --status`/`--help` directly; they can start a daemon.
3. Verify ledger epoch/anchor and source; do not write the ledger for gateway recovery.
4. Clear only the `#21829` latch via the supported guarded procedure. Do not touch other latches, retries, or historical records.
5. Start the supervisor; wait for readiness. Verify cursor/head/gap, `#21829` state, and safety hold.
6. Deliver eligible backlog from `#21829` to the verified head. Verify actual delivery/readback for each message; do not count a send as delivery without readback. Guard against duplicates; do not replay `21828`.
7. Monitor for new messages and inbound/outbound health. Stop and roll back on any ambiguity, duplicate, loss, or new failure.
8. Leave the gateway/supervisor in a verified normal state. Report exact commands/outputs, backup/rollback, and residual risks.

## 4. Dispatcher modernization (t1q)
Current environment: Herdr `hc 0.1.23` lacks the legacy `agent` subcommand; historical runtime references Herdr `0.9.5`. Dispatcher is separate from the Telegram gateway. Current checkpoints: keeper `20251`/6 held (`20218, 20219, 20220, 20223, 20243, 20249`); default one-shot `19635`/140 held. No restart/replay has occurred.

Task: modernize the Room Dispatcher for the current Herdr environment, including cross-machine communication, with a compatibility shim/migration if needed. Implement in an isolated worktree/branch first; do not modify the live dispatcher until PM/QA approval. Reconcile keeper/default checkpoints and held messages per existing delivery/recipient/classification rules; do not replay the default `19635`/140; preserve held/ambiguous records; dry-run and test; provide diff, tests, rollout plan, and rollback. Enable keeper/watchdogs/scheduled services only after verified readiness. Report exact design, checkpoint/held reconciliation, test results, and residual risks.

## 5. Ledger/backup/guard (t1r)
- Prepare/verify a fresh pre-recovery backup and manifest; correct the known manifest metadata defects (source path, local-time `Z` suffix, missing WAL/SHM) without changing live state.
- Audit ledger/mirror/synchronization, held items, guard state, and rollback. Guard currently reports `MAINTENANCE_FENCE_REQUIRED` because maintenance is false and expected head `21539` is stale versus live `22293`; this is a fail-closed guard condition, not proven ledger corruption.
- No ledger writes/repairs; preserve epoch/current-epoch state and historical failure `8304`. Support `#21829` recovery with rollback; report exact counts/hashes and any discrepancy.

## 6. Repository/documentation (t1s)
- Reconcile repository state and operational documentation. Update `ops-room/project-*`, audits, readiness/escalation/workforce records, and status.
- Commit/push/merge as authorized for this project; preserve `a750910`, PR #6, and the incomplete side branch `a64223c`; do not publish production deployment. QA review before publication.
- Address known repository findings (dirty worktree, `START.md` modified, untracked ops-room/docs, `docs/reconciliation/DRIFT_INVENTORY_2026-11-07.md` absent, incomplete `a64223c`). Do not rewrite history.
- Report exact diff/commit/push/merge state and any residual blocker.

## 7. PM/QA identity and lease
- `pm-ops` and `qa-ops` are registered in `protocol/v1/identities.json`; backup at `agent-comms/backups/20261211T1220Z/identities.json.before-pm-qa`.
- PM lease: `pm-ops` / `pm-ops-t18-20261211`, claimed.
- QA lease: `qa-ops` / `qa-ops-t1t-20261211`; t1t must claim/renew it before any formal QA record. QA must not use `vision` or `mustarq`.
- The seats still use the default Hermes profile `vision`; this is an internal context limitation, not a Room authority identity. If separate Hermes profiles/seats are required, launch dedicated PM/QA seats; Room identity/lease separation is resolved.
- Do not claim or use PD VISION's `vision` lease or Mustarq's `mustarq` lease.

## 8. Independent QA (t1t)
Independent end-to-end assurance only; no build/modify/replay/commit/push/merge/deploy. Use `qa-ops`/`qa-ops-t1t-20261211` for formal records. Verify:
- `#21829` disposition and actual delivery/readback; no duplicate/loss; `21828` not replayed.
- Gateway inbound/outbound health, supervisor/process state, cursor/head/gap, backlog delivery, rollback readiness.
- Dispatcher modernization/checkpoints/held/replay; cross-machine communication; supervision/watchdogs/scheduled services.
- Ledger/mirror/backup/guard; historical `8304`/discontinuity preservation; no unlogged/destructive writes.
- Repository/documentation state; commit/push/merge; final project record.
- End-to-end inbound/outbound Telegram/Relay/Herdr path; failure/rollback behavior.
- Produce an evidence matrix and PASS/FAIL with exact outputs. Do not self-close; final acceptance is Founder-only.

## 9. Reporting and acceptance
- PM reports directly to Mustarq at significant milestones; consolidate findings into a unified project outcome.
- Final acceptance is Founder-only. PM presents the completed system for final acceptance; no self-close, no claim of Founder approval.
- Escalate only material governance decisions, irreversible actions, unresolved ambiguities with significant consequences, or blockers genuinely requiring Founder intervention.
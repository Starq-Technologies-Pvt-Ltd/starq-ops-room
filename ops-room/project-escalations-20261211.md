# Escalations / Decision Log — 2026-12-11

PM: Ops Room PM VISION (t18)
Sponsor: Mustarq
Status: Mandate received 2026-12-11; `pm-ops`/`pm-ops-t18-20261211` and `qa-ops`/`qa-ops-t1t-20261211` registered; seats still use default Hermes profile `vision` as an internal context limitation. No Room post made by this seat. No secrets.

## Mustarq decisions required

### E1 — #21829 delivery ambiguity (OPEN; business decision required)
Facts:
- Gateway state: #21829 `chunkCount 1`, `sentChunks 0`, `pendingChunkIndex 0`, status ambiguous, `lastError "sendMessage threw: fetch failed"`, failedAt 2026-12-05T18:56:20.261Z; 32 retry entries, all confirmed, none for 21829, last #21596 confirmed 2026-12-04T18:13:58.985Z.
- Room/ledger: exactly one 21829 record; eventId `8e5702f7…` / hash `4fb93c76…` matches the gateway pending record; no duplicate row; `tg_outbound`/`tg_inbound` 0 rows; `tg_audit` 1 row. No message ID, cause code, or HTTP status.
- Cursor 21,828; head 22,293; gap 465; backlog undelivered, not proven silent drop. #21828 confirmed delivered.
- Pre/mid-send vs duplicate is UNVERIFIED. `sentChunks 0` is latch-only and does not prove non-delivery.

Requested decision:
1. No-resend settlement with proof artifact (preferred if Telegram-side proof exists) — settle cursor at 21,828; no replay.
2. Controlled replay with explicit duplicate authorization / risk acceptance — one-shot supervised start or batch recovery with `--confirm-duplicate`; verify delivery line/cursor; rollback ready.
3. Keep latch (default if proof absent/decision unresolved) — no replay/clear; backlog remains undelivered but not duplicated.

No replay/clear until Mustarq decision. PM/ops-gateway to prepare proof/artifacts/rollback; no action by PM beyond this log.

### E2 — PM/QA identity/lease (OPEN; governance/identity)
Facts:
- Active Hermes profile `vision`; all ops-room seats (t18/t1p/t1q/t1r/t1s/t1t) use the default `vision` profile/chat entry point; they are separate terminal/session contexts, not separate Room authority identities.
- `cursors/identity-leases/` has agent-named leases including `vision.json` (PD VISION); no `pm-vision`/ops-room PM lease and no QA lease.
- No Room ledger record between 2026-12-11T11:15:00Z and 11:25:00Z; the acknowledgment file says "No Room post made."
- DEC-072 builder/reviewer independence and PM/QA identity/lease separation are NOT established by terminal separation. QA claims no separate identity/lease.

Requested action: dedicated PM/QA identity/lease registration/authorize Room posting; otherwise no Room post and no independence claim. No PD/vision claim. PM to request registration from Mustarq/authorized owner.

### E3 — Commit/push/merge authorization (REQUESTED; governance/git)
Facts:
- Branch `vision/room-recovery-utility-20261203` @ a750910; 4 ahead / 0 behind main; no upstream/PR; dirty (`START.md` +2; ledger/lessons/brief/ops-room untracked). PR #6 OPEN, MERGEABLE, head `076c290` already in recovery branch. Side branch `protocol/consolidated-20261209` @ a64223c incomplete. PR #34/#35 merged; no deployment/migration verification.
- Proposed: two local doc commits, merge PR #6, then merge recovery branch/PR after QA; no commits/pushes/merges/deletes yet.

Requested action: explicit Founder authorization for local doc commits, PR #6 merge, recovery branch/PR merge, and any deletion/duplicate-brief disposition. No action until authorized.

## Process/ops incidents and internal blockers

### E4 — Two accidental gateway starts (LOGGED / OPERATIONAL RESOLVED)
- Event A — 2026-12-11T11:29:47.727Z–11:30:10.204Z — PM t18 ran `node scripts/starq-bot-gateway.mjs --status` assuming read-only. It started a short-lived gateway, logged repeated `getUpdates` 409 conflicts, then the #21829 refusal; the 180s tool timeout stopped it. PM owns this attempt.
- Event B — 2026-12-11T11:30:52.906Z–11:32:34.802Z — QA t1t ran `node scripts/starq-bot-gateway.mjs --help` (no guard). Same 409/refusal pattern; stopped by the 180s timeout; no persistent process. QA disclosed this.
- Both were refused at #21829; no state/delivery/cursor/retry change; no gateway/dispatcher/supervisor process remains. Log segments only. The gateway audit's "unattributed 11:31:23–11:32:39Z" window is now QA Event B; the audit's "PM did not run --status" is superseded by PM Event A.
- Status: operationally resolved (both stopped, no process); process/tooling incident logged. PM will use only `start-starq-bot-if-needed.ps1 -Status` / `gateway-supervisor.mjs --status`; no direct gateway script for status/help; forensics before any restart. No corrective action beyond stopped processes.

### E5 — Backup manifest metadata / guard stale expected head (INTERNAL / OPS ACTION)
Facts:
- Backup 20261211T163000Z: 11 files, 210,973,844 bytes, manifest SHA `b3c184f7…`; all 11 entries match; 10/11 match live; backup ledger 22,252/22,292, DB fingerprint `0e4b1e89…`, mirror SHA `bf4ae998…`. Live 22,253/22,293; mirror 56,933,589/8c0cf5f0…; current epoch 12,550/0.
- Metadata defects: `room.db` source path points to nonexistent `D:\StarqTech\agent-comms\room.db` (actual `...\sqlite\room.db`); directory ID `20261211T163000Z` is local MVT mislabeled `Z`; `createdUtc` 11:29:28Z; WAL/SHM unlisted (WAL empty, SHM transient). Manual restore is fingerprint-verifiable; correct before automated restore.
- Guard: expected head 21,539 hardcoded vs live 22,293; `maintenance:false`, generation 6; `inspect` fails closed `MAINTENANCE_FENCE_REQUIRED`. Fence manifest generation 4 / expired release. Guard is not a current health check; use `ledger-epoch`.
- Requested: PM/ledger to correct manifest metadata (new corrected manifest; keep original) and plan a new fence/updated expected-head/guard version; no ledger/guard change yet.

### E6 — Dispatcher stop cause / held-item disposition (OPEN / PENDING REPORT)
- Baseline: keeper 20,251/6 held (20218, 20219, 20220, 20223, 20243, 20249); default one-shot 19,635/140 held; stale locks 28,080/16,364, PIDs dead; legacy herdr 0.9.5 absent; hc 0.1.23 lacks `agent`.
- Stop cause UNVERIFIED; no dispatcher report yet from t1q. No restart/replay. Requested: t1q stop-cause/held-item report; PM/Mustarq decision before any restart/replay.

## Status
- E1: OPEN, awaiting Mustarq decision; no replay/clear.
- E2: OPEN, awaiting identity/lease registration; no Room post.
- E3: REQUESTED, awaiting Founder authorization; no git/network changes.
- E4: LOGGED/OPERATIONAL RESOLVED; both stopped, no process/state change.
- E5: INTERNAL, manifest/guard correction planned; no ledger/guard change.
- E6: OPEN/PENDING REPORT; no restart/replay.
- No production/state changes, no replay/clear, no commit/push/merge/deploy, no secrets read/printed.

## Mandate update — 2026-12-11 (status changes only)

Mustarq's PM Mandate of 2026-12-11 supersedes the authorization/status lines below while preserving the evidence.

- E1 — #21829: Mandate §6 authorizes treating #21829 as undelivered and a controlled replay of only #21829 and eligible records after 21829 up to the verified head, duplicate-safe, with explicit readback; do not replay 21828. Execution is t1p/QA; this repo seat does not replay. The original decision options remain historical; the mandate direction is the current authorization.
- E2 — PM/QA identity/lease: Mandate §7 registers `pm-ops`/`pm-ops-t18-20261211` and `qa-ops`/`qa-ops-t1t-20261211`; seats still use the default Hermes profile `vision` as an internal context limitation. E2 is superseded/closed for identity/lease purposes; a formal QA record still requires t1t to claim/renew the qa-ops lease.
- E3 — Commit/push/merge authorization: Mandate §6 authorizes commit/push/merge for this project, QA review before publication, no production deploy, preservation of `a750910`/PR #6/`a64223c`, and no history rewrite. E3 is superseded/closed as an authorization item; publication remains gated on QA PASS.
- E4 — Two gateway starts: add Event C — 2026-12-11T11:37:29.881Z–11:40:29.523Z, t1q `node room-dispatcher.mjs --help` started the default poller; it made no wakes, advanced the default state to lastSeq 22293 / 588 held, and logged `spawn herdr ENOENT`; the process stopped (PID 29876 dead); the pre-run backup is intact; the default state must not be used; rollback/quarantine is a pending PM decision. E4 remains a logged/operational process incident.
- E5 — Backup manifest metadata / guard stale expected head: unchanged; open internal correction.
- E6 — Dispatcher stop cause / held disposition: keeper cause UNVERIFIED (no exit/crash log); default-poller incident documented; adapter built/dry-run (4 mapped sessions, 0 wakes for the six held); all six recommended for expiry/no replay; PM decisions pending on default rollback/quarantine, held expiry, controlled restart, and cross-machine scope. E6 remains open/pending PM decisions.
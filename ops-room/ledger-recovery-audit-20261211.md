# Ops Ledger Recovery — Audit & Backup Plan

Date: 2026-12-11 (MVT, UTC+05:00; evidence captured 11:32–11:40Z / 16:32–16:40 local; PM note 11:36Z: live appended seq 22,293, backup remains 22,292)
Seat: Ops Room Ledger / Recovery Engineer (ops-ledger)
Project: Starq Operations Room Recovery and Modernization
PM: Ops Room PM VISION (t18) — approval required before any write/restore
Status: READ-ONLY AUDIT. No operational artifact was modified. This file is a new addition; no existing file was edited, no commit/push/merge/deploy, no process/state change.

## 0. Scope and non-modification statement

In scope: SQLite `room.db`, `room.jsonl` mirror, recovery guard, held messages, backups/rollback, current drift.
Out of scope / untouched: Hoadhaa (DEADPOOL/JARVIS/AG/CC), StarqERP (PICARD), Starq Platform Alpha (t1g/t1h), StarqERP/Platform code, gateway process control, dispatcher restart/replay, any Room post.

Explicit rules followed: SQLite authoritative; `room.jsonl` is a mirror; no destructive/unlogged writes; no historical rewrite/rehash; no self-close; no secrets; builder != independent reviewer.

What was done: read-only SQLite queries (`node:sqlite`, `mode=ro`), SHA-256/fingerprint computations, `ledger-epoch` health/verify, guard `inspect` attempt (failed closed), manifest/backup hash verification, log/state reads. No writes to `agent-comms`, no process actions, no Room posts.
Only write: this new report file. Existing files: unchanged.

## 1. Evidence snapshot (live)

| Item | Value |
|---|---|
| Live UTC / local at capture | 2026-12-11 11:32–11:40Z / 16:32–16:40 MVT; live append 22,293 at 11:35:27.391Z |
| `sqlite/room.db` | 145,121,280 bytes; mtime 2026-12-11T11:35:28Z |
| `room.jsonl` | 56,933,589 bytes; mtime 2026-12-11T11:35:27Z |
| `room.jsonl` SHA-256 | `8c0cf5f0087527cdf4dc08942fc039e1288c5aef5890dee219c180cf710715b4` |
| DB line-stream SHA-256 (rebuilt from `lines`) | same `8c0cf5f0…` |
| DB `lines` / `records` | 22,265 / 22,253 (12 blank lines; `meta.source_blank_lines=12`) |
| `records` by origin | import 21,042; live 1,211 |
| DB head | seq 22,293, ord 22,253, line 22,265, event `36333bd6…`, hash `61215ea1…`, epoch `epoch-3-post-room-incident-2026-10-18` |
| `meta.mirror_bytes` / `mirror_line` | 56,931,669 / 22,264 (static cutover/import metadata, not the live tail; live is 56,933,589 / 22,265) |
| Cutover | seq 21,082 at line 21,054, origin import |
| Current live seq range | 21,083–22,293, 1,211 records, 1,211 distinct — contiguous, no gaps/duplicates |
| Integrity / FK | `PRAGMA integrity_check` = ok; `foreign_key_check` = 0 rows |

Ledger health (`node protocol/v1/ledger-epoch.mjs` → `ledgerHealth`):

```
state: PASS
epochId: epoch-3-post-room-incident-2026-10-18
checked: 12,550   failureCount: 0   firstFailures: []
anchorConsistent: true
historicalState: REPORTED_SEPARATELY (epoch-1 FAIL_PRESERVED, seq 8,304)
```

Historical facts preserved, not rewritten: seq 8,304 at ord 8,490 / line 8,501 with the original mismatched `event_id`/`record_hash`; declared discontinuity 9,511–9,743.

Sequence coverage (all broker_seq 2..22,293):

- Missing seqs: exactly 233, and they are exactly 9,511–9,743 (the declared discontinuity). Zero unexplained gaps.
- Duplicates: 9 sequence values with >1 row — 1,404, 1,405, 1,406, 1,407, 1,408, 1,410, 1,411, 1,412, 1,413 — 11 extra rows total, all `origin=import`, all `kind=broker`. 1,409 is single. (1,405 and 1,411 have 3 rows; the others 2.)
- Null `broker_seq`: 183 (182 `legacy` + 1 `other`, all import).
- Import seq-bearing rows: 20,859 across 20,848 distinct seqs → 11 duplicate extras (consistent with above).
- `inbox_outbox`: 448 rows, 0 undelivered.
- `tg_outbound` / `tg_inbound` / `tg_kv`: 0 rows each.

### #21829 ledger evidence (read-only)

- Ledger record exists: ord 21,789 / line 21,801 / seq 21,829, event `8e5702f7e3c63c1a7e2e7a2fc4551ee590c550a1c92a16091f0f95696fcc27c5`, record hash `4fb93c76d02a6ef2f8c4e0e4dfd38aae23573668defc4cb9dc5dbd3af3f63b93`, prev hash `1ae81f4a…` (= 21,828 hash), origin live, sender vision, received 2026-12-05T18:56:03.892Z.
- Gateway `logs/starq-bot-gateway-state.json`: `outboundFailure` and `outboundProgress` both point to seq 21,829 with the same eventId/recordHash; `outboundProgress` = {chunkCount 1, sentChunks 0, pendingChunkIndex 0, status ambiguous, lastError "sendMessage threw: fetch failed"}. `outboundRetryAttempts` = 32, none for 21,829. `roomLastSeq` = 21,828; `updateOffset` = 32,613,350.
- So the Room record and the gateway's pending outbound record are hash-identical; the gateway never confirmed delivery. The ledger is not missing 21,829.
- 21,828 is the last confirmed; 21,830–21,835 exist; live seq 21,083–22,293 is contiguous. No gap at 21,829.

## 2. Mirror/DB agreement and guard status

### Mirror/DB

- DB `lines` reconstructs `room.jsonl` byte-for-byte: rebuilt length 56,933,589 and SHA-256 `8c0cf5f0087527cdf4dc08942fc039e1288c5aef5890dee219c180cf710715b4` equals the live mirror SHA-256. `linesContiguous=true`, last line equals mirror tail.
- Verdict: mirror/DB agreement confirmed on the current files (not merely the diagnostic snapshot).
- Note: the 2026-12-11 diagnostic's `readRoomSnapshot` values (`0c9ff0d0…`, 18,088,956 bytes) are an older projection snapshot, not the current 56,933,589-byte mirror. Do not treat that SHA as the current mirror.

### Guard

- `node room-recovery-guard.mjs inspect …` fails closed: `MAINTENANCE_FENCE_REQUIRED` because `locks/room-authority.json` is `{"version":1,"owner":"VISION","authority":"sqlite","maintenance":false,"generation":6}`.
- The guard's expected DB head is hardcoded `EXPECTED_DB_HEAD_SEQUENCE = 21539` (`room-recovery-guard.mjs:9`); live is 22,293 (the diagnostic recorded 22,292; stale by 754). Even with the fence raised, this utility would report a head mismatch; it is a recovery utility, not a current health check.
- Fence metadata: `locks/fence-manifest.json` owner VISION, phase `fence-sqlite`, created 2026-12-03T12:00:00Z, generation 4; `locks/fence-release.json` expires 2026-12-03T14:34:33Z (expired). `room-authority.json` mtime 2026-12-03T15:36Z, generation 6, maintenance false.
- Verdict: guard is unusable for current verification until a new maintenance fence and an updated expected head are authorized. `ledger-epoch verify/health` is the valid current health check (PASS, 12,550/0).

## 3. Held messages / dispatcher state (read-only)

No held-message table exists in SQLite; held items live in dispatcher JSON state. Ledger contains every held seq as an import record.

- Keeper `state/room-dispatch-codex-live/room-dispatch.json`: `lastSeq` 20,251; delivered 13; pending 0; held 6 — seqs 20,218, 20,219, 20,220, 20,223, 20,243, 20,249. All six exist in `records` (ord 20,178–20,209 / lines 20,190–20,221). 20,223 has `ambiguous:["vision"]`. `firstHeldAt` values are 2026-11-27 (14 days stale at capture).
- Default one-shot `state/room-dispatch.json`: `lastSeq` 19,635 (stale checkpoint; 19,636 delivered), delivered 445, pending 1, held 140. Historical; not current to head 22,293. Do not replay its 140 held items.
- Ledger checks: `inbox_outbox` 0 undelivered; `tg_outbound/tg_inbound/tg_kv` empty. There is no ledger-side held queue.

## 4. Backup inventory and verification

### Current baseline backup: `backups/20261211T163000Z/`

- Manifest: 11 files, total 210,973,844 bytes, SHA-256 `b3c184f784feaacf826c2fb0961d069cc08629225aa268baee975104032823d8` (matches the PM note), purpose "Pre-change baseline … No production/state changes have been made", restore note present.
- `createdUtc` 2026-12-11T11:29:28.209Z; directory mtime 16:29:01–16:29:28 local. (The directory name `163000Z` is local MVT time with a `Z`; see metadata defects.)
- Verification result: all 11 manifest entries match their backup copies (bytes + SHA-256). 10 also match current live files. One differs by design: `logs/starq-bot-gateway.log` — backup SHA `66a03cdd…`, live SHA `258da2c3…`, because the gateway was restarted at 11:29:47Z and again at 11:30:52Z after the backup and is now in a 409 getUpdates conflict loop (see §5).
- Ledger portion is consistent as of the backup (22,252 records / head 22,292): backup `room.db` fingerprint `0e4b1e89082cd65efee967a3ebd3c84a2b2092e9cf5afc54fab53b08a44c3437`, line SHA `bf4ae998…`, 22,264 lines / 22,252 records, head 22,292. Live has since appended seq 22,293 (22,253 records) at 11:35:27.391Z, so the backup is one record behind by design. Backup `room.jsonl` SHA `bf4ae998…` = the backup mirror (live mirror is now `8c0cf5f0…`).
- Dispatcher/lock/epoch files in the backup match live: `state/room-dispatch.json` `37c7edf7…`, `state/room-dispatch-codex-live/room-dispatch.json` `8543d7bc…`, `locks/room-authority.json` `47d27739…`, `protocol/v1/ledger-epoch.json` `431834be…`.
- Extra files not in manifest: `room.db-shm` (32,768), `room.db-wal` (0 bytes, SHA `e3b0c442…` = empty). The WAL is empty; SHM is transient. These do not change the DB fingerprint.
- Backup metadata defects (correct before automated restore use):
  1. `room.db` `source` is `D:\StarqTech\agent-comms\room.db` (nonexistent); actual source is `D:\StarqTech\agent-comms\sqlite\room.db`.
  2. Backup ID/directory `20261211T163000Z` is local MVT (UTC+05:00) mislabeled `Z`; `createdUtc` is 11:29:28Z. Use UTC IDs or label local explicitly.
  3. Manifest does not list `room.db-shm`/`room.db-wal`; WAL empty, so harmless, but the manifest should state the journal/WAL handling policy.
- The backup is a valid pre-change restore point for the ledger and most state, but it predates the gateway restarts and the current 409 loop. Do not restore its gateway lock/state/log as a fix without a new backup and PM approval; restoring the stale lock (PID 91104, dead) would not establish a working authoritative lock.

### Older / non-current backups (not restore points for current work)

- `backups/ingress-lock-20261112T063304Z` (ingress.mjs + SHA256SUMS) and `backups/vision-wake-map-20261112T085809Z` (sessionRouting.mjs, SHA256SUMS, state/room-dispatch.json) — 2026-11-12, code/state snapshots, stale.
- `room.jsonl.pre-cutover-20261018T091841Z.bak`, `…T134237710Z-91c0f38f.bak`, `room.jsonl.atomic-displaced-20261018T175831090Z-41cee498.bak` — 2026-10-18, ~21.9 MB each, historical pre-cutover mirrors.
- `logs/restoration-snapshot-20261020-pre` — 2026-10-20 restoration snapshot.
- `logs/starq-bot-gateway-state.json.*.bak` (2026-12-02, 2026-11-20) — gateway state backups, stale.
- None of these is current; the 163000Z backup is the only pre-change baseline for today.

## 5. Current drift findings

| Drift item | Finding | Severity / action |
|---|---|---|
| Guard expected head | 21,539 (hardcoded) vs live 22,293 (diagnostic 22,292); guard blocked by maintenance false | Stale utility/fence. Use ledger-epoch for health; update/approve guard before any prepare/install. |
| Live append during audit | seq 22,293 appended 11:35:27.391Z (sender claude, project general); prev_hash = 22,292 hash; DB and mirror grew together; ledger-epoch re-checked 12,550/0 | Not drift — normal live write. Re-verify before execution; backup is one record behind (22,292). |
| Mirror vs DB | None. Byte-for-byte match; line SHA equals file SHA. | None. |
| Current-epoch continuity | Live 21,083–22,293 complete, 1,211/1,211 distinct. Historical missing 9,511–9,743 is the declared discontinuity. | None. |
| Historical duplicates | 9 seq values / 11 extra rows, 1,404–1,413 (1,409 single), all import/broker. | Preserve; do not rewrite. Diagnostic prose says "10 sequence values / 1,405 and 1,411 have 2 rows" — live is 9 values, 11 extras, 1,405/1,411 have 3. Correct the narrative doc, not the ledger. |
| #21829 | Ledger record present and hash-identical to gateway pending outbound; gateway never confirmed; latch remains. | Business decision required (Founder): no-resend settlement with proof, or controlled replay with duplicate authorization. Do not clear/replay now. |
| Live gateway | Restarted 11:29:47Z and 11:30:52Z; 409 "terminated by other getUpdates request" loop; authoritative lock still PID 91104 (dead). | Live-only issue, post-backup. ops-gateway to identify/stop the duplicate poller and run under the supervisor/lock. Not a ledger defect. |
| Backup metadata | `room.db` source path wrong; backup ID local time mislabeled Z; WAL/SHM not listed. | Correct manifest before automated restore; manual restore still verifiable by fingerprint. |
| Diagnostic snapshot | `readRoomSnapshot` SHA 0c9ff0d0…/18,088,956 B is an older projection; current mirror is 56,933,589 B / 8c0cf5f0…. | Document the distinction; do not treat as current mirror divergence. |

Live gateway log tail (evidence):

```
2026-12-11T11:29:47.727Z starq-bot-gateway starting — allowed_user_id=790631400
2026-12-11T11:30:10.204Z refusing delivery: ambiguous progress for #21829 …
2026-12-11T11:30:52.906Z starq-bot-gateway starting …
2026-12-11T11:30:53.597Z getUpdates failed {"ok":false,"error_code":409,"description":"Conflict: terminated by other getUpdates request; …"}
… (409 repeats through 11:32:39Z) …
2026-12-11T11:32:34.802Z refusing delivery: ambiguous progress for #21829 …
```

Gateway state remains `roomLastSeq 21828`, `outboundFailure/outboundProgress 21829`, 32 attempts. The gateway is running/latched but not delivering; a second poller is causing 409s.

## 6. Rollback plan per item (proposal — not executed)

General preconditions for any restore: PM approval; a new timestamped backup taken immediately before the restore; rollback record with item, pre-state hash, decision/actor, window; post-restore verification; no action outside delegated scope; no historical rewrite.

1. Ledger / mirror
   - No restore required now (integrity ok, head 22,293, mirror byte-identical).
   - If a write is ever found corrupt: stop writers/ingress, take a new backup, restore `sqlite/room.db` from the verified backup only, verify `integrity_check`, fingerprint, head, record counts, and mirror byte-equality. Never edit `room.jsonl` directly; regenerate/verify the mirror. Never rewrite/rehash seq 8,304 or 1,404–1,413. If the restore is incomplete, stop and keep the old DB; do not merge partial states.
   - Rollback of the restore: restore the pre-restore new backup (kept alongside), re-verify.

2. Guard
   - No data restore. With approval: raise a new maintenance fence (`maintenance:true`, correct generation) and update/replace the stale expected head (21,539) or use a current utility version; then run `inspect` and confirm DB head/mirror/epoch. Rollback: set authority back to the prior generation/maintenance value only with approval; keep the expired release record.
   - Do not run `prepare`/`install` with the stale 21,539 guard.

3. Dispatcher / held items
   - No replay now. If a dispatcher start corrupted state: stop the instance (single), take a new backup of `state/room-dispatch*.json`/logs, restore the timestamped state, verify `lastSeq`/held/delivered, and resume only with PM approval. Held items remain held; do not replay the default 140 or ambiguous/unconfirmed items. Clear stale locks 28,080/16,364 only if PIDs are dead (Windows-side verification). Rollback: revert state/log to the new backup; do not advance the checkpoint past unconfirmed deliveries.

4. Gateway state/log/lock
   - Do not restore the 163000Z gateway lock/state/log as a fix: it is pre-restart, its lock PID is dead, and the live log holds the 409/restart evidence. If a restore is unavoidable: new backup first, preserve the live log as evidence, restore state/log/lock, re-latch with the actual live PID, start under the supervisor with the authoritative lock, and verify `#21829` decision status, `roomLastSeq`, cursor/head, failure/progress, Preflight/HEALTHY. The #21829 decision is a prerequisite; no replay/clear without proof/authorization. Rollback: stop, restore the new pre-restore backup, re-latch/stop; do not advance the cursor past an undelivered record.

5. Backups
   - Keep backups immutable; never overwrite a verified backup. Before any restore, create a new backup of the current live state and keep both. Verify new backup (integrity, fingerprint, head, mirror SHA, manifest hashes) before restore. Rollback = restore the new pre-restore backup; retain the old backup for audit.

## 7. Proposed backup plan for any future change

1. Freeze/identify scope: item(s), source paths, expected hashes, maintenance/fence state, owner/approval.
2. New timestamped directory (UTC, e.g. `backups/YYYYMMDDTHHMMSSZ/`), never overwriting an existing verified backup.
3. SQLite: use `node:sqlite` `DatabaseSync.backup` from a read-only source (or `VACUUM INTO`), then verify: `integrity_check`, `foreign_key_check`, counts, head, DB fingerprint, and mirror byte-equality/SHA. Record DB file SHA-256, line SHA, sizes, mtimes.
4. Copy non-DB state: `locks/room-authority.json`, gateway lock/state/log, dispatcher state/logs (both dirs), `protocol/v1/ledger-epoch.json`, and any item-specific files. Include a SHA256SUMS and a manifest with correct absolute source paths, UTC created time, file count, total bytes, and explicit WAL/SHM/journal handling.
5. Verify the backup before declaring it good: manifest hashes vs files; DB fingerprint equals expected/pre-change fingerprint or is documented as a new point; head/mirror match; integrity ok.
6. Record rollback: item, backup id/path, pre-change hashes, decision/actor, execution window, verification commands/results, residual risk.
7. Off-box/separate-volume copy optional but recommended for the ledger and gateway state; keep at least two generations until the change is verified.
8. Do not include secrets; redact if any state file contains sensitive values (none observed in the audited files).

## 8. Blockers / escalations to PM t18

1. #21829 delivery ambiguity requires a Founder business decision. Ledger record and gateway pending record are hash-identical; delivery is unconfirmed. No replay, no cursor settlement, no latch clear without proof/authorization.
2. PM identity/lease is not established. No Room post has been made; reporting is in this pane until a dedicated PM identity/lease is authorized.
3. Guard is not usable for current verification: `maintenance:false` and hardcoded expected head 21,539. A new maintenance fence and updated expected head/utility are required; `ledger-epoch` is the valid health check.
4. Live gateway has a duplicate poller / 409 conflict loop (started outside the supervisor; lock PID 91104 dead). ops-gateway must identify/stop the duplicate and run under the authoritative lock/supervisor. This is live-only and post-backup; it does not change ledger/mirror state.
5. The 163000Z backup has metadata defects (wrong `room.db` source path; local-time `Z` label; unlisted SHM/WAL). Manual restore is still fingerprint-verifiable; correct the manifest before automated restore use.
6. Narrative discrepancies to correct (not ledger): diagnostic duplicate prose (10 values/1,405 & 1,411 two rows vs live 9 values/11 extras/three rows); diagnostic `readRoomSnapshot` SHA/size is an older projection vs current mirror.
7. No PM approval has been given to execute any restore, replay, guard fence change, or process action. This plan is a proposal only.

## 9. Explicit status

- Verified: SQLite integrity ok; ledger-epoch current PASS 12,550/0; mirror byte-identical to DB lines; head 22,293 (22,265 lines / 22,253 records; live 1,211); current epoch 21,083–22,293 contiguous with no duplicates; missing seqs are exactly the declared 9,511–9,743; historical duplicates 1,404–1,413 are import/broker and preserved; #21829 exists in the ledger with the same hash as the gateway pending outbound; 163000Z backup verified for 10/11 live files and the full ledger fingerprint (backup 22,252 / head 22,292, one record behind live); manifest SHA `b3c184f7…` matches the PM note.
- Not verified / blocked: guard inspect (maintenance fence), live Windows process/poller liveness from this WSL shell, any restore/replay (not attempted), PM identity/lease, #21829 delivery outcome (no Telegram-side proof available).
- No changes made to `room.db`, `room.jsonl`, guard, locks, dispatcher state, backups, or processes. One new report file added: `ops-room/ledger-recovery-audit-20261211.md`.

## 10. Recommended PM decision points

1. Approve or reject the backup/rollback plan above; name the executor and window.
2. Decide #21829: no-resend settlement with a proof artifact (preferred if Telegram-side proof exists) or controlled replay with explicit duplicate authorization; otherwise keep the latch and escalate.
3. Authorize a new maintenance fence + guard expected-head update if guard-based verification is required; otherwise proceed on `ledger-epoch` health.
4. Direct ops-gateway to clear the duplicate poller and restart under the supervisor/lock before any gateway recovery execution.
5. Authorize correction of the backup manifest and the narrative doc discrepancies (ops-repo/ledger), separate from any ledger change.
# t1r → t1p Pre-Recovery Handoff — backup 20261211T1235Z

Date: 2026-12-11 (MVT, UTC+05:00). Author: Ops Room Ledger / Recovery Engineer (t1r). Scope: backup preparation, manifest, point-in-time/rollback, guard state. No ledger writes. #21829 untouched.

## 1. Backup path / ID / manifest SHA

- Path: `D:/StarqTech/agent-comms/backups/20261211T1235Z`
- Manifest: `backups/20261211T1235Z/manifest.json` — SHA-256 `f6313f56352e69fc8bab4179524a08dd36f1f35ce72ffa6622f80e3d74346304`
- SHA256SUMS: `backups/20261211T1235Z/SHA256SUMS` — SHA-256 `18ec6692936a7cf4e4f91e12a59460a22f0342eeca4051d426ae89bd420d05ad`, 11 entries, matches the manifest exactly.
- Evidence sidecar (not part of the 11 manifest files): `backup-evidence.json` — SHA-256 `470fe81e1c498c8968dc75ea503798cff075d133194c79cb0581872fbbb612e3`
- Created: 2026-12-11T12:36:22.525Z (UTC) by `VACUUM INTO` self-contained snapshot + mirror copy.
- Size: 11 files, 210,455,882 bytes. No sidecars (`-wal`/`-shm`/`-journal` absent) — VACUUM INTO output is a single consistent file; live is WAL with an empty WAL.

Manifest self-check result: all 11 entries match their backup bytes + SHA-256; fileCount/totalBytes agree with the actual file list; no extra manifest-listed files. Manifest fields: `room.db` 144,359,424 B `7754283e…b05be`; `room.jsonl` 56,957,382 B `a7c45518…d3`; gate/state/log/lock/epoch/dispatch files copied and verified.

## 2. Backup contents (counts/head)

| Item | Value |
|---|---|
| Backup DB | 144,359,424 B, SHA `7754283e9285d98fcfea6a75aaa54f01b9174b70aa15284adbea1797695b05be` |
| Backup fingerprint | `6e5a6ae9ea8dae17ef0a69d2f346c27835dc675ccf5aa210acfa7aa84e3819ab` |
| Backup lines / records | 22,273 / 22,261 (import 21,042; live 1,219) |
| Backup head | seq 22,301, ord 22,261, line 22,273, event `ee7bbee30539dd8ad26295b923877b68fb84228ef40a255055a93104c9733904`, hash `c2b40a2116877f8611447e892f5c1a05da52ed39b0b187c2665fa8e8efa98916`, epoch `epoch-3-post-room-incident-2026-10-18` |
| Backup mirror | 56,957,382 B, SHA `a7c455180f16d0da13bab85ab421e54b1c2e8b69756c912a2c32a9c7bfd06fd3`, head seq 22,301 (same event/hash) |
| Backup integrity | `PRAGMA integrity_check` = ok; FK check 0 (read-only open) |
| Ledger epoch | backup mirror verifies: current epoch intact (0 failures), historical FAIL_PRESERVED untouched (seq 8,304) |

Fingerprint equality check: backup fingerprint == live fingerprint captured at the same instant (`6e5a6ae9…`), line SHA equal, head equal, records/lines equal. The backup was self-consistent at creation with DB/mirror head both 22,301 (delta 0).

## 3. Current live vs point-in-time head (DISCREPANCY)

The ledger appends continuously. At manifest/write time (this handoff, ~18:20Z) live is ahead of the backup:

| | Backup 1235Z | Live now |
|---|---|---|
| Head seq | 22,301 (12:18:41.091Z) | 22,303 |
| Records | 22,261 | 22,263 |
| Lines | 22,273 | 22,275 |
| DB SHA | `7754283e…b05be` | `e6c256b5…0df` |
| Mirror SHA | `a7c45518…d3` (56,957,382 B) | `010cce34…69bc` |

Verdict: backup is a point-in-time baseline, **not current**. It is 2 records / 2 lines behind live at this handoff (seq 22,302–22,303 appended after 12:18:41Z). That lag is expected and is not drift; the backup is valid for rollback of state as of 12:36:22Z, and must not be described as up to date. Re-verify live head before any execution; do not treat the backup head 22,301 as the current cursor.

Note: earlier live reads showed max seq 22,301 and 22,302 sequentially; the final read above (22,303) is the latest observed.

## 4. Rollback path

- Backup to restore: `backups/20261211T1235Z/room.db` (144,359,424 B) + `room.jsonl` (56,957,382 B).
- Preconditions: PM approval; a NEW pre-restore backup of current live taken immediately before restore (never overwrite this one); single writer / gateway stopped; no ambiguous latch clear.
- Restore procedure: stop writers, take new backup, replace `sqlite/room.db` with the verified backup DB, verify `integrity_check`, fingerprint `6e5a6ae9…`, lines/records 22,273/22,261, head seq 22,301/hash `c2b40a21…`, mirror byte-equality with `a7c45518…d3`, then re-run epoch verifier.
- Rollback of the rollback: keep both backups; restore the new pre-restore backup if the rollback itself fails.
- Do not restore gateway state/log/lock from this backup as a "fix": it predates the latest gateway restarts and 409 loop; restoring the stale lock (PID 91104 dead) would not establish a working authoritative lock. Gate state/log/lock rollback should use the new pre-restore capture.
- Do not replay/clear `#21829` from this handoff; t1p owns the latch after a fresh pre-recovery backup if required.

## 5. Guard state

- `locks/room-authority.json`: `{"version":1,"owner":"VISION","authority":"sqlite","maintenance":false,"generation":6}` (mtime 2026-12-03T15:36Z).
- `node room-recovery-guard.mjs inspect …` → `{"error":"MAINTENANCE_FENCE_REQUIRED","message":"MAINTENANCE_FENCE_REQUIRED"}`. Fail-closed because maintenance is false; **not** evidence of ledger corruption.
- Guard expected head hardcoded `21539` (`room-recovery-guard.mjs:9`) vs live 22,303 (stale by ~764). Do not run `prepare`/`install` with this guard.
- Fence metadata: `locks/fence-manifest.json` owner VISION, phase `fence-sqlite`, generation 4, created 2026-12-03T12:00Z; `locks/fence-release.json` expired (expiresAtMs 1796308473502 = 2026-12-03T14:34:33Z).
- Valid current health check: `ledger-epoch` verifier on live (and on this backup) — current epoch intact, 0 failures; historical reported separately.

## 6. #21829 constraints (for t1p)

- Ledger contains #21829 once: ord 21,789 / line 21,801, seq 21,829, event `8e5702f7e3c63c1a7e2e7a2fc4551ee590c550a1c92a16091f0f95696fcc27c5`, hash `4fb93c76d02a6ef2f8c4e0e4dfd38aae23573668defc4cb9dc5dbd3af3f63b93`, prev hash = 21,828 hash, origin live, sender vision, received 2026-12-05T18:56:03.892Z.
- Gateway state (at backup time 12:36Z) had `roomLastSeq` 21,828 and `outboundFailure`/`outboundProgress` at 21,829 (0 sent chunks, ambiguous, "sendMessage threw: fetch failed"). No retry entry for 21,829; last confirmed retry #21596. Do not replay 21,828.
- This handoff does not clear or replay the latch. t1p: supervisor `--status` → clear ONLY #21829 via guarded batch recovery → start supervisor → deliver 21,829→verified head with per-message readback → stop/rollback on ambiguity/duplicate.
- Live appends continue; before delivery, re-read head and confirm the exact verified head to deliver to (currently 22,303 at last check; may advance).

## 7. t1p checklist

1. Confirm this backup is the one you will use: `backups/20261211T1235Z`; verify manifest SHA `f6313f56…`, SHA256SUMS match, backup DB head 22,301 / records 22,261, mirror SHA `a7c45518…d3`. If live has appended, that is expected; the backup is point-in-time.
2. `gateway-supervisor.mjs --status` (do not invoke gateway `--status`/`--help` directly). Confirm no gateway/supervisor process remains.
3. Verify ledger epoch/anchor/source read-only; do not write the ledger for gateway recovery.
4. Clear ONLY the #21829 latch via the guarded procedure; leave 21,828 and the default one-shot 19,635/140 held untouched.
5. Start supervisor; verify Preflight/lock/HEALTHY, cursor/head/gap, #21829 state, safety hold.
6. Deliver eligible backlog from 21,829 to the verified head with per-message readback; guard duplicates; stop/rollback on any ambiguity, duplicate, loss, or new failure.
7. Report exact commands/outputs, the new pre-restore backup (if any), rollback, and residual risks.

## 8. Residual discrepancies / notes

- Live/backup lag (2 records) is expected: backup is point-in-time 12:36:22Z, live appended through 22,303 by ~18:20Z.
- The manifest's self-hash is not embedded (a manifest cannot contain its own final SHA without circularity); `manifestSha256OfThisFile` is marked as recorded-in-evidence-only. Use the manifest SHA printed here for verification.
- The empty `20261211T123200Z-t1r` void is not present on disk (t1p confirms tooling error); this backup is the only fresh pre-recovery backup.
- `locks/room-authority.json` still maintenance:false generation 6 and guard stale expected head — PM/governance action needed if guard-based verification is required; not a ledger defect.
- Historical preservation confirmed: seq 8,304 unchanged at ord 8,490 / line 8,501; missing 9,511–9,743 remains a declared discontinuity; import duplicates 1,404–1,413 untouched. No historical rewrite.

## 9. Status

Backup prepared and manifest-verified (11/11, SHA256SUMS matches). Point-in-time vs live head documented: backup 22,301 / live 22,303 at last read — backup is one-to-two records behind by design. No ledger writes, no latch changes, no process actions. t1p ready to execute steps 2–6 after this report.
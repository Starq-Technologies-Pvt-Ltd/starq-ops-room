# t1r Handover — ops-ledger / backup & metadata

Date: 2026-12-11 (MVT, UTC+05:00)
Seat: Ops Room Ledger / Recovery Engineer (ops-ledger, t1r)
Direction: PM t18 stand-down / Mustarq directive. No new backups created. Session to exit gracefully.
Scope ownership: ledger/backup/metadata. t1p owns #21829 latch and gateway; t1q owns dispatcher live rollout; t1t is independent QA.
Boundaries: no ledger writes, no latch clear/replay, no process actions, no dispatcher writes. SQLite authoritative; room.jsonl derived. Historical seq 8,304 preserved; discontinuity 9,511–9,743 and import duplicates 1,404–1,413 untouched. No secrets in this file.

## 1. Status

- COMPLETED: C3 fresh pre-restart backup `20261211T141621Z` (VACUUM INTO + room.jsonl copy + state snapshot), manifest/SHA256SUMS verified.
- COMPLETED (earlier): baseline `20261211T1235Z`.
- PENDING: none.
- BLOCKERS: none.
- No new backups after the stand-down; no restores; no latch or gateway changes.

## 2. Backup 1 — baseline `20261211T1235Z`

- Path: `D:/StarqTech/agent-comms/backups/20261211T1235Z`
- Created: 2026-12-11T12:36:22.525Z (UTC) — VACUUM INTO + mirror copy + state/log/lock/epoch copies.
- Contents: 11 files, 210,455,882 B; no sidecars; single consistent DB file.
- Manifest SHA-256: `f6313f56352e69fc8bab4179524a08dd36f1f35ce72ffa6622f80e3d74346304`
- SHA256SUMS SHA-256: `18ec6692936a7cf4e4f91e12a59460a22f0342eeca4051d426ae89bd420d05ad` (11 entries, matches manifest)
- Evidence sidecar: `backup-evidence.json` SHA-256 `470fe81e1c498c8968dc75ea503798cff075d133194c79cb0581872fbbb612e3`
- Backup DB: 144,359,424 B, SHA `7754283e9285d98fcfea6a75aaa54f01b9174b70aa15284adbea1797695b05be`, fingerprint `6e5a6ae9ea8dae17ef0a69d2f346c27835dc675ccf5aa210acfa7aa84e3819ab`, 22,273 lines / 22,261 records (21,042 import / 1,219 live), head seq 22,301 (12:18:41.091Z) hash `c2b40a21…`, integrity ok, FK 0.
- Backup mirror: 56,957,382 B, SHA `a7c455180f16d0da13bab85ab421e54b1c2e8b69756c912a2c32a9c7bfd06fd3`, head 22,301 (DB/mirror delta 0).
- Point-in-time vs live (as of handover): backup 22,301 / 22,261; live has continued to append after backups — live was 22,305 / 22,265 at last read and 22,317 / 22,277 at stand-down. Backup remains behind by design; re-verify live head before any restore.
- Manifest self-check: all 11 entries match backup bytes + SHA-256; fileCount/totalBytes consistent. Manifest self-hash is not embedded (circularity); use the manifest SHA above for verification.
- Note: live appends continuously; re-verify live head before any restore.

## 3. Backup 2 — C3 fresh pre-restart `20261211T141621Z`

- Path: `D:/StarqTech/agent-comms/backups/20261211T141621Z`
- Created: 2026-12-11T14:16:21Z (UTC) — room.db VACUUM INTO + room.jsonl copy + state snapshot.
- Contents: 11 files, 210,569,688 B; no sidecars.
- Manifest SHA-256: `a1ef467f37515c9ef135c1a89bb5c877e2716c8e0c3ba2b27bc6cc9301be6724`
- SHA256SUMS SHA-256: `8d307b298a2a59272632aed221eba2c20f5875f2ac7684c4e405a41ff57624e4` (11 entries, matches manifest)
- Backup DB: 144,408,576 B, SHA `f1b2d59e5c38f640e45dc8c679914306acad9b64cf79c2e73676412e8ae1a898`, fingerprint `140dded56ab843c9a3ccbe3d4014abba0245bf3541fc43a564c1907eff05eaa3`, 22,276 lines / 22,264 records (21,042 import / 1,222 live), head seq 22,304 (14:10:50.106Z) hash `41567acd1587b2cbc23aa482d44483376c93ba160b6d82ed3adbd6fad3c908db`, integrity ok, FK 0.
- Backup mirror: 56,968,872 B, SHA `a6fdda81280348976b9602b09b546124e014309a38891acceee8aefbb956418b`, head 22,304 (DB/mirror delta 0 at creation).
- Point-in-time vs live: backup 22,304 / 22,264; live was 22,305 / 22,265 at backup verification and 22,317 / 22,277 at stand-down. Backup is 13 records / 13 lines behind by design — not current, not corruption.
- Dispatcher state captured in this backup: keeper `state/room-dispatch-codex-live/room-dispatch.json` lastSeq 20,251 / delivered 13 / pending 0 / held 6 (20,218, 20,219, 20,220, 20,223, 20,243, 20,249); default `state/room-dispatch.json` lastSeq 19,635 / delivered 445 / pending 1 / held 588. Gateway state/log/lock, `protocol/v1/ledger-epoch.json`, and `locks/room-authority.json` copied and verified.
- Manifest self-check: 11/11 entries match backup bytes + SHA-256; SHA256SUMS matches manifest; fileCount/totalBytes 11 / 210,569,688 consistent.

## 4. Pending

- None. No backup was requested or created after the stand-down; no restore or latch action taken.

## 5. Blockers

- None. Guard remains fail-closed (`locks/room-authority.json` maintenance:false, generation 6) with hardcoded expected head 21,539 vs live ~22,305 — a governance/tooling gap, not ledger corruption. `ledger-epoch` verifier is the valid current health check (current epoch intact, 0 failures).
- Live appends continued during backup work (22,304 → 22,305); expected.

## 6. Evidence locations

- `D:/StarqTech/agent-comms/backups/20261211T1235Z/{manifest.json,SHA256SUMS,backup-evidence.json,room.db,room.jsonl}`
- `D:/StarqTech/agent-comms/backups/20261211T141621Z/{manifest.json,SHA256SUMS,backup-evidence.json,room.db,room.jsonl}`
- `D:/StarqTech/starq-ops-room/ops-room/t1p-prerecovery-handoff-20261211.md` (t1r → t1p handoff for 1235Z)
- `D:/StarqTech/starq-ops-room/ops-room/ledger-recovery-audit-20261211.md` (audit/backup plan)
- Scratch tooling: `D:/AgentRuntimes/Hermes/profiles/vision/cache/scratch/make-prerecovery-backup.mjs`, `counts-20261211T141621Z.mjs`, `fingerprint-ledger-20261211.mjs`, `verify-backup-manifest-20261211.mjs`
- Verification method: read-only `node:sqlite` `mode=ro` opens, logical fingerprint (schema + ordered rows + line stream), line-stream SHA vs mirror SHA, integrity_check/foreign_key_check, epoch verifier on backup mirror/file, manifest SHA/SHA256SUMS cross-check.

## 7. Rollback path

- Preferred restore target (C3): `backups/20261211T141621Z/room.db` + `room.jsonl` (22,304 / 22,264), used to roll back to the pre-dispatch-live point.
- Earlier baseline: `backups/20261211T1235Z` (22,301 / 22,261).
- Preconditions: PM approval; NEW pre-restore backup of current live taken immediately before restore; single writer / dispatcher (and gateway where applicable) stopped; never overwrite a verified backup; never restore gateway state/log/lock as a fix without re-latching and checking held items.
- Restore procedure: stop writers → new backup → replace `sqlite/room.db` and mirror with verified backup → verify integrity ok, FK 0, fingerprint (140dded5… for C3 / 6e5a6ae9… for 1235Z), lines/records, head seq/hash, mirror byte-equality, epoch verifier 0 failures → re-check dispatcher checkpoints/held and gate latch untouched.
- Rollback of the rollback: restore the new pre-restore backup; keep both for audit.
- Prohibitions: no ledger repair/replay; no #21829 clear/replay from t1r; no historical rewrite/rehash; no deleting stale locks unless PID dead and replacement controlled.

## 8. Handoff notes for remaining seats

- t1p: owns #21829 latch; fresh pre-restart backup available at 141621Z (and 1235Z); do not clear/replay from t1r.
- t1q: dispatcher live `--execute` rollback baseline = 141621Z; dispatcher state captured (keeper 20,251/13/6; default 19,635/445/1/588). Restore only with approval and new pre-restore backup.
- t1t: independent QA; verify counts/head/mirror/manifest SHA before executing any change.
- Live head at stand-down: 22,317 / 22,277 records (live was 22,305 / 22,265 at 14:21Z); backups are point-in-time behind by design. Any later append shifts the baseline further.
# Ops Room Recovery — Final Acceptance Checklist

Date: 2026-12-11
Project: Ops Room Recovery and Modernization
Status: IN PROGRESS — no live recovery, ledger write, or production deployment yet.

## 1. #21829 / Telegram
- [ ] Founder-side evidence: last visible Room message #21828; screenshot supplied. Text confirmation primary; image/OCR verification attempted if possible.
- [ ] Technical evidence: gateway cursor 21828; head 22301 at backup; #21829 chunkCount 1/sentChunks 0/fetch failed; no retry for 21829; no Telegram message ID.
- [ ] Fresh pre-recovery backup verified: `backups/20261211T1235Z` (22,261 records, head 22301, DB/mirror delta 0 at 12:36Z); manifest self-check pending.
- [ ] Controlled disposition: clear ONLY #21829 latch via guarded procedure; do not replay 21828; start supervisor; deliver eligible 21829→head with per-message delivery/readback.
- [ ] No duplicate/loss; no unlogged writes; historical 8304/9511–9743 preserved.
- [ ] Gateway/supervisor process and health verified; rollback path documented and ready.
- [ ] Inbound/outbound Telegram/Relay health restored; end-to-end test.

## 2. Dispatcher
- [ ] Modernized dispatcher implemented in isolated worktree/branch; current hc 0.1.23 compatibility/shim; cross-machine communication.
- [ ] Keeper/default checkpoints and held messages reconciled per rules; default 19635/140 NOT replayed; held/ambiguous preserved.
- [ ] Dry-run/tests; live rollout/rollback plan; PM/QA approval before live changes.
- [ ] Keeper/watchdogs/scheduled services restored after verified readiness; supervision state verified.
- [ ] Dispatcher report and independent QA evidence.

## 3. Ledger/backup/guard
- [ ] Backup manifest corrected (source paths, UTC Z, WAL/SHM, file hashes/counts); 1235Z manifest self-check.
- [ ] Ledger/mirror synchronization, guard state, rollback path; guard stale expected head is fail-closed, not corruption.
- [ ] No ledger writes/repairs; historical failure 8304 preserved; no destructive/unlogged writes.
- [ ] Backup metadata defects corrected in the manifest/evidence; one authoritative backup.

## 4. Repository/documentation
- [ ] Repo/docs reconciled; status/defects updated; dirty worktree/START.md/untracked/DRIFT_INVENTORY/a64223c addressed appropriately.
- [ ] Commit/push/merge as authorized; QA review; no production deploy; history preserved.
- [ ] Final project record and handoff.

## 5. PM/QA identity
- [ ] `pm-ops` / `qa-ops` registered; PM lease live; QA lease claimed by t1t.
- [ ] No PM/QA use of `vision` or `mustarq`; PD/vision and Founder/mustarq untouched.
- [ ] Profile-sharing note; dedicated PM/QA seats if required.

## 6. Independent QA
- [ ] QA uses `qa-ops` / `qa-ops-t1t-20261211`; no build/modify/replay/commit/push/merge/deploy.
- [ ] Evidence matrix: #21829/gateway/dispatcher/ledger/backup/repo/supervision/e2e; PASS/FAIL with exact outputs.
- [ ] No self-close; final acceptance Founder-only.

## 7. Founder acceptance
- [ ] PM consolidates findings; presents completed system; Founder-only acceptance.
- [ ] Residual blockers/decisions/escalations listed explicitly.
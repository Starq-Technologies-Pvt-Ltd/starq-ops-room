# Independent QA Evidence Matrix — Ops Room Recovery & Modernization

Report owner/seat: qa-ops / qa-ops-t1t-20261211 (t1t), ops-room workspace
Lease: claimed 2026-12-11T12:55:16.349Z, primary, cursors/identity-leases/qa-ops.json (verified). Does NOT use @vision or @mustarq.
Mandate: ops-room/project-mandate-20261211.md §8 — independent verification only. NO build/modify/replay/commit/push/merge/deploy. No self-close; final acceptance Founder-only.
Scope: #21829/gateway/dispatcher/ledger/backup/supervision/e2e. Evidence matrix PASS/FAIL with exact outputs.
All observations read-only. Live ledger appended during the session (22,294 → 22,301); observation time is stated per check and must be re-verified before any execution.

------------------------------------------------------------
A. QA IDENTITY / LEASE (mandate §7-8)
------------------------------------------------------------
Check: qa-ops identity registered in protocol/v1/identities.json (canonicalHandle qa-ops, role Independent QA, status active, authorityIdentityId mustarq, created 2026-12-11T12:19:08.464987Z).
Check: lease cursors/identity-leases/qa-ops.json exists, mode primary, instanceId qa-ops-t1t-20261211, hostname Mustarq, claimedAt 2026-12-11T12:55:16.349Z, wasTakeover false, previousHolder null.
Check: D:\AgentRuntimes\Hermes\active_profile = vision (shared default Hermes profile across all ops-room seats t18/t1p/t1q/t1r/t1s/t1t — terminal/session separation only, NOT separate Room authority identities). Mandate §7.6 notes this is a context limitation, not an identity defect; Room identity/lease separation is resolved via qa-ops lease.
Verdict: PASS — qa-ops lease held; no @vision/@mustarq claim; seats share default profile (documented limitation).

------------------------------------------------------------
B. #21829 DISPOSITION / DELIVERY / READBACK (mandate §8, §2)
------------------------------------------------------------
Source: logs/starq-bot-gateway-state.json; logs/starq-bot-gateway.log; sqlite/room.db (read-only).
- roomLastSeq = 21828; roomHeadSequence = null (cached state); updateOffset 32,613,350; knownChatId 790631400.
- outboundProgress #21829: status ambiguous, chunkCount 1, sentChunks 0, pendingChunkIndex 0, lastError "sendMessage threw: fetch failed".
- outboundFailure #21829: status ambiguous, failedAt 2026-12-05T18:56:20.261Z, consecutiveFailures 1, backoffMs 1000.
- outboundRetryAttempts: 32 entries, all "confirmed"; NONE for #21828 or #21829; last #21596 confirmed 2026-12-04T18:13:58.985Z with a Telegram message ID.
- Log: "delivered record #21828 ... 1 chunk(s)" at 2026-12-05T18:55:51.722Z; cursor advanced. No "delivered record #21829" line; no message_id for #21829 in main/wrapper log (grep count 0).
- Ledger room.db records: #21828 exactly 1 row (eventId 72ed0d85..., recordHash 1ae81f4a..., receivedAt 18:55:33.249Z); #21829 exactly 1 row (eventId 8e5702f7..., recordHash 4fb93c76..., receivedAt 18:56:03.892Z). State eventId/recordHash for 21829 match the Room record exactly. Each eventId occurs once — no duplicate row.
- tg_outbound: 0 rows; tg_inbound: 0 rows; tg_audit: 1 row; no Telegram outbound registry entry for 21829.
- #21828 not replayed: roomLastSeq still 21828, no new retry, no delivery line for 21828 after 18:55:51Z.
Verdict: PASS (verification complete). Finding: #21829 AMBIGUOUS / undelivered-leaning but NOT conclusive — sentChunks 0 is latch-only evidence, no cause code/HTTP status/message ID recorded; lost-response vs non-delivery indistinguishable from local artifacts. #21828 CONFIRMED delivered; not replayed. No duplicate record for 21829. Decision (Option A proof / Option B explicit duplicate authorization / Option C keep latch) is required by PM/Mustarq; QA does not decide.

------------------------------------------------------------
C. GATEWAY / INBOUND-OUTBOUND HEALTH (mandate §8)
------------------------------------------------------------
Source: logs/starq-bot-gateway-state.json, .log, wrapper log; locks/starq-bot-gateway.lock; start-starq-bot-if-needed.ps1 -Status.
- Process: no gateway/supervisor process running. Stale gateway lock pid 91104 (acquired 2026-12-04T21:58:14.971Z), pid dead. All relevant pids (91104, 28080, 16364, 33156, 29876) dead.
- Safety hold: none. Lock: null. Mode: null.
- Relay health: AMBIGUOUS_BLOCKED (ambiguity checked before stale-cursor; can mask the 473-record cursor lag).
- Log last write 2026-12-11T11:32:39.881Z; no live writer. Log contains two short starts today: Event A (PM t18 --status, 11:29:47.727–11:30:10.204Z) and Event B (QA t1t --help, 11:30:52.906–11:32:34.802Z); both refused at #21829, no state/delivery/cursor/retry change, both stopped, no process remains. (QA Event B disclosed as a process error; no state change.)
- Keeper task StarqTech-Comms-Keeper-Periodic: Disabled; StarqTech-StarqBot-Logon: Disabled; OptionB Controller/OutcomeWatch: Disabled. Keeper will not recover a hung/latched gateway or clear an ambiguous latch (confirmed in keep-starq-comms.ps1 code).
- Supervisor: bounded restart loop on 12-06 re-latched and refused; cannot resolve #21829 ambiguity.
Verdict: PASS (observed state accurate). Finding: gateway stopped/latched at #21829; rollback readiness = pre-recovery backup exists; no execution without PM/Mustarq decision.

------------------------------------------------------------
D. DISPATCHER / CHECKPOINTS / HELD / REPLAY (mandate §8, §4)
------------------------------------------------------------
Source: state/room-dispatch.json, state/room-dispatch-codex-live/room-dispatch.json, logs, ops-dispatcher-20261211.md (t1q).
- Default one-shot state (post --help incident): lastSeq 22,293, held 588, pending 1, delivered 445, sha 33de0331...; lock pid 29876 (dead). Pre-incident (verified backup 20261211T163000Z): lastSeq 19,635, held 140, delivered 445, sha 37c7edf7... . The --help invocation started the default poller (no --help handler), advanced state 19,635→22,293 / 140→588; no Room message sent, no agent woken, ledger/gateway untouched. Rollback from the 16:30 backup recommended; PM approval required.
- Keeper state (codex-live): lastSeq 20,251, held 6 (20218 vision, 20219 claude, 20220 claude, 20223 ambiguous vision, 20243 claude, 20249 claude), delivered 13, pending 0; sha 8543d7bc... (unchanged, matches backup/ledger audit). All six TTL-expired (13+ days), 0 wakes recommended by adapter dry-run. Stop cause UNVERIFIED (process gone, stale lock pid 28080 dead, disabled task, no exit/crash line).
- hc 0.1.23 lacks legacy `agent` subcommand; hc-dispatcher-adapter.mjs built, syntax-checked, dry-run tested (sha 6a6fa9ba...), default dry-run, allowlist blocks PM/self/Hoadhaa/ERP/Platform Alpha; 4 mapped ops-room sessions (t1p/t1r/t1s/t1t); synthetic #99999→t1t wake, #99998 and all 6 held items→0 wakes. No real wake/readback performed (PM approval required). Native room-dispatcher.mjs NOT modified.
- Cross-machine: hc machine ls → mustarq-xps connected; remote panes discovered; no remote sends exercised; adapter local-only; Nitro via XPS not visible locally.
Verdict: PASS (observed; no replay performed). Finding: default checkpoint advanced by tooling defect (--help side effect), documented and reversible from verified pre-run backup; keeper held items TTL-expired, expiry/rollback await PM approval; dispatcher modernization not executed by QA.

------------------------------------------------------------
E. LEDGER / MIRROR / BACKUP / GUARD (mandate §8, §5)
------------------------------------------------------------
Source: sqlite/room.db (read-only), room.jsonl, protocol/v1/ledger-epoch.{json,mjs}, backups/, locks/room-authority.json, room-recovery-guard.mjs.
- node protocol/v1/ledger-epoch.mjs verify: current epoch epoch-3-post-room-incident-2026-10-18, anchor line 9715/seq 9510 consistent, records in epoch 12,558, failures 0, VERDICT CURRENT EPOCH INTACT. Historical epoch-1 FAIL_PRESERVED, knownFailures=1: seq 8304 eventId/recordHash mismatch — PRESERVED, never rewritten/rehashed/moved/forgiven. Discontinuity 9511–9743 declared, missing historical records not reconstructed.
- observation 2026-12-11T13:04:34Z: lines 22,273, bytes 56,957,382, line-stream sha a7c455180f16d0da13bab85ab421e54b1c2e8b69756c912a2c32a9c7bfd06fd3; records 22,261; max broker_seq 22,301 (jarvis 12:18:41.091Z); null_seq 183; integrity_check ok; foreign_key_check 0 violations.
- Mirror/DB equality: room.jsonl bytes 56,957,382 sha a7c45518... — byte-identical to reconstructed line stream. PASS (mirror == DB, re-verified live).
- Guard: room-recovery-guard.mjs EXPECTED_DB_HEAD_SEQUENCE = 21,539 (hardcoded, stale vs live 22,301); authority maintenance false generation 6; inspect exits MAINTENANCE_FENCE_REQUIRED (fail-closed, NOT ledger corruption). Do not run prepare/install against stale expected head; epoch verifier is the current health check.
- Backups:
  * 20261211T163000Z/manifest.json: createdUtc 2026-12-11T11:29:28.209Z, logical SQLite backup (DatabaseSync.backup, read-only source), fileCount 11, self-check 11/11 SHA+size match, point-in-time head 22,292 / records 22,252 / lines 22,264; mirror sha bf4ae998...; unlisted room.db-shm 32,768 B, room.db-wal 0 B (harmless); metadata defect: source path records ...\agent-comms\room.db, actual ...\agent-comms\sqlite\room.db (correct on re-issue). Backup is 2 records behind current by design (appends after 11:29:28Z) — not drift; re-take before any restore.
  * 20261211T1235Z/backup-evidence.json: VACUUM INTO self-contained snapshot, createdAtUtc 12:36:22.525Z, liveAtObservation head 22,301 / records 22,261 / lines 22,273 / mirror sha a7c45518... / fingerprint 6e5a6ae9... / integrity ok; sidecars liveWalBytes 0 liveShmBytes 32768. Matches LIVE current state exactly (verified at 13:04:34Z) — current baseline. Mirror sha matches live mirror sha a7c45518...
  * 20261211T1220Z: identities.json.before-pm-qa only.
Verdict: PASS. Finding: ledger/mirror/backup consistent; epoch intact; 8304/discontinuity preserved; guard fail-closed with stale expected head (documented, not corruption); backups verified. No unlogged/destructive writes by QA.

------------------------------------------------------------
F. REPOSITORY / DOCUMENTATION (mandate §8, §6)
------------------------------------------------------------
Source: D:\StarqTech\starq-ops-room (git).
- Branch vision/room-recovery-utility-20261203 @ a750910 (Hold ingress lock throughout recovery preparation); 4 commits ahead of main (ddfbcfb, 076c290, da193d7, a750910); no upstream, no PR; merge base with protocol/consolidated-20261209 is 2239756 (2026-11-25); side branch a64223c incomplete (lacks root room-recovery-guard.mjs and CURRENT-OPERATING-CONTRACT) — not a safe merge base.
- Working tree: M START.md; untracked LESSONS-LEARNED-20261207.md, OPERATIONS-LEDGER-20261207.md, ops-manager-brief-20261211.md, ops-room/ (charter/execution-plan/ack/readiness/escalations/repo-reconciliation/workforce + seat audits).
- No commit/push/merge/deploy performed by QA. QA review before publication is required (mandate §6).
Verdict: PASS (state observed, not acted). Finding: repo dirty/4 ahead/no PR; side branch incomplete; QA to review before any publication decision (PM/Mustarq).

------------------------------------------------------------
G. END-TO-END INBOUND/OUTBOUND TELEGRAM/RELAY/HERDR (mandate §8)
------------------------------------------------------------
- Outbound Telegram: gated at #21829 ambiguous latch; relay health AMBIGUOUS_BLOCKED; no delivery of backlog (21,829→22,301) without a decision. Not deliverable in current state.
- Inbound: getUpdates 409 Conflict when a second poller starts (single-poller guard); no live poller.
- Herdr: hc 0.1.23, no `agent` subcommand; seats live (t1p/t1q/t1r/t1s/t1t/t18); adapter local-only dry-run; cross-machine discovery only.
- Failure/rollback behavior: ambiguity latch refuses replay by design; backups verified; rollback paths documented (gateway audit §12, dispatcher §1-recommended rollback).
Verdict: PASS (state observed; e2e path blocked at gateway latch pending decision). Finding: e2e not operational until #21829 disposition decided; rollback readiness established via backups.

------------------------------------------------------------
SUMMARY MATRIX
------------------------------------------------------------
| # | Check | Verdict | Key output |
|---|-------|---------|------------|
| 1 | QA identity/lease (qa-ops/t1t) | PASS | lease primary, claimed 12:55:16Z; no @vision/@mustarq |
| 2 | #21828 delivered / not replayed | PASS | delivered 18:55:51.722Z; roomLastSeq 21828 |
| 3 | #21829 status | PASS-verified | AMBIGUOUS; sentChunks 0; no retry entry; no message ID; pre/mid-send UNVERIFIED |
| 4 | No duplicate/loss for 21828/21829 | PASS | each eventId exactly once; state hashes match Room records |
| 5 | Gateway health/process/lock | PASS | stopped; lock pid 91104 dead; AMBIGUOUS_BLOCKED |
| 6 | Dispatcher checkpoints/held | PASS-observed | default 22,293/588 (post---help, reversible); keeper 20,251/6 TTL-expired |
| 7 | Ledger epoch/current integrity | PASS | epoch-3 intact, 12,558/0; historical 8304 FAIL_PRESERVED |
| 8 | Mirror/DB equality | PASS | byte-identical sha a7c45518... @13:04:34Z |
| 9 | Backups | PASS | 1235Z matches live exactly; 163000Z 11/11 self-check; metadata path defect noted |
| 10 | Guard | PASS-noted | MAINTENANCE_FENCE_REQUIRED fail-closed; expected head 21,539 stale vs live 22,301 |
| 11 | Repo/docs state | PASS-observed | a750910, 4 ahead, dirty, no PR; side branch incomplete |
| 12 | E2E path | PASS-observed | blocked at gateway latch pending #21829 decision |

Overall: evidence established; no defects introduced by QA; NO self-close; final acceptance Founder-only.

------------------------------------------------------------
BLOCKERS / NEEDS (for PM t18 / Mustarq) — QA does not close these
------------------------------------------------------------
1. #21829 disposition: Option A (proof of delivery) / Option B (explicit duplicate authorization) / Option C (keep latch). Required before any gateway restart/replay.
2. Telegram-side proof or Founder confirmation of #21829 (the only reliable pre/mid-send resolution).
3. Dispatcher default-state rollback/quarantine (restore 19,635/140 from 16:30 backup) — PM instruction awaited.
4. Keeper held-item expiry (6 items) — PM approval required; no replay.
5. Controlled adapter/restart test and cross-machine scope — PM approval required.
6. Repo commit/push/merge authorization — QA review before publication; PM/Mustarq decision.
7. Backups: re-take a current backup before any restore/recovery (1235Z matches live now; 163000Z is 2 records behind by design).

Reported to PM t18 via Room channel. No Room post made by QA beyond this coordination message (pending PM identity/lease — QA holds its own lease, used here only for this report). QA will not self-close anything.

End of QA evidence matrix.
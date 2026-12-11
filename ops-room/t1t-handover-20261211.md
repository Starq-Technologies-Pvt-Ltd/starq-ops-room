# QA Handover — ops-qa (qa-ops / qa-ops-t1t-20261211)

Date: 2026-12-11 (MVT, UTC+05:00)
QA seat: t1t (ops-room workspace)
QA identity/lease: qa-ops — ACTIVE, primary, lease file `D:\StarqTech\agent-comms\cursors\identity-leases\qa-ops.json`, claimed 2026-12-11T12:55:16.349Z, instanceId qa-ops-t1t-20261211, hostname Mustarq. Does NOT alias @vision or @mustarq.
Status: STAND-DOWN per PM t18 / Mustarq directive. Session exiting gracefully. No force-kill.
Role: independent verification only. NO build/modify/replay/commit/push/merge/deploy performed by QA in this session. No self-close — final acceptance Founder-only.

------------------------------------------------------------
COMPLETED QA REPORTS
------------------------------------------------------------
1. QA Evidence Matrix — `D:\StarqTech\starq-ops-room\ops-room\qa-evidence-matrix-20261211.md`
   Verdict: all PASS = verified state. Evidence matrix PASS/FAIL with exact outputs across:
   - QA identity/lease: PASS
   - #21828 delivered / not replayed: PASS
   - #21829 AMBIGUOUS (pre/mid-send UNVERIFIED): PASS-verified; sentChunks 0, no retry entry for 21829, no message ID; each eventId exactly once; state hashes match Room records
   - No duplicate/loss for 21828/21829: PASS
   - Gateway health/process/lock: PASS — stopped, AMBIGUOUS_BLOCKED, lock pid 91104 dead
   - Dispatcher checkpoints/held: PASS-observed (default 22293/588 post-incident; keeper 20251/6 TTL-expired)
   - Ledger epoch/current integrity: PASS — epoch-3 intact (12,558/0), historical 8304 FAIL_PRESERVED, discontinuity preserved
   - Mirror/DB equality: PASS — byte-identical sha a7c45518... @13:04:34Z
   - Backups: PASS — 20261211T1235Z matches live exactly (VACUUM INTO, integrity ok); 20261211T163000Z 11/11 self-check (2 behind by design); manifest path-defect noted; 20261211T1220Z identities-only
   - Guard: PASS-noted — MAINTENANCE_FENCE_REQUIRED fail-closed, expected head 21,539 stale vs live 22,301
   - Repo/docs state: PASS-observed — a750910, 4 ahead, dirty, no PR; side branch incomplete
   - E2E path: PASS-observed — blocked at gateway latch pending #21829 decision
   Blocker: #21829 disposition required (Option A proof / Option B explicit duplicate authorization / Option C keep latch).

2. Dispatcher HC Adapter Review — `D:\StarqTech\starq-ops-room\ops-room\qa-dispatcher-adapter-review-20261211.md`
   Verdict: PASS (CONDITIONAL). Adapter design/safety verified; syntax OK; 16/16 tests pass; dry-run verified; stop cause confirmed (`spawnSync herdr ENOENT`); pm-ops lease active (claimed 14:06:50Z). NOT cleared for live `--execute` until C2-C8 confirmed.

3. C2/C3 Condition Confirmation — `D:\StarqTech\starq-ops-room\ops-room\qa-condition-confirmation-c2c8-20261211.md`
   C2 canonical checkpoint: NOT MET (undetermined at stand-down).
   C3 fresh pre-restart backup: NOT MET (backup 20261211T141621Z delivered per PM directive — QA to verify; see Pending below).
   C1/C4/C6/C7/C8: Met.
   C5: Pending approval.

------------------------------------------------------------
PENDING (NOT COMPLETED BY QA)
------------------------------------------------------------
1. C2/C3 re-confirmation: PM decision required declaring canonical checkpoint = keeper 20251/6 (NOT default 19635/140 replay, NOT default 22293/588 blind advance). Backup `backups/20261211T141621Z` delivered by t1r — QA must verify fingerprint/head/counts/mirror equality vs live before declaring C3 met.
2. C5 approval: PM approval for expire+archive of 6 held items (20218, 20219, 20220, 20223, 20243, 20249) to `state/held-expired-20261211.jsonl`, preserving room.jsonl, no replay, default 19635/140 untouched.
3. Once C2/C3/C5 evidenced: QA re-confirms all conditions C1–C8 met, then clears t1q for live `--execute`.
4. Final acceptance: Founder-only — QA never self-closes anything.

------------------------------------------------------------
BLOCKERS
------------------------------------------------------------
None currently outstanding that QA can resolve. Live `--execute` and dispatcher state change are BLOCKED BY DESIGN pending QA re-confirmation of C2/C3/C5 (as instructed). QA will not unblock itself.

------------------------------------------------------------
QA CONDITIONS C1–C8 (SUMMARY)
------------------------------------------------------------
- C1 PM authorization for restart + `--execute`: Met (conditional).
- C2 Canonical checkpoint determined (19635/20251/22293): NOT MET at stand-down.
- C3 Fresh pre-restart backup + rollback plan: NOT MET at stand-down (backup delivered, QA verification pending).
- C4 Stale locks cleared only after PID-dead confirmation: Met (28080/29876/16364/91104 dead; no dispatcher process).
- C5 Six held-items disposition (expire+archive vs replay): Pending approval.
- C6 Single controlled instance + monitor: Met in plan.
- C7 pm-ops lease active: Met.
- C8 No Hoadhaa/StarqERP/Platform Alpha contact: Met in plan.

------------------------------------------------------------
IDENTITIES / LEASES
------------------------------------------------------------
- qa-ops (this seat): ACTIVE, primary, claimed 12:55:16.349Z. Handover recipient: next QA seat or PM t18.
- pm-ops: ACTIVE, primary, claimed 14:06:50.404Z (instance pm-ops-t18-20261211).
- All ops-room seats share default Hermes profile `vision` (active_profile = vision); terminal/session separation is context only, NOT separate Room authority identities. Room identity/lease separation resolved via per-handle lease files only.
- No PD/vision or mustarq identity claimed or used by QA.

------------------------------------------------------------
SESSION EXIT
------------------------------------------------------------
Graceful exit. No force-kill. No self-close. Session context preserved in this handover and in the QA report files listed above.
QA work complete for this session. Final acceptance is Founder-only.
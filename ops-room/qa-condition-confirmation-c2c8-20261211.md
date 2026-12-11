# QA Condition Confirmation — C2-C8 (t1q Dispatcher Restoration Plan)

QA seat: qa-ops / qa-ops-t1t-20261211 (lease held, claimed 12:55:16Z)
Plan under review: ops-room/dispatcher-restoration-plan-20261211.md (ops-dispatcher, t1q)
Role: independent verification only. NO build/modify/replay/commit/push/merge/deploy by QA. No self-close; final acceptance Founder-only.

------------------------------------------------------------
BOTTOM LINE: NOT ALL CONDITIONS MET
------------------------------------------------------------
Live `--execute` remains BLOCKED. C2 and C3 are NOT met; C5 is proposed and pending this QA+PM approval. C1 granted conditionally by PM t18. C4, C6, C7, C8 met. QA will re-confirm C2/C3 once evidenced.

------------------------------------------------------------
CONDITION-BY-CONDITION STATUS
------------------------------------------------------------

C1 — PM t18 explicit authorization for restart + `--execute` gate.
Status: MET (conditional). PM t18 granted C1 conditional authorization pending C2-C8 confirmation.
Evidence: PM directive in conversation.

C2 — Canonical dispatcher checkpoint determined (19635/140 pre-incident baseline vs 22293/588 current). Do not reconcile/advance without approval.
Status: NOT MET — UNDETERMINED.
Evidence:
- Plan quarantines default state (22293/588/1) as historical and does NOT reconcile; restarts from keeper state (20251/6 held) instead.
- Three candidate checkpoints now exist: 19635 (mandate baseline), 20251 (keeper current), 22293 (default current). The plan does not explicitly declare which is canonical.
- Default state file: lastSeq 22293, held 588, lock pid 29876 (dead). Keeper state file: lastSeq 20251, held 6, lock pid 28080 (dead).
Required before live change: PM/QA explicitly declare the canonical checkpoint (and, if rolling back to 19635/140, restore from verified backup 1235Z/163000Z). No checkpoint advance on dry-run alone.

C3 — Fresh pre-restart backup + rollback plan (mandate §1: before any live change — fresh backup, rollback plan, maintenance fence where required).
Status: NOT MET — fresh pre-restart backup not committed.
Evidence:
- Plan references existing backups: 20261211T1220Z (identities.json.before-pm-qa only — NOT a room.db backup), 20261211T1235Z (room.db+room.jsonl+state+locks+logs; matches live exactly, verified by QA fingerprint), 20261211T163000Z (2 records behind current by design).
- Rollback plan exists (Step 4: stop instance, restore keeper state from 1235Z, restore log, remove stale lock, re-disable tasks).
- Gap: no commitment to take a FRESH backup immediately before the live change, as mandate §1 requires. Existing backups are point-in-time baselines, not a fresh pre-change baseline.
Required before live change: take a fresh timestamped backup of current live state (room.db, room.jsonl, keeper state, locks, logs) immediately pre-restart and verify it.

C4 — Stale locks cleared only after PID-dead confirmation (28080/16364/29876 dead), within controlled single-instance start on keeper state dir.
Status: MET.
Evidence:
- Plan Step 2 removes locks 29876 (default) and 28080 (keeper codex-live).
- QA verified PIDs dead: 91104 (gateway), 28080 (keeper), 16364 (default, superseded by 29876), 29876 (default, post --help incident) — all dead.
- No room-dispatcher/herdr processes active (ps confirmed).
Note: plan references 29876 and 28080 (the two current lock files); 16364 no longer exists as a separate lock file (default lock now holds 29876). Consistent.

C5 — Six held-items disposition decided (expire+archive vs cross-machine route); no clear/modify/replay without approval; default 19635/140 not replayed.
Status: PROPOSED — pending this QA+PM approval.
Evidence:
- Plan Step 1: archive all 6 holds (20218, 20219, 20220, 20223, 20243, 20249) to state/held-expired-20261211.jsonl (seq, eventId, firstHeldAt, waiting, ambiguous, reason), mark expired in keeper state, do NOT delete room.jsonl records, do NOT clear holds without PM+QA approval (this plan is the sign-off request).
- All 6 TTL-expired (~13-14 days), vision/claude unmapped, no live ops-room sessions, adapter dry-run → 0 wakes. QA finds the expire+archive disposition sound and consistent with the mandate.
- Default one-shot 19635/140: NOT replayed, NOT cleared, NOT reconciled (plan Step 2 item 6). Consistent with mandate prohibition.
Not yet executed — awaiting QA sign-off + PM approval.

C6 — Single controlled instance; monitor for agent_not_found/agent_not_ready/SOURCE UNREACHABLE/duplicate wakes.
Status: MET in plan.
Evidence:
- Plan Step 2: single dispatcher instance using keeper state dir; dry-run default; allowlisted wake targets only (ops-gateway t1p, ops-ledger t1r, ops-repo t1s, ops-qa t1t); PM t18 and dispatcher t1q excluded; checkpoint advances only after delivery confirmations.
- Verification gates: hc ls returns 4 ops-room sessions (QA verified: t1p/t1r/t1s/t1t all live), adapter dry-run correct (QA verified 16/16 tests), keeper state loads, lock file created with current PID, no SOURCE UNREACHABLE/WAKE FAILED in first 5 minutes.

C7 — pm-ops lease active; Room posting requires it; pane reporting only until Room post authorized.
Status: MET.
Evidence: cursors/identity-leases/pm-ops.json exists, mode primary, instanceId pm-ops-t18-20261211, claimedAt 2026-12-11T14:06:50.404Z (verified by QA).

C8 — No Hoadhaa (DEADPOOL/JARVIS/AG/CC), StarqERP (PICARD), or Platform Alpha (Codex/Claude t1g/t1h) contact; cross-machine out of allowlist scope; not exercised.
Status: MET in plan.
Evidence: Plan Step 4 explicitly out of scope; adapter allowlist excludes cross-machine terminals; QA confirmed no such contact by any seat in this review.

------------------------------------------------------------
DISCREPANCIES FLAGGED (informational, not blockers beyond C2/C3)
------------------------------------------------------------
- Plan §2 reports default state "lastSeq 22293 | held 588" — matches QA's independent re-check (22293/588/pending 1/lock 29876). Consistent.
- Plan §1 stop cause `spawnSync herdr ENOENT` — matches QA independent re-check of state/room-dispatch.log tail. Consistent.
- Plan references worktree vision/room-dispatcher-hc-20261211 registered but directory not populated (from t1q report B4) — not blocking for adapter restoration.

------------------------------------------------------------
QA DETERMINATION
------------------------------------------------------------
All conditions met? NO.
- Met: C1 (conditional), C4, C6, C7, C8.
- Proposed/pending approval: C5.
- NOT met: C2 (canonical checkpoint undetermined), C3 (fresh pre-restart backup not committed).

Therefore: live `--execute` and any dispatcher state change remain BLOCKED until C2 and C3 are evidenced and C5 is approved.

QA re-confirmation trigger: once PM/QA declare the canonical checkpoint (C2) and a fresh pre-restart backup is taken and verified (C3), QA will re-confirm all conditions and C5 sign-off.

No build/modify/replay/commit/push/merge/deploy by QA. End of condition confirmation.
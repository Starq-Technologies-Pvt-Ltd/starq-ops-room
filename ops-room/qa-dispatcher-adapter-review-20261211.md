# QA Review — Dispatcher HC Adapter Report (t1q)

QA seat: qa-ops / qa-ops-t1t-20261211 (lease held, primary, claimed 12:55:16Z)
Review target: ops-room/dispatcher-hc-adapter-report-20261211.md (ops-dispatcher, t1q)
Adapter: D:\StarqTech\agent-comms\scripts\hc-dispatcher-adapter.mjs
Role: independent verification only. NO build/modify/replay/commit/push/merge/deploy by QA. No self-close; final acceptance Founder-only.

------------------------------------------------------------
VERDICT: PASS (CONDITIONAL)
------------------------------------------------------------
The adapter design, safety properties, and dry-run behavior are verified sound. Tests pass. It is NOT cleared for live `--execute` rollout until every condition C1–C8 below is met. QA does not authorize rollout; PM t18 (+ Mustarq for lease/irreversible items) does.

------------------------------------------------------------
INDEPENDENTLY VERIFIED (QA readback)
------------------------------------------------------------
V1. Stop cause — CONFIRMED. state/room-dispatch.log tail (11:40:11–11:40:29Z): repeated `SOURCE UNREACHABLE host=windows reason=spawnSync herdr ENOENT` / `WAKE FAILED pane=w2:p4 host=windows: spawn herdr ENOENT`. Root cause = legacy herdr (0.9.5) binary absent from PATH. Report §1 accurate.
V2. Adapter source safety — CONFIRMED by reading source:
  - Default dry-run; `--execute` required for any `hc send`. (Note: `--execute` IS a live send — gate matters.)
  - No writes to dispatcher state/checkpoints/locks/Room ledger.
  - Allowlist: ops-gateway, ops-ledger, ops-repo, ops-qa only.
  - PM seat t18 and dispatcher seat t1q never wake targets.
  - Unmapped/legacy handles (vision, claude, codex, antigravity, deadpool, picard) reported and held, never guessed.
V3. Syntax — `node --check scripts/hc-dispatcher-adapter.mjs` → SYNTAX_OK. Report claim verified.
V4. Test suite — 16/16 pass across 3 files (room-dispatcher 3, addressing 7, retention 6), 0 fail. Report claim verified.
V5. Discovery — live hc re-check maps 4 ops-room sessions: ops-gateway→t1p(done), ops-ledger→t1r(done), ops-repo→t1s(idle), ops-qa→t1t(working). t18 PM (where="ops-room / Vision - Ops & Comms") and t1q dispatcher (role ops-dispatcher not allowlisted) correctly skipped. Matches report §2 (statuses are point-in-time; drift only).
V6. Held items — 6 keeper holds (20218, 20219, 20220, 20223, 20243, 20249), all TTL-expired, vision/claude unmapped, adapter dry-run → 0 wakes. Matches report §3.
V7. pm-ops lease — EXISTS, primary, instanceId pm-ops-t18-20261211, claimedAt 2026-12-11T14:06:50.404Z. Report blocker B2 ("PM identity/lease not registered") is STALE/RESOLVED.

------------------------------------------------------------
DISCREPANCIES / STALE CLAIMS IN REPORT (QA flags, not defects)
------------------------------------------------------------
D1 (B2): Report says PM identity/lease not registered. Actually pm-ops.json is active (pm-ops-t18-20261211). Resolved; no longer a blocker.
D2 (§1/B5): Report §1 states default one-shot "lastSeq 19636, checkpoint 19635, 140 held" (pre-incident baseline), but LIVE state/room-dispatch.json is lastSeq 22293 / held 588 / lock pid 29876 (post `--help` poller incident, pid dead). B5 acknowledges the discrepancy. Canonical checkpoint is UNDETERMINED — PM/QA must decide before any restart; do not reconcile/advance without approval.
D3 (B6): `--discover` non-JSON display prints s.handle/s.pane/s.status, but session objects expose role/pane_id/agent_status → shows "undefined -> undefined (unknown)". CONFIRMED cosmetic. Routing core (selectWakeTargets/normalizeSession) uses correct fields. Not blocking; one-line display fix optional.
D4: Report references worktree vision/room-dispatcher-hc-20261211 registered but directory not populated (B4). Not blocking for adapter.

------------------------------------------------------------
CONDITIONS FOR LIVE ROLLOUT (ALL REQUIRED; QA clears none)
------------------------------------------------------------
C1. PM t18 explicit authorization for live dispatcher restart AND `--execute` gate (mandate §8; report B1). No `--execute` without it.
C2. Canonical dispatcher checkpoint determined (19635/140 pre-incident baseline vs 22293/588 current). Do not reconcile or advance checkpoint without approval. If rolling back to 19635/140, restore from verified backup (backups/20261211T1235Z or 20261211T163000Z).
C3. Fresh pre-restart backup + rollback plan (mandate §1: before any live change — fresh backup, rollback plan, maintenance fence where required).
C4. Stale locks cleared ONLY after confirming owning PIDs dead (28080/16364/29876 verified dead), as part of the controlled single-instance start on keeper state dir state/room-dispatch-codex-live/.
C5. Six held-items disposition decided by PM/QA: expire+archive (recommended; archive seq/eventId/firstHeldAt/reason rather than delete) vs. cross-machine routing. Do not clear/modify without approval. Default 19635/140 NOT replayed (mandate prohibition).
C6. Single controlled instance; monitor for agent_not_found, agent_not_ready, SOURCE UNREACHABLE, duplicate wakes.
C7. pm-ops lease active (verified C7 met). Room posting still requires it; pane reporting only until Room post authorized.
C8. No contact with Hoadhaa (DEADPOOL/JARVIS/AG/CC), StarqERP (PICARD), or Platform Alpha (Codex/Claude t1g/t1h). Cross-machine routing out of allowlist scope; not exercised.

------------------------------------------------------------
QA DOES NOT
------------------------------------------------------------
No build/modify/replay/commit/push/merge/deploy. No lock clearing, checkpoint advance, --execute run, dispatcher restart, held-item change, Room post, or cross-machine send by QA. Final acceptance Founder-only.

Reported to PM t18. End of QA review.
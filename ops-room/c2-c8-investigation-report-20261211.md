# C2-C8 Investigation Report — Dispatcher Restoration (Pre-Execute)
**To:** QA t1t (ops-qa), PM t18  
**From:** ops-dispatcher (seat t1q)  
**Date:** 2026-12-11 (MVT, UTC+05:00)  
**Status:** Investigation complete — awaiting QA confirmation of C2-C8 before any live --execute  
**Authorization:** C1 conditional authorization GRANTED (PM t18) — live restart + --execute authorized ONCE C2-C8 met. QA must confirm.

---

## C2 — Canonical Checkpoint Determination (INVESTIGATED, read-only)

**Mandated canonical checkpoint:** lastSeq 19635, held 140, pending 1  
**Source:** `backups/20261211T163000Z/state/room-dispatch.json` (verified — same createdAt 2026-11-07T10:15:04.425Z, delivered 445)

**Current live default state:** lastSeq 22293, held 588, pending 1  
**Source:** `state/room-dispatch.json` + `backups/20261211T1235Z/state/room-dispatch.json` (both identical)

**Discrepancy analysis:**
| Field | Mandated (T163000Z) | Current Live | Delta |
|-------|---------------------|--------------|-------|
| lastSeq | 19635 | 22293 | +2658 |
| delivered | 445 | 445 | 0 (unchanged) |
| held | 140 | 588 | +448 |
| pending | 1 | 1 | 0 (key 19263:w2:p4) |
| createdAt | 2026-11-07T10:15:04.425Z | 2026-11-07T10:15:04.425Z | same |

**Interpretation:** Deliveries unchanged (445 in both), but held jumped 140→588 (448 additional held items) and lastSeq advanced 19635→22293 without new deliveries. The current default state was mutated after the T163000Z backup was taken. The mandated checkpoint 19635/140 is **preserved in backup T163000Z**.

**C2 decision (proposed):** Canonical checkpoint per mandate = 19635/140 (preserved in T163000Z). Current live default 22293/588 is **advanced and NOT per mandate** — quarantined, not replayed, not cleared. The restart will use the **keeper state dir** (`state/room-dispatch-codex-live/`, lastSeq 20251, 6 held), NOT the default state. Default state remains untouched.

**C2 status:** ✓ Investigated — canonical checkpoint identified (19635/140 in T163000Z backup). Do NOT replay 19635/140 without approval.

---

## C3 — Fresh Pre-Restart Backup from t1r (REQUESTED)

**Existing backups available:**
- `backups/20261211T1220Z/` — identities.json.before-pm-qa
- `backups/20261211T1235Z/` — keeper state (current default 22293/588)
- `backups/20261211T163000Z/` — canonical checkpoint (19635/140)

**Action needed:** Request **fresh pre-restart backup** from t1r (ops-ledger) before any live change. This backup should capture `state/`, `locks/`, `logs/`, `room.jsonl`, `room.db` as they exist immediately before restart. I will NOT create this backup myself pending QA confirmation (per "do not execute live until QA confirms").

**C3 status:** ○ Pending — awaiting t1r to provide fresh pre-restart backup.

---

## C4 — Stale Lock / PID Clearance (VERIFIED)

**PID liveness check (all confirmed DEAD):**
- PID 29876 (`state/room-dispatch.lock`) → `ps -p 29876` returns header only, no process
- PID 28080 (`state/room-dispatch-codex-live/room-dispatch.lock`) → dead
- PID 16364 (historical, from log line 1285) → dead

**Lock files (both stale, safe to clear within single keeper instance):**
- `state/room-dispatch.lock` → contains 29876
- `state/room-dispatch-codex-live/room-dispatch.lock` → contains 28080

**C4 decision:** Clear both stale lock files when the single keeper instance starts (PID written to lock at startup). No process will be killed (all already dead).

**C4 status:** ✓ Verified — all PIDs dead, locks stale, safe to clear within instance.

---

## C5 — Six TTL-Expired Held Items Disposition (PROPOSED DECISION)

**All 6 holds TTL-expired (TTL=24h, ages 13.8–14.2 days):**

| Seq | firstHeldAt | Age (days) | waiting | ambiguous | Handle | Live session in ops-room? |
|-----|-------------|------------|---------|-----------|--------|---------------------------|
| 20218 | 2026-11-27T13:47:08Z | 14.18 | vision | [] | vision | No |
| 20219 | 2026-11-27T13:59:03Z | 14.17 | claude | [] | claude | No |
| 20220 | 2026-11-27T14:20:29Z | 14.15 | claude | [] | claude | No |
| 20223 | 2026-11-27T14:46:12Z | 14.13 | [] | vision | vision | Ambiguous (4 candidates) |
| 20243 | 2026-11-27T21:59:07Z | 13.83 | claude | [] | claude | No |
| 20249 | 2026-11-27T22:51:01Z | 13.80 | claude | [] | claude | No |

**Evidence:** Adapter dry-run against keeper state + room.jsonl confirmed all 6: WILL_WAKE=no, unmapped/unreachable. `vision`/`claude` have no live sessions in ops-room seats (all ops-room terminals are Hermes agents t1p/t1r/t1s/t1t). 20223 has ambiguous vision candidates (w2:p8|w3:p3|w4:p2 per keeper log).

**C5 proposed decision:** **Expire + archive** all 6 holds:
- Move from `held` array to expired status in keeper state
- Archive each to `state/held-expired-20261211.jsonl` with fields: seq, eventId, firstHeldAt, waiting, ambiguous, reason (TTL-expired/no-live-session/ambiguous)
- **Do NOT delete** records from `room.jsonl` (preserve history)
- **Do NOT clear/modify/replay** without explicit approval
- 20223 (ambiguous vision) remains held/archived with ambiguous flag — never auto-routed

**C5 status:** ✓ Decision proposed — expire + archive, no clear/modify/replay without approval.

---

## C6 — Single Controlled Instance Start (PENDING QA CONFIRMATION)

**Prerequisites (C2-C5, C8) must be confirmed by QA before execution.**

**Start procedure (not yet executed):**
1. Use keeper state dir: `state/room-dispatch-codex-live/`
2. Backend: hc adapter (default dry-run; `--execute` only on PM approval after QA confirms)
3. Allowlisted wake targets only: ops-gateway(t1p), ops-ledger(t1r), ops-repo(t1s), ops-qa(t1t)
4. PM seat (t18) and dispatcher seat (t1q) excluded from wake targets
5. Write current PID to lock file at startup
6. Checkpoint advances only after delivery confirmations (never on dry-run)
7. Default one-shot 19635/140 NOT replayed; current default 22293/588 NOT touched

**Monitoring (first 15 minutes minimum):**
- `agent_not_found` — target seat not in allowlist or not live
- `agent_not_ready` — seat exists but not accepting messages
- `SOURCE UNREACHABLE` — hc discovery failure
- Duplicate wakes — same seq delivered to multiple seats

**C6 status:** ○ Pending — awaiting QA confirmation of C2-C5, C8, then PM approval for --execute.

---

## C8 — No Cross-Division Contact (CONFIRMED)

**Adapter allowlist excludes ALL cross-machine terminals:**
- `mustarq-xps/t5` (DEADPOOL, Hoadhaa) — EXCLUDED
- `mustarq-xps/t9` (JARVIS, Hoadhaa) — EXCLUDED
- `mustarq-xps/t19` (antigravity, Hoadhaa) — EXCLUDED
- `mustarq-xps/t1b` (codex, Platform Alpha) — EXCLUDED
- `nitro/t19` (AGY) — EXCLUDED

**No contact with:** Hoadhaa (DEADPOOL/JARVIS/AG/CC), StarqERP (PICARD), Platform Alpha (Codex/Claude t1g/t1h).

**C8 status:** ✓ Confirmed — cross-machine capability exists in hc but is out of allowlist scope; no cross-division contact.

---

## C7 — (Not listed in PM authorization; no action required)

---

## QA Confirmation Requested (C2-C8)

QA t1t — please confirm each item:

| Item | Status | QA Confirmation |
|------|--------|-----------------|
| C2 | Canonical checkpoint = 19635/140 (T163000Z backup); current 22293/588 quarantined; no replay without approval | ☐ Confirm ☐ Reject |
| C3 | Fresh pre-restart backup requested from t1r (ops-ledger) | ☐ Confirm ☐ Reject |
| C4 | PIDs 28080/16364/29876 dead; stale locks safe to clear | ☐ Confirm ☐ Reject |
| C5 | Expire + archive 6 TTL-expired holds; no clear/modify/replay without approval | ☐ Confirm ☐ Reject |
| C6 | Single controlled instance on keeper state dir; monitor 15 min | ☐ Confirm ☐ Reject |
| C8 | No cross-division contact; adapter allowlist excludes cross-machine | ☐ Confirm ☐ Reject |

**Execution order:** QA confirms C2-C8 → PM t18 gives final --execute approval → execute Steps C4-C6 → verify readiness → monitor.

**No live --execute until QA confirms all of C2-C8.**

---

## Evidence Files

- `D:\StarqTech\agent-comms\state\room-dispatch.json` — current default (22293/588/1)
- `D:\StarqTech\agent-comms\backups/20261211T163000Z/state/room-dispatch.json` — canonical (19635/140/1)
- `D:\StarqTech\agent-comms\backups/20261211T1235Z/state/room-dispatch.json` — current (22293/588/1)
- `D:\StarqTech\agent-comms\state\room-dispatch-codex-live/room-dispatch.json` — keeper (20251, 6 held)
- `D:\StarqTech\agent-comms\scripts\hc-dispatcher-adapter.mjs` — hc adapter (dry-run verified, 16 tests pass)
- `D:\StarqTech\starq-ops-room\ops-room\dispacher-restoration-plan-20261211.md` — full restoration plan

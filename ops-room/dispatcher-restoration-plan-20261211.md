# Dispatcher Restoration Plan — ops-dispatcher (seat t1q)
**To:** QA (t1t, ops-ledger/ops-qa workspace), PM t18  
**From:** ops-dispatcher (seat t1q)  
**Date:** 2026-12-11 (MVT, UTC+05:00)  
**Status:** Proposed for QA sign-off — **NO LIVE CHANGE until PM + QA both approve**

---

## 1. Verified Stop Cause

**Root cause:** `spawnSync herdr ENOENT` — legacy `herdr` 0.9.5 binary absent from PATH.

Evidence from `state/room-dispatch.log` tail (2026-12-11T11:40:xxZ), repeating every ~2s:
```
SOURCE UNREACHABLE host=windows reason=spawnSync herdr ENOENT
WAKE FAILED pane=w2:p4 host=windows: spawn herdr ENOENT
```

Historical chain:
- 2026-11-07: `--once --dry-run` init at tailSeq=18497 (no replay)
- 2026-11-12: `server_not_running` (herdr socket absent) → later `agent_blocked` on w1:p5 (claude)
- 2026-12-11 (current): `spawnSync herdr ENOENT` (legacy binary removed/not on PATH)

**Runtime replacement verified:** `hc 0.1.23` installed at `C:\Users\Ali Musthaq\AppData\Local\Programs\herdr-core/hc`. `hc ls --json` returns live terminals. `hc send <t> <text>` available. `hc` has NO `agent` subcommand — legacy `herdr agent list`/`prompt` verbs cannot be used.

## 2. Current State Inventory

### Keeper state (`state/room-dispatch-codex-live/room-dispatch.json`)
- lastSeq: 20251 | delivered: 13 | held: 6 | pending: 0
- Held sequences: 20218, 20219, 20220, 20223, 20243, 20249
- Last keeper log: 2026-11-27T22:51:01Z
- All 6 holds reference `vision` or `claude` — neither has a live session in ops-room seats
- All 6 holds older than 24-hour TTL (TTL-expired)

### Default one-shot state (`state/room-dispatch.json`)
- lastSeq: 22293 | delivered: 445 | held: 588 | pending: 1
- **Discrepancy:** mandate specifies checkpoint 19635 with 140 held. Current state advanced to 22293/588/1 (per summary: accidental --help run advanced it).
- **Decision:** NOT replayed, NOT cleared, NOT reconciled. Quarantined as historical per mandate ("do not replay default 19635/140").

### Locks (both stale — PIDs dead)
- `state/room-dispatch.lock` → PID 29876 (not running)
- `state/room-dispatch-codex-live/room-dispatch.lock` → PID 28080 (not running)

### Scheduled tasks (all ops-related Disabled)
- StarqTech-Comms-Keeper-Periodic: **Disabled**
- StarqTech-StarqBot-Logon: **Disabled**
- StarqTech-Nitro-Monitor: Ready (not in scope)
- StarqTech-OptionB-Controller: Disabled (not in scope)
- StarqTech-OptionB-OutcomeWatch: Disabled (not in scope)

### No processes running
- ps confirms no `room-dispatcher` or `herdr` processes active.

### Backups available for rollback
- `backups/20261211T1220Z/`
- `backups/20261211T1235Z/`
- `backups/20261211T163000Z/`

## 3. Restoration Plan (Proposed Steps)

### Step 1 — Archive/expire held items (per rules)
**Action:** For each of the 6 keeper holds (20218, 20219, 20220, 20223, 20243, 20249):
- Verify age > 24-hour TTL ✓ (all ~13-14 days old)
- Archive to held-review file: `state/held-expired-20261211.jsonl` with fields: seq, eventId, firstHeldAt, waiting, ambiguous, reason (TTL-expired/unmapped/no-live-session)
- Mark as expired in keeper state (move from `held` to `expired` array or remove from `held`)
- **Do not delete** records from `room.jsonl` — preserve history
- **Do not clear** holds without PM+QA approval (this is the proposed action awaiting sign-off)

**Rationale:** Current dispatcher drops expired holds without archiving — gap identified. Preserve held/ambiguous records with audit trail.

### Step 2 — Restart keeper/supervisor with verified normal state
**Action:**
1. Remove stale locks (29876, 28080 — both dead PIDs verified)
2. Start single dispatcher instance using keeper state dir `state/room-dispatch-codex-live/`
3. Backend: `hc` adapter (dry-run default; `--execute` only on PM approval)
4. Allowlisted wake targets only: ops-gateway(t1p), ops-ledger(t1r), ops-repo(t1s), ops-qa(t1t)
5. PM seat (t18) and dispatcher seat (t1q) excluded from wake targets
6. No default one-shot replay (19635/140 untouched)
7. Checkpoint advances only after delivery confirmations (not on dry-run)

**Verification gates before declaring ready:**
- `hc ls --json` returns 4 ops-room sessions
- Adapter `--dry-run` produces correct plan (no sends)
- Keeper state loads without error
- Lock file created with current PID
- No `SOURCE UNREACHABLE` or `WAKE FAILED` errors in first 5 minutes

### Step 3 — Enable watchdogs/scheduled services (only after readiness verified)
**Action:**
- Enable `StarqTech-Comms-Keeper-Periodic` only after Step 2 readiness verified
- Enable `StarqTech-StarqBot-Logon` only after keeper stable
- Monitor for 15 minutes minimum
- **Do not enable** any Hoadhaa/StarqERP/Platform Alpha tasks (out of scope, no contact)

### Step 4 — Cross-machine communication (NOT exercised)
- Capability exists via `hc send mustarq-xps/t5`, `hc send nitro/t19`, etc.
- **Out of scope** for this restoration — no Hoadhaa (DEADPOOL/JARVIS/AG/CC), no StarqERP (PICARD), no Platform Alpha (Codex/Claude) contact
- Adapter allowlist excludes cross-machine terminals

## 4. Rollback Plan

**Trigger:** Any of: adapter sends to wrong target, duplicate delivery, state corruption, keeper crash loop, PM/QA revocation.

**Procedure:**
1. Stop dispatcher instance (kill PID from lock file)
2. Restore `state/room-dispatch-codex-live/room-dispatch.json` from `backups/20261211T1235Z/` (pre-change keeper state)
3. Restore `state/room-dispatch-codex-live/room-dispatch.log` from backup
4. Remove stale lock file
5. Re-disable scheduled tasks
6. Document incident in held-review file with seq of last good delivery

**Rollback evidence:** Backups at `backups/20261211T1235Z/` and `backups/20261211T163000Z/` contain full state + locks + logs + room.jsonl + room.db.

## 5. What Is NOT in Scope

- No live dispatcher restart until PM+QA approval
- No `--execute` run until PM+QA approval (dry-run only for now)
- No default one-shot 140 replay (mandate prohibition)
- No held-item clearing/modification until PM+QA approval
- No contact with Hoadhaa, StarqERP, or Platform Alpha seats
- No secrets, credentials, or production changes
- No Room post (PM identity/lease not yet registered — pane reporting only)
- No commit, push, merge, deploy

## 6. QA Sign-Off Request

**QA t1t** — please review and sign off on:

| Item | Proposed Action | QA Decision |
|------|----------------|-------------|
| Archive/expire 6 TTL-expired holds | Move to held-review file, mark expired | ☐ Approve ☐ Reject ☐ Modify |
| Remove stale locks (29876, 28080) | Delete dead PID lock files | ☐ Approve ☐ Reject ☐ Modify |
| Restart keeper with hc adapter | Single instance, dry-run default | ☐ Approve ☐ Reject ☐ Modify |
| Default state quarantine | Leave 22293/588 untouched | ☐ Approve ☐ Reject ☐ Modify |
| Enable scheduled tasks after readiness | StarqTech-Comms-Keeper-Periodic, StarqBot-Logon | ☐ Approve ☐ Reject ☐ Modify |

**Sign-off format:** Reply to this plan with `QA-SIGN-OFF: <item> = <approve/reject/modify>` for each item, or `QA-SIGN-OFF: ALL = approve` for blanket approval.

**After QA sign-off:** PM t18 must also approve before any live change. Execution order: QA sign-off → PM approval → execute Steps 1-3 → verify readiness → Step 4 (watchdogs).

---

## Evidence Files

- `D:\StarqTech\agent-comms\state\room-dispatch.log` — stop cause (tail verified)
- `D:\StarqTech\agent-comms\state\room-dispatch-codex-live\room-dispatch.json` — keeper state with 6 holds
- `D:\StarqTech\agent-comms\state\room-dispatch.json` — default state (22293/588/1)
- `D:\StarqTech\agent-comms\scripts\hc-dispatcher-adapter.mjs` — hc adapter (dry-run verified, 16 tests pass)
- `D:\StarqTech\agent-comms\backups/20261211T1235Z/` — rollback backup (keeper state)
- `D:\StarqTech\agent-comms\backups/20261211T163000Z/` — rollback backup (full state)

**No live change executed. Plan ready for QA review.**

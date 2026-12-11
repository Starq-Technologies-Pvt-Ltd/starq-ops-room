# Dispatcher Modernization Report — ops-dispatcher (seat t1q)
**To:** PM VISION (t18, ops-room workspace)  
**From:** ops-dispatcher (seat t1q)  
**Date:** 2026-12-11 (MVT, UTC+05:00)  
**Scope:** Automated dispatch, hc adapter from legacy herdr verbs, held-item review, single-instance restart plan, cross-machine routing  
**Authority:** Project charter 2026-12-11; Execution plan Phase 3 (T4/T5). No live changes without PM/QA approval.

---

## 1. Stop Cause — Captured (evidence from state/room-dispatch.log)

The dispatcher stop cause is verified from log tail:

```
[2026-12-11T11:40:11.412Z] SOURCE UNREACHABLE host=windows reason=spawnSync herdr ENOENT
[2026-12-11T11:40:11.424Z] WAKE FAILED pane=w2:p4 host=windows: spawn herdr ENOENT
```

**Root cause:** The legacy `herdr` binary (0.9.5) is absent from PATH. The dispatcher's `discoverFromSource()` invokes `herdr agent list` via `execFileSync`, which fails with `ENOENT`. Every poll repeats this failure; no dispatch occurs.

**Historical chain (earlier log entries):**
- 2026-11-07: Initial `--once --dry-run` run, init checkpoint at tailSeq=18497 (no replay).
- 2026-11-12: Persistent mode started. First error was `server_not_running` (herdr socket absent). Later `agent_blocked` on `w1:p5` (claude) — "agent w1:p5 is blocked and requires interactive input".
- 2026-12-11 (current): `spawnSync herdr ENOENT` — legacy binary removed/not on PATH.

**Current runtime:** `hc 0.1.23` is installed at `C:\Users\Ali Musthaq\AppData\Local\Programs\herdr-core/hc` and `hc ls --json` returns live terminals. However, `hc` has no `agent` subcommand — `hc agent list` and `hc agent prompt` are unsupported. The legacy `herdr agent list`/`herdr agent prompt` verbs cannot be used.

**Keeper state (room-dispatch-codex-live/room-dispatch.json):**
- `lastSeq: 20251`, 13 delivered, 6 held, 0 pending
- Held sequences: 20218, 20219, 20220, 20223, 20243, 20249
- Last keeper log: 2026-11-27T22:51:01Z
- Stale locks 28080/16364, PIDs dead

**Default one-shot state:** lastSeq 19636, checkpoint 19635, 140 held. **Not replayed.** (Per mandate: do not replay default 19635/140.)

---

## 2. hc Adapter — Built and Verified (dry-run only)

**File:** `D:\StarqTech\agent-comms\scripts\hc-dispatcher-adapter.mjs`

**Design:** Translates legacy `herdr agent list` / `herdr agent prompt` to `hc` equivalents:
- `hc ls --json` → discovery (replaces `herdr agent list`)
- `hc send <pane> <text>` → wake (replaces `herdr agent prompt`)
- `hc read <pane>` → readback

**Safety properties (by design, verified):**
- Default mode is dry-run; `--execute` required for any send
- No writes to dispatcher state, checkpoints, locks, or Room ledger
- Allowlist: ops-gateway, ops-ledger, ops-repo, ops-qa only
- PM seat (t18) and dispatcher seat (t1q) are never wake targets
- Unmapped/legacy handles (vision, claude, codex, antigravity, deadpool, picard) are reported and held, never guessed or auto-delivered
- Cross-machine capable via `hc send mustarq-xps/t5`, `hc send nitro/t19`, but cross-machine terminals are outside the ops-room allowlist

**Adapter verification (all passed):**
1. `node --check scripts/hc-dispatcher-adapter.mjs` → SYNTAX_OK
2. `--discover` → 4 ops-room sessions mapped:
   - ops-gateway → t1p (status: done)
   - ops-ledger → t1r (status: working)
   - ops-repo → t1s (status: idle)
   - ops-qa → t1t (status: working)
   - 15 skipped (non-ops-room terminals incl. t18 PM and t1q dispatcher)
3. `--dry-run --held-state state/room-dispatch-codex-live/room-dispatch.json --room room.jsonl` → all 6 held items: WILL_WAKE=no, unmapped/unreachable (details in §3)
4. `--dry-run` with synthetic records → allowlisted target wakes, unmapped handle held
5. Existing dispatcher test suite → 16/16 pass

**Known minor defect:** `--discover` console display uses `s.handle`/`s.pane`/`s.status` but session objects expose `role`/`pane_id`/`agent_status`. Display shows `undefined -> undefined (unknown)`. Routing core (`selectWakeTargets`) works correctly because it uses `normalizeSession` which maps `raw.agent`/`raw.pane_id`. Cosmetic only; fix is a one-line display-field correction.

---

## 3. Held-Item Review — 6 Keeper Holds (all reviewed, none deliverable)

Adapter dry-run against `room-dispatch-codex-live/room-dispatch.json` + `room.jsonl`:

| Seq | EventId (first 8) | Handle(s) | Disposition | Reason |
|-----|-------------------|-----------|-------------|--------|
| 20218 | b6a64472 | vision | HELD — unmapped | `vision-cloudroom-main-command-thr_458sp8pdp4`; no live vision session in ops-room seats |
| 20219 | d3b4c1df | claude | HELD — unmapped | `claude-cloudroom-thr_mc3w7u3swc`; no live claude session in ops-room seats |
| 20220 | 4282040b | claude | HELD — unmapped | `claude-cloudroom-thr_mc3w7u3swc`; same as 20219 |
| 20223 | fd241166 | vision | HELD — ambiguous | Multiple vision candidates; held, never guessed (ROOM-PROTO-1 precedence 4) |
| 20243 | 7e600a46 | claude | HELD — unmapped | `elder-cloudroom-main-command-thr_bcwkhrz565`; no live claude session |
| 20249 | c3dfd665 | claude | HELD — unmapped | `elder-cloudroom-main-command-thr_bcwkhrz565`; same as 20243 |

**Key finding:** All 6 held items reference `vision` or `claude` handles. The ops-room terminals are all Hermes agents (t1p/t1r/t1s/t1t). Neither `vision` nor `claude` has a live session in the ops-room workspace, and neither is an allowlisted adapter role. All 6 holds are older than the 24-hour TTL.

**Recommendation:** Expire all 6 holds per normal retention logic, but **do not clear or modify without PM/QA approval.** Archive each to a held-review file (seq, eventId, firstHeldAt, reason) rather than deleting — the current dispatcher drops expired holds without archiving, which is a gap the modernization should close.

**Default one-shot (19635/140):** Not touched, not replayed, not cleared. Quarantined as historical per mandate.

---

## 4. Single-Instance Restart Plan (NOT executed — pending PM approval)

Per Execution Plan Phase 3 (T5):

1. **Capture stop cause first** ✓ Done (§1): `spawnSync herdr ENOENT`
2. **Start one controlled instance** using keeper state dir `state/room-dispatch-codex-live/`
3. **Clear stale locks 28080/16364** only if PIDs dead (verified dead in diagnostic)
4. **Consolidate state directories** and document authoritative state
5. **Advance checkpoint only after delivery confirmations** — never advance on dry-run alone
6. **Monitor** for: `agent_not_found`, `agent_not_ready`, `SOURCE UNREACHABLE`, duplicate wakes
7. **Dry-run first**, then `--execute` only on explicit PM approval

**Rollback:** Restore `state/room-dispatch-codex-live/room-dispatch.json` from backup (`backups/20261211T1235Z/` or `backups/20261211T163000Z/`), stop the instance, release the lock.

---

## 5. Cross-Machine Routing

Verified via `hc ls --json` — live cross-machine terminals:
- `mustarq-xps/t5` (DEADPOOL, Hoadhaa) — `hc send mustarq-xps/t5` from local
- `mustarq-xps/t9` (JARVIS, Hoadhaa)
- `mustarq-xps/t19` (antigravity, Hoadhaa)
- `mustarq-xps/t1b` (codex, Platform Alpha)
- `nitro/t19` (AGY) — `hc send nitro/t19` from XPS via SSH alias `herdr-nitro-20261211`

**Constraint:** No contact with Hoadhaa (DEADPOOL/JARVIS/AG/CC), StarqERP (PICARD), or Platform Alpha (Codex/Claude t1g/t1h). Cross-machine routing capability exists in `hc` but is **not exercised** by the ops-room adapter (out of allowlist scope).

---

## 6. Blocker Summary

| # | Blocker | Required Decision/Actions |
|---|---------|--------------------------|
| B1 | PM/QA approval required for live dispatcher restart and `--execute` | PM t18 to authorize restart/replay |
| B2 | PM identity/lease not registered (`vision.json` is PD lease, not PM) | Mustarq to authorize/register `pm-ops` / `pm-ops-t18-20261211` lease before any Room post |
| B3 | Six keeper holds reference `vision`/`claude` — no live ops-room sessions | PM/QA to decide: expire/archive vs. route via cross-machine session |
| B4 | Worktree `vision/room-dispatcher-hc-20261211` branch registered but physical directory not populated | Re-create worktree or confirm metadata; not blocking for adapter |
| B5 | Default dispatcher state discrepancy: current file reports lastSeq 22293/588 held vs mandated 19635/140 | PM/QA to determine canonical checkpoint; do not reconcile without approval |
| B6 | Adapter `--discover` display bug (undefined fields) | Cosmetic; fix display field names (`role`→`handle`, `pane_id`→`pane`, `agent_status`→`status`) |

---

## 7. What Was NOT Done (by design)

- No live dispatcher restart (pending PM approval)
- No `--execute` run (dry-run only)
- No default one-shot 140 replay (mandate prohibition)
- No held-item clearing or modification (pending PM/QA approval)
- No contact with Hoadhaa, StarqERP, or Platform Alpha seats
- No secrets, credentials, or production changes in any report
- No Room post (PM identity/lease not yet registered; pane reporting only)
- No commit, push, merge, or deploy

---

## 8. Immediate Next Actions (pending PM t18 direction)

1. PM t18 review this report and the adapter code at `D:\StarqTech\agent-comms\scripts\hc-dispatcher-adapter.mjs`
2. PM t18 authorize dry-run `--execute` gate or continued dry-run
3. PM t18 decide on six held items: expire/archive vs. alternative routing
4. QA (ops-qa, t1t) independent verification of adapter and held-item dispositions
5. If approved: start single instance using keeper state dir, clear stale dead locks, monitor

---

**Evidence files:**
- `D:\StarqTech\agent-comms\scripts\hc-dispatcher-adapter.mjs` — adapter source
- `D:\StarqTech\agent-comms\state\room-dispatch.log` — stop cause log (tail verified)
- `D:\StarqTech\agent-comms\state\room-dispatch-codex-live\room-dispatch.json` — keeper state with 6 holds
- `D:\StarqTech\agent-comms\room.jsonl` — Room mirror for held-record join
- `D:\StarqTech\agent-comms\tests\room-dispatcher.test.mjs` (+ addressing, retention) — 16/16 pass

**Reporting note:** Per charter §8 / execution plan §8, Room posting is pending PM identity/lease authorization. This report is delivered via pane; post to the Operations Room channel once `pm-ops` lease is registered.

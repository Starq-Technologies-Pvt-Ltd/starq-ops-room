# Ops Room Dispatcher / Routing — Evidence and Blockers — 2026-12-11

**Seat:** ops-dispatcher (t1q)  
**PM:** Ops Room PM VISION (t18)  
**Scope:** capture stop cause; hc adapter from legacy `herdr agent list`/`herdr agent prompt`; dry-run; review the 6 keeper held items; single-instance restart prep; cross-machine routing.  
**Mode:** read-only/dry-run only. No restart, no replay, no sends, no Room/ledger writes, no production/credential changes. No Hoadhaa/StarqERP/Platform Alpha contact.

**Status:** stop cause captured (keeper UNVERIFIED); adapter built and dry-run tested; 6 held items reviewed (all TTL-expired, 0 wakes recommended); cross-machine link visible but no remote dispatch exercised. **PM decisions required on default-state rollback, held expiry, and any controlled restart/wake.**

---

## 1. Stop-cause capture

### 1.1 Keeper (`state/room-dispatch-codex-live/`)

Evidence:

- Last start: `[2026-11-25T14:13:59.155Z] room-dispatcher starting — sources=windows once=false dryRun=false pid=28080`
- Last log entry: `[2026-11-27T22:51:01.238Z] RETAINED seq=20249 waiting=claude (seat offline or explicit target not live; will deliver when it appears)`
- Last action: seq 20249 retained because explicit target `elder-cloudroom-main-command-thr_bcwkhrz565` was not live.
- State file mtime: `2026-11-28T05:14:00.703Z` (last save; no later log entries).
- Keeper lock: `state/room-dispatch-codex-live/room-dispatch.lock` contains PID `28080`; process is dead.
- Scheduled task `StarqTech-Comms-Keeper-Periodic`: **Disabled**; last run `2026-11-25T22:53:58Z`, result 0, 4,533 missed runs.
- No exit/crash/stop line in the keeper log. No supervisor log for this instance.
- State hash: `8543d7bcaae7c864104ffce323bbbf2f75d57516f4e2ab76d760b0dd4ffebc30` — matches the 16:30 baseline backup and the ledger audit's recorded hash. **Keeper state untouched by this session.**
- Keeper state: `lastSeq 20251`, delivered 13, pending 0, held 6.

**Stop cause: UNVERIFIED.** The process is gone, the lock is stale, and the task is disabled, but there is no exit code, crash log, or stop marker. The last recorded event is a retention due to an offline explicit target, not a crash. A future supervisor should capture exit codes/signals; the current keeper cannot explain its own termination.

### 1.2 Default one-shot (`state/room-dispatch.json`)

Pre-existing evidence:

- Last pre-existing start: `[2026-12-07T10:37:26.103Z] room-dispatcher starting — sources=windows once=true dryRun=false pid=33156`
- Last pre-existing log entry: `2026-12-07T10:37:36.038Z` (per the 2026-12-11 diagnostic and ledger audit).
- Pre-run state (baseline backup `D:/StarqTech/agent-comms/backups/20261211T163000Z/state/room-dispatch.json`): `lastSeq 19635`, delivered 445, held 140, pending 1; SHA-256 `37c7edf7d4a81c6c06c08531428113fc71abcb344d2b640d1b53602f53728a52`.
- Pre-run lock PID `16364` is dead.

**Process incident — the `--help` inspection started the default poller.** The native `room-dispatcher.mjs` does not implement a `--help` handler; it treats unknown args as daemon flags and started the default poller. Per the PM note, the command was:

```
node D:/StarqTech/agent-comms/scripts/room-dispatcher.mjs --help
```

Result:

- Start line: `[2026-12-11T11:37:29.881Z] room-dispatcher starting — sources=windows once=false dryRun=false pid=29876`
- It polled with the default source, which could not find the legacy `herdr` binary (`spawnSync herdr ENOENT`), so it made **no wakes**.
- It expired old held entries and processed through the Room tail: current default state `lastSeq 22293`, delivered 445, held 588, pending 1; SHA-256 `33de033192cb1be1e21ca820e7d0dffd5406747420668a94a5086fb941016343`.
- Log end: `[2026-12-11T11:40:29.523Z] WAKE FAILED pane=w2:p4 ... spawn herdr ENOENT`.
- The 180 s tool timeout stopped the process; PID `29876` is dead. The default lock now contains `29876` (stale).
- **No Room message was sent, no agent was woken, and the ledger/gateway were not touched.** The only side effect is the default one-shot checkpoint/log advancing from 19635/140 to 22293/588.

This is a tooling defect (`--help` not implemented) and a process error. The default one-shot is explicitly not to be replayed; its current state must not be used. The pre-run backup is intact and verified.

**Recommended rollback (PM approval required):**

```powershell
Copy-Item D:\StarqTech\agent-comms\backups\20261211T163000Z\state\room-dispatch.json D:\StarqTech\agent-comms\state\room-dispatch.json -Force
Copy-Item D:\StarqTech\agent-comms\backups\20261211T163000Z\state\room-dispatch.log D:\StarqTech\agent-comms\state\room-dispatch.log -Force
```

Then verify `lastSeq 19635`, held 140, hash `37c7edf7…`, and clear the stale default lock only after confirming PID `29876`/`16364` are dead (they are). Alternatively, quarantine the current default state as `room-dispatch.json.accident-20261211T1140Z` and leave the backup in place. Do not run the default one-shot.

---

## 2. Held-item review — the 6 keeper items

All six are in the keeper state and all are in `room.jsonl`. All have exceeded the 24 h hold TTL by 13+ days. The adapter dry-run returns **0 wakes** for all six.

| Seq | Sender / subject | Waiting / ambiguous | First held (UTC) | Age | Adapter resolution | Recommendation |
|---|---|---|---|---|---|---|
| 20218 | codex — ACK/close-out #20208 | waiting=vision | 2026-11-27T13:47:08Z | 13.92 d | Explicit requester session `vision-cloudroom-main-command-thr_458sp8pdp4` not live → unreachable | Expire; no replay |
| 20219 | vision — ACK #20217 | waiting=claude | 2026-11-27T13:59:03Z | 13.91 d | Explicit session `claude-cloudroom-thr_mc3w7u3swc` not live → unreachable | Expire; no replay |
| 20220 | vision — [DISPOSITION] #20217 | waiting=claude | 2026-11-27T14:20:28Z | 13.89 d | Same explicit session not live → unreachable | Expire; no replay |
| 20223 | claude — Main Command coordination cycle | ambiguous=vision | 2026-11-27T14:46:11Z | 13.87 d | Legacy candidates `w2:p8\|w3:p3\|w4:p2`; no live ops-room mapping → unmapped/held | Expire; no replay |
| 20243 | vision — ACK #20242 | waiting=claude | 2026-11-27T21:59:07Z | 13.57 d | Explicit session `elder-cloudroom-main-command-thr_bcwkhrz565` not live → unreachable | Expire; no replay |
| 20249 | vision — [PROGRESS] #20242 | waiting=claude | 2026-11-27T22:51:01Z | 13.54 d | Same explicit session not live → unreachable | Expire; no replay |

Content checks:

- 20218/20219/20220 are the #20208/#20217 cross-review ACK/disposition chain; the body references completed work and later Room records.
- 20243/20249 are the #20242 verifier-assignment ACK/progress chain; body references #20244 and later completion records.
- 20223 is a coordination cycle with explicit "no redispatch needed" and is ambiguous across legacy `vision` candidates.
- Only one later Room record mentions any held seq (#20259, 2026-11-28T03:37:23Z, a gateway backlog/recovery note); it is not a dispatch receipt for these six.

**Disposition recommendation:** expire all six; do not replay. They are stale, TTL-expired, and their explicit targets are legacy Cloudroom thread IDs, not live Herdr panes. Expiring is a state change and requires PM approval; the keeper would have expired them automatically had it run after 2026-11-28T~14:46Z.

---

## 3. hc adapter (built, syntax-checked, dry-run tested)

**Path:** `D:/StarqTech/agent-comms/scripts/hc-dispatcher-adapter.mjs`  
**SHA-256:** `6a6fa9ba0f4f21c04d79b18bf9adcb949dc3a331923a5f24eaac59e3bc11ad59`  
**Native `room-dispatcher.mjs`:** not modified.

Translation:

- Legacy `herdr agent list` → `hc ls --json`, filtered to live terminals whose label is `ops-room / <role>` and whose role is allowlisted (`ops-gateway`, `ops-ledger`, `ops-repo`, `ops-qa`). Legacy agent-kind handles are not auto-mapped; all ops-room seats are Hermes terminals, so agent kind alone cannot distinguish them.
- Legacy `herdr agent prompt <pane> <text>` → `hc send <pane> <text>` (pastes + submits).
- Readback: `hc read <pane>`.
- Routing uses the existing pure core `protocol/v1/sessionRouting.mjs` (`selectWakeTargets`), so precedence/ambiguity rules are unchanged.

Discovery result (`--discover --json`): 4 mapped sessions — `ops-gateway@t1p`, `ops-ledger@t1r`, `ops-repo@t1s`, `ops-qa@t1t`. Skipped: PM t18, dispatcher t1q (self/role not allowlisted), t19/t1c/t1g/t1h and XPS Hoadhaa panes (not ops-room).

Dry-run tests:

1. Synthetic ops-room record #99999 addressed `@ops-qa` → `WOULD WAKE ops-qa@t1t`, `WILL_WAKE=yes`. No send.
2. Synthetic legacy record #99998 addressed `@vision` → `UNMAPPED HANDLES (no wake, held): vision`, `WILL_WAKE=no`.
3. The 6 keeper held items → 0 wakes: 5 unreachable explicit legacy Cloudroom targets, 1 unmapped ambiguous coordination item.

Safety controls:

- Default is dry-run; `--execute` is required to send.
- Allowlist blocks PM, self, Hoadhaa, StarqERP, and Platform Alpha seats.
- Adapter does not write dispatcher state, checkpoints, locks, or the Room ledger; it does not read secrets.
- `--execute` is not used in this report.

Limitations:

- Role-label mapping only; legacy Cloudroom thread IDs and `wN:pM` panes are not resolvable to hc addresses.
- Local-only; no remote `--on` targets.
- No real wake/readback was performed; that requires PM approval and a single-instance test.

---

## 4. Cross-machine routing (read-only)

- `hc machine ls`: `mustarq-xps` connected (host `mustarq-dell-xps13`, hc 0.1.23, keeps running after logout).
- `hc ls --json` discovery shows remote panes `mustarq-xps/t5`, `/t9`, `/t19`, `/t1b`, `/t1c` live. This is discovery only; **no remote sends or panes were touched**.
- Nitro is described in the charter as an XPS-side target (`nitro/t19`, etc.) and is not visible from the local machine. The adapter is local-only.
- Cross-machine dispatch was not exercised. A scoped test (read-only `hc get`, or one labeled remote wake) needs PM approval and an explicit machine mapping; the current adapter does not implement remote targets.

---

## 5. Blockers and decisions for PM t18

1. **Default-state rollback/quarantine** (from the `--help` side effect). Restore from the 16:30 backup or quarantine the current default state; do not run the default one-shot. Awaiting instruction.
2. **Expire the six held items** (recommended: all six). No replay. Awaiting approval; this is a keeper-state edit.
3. **Controlled adapter/restart test**, only after #1/#2: single instance on the keeper state dir, adapter dry-run first, then one labeled synthetic/ops-room wake and readback. Clear stale locks only after confirming PIDs dead (28080/16364/29876 are dead). Awaiting approval.
4. **Cross-machine test scope** (read-only vs labeled remote wake) and machine mapping, including Nitro via XPS. Awaiting approval.
5. Separate escalations not resolved here: #21829 delivery decision, PM/QA identity/lease (no Room post), and commit/push/merge authorization.

## 6. Evidence commands / key hashes

- `hc 0.1.23`; `hc machine ls` → `mustarq-xps` connected.
- Keeper state: `lastSeq 20251`, held 6, hash `8543d7bc…` (unchanged, matches backup/ledger audit).
- Default state: pre-run `lastSeq 19635`, held 140, hash `37c7edf7…`; post-`--help` `lastSeq 22293`, held 588, hash `33de0331…`.
- Adapter dry-run: 4 mapped sessions; synthetic #99999 → t1t; #99998 and all 6 held items → 0 wakes.
- All relevant PIDs (28080, 16364, 29876, 33156, 91104) dead; locks contain stale PIDs.

**No secrets were read or printed. No production, credential, governance, commit, push, merge, deploy, Room, or ledger changes were made by the adapter or this review.** The only unintended write was the default one-shot state/log advance caused by the missing `--help` handler; it is documented above and reversible from the verified pre-run backup.
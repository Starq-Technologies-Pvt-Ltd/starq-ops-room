# Starq Ops Room Comms Troubleshoot — 2026-12-11

Status: READ-ONLY DIAGNOSTIC. No fixes executed. No restarts, no state edits, no credential/production changes, no commits/pushes/merges/deploys, no Room post, no identity/lease claim. Anything that needs a live change is a proposal awaiting explicit approval.

Scope: three workstreams — (1) comms path from Founder Telegram to Room to agents and back, (2) the current Room ledger and its drift/duplicates/lost-record question, (3) Telegram StarqBot outbound and inbound Founder delivery. This report covers the troubleshooting assignment only; the earlier resume-brief framing is superseded.

Legend:
- CONFIRMED — observed in live artifacts/commands during this read-only pass.
- LIKELY — strong artifact inference, not directly proven.
- UNVERIFIED — plausible or necessary, but no direct evidence in this pass.
- NOT APPLICABLE — design/contract issue, not a current runtime fault.

Live root: `D:\StarqTech\agent-comms`
Repo: `D:\StarqTech\starq-ops-room`
Branch: `vision/room-recovery-utility-20261203`
HEAD: `a750910986eb55061841da92e0902e3eca633f78`
Origin: `https://github.com/Starq-Technologies-Pvt-Ltd/starq-ops-room.git`
Worktree: `START.md` modified (uncommitted 2026-12-01 supersession banner); untracked `LESSONS-LEARNED-20261207.md`, `OPERATIONS-LEDGER-20261207.md`, `ops-manager-brief-20261211.md`, `ops-room/`. No commit/push/merge was performed.

## 0. Executive summary

1. The current Room ledger is healthy. The authoritative ledger is the SQLite DB `agent-comms/sqlite/room.db`; `room.jsonl` is a derived mirror/export, not the ledger of record. Current epoch verification is `12,549 records, 0 failures, CURRENT EPOCH INTACT`; historical epoch 1 remains `FAIL_PRESERVED` at known sequence 8,304; the guard is a recovery utility, not a current health check. The mirror/DB byte hashes match. The 1,404–1,413 sequence collisions are historical import/broker duplicates before the current epoch; there is no evidence of current-epoch lost records. The guard's expected head 21,539 is stale relative to live head 22,292.
2. The StarqBot gateway is stopped and latched ambiguous at outbound sequence 21,829. The last confirmed-delivered sequence is 21,828; the Room head is 22,292, a 464-sequence gap. The state records `sendMessage threw: fetch failed`, one chunk, `sentChunks: 0`, no retry attempt for 21,829, and `outboundFailure` at 2026-12-05T18:56:20.261Z. The gateway log stops at 2026-12-06T06:53:06Z with `getUpdates ... fetch failed`; no gateway process is running. The keeper tasks are disabled, and the gateway lock PID 91104 is dead. The 21,829 event exists in Room and matches the state, but whether it was pre-send or partially sent is UNVERIFIED: the log lacks `error.cause.code` and no Telegram message ID/confirmation was recorded. The 464-sequence gap is an undelivered backlog, not proof of silent drop.
3. The room dispatcher is stopped/stalled. The keeper state (`state/room-dispatch-codex-live/room-dispatch.json`) has `lastSeq: 20251`, 6 held items (20218, 20219, 20220, 20223, 20243, 20249), and its last log activity is 2026-11-27T22:51:01.238Z. The separate default one-shot log (2026-12-07T10:37:36.038Z) last reached sequence 19,636, delivered to `wD:p7`, with a stale checkpoint at 19,635 and 140 held items. Neither is current to head 22,292. The dispatcher uses legacy `herdr agent list` / `herdr agent prompt` (v0.9.5); that binary/path is absent, and installed `hc 0.1.23` does not support `hc agent list`. The immediate stop cause is UNVERIFIED; there is no exit/crash log.
4. The Room itself is active: head 22,292, records through 2026-12-11T08:20:01.550Z. Direct `send.mjs`/CLI/Hermes writes bypass the gateway and dispatcher, which is why the ledger keeps receiving records while the automation is down. The broken hops are the gateway and dispatcher; the fragility is the ambiguous latch, absent hung-process watchdog, health that masks cursor lag, legacy dispatcher dependency, and two dispatcher state directories. There are no duplicate gateway processes; the duplication is in dispatcher state/checkpoints and stale locks.

Root-cause confidence: the gateway stopped and latched is CONFIRMED. The dispatcher stopped/stalled is CONFIRMED. Their initial stop causes are UNVERIFIED. The ledger is not the cause; current-epoch integrity is healthy. The #21829 pre/mid-send status, the `getUpdates` failure cause, and the dispatcher stop cause are UNVERIFIED.

## 1. Comms path: intended, observed, broken/fragile/duplicated

### 1.1 Intended path (from code/docs)

```
Founder Telegram
  -> StarqBot gateway (pollUpdates / founderSendArgv)
  -> send.mjs (inbound Founder -> Room)
  -> Room SQLite room.db (authoritative) + room.jsonl (mirror)
  -> room-dispatcher (one Room -> agent path)
  -> hc/Herdr panes (t13/t14/t17/t18 and others)
  -> agents
Agent -> send.mjs / Room CLI -> Room -> gateway relayOutbound -> Telegram
Direct: Hermes/Room writes via send.mjs/room.mjs bypass gateway and dispatcher.
```

The gateway source confirms the outbound read path (`readRoomTail`), `relayOutbound`, chunked `deliverRecordChunks`, and `sendMessage` to Telegram. The inbound path uses `pollUpdates` and `founderSendArgv` with the verified Founder handle/user. The dispatcher source documents discovery, structured action gating, explicit target/project routing, durable checkpoints, per-session deduplication, retry queues, and retained ambiguities, but its runtime implementation still invokes legacy `herdr agent list` / `herdr agent prompt` verbs (source lines 228 and 273).

### 1.2 Observed live state

```
Gateway: not running. --status reports Preflight PASS, Safety Hold NONE,
  Authoritative Lock STALE (pid=91104), Relay Health AMBIGUOUS_BLOCKED at #21829,
  roomLastSeq 21828, roomHeadSequence 22292, updateOffset 32613350,
  knownChatId 790631400, epoch 12549/0.
Gateway state: roomLastSeq 21828; outboundProgress #21829 ambiguous,
  chunkCount 1, sentChunks 0; outboundFailure #21829 fetch failed,
  failedAt 2026-12-05T18:56:20.261Z; 32 retry entries, last #21596.
Gateway log: last entry 2026-12-06T06:53:06Z, getUpdates fetch failed,
  maximum attempts 10, process exiting.
Dispatcher: no process. codex-live checkpoint lastSeq 20251, 6 held,
  last log 2026-11-27T22:51:01Z; default one-shot log last 2026-12-07T10:37:36Z,
  last seq 19636, final delivery wD:p7, stale checkpoint 19635, 140 held.
Watchdog: \StarqTech-Comms-Keeper-Periodic and \StarqTech-StarqBot-Logon
  both Disabled; last runs 25/11/2026 22:53:58 and 29/11/2026 08:28:45.
Room: active, head 22292, records through 2026-12-11T08:20:01.550Z.
Processes: no room-dispatcher/starq-bot-gateway/gateway-supervisor/
  run-persistent-starq processes. PIDs 91104, 28080, 16364, 33156 are dead.
```

### 1.3 Hop-by-hop

| Hop | Intended | Observed | Confidence |
|---|---|---|---|
| Founder Telegram -> gateway | Bot API polling / Founder relay | Gateway stopped; no live polling; `knownChatId` 790631400 and inbound design correct | Delivery NOT WORKING; design CONFIRMED |
| Gateway -> Room | Read tail, write Telegram outbound | Gateway stopped; #21829 ambiguous; #21828 delivered; Room head 22292 | Latch CONFIRMED; #21829 pre/mid-send UNVERIFIED |
| Room -> dispatcher | One durable Room -> agent path | Dispatcher stopped/stalled; last codex-live seq 20251 / last one-shot seq 19636; head 22292 | Down/stalled CONFIRMED; cause UNVERIFIED |
| Dispatcher -> agents | `herdr agent list` / `agent prompt` | Legacy 0.9.5 path absent; `hc 0.1.23` lacks `agent`; two stale state dirs; panes t13/t14/t17/t18 live | Dependency mismatch CONFIRMED; port needed |
| Agents -> Room | `send.mjs`/CLI/Room writes | Room active through 2026-12-11T08:20:01.550Z; direct writes bypass automation | Working CONFIRMED |
| Room -> Telegram | Gateway relayOutbound | Gateway stopped/latched; #21829 ambiguous; #21828 delivered; backlog to head | Delivery NOT WORKING; latch CONFIRMED |
| Direct writes bypass | N/A | Room keeps receiving via direct paths; ledger healthy while automation down | CONFIRMED |

### 1.4 Broken, fragile, duplicated

**Broken**
- StarqBot gateway stopped and latched at #21829; no process, dead lock, disabled keeper tasks, no watchdog.
- Room dispatcher stopped/stalled; no process; stale codex-live/default checkpoints and logs; legacy `herdr` dependency.
- Scheduled keeper tasks disabled; the last runs are 2026-11-25/29, well before the current outage.

**Fragile**
- An ambiguous outbound send latches and stops the gateway; clearing it requires a deliberate duplicate-risk decision. `getRelayHealth` reports `AMBIGUOUS_BLOCKED` but can mask cursor lag behind the ambiguous flag.
- The keeper starts missing processes but never restarts hung ones; a hung/latched gateway would not be recovered by the keeper. The keeper is currently disabled anyway.
- The gateway status does not report a separate reporting-mode gate; the recovery reference warns that `planned_shutdown` can make a healthy relay send nothing. No live `pm-reporting/reporting-state.json` was found in the live paths; only a test fixture exists.
- The dispatcher uses a legacy Herdr 0.9.5 binary that is not installed; `hc 0.1.23` has no `agent` subcommand. A restart would need an adapter or compatible Herdr.
- Ambiguous sends are classified conservatively but the logs do not record `error.cause.code` or HTTP status; pre-send vs mid-send is hard to prove.
- Two dispatcher state directories/checkpoints exist (default one-shot vs codex-live keeper), which makes "current" ambiguous.

**Duplicated**
- Two dispatcher state directories/checkpoints: `state/room-dispatch.json` (default one-shot, lastSeq 19636 / checkpoint 19635 / 140 held) and `state/room-dispatch-codex-live/room-dispatch.json` (keeper, lastSeq 20251 / 6 held). Stale locks: 91104 (gateway), 28080 (dispatcher codex-live), 16364 (default one-shot); all PIDs dead. No duplicate gateway/dispatcher processes exist.
- The keeper and the default one-shot represent overlapping intent (keep alive / one-shot sync), but the keeper is disabled. This is duplication of state, not duplicate active processes.

## 2. The "new room ledger": definition and current state

### 2.1 The phrase is ambiguous; here is the definition I used

Four artifacts are ledger-ish, and they are not the same thing:

1. **Current ledger of record:** `D:\StarqTech\agent-comms\sqlite\room.db` (SQLite). The current operating contract (2026-11-30) says SQLite is authoritative; `room-authority.json` says `{"version":1,"owner":"VISION","authority":"sqlite","maintenance":false,"generation":6}`.
2. **Derived mirror/export:** `D:\StarqTech\agent-comms\room.jsonl`. It is used for reads/mirroring/verification, not the ledger of record. It must match the DB.
3. **Narrative ops records (not the Room ledger):** `OPERATIONS-LEDGER-20261207.md` and `LESSONS-LEARNED-20261207.md` in the repo. They are untracked 2026-12-07 campaign/lesson notes. They contain no current Room head/sequence/Telegram data.
4. **Historical drift inventory:** `docs/reconciliation\DRIFT_INVENTORY_2026-11-07.md`. It is a point-in-time repo-vs-live file inventory (2026-11-07), not the Room ledger.

If by "new room ledger" the request meant a newly introduced file, none was found; this report uses SQLite as authoritative and `room.jsonl` as its mirror. If you meant a different file, tell me and I will re-scope.

### 2.2 Evidence

```
room-authority.json:
{"version":1,"owner":"VISION","authority":"sqlite","maintenance":false,"generation":6}

room-recovery-guard inspect:
{"ok":false,"maintenance":false,"generation":6,"expectedDbHeadSequence":21539,
 "actualDbHeadSequence":22292,"expectedSuspectSuffixLines":2,"readroomlines":22264,
 "recordCount":22252,
 "mirrorSha256":"0c9ff0d03d1a97ba9759b4602bcbd8c0ca2dc86a4a6e226a781099c180dd70b593",
 "mirrorSizeBytes":18088956,"mirrorShaMatches":true,
 "failures":[{"check":"MAINTENANCE_FENCE_REQUIRED",
 "detail":"maintenance=false; inspect is read-only and fails closed until maintenance is authorized"}]}

node protocol/v1/ledger-epoch.mjs verify:
current epoch: epoch-3-post-room-incident-2026-10-18
anchor consistent: true
records in epoch: 12549
failures: 0
VERDICT: CURRENT EPOCH INTACT
historical epoch: epoch-1-pre-canonicalizer-fix
VERDICT: FAIL_PRESERVED
known failure: seq 8304 (eventId/recordHash mismatch; preserved, not rewritten)

node protocol/v1/ledger-epoch.mjs health:
current ledger integrity: PASS
projectionSync: NOT_ASSESSED_BY_THIS_CHECK
historical epoch: FAIL_PRESERVED
known failure seq: 8304
known failure: recordHash/eventId mismatch at seq 8304
historical range 9511-9743 is a declared discontinuity...
first new operational sequence 9744...

readRoomSnapshot:
recordCount 22252; tail 22292
sha256 0c9ff0d03d1a97ba9759b4602bcbd8c0ca2dc86a4a6e226a781099c180dd70b593
sizeBytes 18088956; modifiedAt 2026-12-11T08:20:03.869Z
lineCount 22264; maxLine 22264; minSeq 2; maxSeq 22292
```

`verifyMirror` reports `ok: true` and the mirror SHA matches the DB snapshot. Its `reason` field returns `MIRROR_BYTE_DIVERGENCE` even when `ok` is true; that helper reason is misleading. Use `ok`/SHA, not `reason`, for the verdict.

### 2.3 Findings

**Current epoch: CONFIRMED healthy.**
- Anchor 9,510 is consistent; 12,549 current-epoch records; 0 failures; current epoch intact.
- Historical epoch 1 is `FAIL_PRESERVED` at sequence 8,304 (eventId/recordHash mismatch). It is preserved and must never be rewritten, rehashed, moved, or forgiven.
- Historical gap 9,511–9,743 is a declared discontinuity; 9,743 is malformed; first new operational sequence is 9,744. These are not current-epoch failures.
- No current-epoch lost records detected. Pre-anchor history is outside the current verifier's coverage.

**Duplicates: CONFIRMED sequence collisions, historical/import, not current.**
- Sequences 1,404–1,413: 10 sequence values, 11 extra records. All are `origin=import`, broker rows; 1,404/1,405 have 2 rows; 1,406–1,413 have 1 extra each. They have distinct event IDs and record hashes, so they are not exact duplicate records; they are sequence collisions from historical import/broker ingestion.
- They are before the current epoch (anchor 9,510), so the current verifier does not flag them. They are not new live duplicates.
- 183 records have null `broker_seq`; they are legacy/other and not current broker rows. The live unique index on `broker_seq`/`event_id` for `origin=live` prevents new live duplicates.

**Mirror/DB agreement: CONFIRMED.**
- `readRoomSnapshot` OK: 22,252 records, tail 22,292, SHA `0c9ff0d03d1a97ba9759b4602bcbd8c0ca2dc86a4a6e226a781099c180dd70b593`, size 18,088,956, line count 22,264, max line 22,264.
- DB head 22,292; total records 22,252; mirror line count 22,264. `verifyMirror` `ok: true`, SHA matches.
- Counts for 20252–22292: 2,041 rows (import 831, live 1,210); ACTION_REQUIRED 564, CC_CONTEXT 1,477. These are not proof that all 2,041 are actionable; the gateway filters by audience/action.

**Guard: CONFIRMED mismatch / NOT a current health check.**
- `inspect` fails with `MAINTENANCE_FENCE_REQUIRED` because `maintenance=false`; that is the guard's fail-closed behavior, not evidence of DB corruption.
- Expected DB head 21,539 vs actual 22,292; expected suspect suffix lines 2. The guard's expected head is stale relative to live state; this is a version/config mismatch.
- Do not run `prepare`/recovery with the guard until its expected head is updated or a compatible version is identified. `ledger-epoch verify/health` is the current health check.

**Ops ledger/lessons: NOT the Room ledger.**
- `OPERATIONS-LEDGER-20261207.md` is a 2026-12-07 Gate campaign record (PR #33/#34/#35, migrations, gates, next steps). It is untracked and narrative. It does not contain the current Room head/sequence/Telegram status.
- `LESSONS-LEARNED-20261207.md` is a lesson file about Herdr panes/read-then-send; it uses legacy `herdr pane read` and elevated-service language. It is not current runtime evidence.
- They should not override live SQLite or the current authority documents. They are continuity notes, not the ledger.

**Drift inventory: historical, not current.**
- `docs/reconciliation\DRIFT_INVENTORY_2026-11-07.md` is 2026-11-07 point-in-time: 5 synced files, 3 divergent, repo-only/live-only, junk, decisions. It does not cover the current 2026-12-11 Room/Telegram/dispatcher state.
- It is a useful historical starting point for repo-vs-live file divergence, not a current ledger drift report. No replacement/inferred contents were invented.

**Doc/authority discrepancies**
- `START.md` line 20 says the old `w3:p3` Ops Room Vision is active; line 8 says `w3:p3` is retired; the current operating contract (2026-11-30) says retired. Section 1 is stale and should carry a supersession banner.
- `CURRENT-OPERATING-CONTRACT-2026-11-30.md` example authority JSON has `"generation":4`; live `room-authority.json` is `"generation":6`. The live JSON is authoritative; update the contract example or note generation drift.
- Path corrections: `docs/ROOM_PROTO_1_ACTION_REQUIRED_SEMANTICS.md` is at the repo `docs/` root, not `docs/operations/`; the latch runbook is at `docs/operations/proposals/STARQBOT_OUTBOUND_LATCH_RUNBOOK_DRAFT_20261113.md`, not root `proposals/`; the drift inventory is at `docs/reconciliation/DRIFT_INVENTORY_2026-11-07.md` (the requested path is correct).
- `ROOM_PROTO_1...` is a delivered specification, not the current operating contract. The latch runbook is a DRAFT, not in force; it describes proposed latch/retry behavior, not an active SOP. Current authority is `CURRENT-OPERATING-CONTRACT-2026-11-30.md`.
- The `verifyMirror` reason field is misleading; that is a tooling/doc discrepancy.

**Verdict:** The current ledger is healthy; the mirror agrees; no current-epoch drift or lost records confirmed; historical failure 8,304 and sequence collisions 1,404–1,413 are preserved/historical; the guard is stale; the ops ledger/lessons are not the ledger; the drift inventory is historical. If you need a formal current drift run, I can produce one, but this report's evidence is sufficient for the comms diagnosis.

## 3. Telegram StarqBot delivery

### 3.1 Outbound path

```
Room tail (readRoomTail) -> relayOutbound -> deliverRecordChunks -> sendMessage (Telegram)
  on pre-dispatch fetch failure -> bounded retry (if configured)
  on ambiguous send (outcome unknown) -> latch; stop; require reconciliation
  after send -> persist progress; cursor advance only after confirmed delivery
```

The gateway status and state show the latch at #21829. The last confirmed-delivered record is #21828. The state's `outboundRetryAttempts` has 32 entries, last #21596 at 2026-12-04T07:36:42.602Z with a Telegram message ID; there is no entry for #21829 or #21828. The latch is not retrying.

### 3.2 Current status and evidence

```
Preflight status: PASS
Preflight epoch: current epoch-3-post-room-incident-2026-10-18 checked 12549 records, failureCount 0
Safety Hold: NONE (Clear)
Authoritative Lock: STALE (pid=91104)
Relay Health: AMBIGUOUS_BLOCKED
  Outbound delivery stopped on ambiguous sequence #21829
  standing Founder authorization granted (#11067-#11068)
  run with --confirm-duplicate to reconcile
roomLastSeq: 21828
roomHeadSequence: 22292
updateOffset: 32613350
knownChatId: 790631400
epoch: epoch-3-post-room-incident-2026-10-18, 12549 records, 0 failures
```

State:
```
roomLastSeq: 21828
updateOffset: 32613350
outboundProgress: sequence 21829, status ambiguous, chunkCount 1,
  sentChunks 0, pendingChunkIndex 0,
  lastError "sendMessage threw: fetch failed"
outboundFailure: sequence 21829, consecutiveFailures 1,
  lastError "sendMessage threw: fetch failed",
  failedAt 2026-12-05T18:56:20.261Z
updatedAt: 2026-12-06T07:01:05.011Z
```

Log:
```
2026-12-05T18:56:03.892Z ERROR sendMessage threw for chunk 0: fetch failed;
  marked ambiguous; latch prevents further dispatch
2026-12-05T18:56:19.911Z INFO delivered record #21828 ... cursor advanced
2026-12-05T18:56:20.263Z ERROR Fetch stopped after maximum attempts (10)
  on sendMessage threw: fetch failed
2026-12-05T18:56:20.264Z INFO process exiting due to max attempts
2026-12-06T06:53:05Z ERROR pollUpdates fetch failed
2026-12-06T06:53:06Z ERROR Fetch stopped after maximum attempts (10)
  on pollUpdates fetch failed
2026-12-06T06:53:06Z INFO process exiting due to max attempts
```

Room records:
- #21828: received 2026-12-05T18:55:33.249Z, sender vision, delivery CC_CONTEXT; delivered per log; cursor advanced.
- #21829: received 2026-12-05T18:56:03.892Z, sender vision, delivery CC_CONTEXT; exists in Room; state/event hash match; ambiguous; no delivery confirmation.

### 3.3 Latch, retry, duplicate, silent-drop

| Mechanism | Observed status | Confidence |
|---|---|---|
| Latch | L1 ambiguous at #21829; persisted in state/log; process stopped; log says latch prevents further dispatch | CONFIRMED |
| Retry | No retry attempt for #21829/#21828; last #21596; no continuous retry on ambiguous | CONFIRMED |
| Duplicate | #21829 not checked; `sentChunks: 0` proves only the current latch recorded no chunk; no prior successful recovery/audit was checked in this pass; no proof of duplicate or non-duplicate | UNVERIFIED |
| Silent drop | 464-sequence gap is an undelivered backlog; no log line says "dropped"; filtering/CC context/dispatcher down can explain part; do not treat as proven silent drop | NOT PROVEN / UNVERIFIED |
| Inbound | Founder ID 790631400, `knownChatId`, `updateOffset`; source binds `senderHandle === 'mustarq'` and matching `telegramUpdateId`; duplicate check; but gateway stopped, so no live polling/failures | Design CONFIRMED; live delivery NOT WORKING |
| Reporting gate | No live `pm-reporting/reporting-state.json` found; only a test fixture; gateway config is `{"mirrorAll": true}`; a healthy relay can still be `planned_shutdown`; check owner | UNVERIFIED / NOT FOUND |

Critical distinction: `sentChunks === 0` does not prove the current chunk was never delivered. The gateway log and controller/recovery audit must show whether #21829 was already recovered/delivered. If it was, the correct action is a no-resend cursor settlement, not `--confirm-duplicate` replay. If it was not, a controlled replay is the option. This diagnostic did neither.

The 24-second gap between #21829 creation/receipt and the `fetch failed` does not prove the send occurred before or after the failure. The code conservatively classifies ambiguous. The logs lack `error.cause.code`; the HTTP status/Telegram response was not recorded. The true pre/mid-send status is UNVERIFIED.

### 3.4 Inbound Founder relay

The inbound path is designed to accept only the verified Founder user 790631400, bind the update to `telegramUpdateId`/request key, and check duplicates. The gateway status reports `knownChatId: 790631400`, and the state has `updateOffset: 32613350`. The source-level binding and duplicate logic are present. However, the gateway is stopped, so it is not polling; no live inbound failure or acceptance was observed. The design is sound; the current inbound delivery is NOT WORKING because the gateway is down. Do not treat the absence of inbound errors as proof that inbound is healthy.

### 3.5 Recovery reference (for the proposal only)

The skill's `gateway-relay-recovery.md` gives the authorized path: back up state; clear `outboundFailure`/`outboundProgress` while keeping `roomLastSeq` at the last confirmed-delivered sequence; remove the stale lock only if its PID is dead; start the existing supervisor; verify log delivery lines, cursor == head, null failure/progress, and status Preflight PASS/lock HELD/HEALTHY; then post one clearly labeled Room message and confirm its delivery line. If the Founder confirms #21829 was already delivered, use a no-resend cursor settlement with a proof artifact binding sequence/eventId/recordHash/chunksConfirmed/confirmedBy/authorizationRef/canonical Room record, dry-run first, and only after the gateway is down and owns the authoritative lock; do not replay. A transient `fetch failed` can re-latch; wait/recheck before clearing again. The reporting gate is independent; lift `planned_shutdown` only on explicit authorization.

This is a proposal. It has not been executed.

## 4. Minimal fix plan (proposals only; not executed)

### 4.1 Freeze and record (already done)

- Capture current status, logs, state, lock PIDs, task states, and checkpoint hashes; no restart or state edit. Done in this read-only pass.
- Blast radius: none. Rollback: N/A.

### 4.2 Gateway latch recovery (one-time, bounded)

Evidence: status/state/log above; lock PID 91104 dead; keeper disabled; #21829 ambiguous; #21828 delivered; no retry for 21829; no duplicate/audit check yet.

Proposed actions (only with explicit approval):
1. Confirm no gateway process owns PID 91104 (already dead); confirm the lock is stale. Do not remove it while a live gateway holds it.
2. Back up `starq-bot-gateway-state.json` with a timestamped suffix.
3. With explicit approval, set `outboundFailure = null` and `outboundProgress = null`; keep `roomLastSeq = 21828`.
4. Remove the stale lock only if PID 91104 is dead.
5. Start the existing supervisor via `start-starq-bot-if-needed.ps1`; do not write a replacement script.
6. Verify: log shows `delivered record #21829 ... cursor advanced` (or a controlled settlement if already delivered); state `roomLastSeq` == Room tail 22,292; `outboundFailure`/`outboundProgress` null; status Preflight PASS, Authoritative Lock HELD, Relay HEALTHY; then post one clearly labeled Room message and confirm its delivery line. Do not use a blind probe.

Approval: explicit Founder go-ahead. The gateway status text cites standing authorization #11067–#11068, but this diagnostic did not act; execution still requires your explicit approval. Do not use `--confirm-duplicate` until the log/audit duplicate check is complete. If duplicate risk is confirmed, use no-resend settlement instead.

Blast radius: Telegram outbound for the Starq Room; up to the 464-sequence backlog; duplicate message risk if #21829 was already delivered; rate/fetch/network issues. No Room DB rewrite.

Rollback: stop the gateway; restore the timestamped state backup; re-latch/stop; do not advance the cursor past an undelivered record. If a duplicate occurred, record the proof and do not resend; settle per the recovery reference.

Verification: exact status/log/state checks above; one labeled Room message delivery; no new ambiguous latch.

### 4.3 Reporting gate check

Evidence: no live `pm-reporting/reporting-state.json` found; only a test fixture; gateway config `mirrorAll: true`; the status does not report a reporting gate.

Proposed action: have the owner check `pm-reporting/reporting-state.json`; if it is `planned_shutdown`, lift it only on explicit Founder authorization. Rollback: restore the prior reporting mode. Blast radius: Telegram delivery; no Room data. If no live file exists, document that the gate is outside this root/owner.

### 4.4 Dispatcher recovery (adapter/restart, after gateway)

Evidence: no process; codex-live lastSeq 20251/6 held/last log 2026-11-27; default one-shot last seq 19636/140 held/last log 2026-12-07; stale locks 28080/16364 dead; legacy 0.9.5 path absent; `hc 0.1.23` lacks `agent`; Room head 22,292.

Proposed actions (only with explicit approval; code/adapter change):
1. Capture the dispatcher stop cause/log before restart; there is no exit/crash log, so do not restart blind.
2. Build a small adapter from legacy `herdr agent list` / `herdr agent prompt` to `hc` equivalents (`hc ls --json` / `hc get` for discovery; `hc send` / `hc wait` for wake), mapping live pane labels/IDs to old `w1:pN`/project/agent targets. Test with `--dry-run` first.
3. Start the dispatcher in a controlled single instance using the keeper state dir (`room-dispatch-codex-live`), not both state dirs. Review the 6 held items (20218, 20219, 20220, 20223, 20243, 20249); expire/review stale ones before replay. Do not replay the default one-shot's 140 held items or its historical log blindly.
4. Advance the checkpoint only after delivery confirmations; monitor for `agent_not_found`, `agent_not_ready`, `SOURCE UNREACHABLE`, and duplicate wakes.
5. Clear stale locks 28080/16364 only after confirming PIDs dead. Consolidate state directories and document which is authoritative.
6. Verify with `hc ls/get`, dispatcher dry-run/once, checkpoint advance, held count change, and one labeled wake/readback. Do not blind-probe agents.

Approval: explicit; code/adapter and process restart. No direct XPS/Nitro seat contact; no Room rewrite.

Blast radius: agent wakeups/backlog; duplicate/missed wakeups if the adapter mapping is wrong; stale held items; no Room corruption if replay is gated. If the port misdelivers, pause and fall back to the prior state/version.

Rollback: stop dispatcher; revert adapter/version and restore timestamped state backup; held items remain held; do not replay ambiguous/unconfirmed items; no Room rewrite.

Verification: dry-run then controlled run; checkpoint advances; no legacy binary errors; one labeled wake/readback; held items reviewed; stale locks cleared only when PIDs dead.

### 4.5 Watchdog/reliability (after recovery)

Evidence: keeper tasks disabled, last runs 2026-11-25/29; keeper starts missing processes but never restarts hung ones; health masks cursor lag; no cause/HTTP logging; two dispatcher state dirs.

Proposed minimal actions:
- Re-enable the keeper tasks via the existing scheduled-task mechanism (requires elevation/Administrator; do not retry from a medium-integrity shell) or run a supervised start. Keep the "missing only, no reset cursors, no replay, no release holds" behavior.
- Add a hung-process/health watchdog for gateway/dispatcher: detect stale locks, `AMBIGUOUS_BLOCKED`, cursor lag, and last-log age; alert/stop rather than auto-clear an ambiguous latch.
- Log `error.cause.code` and HTTP status for ambiguous sends; separate pre-dispatch vs ambiguous; log duplicate-risk checks.
- Add bounded retries for confirmed pre-dispatch network failures; no automatic retry on ambiguous; bounded EPERM/EBUSY/EACCES rename retries per the runbook draft.
- Add tests: pre-dispatch retry, ambiguous non-retry, rename retry/exhaustion, post-send persistence ambiguity, duplicate settlement.
- Rollback: disable task/revert code; no data rewrite. Blast radius: global comms; a watchdog must not auto-heal ambiguous state.

### 4.6 Docs cleanup (low risk, separate)

- Update `START.md` section 1 with a supersession banner: `w3:p3` retired; current PM is Cloudroom Main Command VISION.
- Update `CURRENT-OPERATING-CONTRACT-2026-11-30.md` example generation 4 -> 6, or add a note that the live JSON generation is authoritative.
- Mark `OPERATIONS-LEDGER-20261207.md` / `LESSONS-LEARNED-20261207.md` as historical/untracked; do not use them as current ledger authority.
- Replace/augment `DRIFT_INVENTORY_2026-11-07.md` with a current drift run; note the 2026-11-07 file is point-in-time.
- Correct the doc paths (`docs/ROOM_PROTO...`, `docs/operations/proposals/...`) and the `verifyMirror` reason field.
- Add a current comms status/ownership note: gateway owner, dispatcher owner, watchdog tasks, recovery authorization, and the distinction between Room ledger and narrative ops ledger.

Rollback: revert doc edits; no runtime. Blast radius: documentation only.

### 4.7 Verification acceptance (after any proposal)

- Ledger: `ledger-epoch verify/health` current epoch 0 failures; `readRoomSnapshot` OK; mirror SHA/DB match; no new failures; historical 8,304 preserved.
- Gateway: status Preflight PASS, lock HELD, Relay HEALTHY, cursor == head, failure/progress null; log delivery lines; one labeled Room message delivery; no new ambiguous latch.
- Dispatcher: dry-run/once passes; checkpoint advances; held count reviewed; no legacy `herdr` errors; one labeled wake/readback; stale locks cleared only when PIDs dead.
- Watchdog: task enabled/next run; hung-process detection works in a safe test (do not kill production processes); alert path tested.
- Rollback tested in a non-production window if possible; otherwise documented manual rollback.

## 5. Unknowns, assumptions, and needs

**UNVERIFIED**
- Whether #21829 was pre-send or partially/fully sent. No `error.cause.code`, HTTP status, or Telegram message ID; `sentChunks: 0` is current-latch evidence only.
- Whether a prior successful recovery/duplicate of #21829 exists in the controller/recovery audit. Not checked; a stale-state overwrite could re-latch an already-delivered sequence.
- The cause of the gateway `getUpdates` `fetch failed` (DNS/TLS/rate/token/network); logs lack HTTP status/cause.
- The dispatcher's immediate stop cause; no exit/crash log; last lines were normal; process absent.
- Whether the 464-sequence backlog includes actionable items, CC context, or already-handled items; the gateway/dispatcher are not running to reconcile live.
- Whether `pm-reporting/reporting-state.json` exists elsewhere and is `planned_shutdown`; only a test fixture was found.
- Which dispatcher state directory is authoritative (default one-shot 19,636 vs codex-live 20,251); the keeper uses codex-live, but the default one-shot is a separate run.
- Whether the installed `hc 0.1.23` port can fully replace `herdr agent list/prompt` without a compatibility adapter; the CLI lacks `agent`, so an adapter or compatible Herdr is needed.
- Whether any inbox/legacy record was manually handled; not authoritative and not audited.

**Assumptions**
- The gateway status's "standing Founder authorization #11067–#11068" is quoted from the status text; this diagnostic did not execute recovery and still requires explicit approval.
- The current operating contract (2026-11-30) is the operating authority; the 2026-12-07 ledger/lessons are historical narrative.
- `readRoomSnapshot`/SQLite are the sanctioned current-Room reads; `room.jsonl` is the mirror, not the ledger of record.

**Needs**
- Explicit approval for gateway latch recovery, dispatcher adapter/restart, task enablement/watchdog changes, and doc cleanup.
- Duplicate/audit evidence for #21829 before any replay; Telegram-side proof if available.
- The current reporting-mode owner/file and the dispatcher stop log/exit code.
- If a Room post is needed, tell Mustarq; this report is not a Room post and does not claim the vision Room identity or lease.

**Non-goals / not done**
- No restart, state edit, lock removal, task enable, credential change, production change, commit, push, merge, deploy, Room post, or direct seat contact.
- No claim that the ledger is corrupted; no claim that #21829 was definitely sent or not sent; no claim that the dispatcher stop cause is known.

## 6. Key evidence commands/results

| Check | Command / artifact | Result |
|---|---|---|
| Authority | `room-authority.json` | sqlite, owner VISION, maintenance false, generation 6 |
| Guard inspect | `node room-recovery-guard.mjs inspect` | ok false; MAINTENANCE_FENCE_REQUIRED; expected head 21,539 vs actual 22,292 |
| Ledger verify | `node protocol/v1/ledger-epoch.mjs verify` | current 12,549/0; historical FAIL_PRESERVED seq 8,304 |
| Ledger health | `node protocol/v1/ledger-epoch.mjs health` | current PASS; projectionSync NOT_ASSESSED_BY_THIS_CHECK |
| Snapshot | `readRoomSnapshot` | 22,252 records / 22,292 tail / SHA match / 22,264 lines |
| Mirror | `verifyMirror` | ok true; SHA matches; reason field misleading |
| Duplicates | SQLite query 20252–22292 + historical scan | 2,041 rows; 1,404–1,413 10 seqs/11 extra; 183 nullSeq |
| Dispatcher state | `state/room-dispatch-codex-live/room-dispatch.json` | lastSeq 20251, 13 delivered, 6 held |
| Dispatcher default | `state/room-dispatch.json` + log | last seq 19636, checkpoint 19635, 140 held, log 2026-12-07T10:37:36Z |
| Gateway status | `start-starq-bot-if-needed.ps1 -Status` / supervisor status | Preflight PASS, lock STALE 91104, AMBIGUOUS_BLOCKED #21829, cursor 21828, head 22292 |
| Gateway state/log | `logs/starq-bot-gateway-state.json` / log | #21829 ambiguous, sentChunks 0, failedAt 18:56:20.261Z; last log 2026-12-06T06:53:06Z |
| Tasks | `Get-ScheduledTask` | both keeper/logon Disabled; last runs 25/11 and 29/11 |
| Processes/PIDs | `tasklist`/`Get-Process` | no gateway/dispatcher/supervisor; 91104/28080/16364/33156 dead |
| hc | `hc --version`, `hc ls`, `hc agent list`, file check | 0.1.23; t13/t14/t17/t18; `agent` unrecognized; `herdr`/0.9.5 path absent |
| Git | `git status/branch/HEAD` | branch/HEAD as above; dirty START.md; untracked ledger/lessons/brief/ops-room |

No secrets were read or printed. Credentials were checked only as boolean availability in runtime status (`hasToken`, `hasUser`, `hasChat`), not values.

## 7. Files/references

- Report: `ops-room/comms-troubleshoot-20261211.md`
- Current operating contract: `docs/operations/CURRENT-OPERATING-CONTRACT-2026-11-30.md`
- Room protocol: `docs/ROOM_PROTO_1_ACTION_REQUIRED_SEMANTICS.md`
- Latch runbook (DRAFT): `docs/operations/proposals/STARQBOT_OUTBOUND_LATCH_RUNBOOK_DRAFT_20261113.md`
- Drift inventory (historical): `docs/reconciliation/DRIFT_INVENTORY_2026-11-07.md`
- Ledger/recovery tooling: `room-recovery-guard.mjs`, `protocol/v1/ledger-epoch.mjs`, `protocol/v1/authorityPolicy.mjs`
- Live state: `agent-comms/sqlite/room.db`, `agent-comms/room.jsonl`, `agent-comms/locks/room-authority.json`
- Gateway/dispatcher: `agent-comms/scripts/starq-bot-gateway.mjs`, `gateway-supervisor.mjs`, `keep-starq-comms.ps1`, `start-starq-bot-if-needed.ps1`, `room-dispatcher.mjs`
- Runtime artifacts: `agent-comms/logs/starq-bot-gateway-state.json`, `agent-comms/logs/starq-bot-gateway.log`, `agent-comms/state/room-dispatch*.json`, `agent-comms/locks/starq-bot-gateway.lock`

The assignment's short paths were slightly off: `ROOM_PROTO_1...` is at `docs/`, the latch runbook is at `docs/operations/proposals/`, and the drift inventory is at `docs/reconciliation/` (the requested drift path is correct). No secrets are included in this report.

## 8. Close

No fixes executed. No restart. No Room post. No self-close. The comms report is written to `ops-room/comms-troubleshoot-20261211.md`. Awaiting explicit approval for any live change. If you want the team to see this, tell Mustarq; I have not claimed a vision Room identity or lease.
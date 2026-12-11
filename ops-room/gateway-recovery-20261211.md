# Gateway recovery — 2026-12-11 (mandate §3)

Status: COMPLETE and verified. Gateway left in normal healthy state.
Owner: t1p (gateway execution). Backup owner: t1r (ledger/backup).

## Executed sequence and exact outputs

### Step 2 — supervisor status only
Command: `node scripts/gateway-supervisor.mjs --status`
Output (key):
```
Preflight status: PASS
epoch: epoch-3-post-room-incident-2026-10-18, checked 12558, failureCount 0
state.roomLastSeq: 21828
roomHeadSequence: 22301
Safety Hold: NONE (Clear)
Authoritative Lock: STALE (pid=91104)
Relay Health: AMBIGUOUS_BLOCKED - ... #21829 ...
```
Process check: no node gateway/supervisor/wrapper running. Lock PID 91104 DEAD.

### Step 3 — clear ONLY #21829 via guarded single-sequence path
First attempt:
```
node scripts/gateway-supervisor.mjs --recover-batch 1 --confirm-duplicate
[SUPERVISOR] ... BATCH RECOVERY BLOCKED: supervisor lock is stale; permit left unchanged
```
Stale dead-PID mutex released (PID 91104 confirmed DEAD):
```
node scripts/gateway-supervisor.mjs --release-lock
Authoritative lock file cleared manually (mutex only; safety hold untouched).
```
Retry:
```
node scripts/gateway-supervisor.mjs --recover-batch 1 --confirm-duplicate
[SUPERVISOR] ... BATCH RECOVERY (max=1)
[SUPERVISOR] ... lock acquired successfully (pid=28596)
[SUPERVISOR] ... Spawning direct batch recovery child (range #21829..#21829, max=1, confirmDuplicate=true)...
2026-12-11T13:16:25.503Z starq-bot-gateway starting — allowed_user_id=790631400
2026-12-11T13:16:28.119Z outbound batch recovery delivered 1 record(s) up to #21829; stopping
[SUPERVISOR] ... child exited cleanly (code=0); cursor advanced to #21829.
[SUPERVISOR] ... Single batch recovery complete; releasing authoritative lock.
[SUPERVISOR] ... lock released cleanly (pid=28596).
```
After: `roomLastSeq=21829`, `outboundProgress=null`, `outboundFailure` still carried the old 21829 ambiguous record (cleared on the next successful delivery), retries 33 last 21829.

Note: the batch path logs a summary (`delivered 1 record(s) up to #21829`) and advances the cursor, but emits no per-message `delivered record #21829` line. The readback is the batch summary + cursor advance; there was no duplicate and no second attempt.

### Step 4 — start supervisor via approved wrapper
```
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start-starq-bot-if-needed.ps1
starq-bot authoritative wrapper started
```
Supervisor PID 25620 (parent 21544), gateway child PID 34288; lock PID 25620 acquired 2026-12-11T13:32:35Z.

### Step 5 — deliver eligible backlog, verify per-message readback
Backlog drained 21,829 → 22,303 over ~22 minutes (~0.6 records/s), with polling at 5-60s intervals.

Final log readback (Python parse of `logs/starq-bot-gateway.log`, deliveries with timestamp >= 2026-12-11T13:16):
```
delivered records since 13:16: 474
min/max seq: 21830 22303
duplicates: []
missing in 21830..22303: 0 []
21828 in post-13:16 deliveries: False
21829 per-message lines: 0
batch summary lines:
  2026-12-11T13:16:28.119Z outbound batch recovery delivered 1 record(s) up to #21829; stopping
last 3 delivery lines:
  ('2026-12-11T13:53:27.410Z', 22301, 'ee7bbee3')
  ('2026-12-11T13:53:33.615Z', 22302, '114f21ea')
  ('2026-12-11T13:53:56.371Z', 22303, 'd5cac701')
```
474 = every integer from 21,830 through 22,303, no gaps, no duplicates. #21828 was not replayed. #21829 was delivered exactly once by the batch (summary line), not re-delivered later.

### Step 6 — leave verified normal
Final status:
```
Preflight status: PASS
epoch checked 12560, failureCount 0
roomLastSeq: 22303
roomHeadSequence: 22303
Safety Hold: NONE (Clear)
Authoritative Lock: HELD (pid=25620, host=Mustarq)
Relay Health: HEALTHY - Relay cursor and transport healthy
```
Final state: `roomLastSeq=22303`, `outboundProgress=null`, `outboundFailure=null`, retries 33 last 21829.

Transient gateway log line since 13:16: `2026-12-11T14:00:02.315Z getUpdates failed fetch failed` — one inbound poll fetch blip, recovered; no outbound failure, no latch, health HEALTHY. The log also contains 916 Room-bus ingress lines from other agents ("Failed to post to room...", "current Room epoch verification failed (N failures)") — not gateway outbound failures.

## Backup / rollback
- Pre-recovery backup (t1r): `backups/20261211T1235Z` — VACUUM INTO self-contained SQLite snapshot; room.db 144,359,424 B sha 7754283e…; room.jsonl 56,957,382 B sha a7c45518…; at observation lines 22,273 / records 22,261 / head 22,301; mirror↔DB delta 0; integrity ok; no sidecar issues.
- Pre-recovery gateway state hash 66a03cdd…; roomLastSeq 21,828; #21829 ambiguous.
- No rollback was needed.
- Rollback path if required: stop supervisor (supervisor `--stop` / wrapper stop), restore gateway state/log/lock from 1235Z (targeted), re-latch #21829. A full ledger restore from 1235Z would discard post-1235Z Room appends (22,302/22,303 and later) and is not preferred without PM approval.

## Constraints honored
- No ledger write by t1p; the ledger advanced only via normal Room appends (backup observation 22,261 records → final 22,303).
- No direct `starq-bot-gateway.mjs --status/--help` start; only `gateway-supervisor.mjs --status` and the approved `start-starq-bot-if-needed.ps1` wrapper.
- #21828 not replayed; #21829 recovered once via the guarded single-sequence path.
- Dispatcher defaults 19635/140 not touched.
- No secrets/credentials in this report.

## Residual risks / notes
1. Batch path logs a summary rather than a per-message line for #21829; delivery is evidenced by the summary + cursor advance, with no duplicate/second attempt. If PM requires a per-message line for #21829 specifically, that is a log-format gap, not a delivery gap.
2. Live head at final is 22,303 vs backup head 22,301: two newer records were delivered during catch-up, as normal backlog catch-up (the mandate's 22,301 was the backup-time head).
3. Supervisor/gateway left running (normal). To stop: supervisor `--stop` / wrapper stop. No stop was performed because the mandate step 6 says leave verified normal.
4. No rollback performed; pre-recovery backup remains available.
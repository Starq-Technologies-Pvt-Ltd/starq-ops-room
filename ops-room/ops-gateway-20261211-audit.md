# Ops Gateway / Telegram — Latch, Retry, Duplicate, Watchdog & Reporting-Gate Audit

Date: 2026-12-11 (MVT, UTC+05:00)
Seat: Ops Room Gateway / Telegram Engineer (prepared for Ops Room PM VISION, t18)
Root: D:\StarqTech\agent-comms
Repo: D:\StarqTech\starq-ops-room (branch vision/room-recovery-utility-20261203 @ a750910)
Status: PREPARED — read-only audit. No replay, no latch clear, no state edit, no restart, no lock removal, no Room post, no commit/push/merge/deploy.
Authority: routine read-only audit within delegated scope. Any execution needs PM/Mustarq decision (T2/T3). No secrets read or printed; credential presence only as boolean runtime flags.

## 1. Scope and limits

In scope: StarqBot/Telegram gateway state/log/lock; #21829 latch/retry/duplicate audit; watchdog/reliability gaps; reporting-gate check.
Out of scope: dispatcher adapter/restart and held-item disposition (ops-dispatcher), ledger writes/repair (ops-ledger), repo commits/pushes/merges (ops-repo), Hoadhaa/StarqERP/Platform Alpha, production/credential changes, Room posts without a PM identity/lease.

Baseline used: ops-room/comms-troubleshoot-20261211.md and project-execution-plan-20261211.md (Phase 1/2/4/6). This report supersedes any inference in the diagnostic where the live log shows a different timestamp (see §10).

## 2. Backup manifest (before any remediation)

Path: D:\StarqTech\starq-ops-room\ops-room\backups\20261211T1430-gateway-pre-recovery\manifest.json
Copies verified byte-identical to source (SHA-256 match, all true):

- logs/starq-bot-gateway-state.json — 65,891 B — sha256 66a03cdd5adedacef53a2e1ed1e8bb5041a84cac1f34f362cdc471e0b7dbee20
- logs/starq-bot-gateway.log — 4,354,663 B — sha256 139b7bc54a4b1665cc01f64790a66d84569080646e41ee5e27df89c9dcca5e66
- logs/starq-bot-gateway-wrapper.log — 11,660,275 B — sha256 b48559f7802078d06458b8232743c35c08ee6bf51b30bf2f482af6bb01111874
- locks/starq-bot-gateway.lock — 187 B — sha256 db7f44ba0e92bdc42a40c61eb631f150d9b8aa64f956e369cc1d8a1bebd82a67
- locks/room-authority.json — 86 B — sha256 47d27739ff86bdc3d885512f20496ab29ee6dc39d8dafb7faa13ee94fd862643

No edits made to source artifacts; backup only.

PM-directed backup (canonical, 2026-12-11T16:30:00Z): D:\StarqTech\agent-comms\backups\20261211T163000Z\ — manifest.json, locks/, logs/, protocol/, state/, room.db (145,117,184 B), room.jsonl (56,931,669 B). This is the full-room backup; the targeted gateway backup above is supplementary for the gateway state/log/lock only.

## 2b. Live head/record count (updated after PM note, 2026-12-11)

- room.jsonl: 22,253 parsed lines, max brokerSequence 22,293.
- room.db: lines 22,265; records 22,253.
- Delta vs the diagnostic: head 22,292 → 22,293; records 22,252 → 22,253. One new Room record arrived after the diagnostic (a direct write, not a gateway delivery; no gateway activity observed). #21829 remains ambiguous; no replay/clear has been performed.
- Later re-read (after the PM event correction): room.jsonl 22,254 parsed lines / max brokerSequence 22,294 (receivedAt 2026-12-11T11:53:55.591Z); room.db lines 22,266 / records 22,254; 12 malformed lines (historical, unchanged). Two further appends (22,293, 22,294) arrived after the 11:29:28Z backup.

## 2c. Ledger/backup verification (read-only, skill-aligned)

- PM backup manifest D:\StarqTech\agent-comms\backups\20261211T163000Z\manifest.json: createdUtc 2026-12-11T11:29:28.209Z, fileCount 11, listed 11. Self-check: 11/11 files match manifest SHA-256 and byte size. It is a logical SQLite backup (node:sqlite DatabaseSync.backup, read-only source), not a raw file copy.
- Unlisted entries in the backup dir: manifest.json (expected), room.db-shm 32,768 B (runtime shared memory; not required for restore), room.db-wal 0 B (empty WAL; harmless per SQLite rules). No hot journal / non-empty WAL.
- Metadata defect: manifest records the room.db source as D:\StarqTech\agent-comms\room.db, but the live/authoritative DB is D:\StarqTech\agent-comms\sqlite\room.db. The backup file verifies; the manifest source path is wrong and should be corrected in any re-issued manifest.
- Backup point-in-time: lines 22,264 / records 22,252 / head brokerSequence 22,292. Live at audit: lines 22,266 / records 22,254 / head 22,294. Backup is 2 records/2 sequences behind by design (appends 22,293, 22,294 after 11:29:28Z) — not drift; re-take a backup before any restore/recovery at current head.
- Live room.jsonl: 56,935,585 B (SHA d36c5a18…) vs manifest 56,931,669 B (bf4ae998…) — grew 3,916 B after the backup; expected append, not corruption.
- Malformed lines: 12 in both backup and live (historical discontinuity); no new malformed lines. Live PRAGMA integrity_check: ok.
- PID namespace: Windows process liveness was verified with Get-CimInstance (Windows); WSL/MSYS ps is a different namespace and is not evidence for Windows PIDs.

## 3. Live gateway status (read-only)

Command: powershell -File scripts/start-starq-bot-if-needed.ps1 -Status (read-only status path; it does not start the gateway).

Observed:
- Preflight status: PASS; epoch epoch-3-post-room-incident-2026-10-18, checked 12,549, failureCount 0.
- Safety Hold: NONE (Clear).
- Authoritative Lock: STALE (pid=91104); lock file: {pid 91104, host Mustarq, instanceId starq-bot-gateway-authoritative, acquiredAt 2026-12-04T21:58:14.971Z}.
- Relay Health: AMBIGUOUS_BLOCKED — "Outbound delivery stopped on ambiguous sequence #21829; standing Founder authorization granted (#11067-#11068), run with --confirm-duplicate to reconcile".
- roomLastSeq 21828; roomHeadSequence 22,292 (cached in state; live Room head is 22,294 as of 2026-12-11T11:53:55.591Z — see §2b/§2c); updateOffset 32,613,350; knownChatId 790631400 (booleans only; token/user/chat not printed).
- Room head independently confirmed: max brokerSequence in room.jsonl = 22,294 (22,254 parsed lines; room.db records 22,254 / lines 22,266).

## 4. Latch audit — #21829

State (logs/starq-bot-gateway-state.json):
- outboundProgress: sequence 21829, status ambiguous, chunkCount 1, sentChunks 0, pendingChunkIndex 0, lastError "sendMessage threw: fetch failed".
- outboundFailure: sequence 21829, status ambiguous, error "sendMessage threw: fetch failed", failedAt 2026-12-05T18:56:20.261Z, consecutiveFailures 1, backoffMs 1000.
- roomLastSeq 21828; updateOffset 32,613,350.
- outboundRetryAttempts: 32 entries, all status "confirmed"; none for 21828 or 21829; last #21596 confirmed 2026-12-04T18:13:58.985Z.

Log (logs/starq-bot-gateway.log), key lines:
- 2026-12-05T18:55:51.722Z delivered record #21828 (72ed0d85) to Founder Telegram in 1 chunk(s); cursor advanced.
- 2026-12-05T18:56:20.263Z sendMessage threw for chunk 0: fetch failed; marked ambiguous.
- 2026-12-05T18:56:20.264Z outbound failure latched for current process: sendMessage threw: fetch failed (marked ambiguous).
- 2026-12-06T01:15:37.756Z/06:53:06.834Z refusing delivery: ambiguous progress for #21829 requires explicit Founder duplicate authorization.
- 2026-12-11T11:32:34.802Z/806Z same refusal (attributed Event B, QA t1t; see §7).
- No "delivered record #21829" line; no message_id for #21829 in the main or wrapper log (grep counts 0).

Room (SQLite room.db, lines table):
- brokerSequence 21828: exactly 1 record; eventId 72ed0d852d3e3e7c2af1e5a1e07a227ac4e76510c1969df45502022f18a7de83; recordHash 1ae81f4a6a527d722bfa7895bdba1d98930d1b479c9c2e75a9c82cf5f2eb303e; receivedAt 2026-12-05T18:55:33.249Z.
- brokerSequence 21829: exactly 1 record; eventId 8e5702f7e3c63c1a7e2e7a2fc4551ee590c550a1c92a16091f0f95696fcc27c5; recordHash 4fb93c76d02a6ef2f8c4e0e4dfd38aae23573668defc4cb9dc5dbd3af3f63b93; receivedAt 2026-12-05T18:56:03.892Z.
- The state's eventId/recordHash for 21829 match the Room record exactly.
- eventId 8e5702f7... occurs once in room; no duplicate record for 21829.
- tg_outbound: 0 rows. tg_inbound: 0 rows. tg_audit: 1 row. No Telegram outbound registry entry for 21829.

Controller/recovery audit (state.optionBAudit):
- 221 entries, all kind "controller"; actions: preflight 50, stop 50, alert-dedup 43, recovery 19, restart 19, still-ambiguous 18, lock-wait 15, alert-failed 5, alert 2.
- Coverage: 2026-11-25T23:05:00.634Z through 2026-11-29T18:05:03.058Z only.
- 0 entries with sequence 21829 (the 12-05/06 outage is outside this audit's coverage).

Latch conclusion:
- L1 ambiguous at #21829 is CONFIRMED in state/log/Room; gateway stopped; latch prevents dispatch; no retry on ambiguous by design.
- #21828 is CONFIRMED delivered (log line + cursor advanced to 21828).
- #21829 pre/mid-send status is UNVERIFIED. sentChunks 0 is current-latch evidence only; it does not prove the chunk was never delivered (a lost response is indistinguishable in these artifacts). No error.cause.code, HTTP status, or Telegram message ID was recorded for the send.
- The 464-sequence gap (21,829→22,292) is an undelivered backlog, not proven silent drop.

## 5. Retry assessment

- No automatic retry on ambiguous; the last retry for 21829/21828 is none. Historical retries: 32, all "confirmed" prior ambiguities, last #21596 (2026-12-04T18:13:58Z) with a Telegram message ID.
- Batch recovery guard (gateway-supervisor.mjs / gateway): ambiguous progress requires explicit --confirm-duplicate; refuses if progress.sentChunks >= chunkCount (already sent all chunks); refuses if a retry attempt for the target is already recorded unless a retryIntent is supplied; one-shot supervised start permits bind sequence/eventId/recordHash/permitId/lock SHA-256/supervisor PID and are single-use with a hashed consumed archive. These are fail-safe gates; they do not themselves prove delivery.
- Implication: a replay is blocked by design until an explicit duplicate decision; a no-resend settlement needs a proof artifact instead.

## 6. Duplicate assessment

- Room: exactly one 21829 record; eventId occurs once; no duplicate rows; no tg_outbound entry.
- Controller audit: no 21829 entries, but coverage ends 2026-11-29T18:05Z, so absence is NOT proof for the 12-05/06 window.
- Logs: no delivery line and no message ID for 21829; only refusals. Wrapper log: no "delivered record #21829".
- Telegram-side proof: not obtainable from local artifacts without an API call with the bot token (not used; no secrets read). The gateway has no local search-by-message feature evidenced.
- Conclusion: duplicate vs non-duplicate for #21829 is UNVERIFIED. Cannot rule out that #21829 was delivered before the latch (lost response), and cannot rule out non-delivery. Do not use sentChunks 0 alone.

## 7. Watchdog / reliability

Processes/locks:
- No node/gateway-supervisor/room-dispatcher process with a starq/gateway command line at check time (Get-CimInstance). PIDs 91104 (gateway lock), 28080/16364 (dispatcher locks, per diagnostic) are dead/not present.
- Log last write 2026-12-11T11:32:39.881Z; no live writer now.
- Stale gateway lock 91104 remains; stale dispatcher locks are ops-dispatcher scope.

Scheduled tasks (Get-ScheduledTask):
- StarqTech-Comms-Keeper-Periodic: Disabled (last run 2026-11-25 22:53:58 per diagnostic).
- StarqTech-StarqBot-Logon: Disabled (last run 2026-11-29 08:28:45 per diagnostic).
- StarqTech-OptionB-Controller: Disabled.
- StarqTech-OptionB-OutcomeWatch: Disabled.
- StarqTech-Nitro-Monitor: Ready.

Keeper logic (scripts/keep-starq-comms.ps1 header): "Starts only what is not running; never restarts a healthy process, resets a cursor, replays history, releases a safety hold or takes a lease." So it will not recover a hung/latched gateway and will not clear an ambiguous latch — a known reliability gap (confirmed in code, not just the diagnostic).

Supervisor behavior (logs/starq-bot-gateway-wrapper.log): bounded restart loop on 12-06 — attempt 85 spawned 06:52:43; each child detected 85–87 consecutive transport failures and ambiguity on #21829, stopped, and reconnected. It restarts on transport failure but cannot resolve ambiguity; it re-latches and refuses. Not a recovery for #21829.

Health masking (getRelayHealth, scripts/starq-bot-gateway.mjs ~lines 300–330): AMBIGUOUS_BLOCKED is checked before STALE_CURSOR, so while latched the status shows AMBIGUOUS_BLOCKED and does not surface the 464-record cursor lag. Health can mask cursor lag behind the ambiguous flag.

Logging gaps:
- getUpdates failures today include HTTP 429 (Too Many Requests) and 502 (Bad Gateway) with codes, but the #21829 sendMessage failure has no cause code/HTTP status.
- Pre-dispatch vs ambiguous is not separated in the send log; no duplicate-risk check logging; no hung-process/age watchdog for gateway/dispatcher; stale-lock detection exists only in the keeper/start script, not a continuous watchdog.
- Two dispatcher state directories exist (default one-shot 19,636/140 held vs codex-live 20,251/6 held) — ops-dispatcher scope, noted as a duplication/reliability risk.

Log activity today — attributed (PM correction 2026-12-11):
- Event A: 2026-12-11T11:29:47.727Z–11:30:10.204Z — PM t18 `--status` attempt (PM owns it). Both gateway starts were short-lived, refused at #21829, and made no state/delivery/cursor/retry change; both stopped; no process remains.
- Event B: 2026-12-11T11:30:52.906Z–11:32:34.802Z — QA t1t `--help` invocation. Same outcome: refused at #21829, no state/delivery/cursor/retry change, stopped, no process.
- My earlier "unattributed 11:31:23–11:32:39Z" window is QA Event B. My earlier "PM did not run --status" is superseded by Event A. The 409 getUpdates conflicts in both events are consistent with two short-lived pollers/attempts and Telegram's single-poller guard.
- Constraint adopted (PM direction): no `node starq-bot-gateway.mjs --status`; use only `start-starq-bot-if-needed.ps1 -Status` or `gateway-supervisor.mjs --status`. Neither spawns a gateway (supervisor --status is read-only preflight), but the PM has directed that no direct gateway invocation be used.

## 8. Reporting-gate check

- Gateway/supervisor scripts contain no reporting gate and no read of a reporting-state file; the gateway status does not report a gate. (grep for "reporting" in scripts/*.mjs/*.ps1: no hits.)
- No pm-reporting/reporting-state.json found in D:\StarqTech\agent-comms, starq-ops-room, or 00_STARQ_HQ (bounded search). No test fixture found in those roots.
- Historical only: inbox mirror notes (2026-11-20) say "reporting-state active" for a prior gateway restoration (#19603–#19645). That is a copied Room message, not a live state file.
- Conclusion: live reporting-gate status is NOT PRESENT / UNVERIFIED. Cannot assert planned_shutdown is or is not set. If a planned_shutdown exists elsewhere, lifting it requires explicit authorization and restoring the prior mode on rollback. Owner/file must be confirmed by the PM/operator; this is outside the gateway root.

## 9. Proposed recovery options (NOT executed — for PM/Mustarq decision)

Common preconditions for any execution: PM/Mustarq decision; gateway stopped and owning the authoritative lock (or a verified single instance); fresh backup (manifest above); keep roomLastSeq 21828; no Room rewrite; no commit/push/merge/deploy; no secrets in reports; rollback ready.

Option A — no-resend cursor settlement (only if proof shows #21829 was delivered):
- Proof artifact binding sequence/eventId/recordHash/chunksConfirmed/confirmedBy/authorizationRef/canonical Room record; dry-run first; commit in a controlled window; verify cursor advanced, latch gone, no new retry, backlog audit zero gaps; mark any residual uncertainty UNKNOWN. No replay.

Option B — controlled replay (only if proof shows not delivered, or explicit duplicate authorization after risk acceptance):
- Use the existing one-shot supervised-start permit or batch recovery with explicit --confirm-duplicate (never blind); back up state; clear outboundFailure/outboundProgress while keeping roomLastSeq 21828; remove stale lock only if PID 91104 is dead; start the existing supervisor (no new script); verify log delivery line for #21829, cursor == head (22,292), failure/progress null, Preflight PASS / lock HELD / Relay HEALTHY; post one clearly labeled Room message and confirm its delivery line; no new ambiguous latch.
- Rollback: stop gateway; restore timestamped state backup; re-latch/stop; do not advance cursor past an undelivered record; if a duplicate occurred, record proof and do not resend; settle per Option A.

Option C — keep latch (default if proof is absent or the decision is unresolved):
- Do not replay/clear. Restore only the gateway process to a latched/stopped state, not a replay. Escalate to Mustarq with this report. Backlog remains undelivered but not duplicated.

Explicitly not done: --confirm-duplicate, any state edit, lock removal, restart, Room post, commit/push/merge/deploy.

## 10. Evidence discrepancies and unknowns

1. Diagnostic recorded #21828 delivered at 2026-12-05T18:56:19.911Z. The gateway log shows 2026-12-05T18:55:51.722Z. The log line is primary; the diagnostic timestamp appears to be a misread of the adjacent 18:56:20 failure/exit lines. Recommend correcting the diagnostic/report.
2. #21829 true pre/mid-send status: UNVERIFIED (no cause code, HTTP status, or message ID; sentChunks 0 is latch-only).
3. Controller audit coverage ends 2026-11-29T18:05Z; absence of 21829 entries is not evidence of no recovery attempt during 12-05/06.
4. Today's log activity is attributed: Event A (PM t18, 2026-12-11T11:29:47.727–11:30:10.204Z) and Event B (QA t1t, 11:30:52.906–11:32:34.802Z). Both short-lived, both refused at #21829, no state/delivery/cursor/retry change, both stopped, no process remains. My earlier "unattributed 11:31:23–11:32:39Z" window was Event B; my earlier "PM did not run --status" is superseded by Event A.
5. tg_outbound/tg_inbound/tg_audit are empty/1 row — no Telegram registry record for 21829; absence of a registry is not proof of non-delivery.
6. Reporting-gate live file not found; status UNVERIFIED/NOT PRESENT.
7. Dispatcher stop cause and held-item disposition are ops-dispatcher scope; not assessed here.
8. Head/records moved during the session: 22,292/22,252 → 22,293/22,253 after the PM note → 22,294/22,254 after the 11:53:55.591Z append. Two direct Room writes, not gateway deliveries. The gateway status still reports roomHeadSequence 22,292 because it reads the cached state, not the live Room tail; the live Room head is 22,294.

## 11. Blockers / needs (for PM t18)

1. PM/Mustarq decision: Option A (proof required), Option B (explicit duplicate authorization), or Option C (keep latch).
2. Telegram-side proof or Founder confirmation of #21829 — the only reliable way to resolve pre/mid-send; otherwise UNKNOWN.
3. PM identity/lease before any Room post; none established, and no PD/vision identity or lease is claimed.
4. Reporting-gate owner/file confirmation (planned_shutdown unknown).
5. Confirm Events A/B left no state/delivery/cursor/retry change and no process before any restart (both reported refused/stopped; re-verify at execution time).
6. Dispatcher stop cause/held items — route to ops-dispatcher (out of scope here).
7. PM direction: no direct `node starq-bot-gateway.mjs --status`; use `start-starq-bot-if-needed.ps1 -Status` or `gateway-supervisor.mjs --status`. No replay/clear without PM/Mustarq decision.

## 12. Rollback per item

- Backup restore: restore timestamped state/log/lock copies from the backup manifest; verify SHA-256; re-latch/stop if a latch was cleared.
- Option B: stop gateway, restore state backup, re-latch/stop, do not advance cursor past an undelivered record; record any duplicate proof and do not resend.
- Option A: restore prior cursor/state only with the proof artifact and authorization; no rewrite of Room history.
- Docs: no runtime rollback needed; this report is additive evidence.

## 13. Limits

- No Telegram API call, no credential read, no production change, no state write, no restart, no Room post, no commit/push/merge/deploy.
- Evidence is local and read-only; absence of a record is not proof of absence where coverage gaps exist (controller audit, tg registry, the two attributed short starts).
- This report does not close the #21829 delivery question and does not self-close anything.

## 14. PM direction incorporated (2026-12-11, t18)

- Current head: 22,294 / 22,254 records (room.db lines 22,266; 12 historical malformed lines). #21829 remains ambiguous; no replay and no latch clear have been performed, and none will be without a PM/Mustarq decision.
- Canonical backup: D:\StarqTech\agent-comms\backups\20261211T163000Z\ (manifest 11/11 SHA+size verified; logical SQLite backup; point-in-time 22,292 head / 22,252 records; 2 records behind current by design). Unlisted: manifest.json, room.db-shm 32,768 B, room.db-wal 0 B (harmless). Manifest source path defect: room.db recorded as ...\agent-comms\room.db, actual ...\agent-comms\sqlite\room.db — correct on re-issue. Targeted gateway backup: ops-room/backups/20261211T1430-gateway-pre-recovery/ (5 artifacts, hashes verified).
- Today's gateway starts are attributed: Event A PM t18 11:29:47.727–11:30:10.204Z; Event B QA t1t 11:30:52.906–11:32:34.802Z. Both refused at #21829; no state/delivery/cursor/retry change; both stopped; no process. My earlier "unattributed" label and "PM did not run --status" are superseded.
- Constraint adopted: no direct `node starq-bot-gateway.mjs --status`; use only `start-starq-bot-if-needed.ps1 -Status` or `gateway-supervisor.mjs --status`. No state change by me.
- This report is updated in place; no source artifact was edited, no state changed, and no Room post was made. Room posting remains pending a PM identity/lease.
# Starq Operations Room Recovery and Modernization — Execution Plan

Date: 2026-12-11 (MVT, UTC+05:00)
Project Owner: Ops Room PM VISION (seat t18, ops-room workspace)
Sponsor / sole human authority: Mustarq
Central Director: PD VISION (oversight; disengaged from day-to-day management after PM acknowledgment)
Status: PM-owned; PM Mandate 2026-12-11 §6 in execution; baseline = 2026-12-11 comms diagnostic with QA corrections D1–D5 (current head 22,293; gap 465; current epoch 12,550/0; backup 22,252/22,292). No production deploy. Project acceptance NOT ready.
Governing rules: DEC-072; current operating contract (2026-11-30); project charter (2026-12-11); ledger integrity; no PD identity/lease; no secrets.

## 1. Purpose and scope

Restore and modernize the Starq Operations Room: StarqBot/Telegram communications, automated dispatch, cross-machine routing, watchdogs and associated operational services; reconcile outstanding repository changes, delivery checkpoints and held messages; preserve ledger integrity and the existing authority framework; establish a dedicated engineering workforce within the Operations Room workspace; and maintain engineering controls, backups, rollback procedures, documentation and independent assurance under DEC-072.

Explicit exclusions: do not disrupt Hoadhaa (DEADPOOL/JARVIS/AG/CC), StarqERP (PICARD), or the Starq Platform Alpha team (Codex/Claude panes t1g/t1h). No production, credential, governance, commit, push, merge or deploy without authorization. No unlogged or destructive writes. No self-close; final acceptance is Founder-only.

## 2. Baseline — 2026-12-11 diagnostic

Communications:
- StarqBot gateway stopped and latched ambiguous at outbound #21829. Last confirmed #21828. Cursor 21828 vs Room head 22292; 464-sequence gap. #21829 pre/mid-send UNVERIFIED: fetch failed, sentChunks 0, no retry, no message ID or cause code. Last retry #21596. Log ends 2026-12-06T06:53:06Z. Keeper tasks disabled. Gateway lock PID 91104 dead.
- Dispatcher stopped/stalled. Keeper checkpoint lastSeq 20251, 6 held (20218, 20219, 20220, 20223, 20243, 20249), last log 2026-11-27T22:51:01Z. Default one-shot last seq 19636, stale checkpoint 19635, 140 held, last log 2026-12-07T10:37:36Z. Legacy herdr 0.9.5 absent; hc 0.1.23 has no agent subcommand. Stop cause UNVERIFIED; no exit/crash log. Stale locks 28080/16364, PIDs dead.
- Room active, head 22292; direct writes bypass automation.

Ledger:
- SQLite room.db authoritative; room.jsonl mirror; current epoch 12,549/0 intact; historical seq 8,304 preserved; 1,404–1,413 historical import duplicates, not current; mirror/DB SHA match. Guard expected head 21,539 vs live 22,292; recovery utility, not a health check. Ops ledger/lessons are narrative, not the ledger. Drift inventory is 2026-11-07 point-in-time.

Repository:
- Branch vision/room-recovery-utility-20261203 @ a750910, 4 commits ahead of main, no upstream, no PR; dirty (START.md modified; LESSONS-LEARNED, OPERATIONS-LEDGER, ops-manager-brief, ops-room/ untracked).
- Side branch protocol/consolidated-20261209 @ a64223c is incomplete, based on 2026-11-25 main, lacks current contract/guard; not a safe merge base.
- No commits/pushes/merges/deploys. No commit/push without explicit Founder authorization.

## 3. Dedicated engineering workforce (seats/tabs in ops-room workspace)

The PM (t18) coordinates and owns decisions. The dedicated seats are tabs in the ops-room workspace, created with focus:false so the active XPS/Hoadhaa view is not disturbed. They are separate from active seats in other divisions.

| Seat | Role | Scope | Guardrails |
|---|---|---|---|
| PM VISION (t18) | Project owner/coordinator | Governance, task assignment, decisions, escalation, evidence consolidation, final reporting | No build/merge/deploy; no PD identity/lease; no secrets; no self-close |
| ops-gateway | Gateway/Telegram engineer | Gateway state/log/lock recovery preparation; #21829 duplicate/audit; watchdog/reliability; reporting-gate check | No replay or state clear without PM/Mustarq decision; no duplicate; back up before edits |
| ops-dispatcher | Dispatcher/routing engineer | Capture stop cause; build hc adapter from legacy herdr verbs; dry-run; held-item review; single-instance restart; verify | No blind replay; no default one-shot 140 replay; no Room rewrite; stop cause first |
| ops-ledger | Ledger/recovery engineer | SQLite/mirror/guard/held-message reconciliation; backups/rollback; current drift run | No destructive/unlogged writes; no historical rewrite; SQLite authoritative |
| ops-repo | Repo/docs/reconciliation engineer | Git/branch/untracked/doc reconciliation; checkpoint/ledger narrative; current drift; proposed commit/push/merge plan | No commit/push/merge/deploy without authorization; no destructive overwrites; no secrets |
| ops-qa | Independent assurance/QA | Verify builder work with readback/log/state/checksum; evidence matrix; DEC-072 | No build or modify; builder != reviewer; no self-close; report to PM |

Actual seats created 2026-12-11: PM t18; ops-gateway t1p; ops-dispatcher t1q; ops-ledger t1r; ops-repo t1s; ops-qa t1t. All live in the ops-room workspace `spefcf01f35afbddc06ff112c648b72f81`, `focus:false`; no other-division contact. All use the default Hermes profile `vision`; they are separate terminal/session contexts, not separate Room authority identities. DEC-072 builder/reviewer independence and any PM/QA identity/lease separation require a dedicated identity/lease registration; escalate. The exploratory shell t1n and broken t1m were closed and are not workforce seats.

Do not duplicate active seats elsewhere. If a role needs more capacity, add a tab in the ops-room workspace; do not reuse Hoadhaa/ERP/Platform seats.

## 4. Execution phases

### Phase 0 — Governance/handover (PM)
1. Acknowledge ownership, delegated authority, boundaries, baseline/escalation rules, and immediate next actions in this pane.
2. Create the dedicated seats above; verify they are live and labeled; assign role tasks.
3. Establish/verify PM identity/lease. No pm-vision/ops-room PM lease was found; `vision.json` is the PD VISION lease, not PM. A dedicated PM identity/lease must be authorized/registered before any Room post. Until then, report in this pane and state that Room posting is pending identity/lease authorization. Do not claim PD/vision identity/lease.
4. Write/record this plan and the acknowledgment; maintain a decision/evidence log.
Exit: seats live; plan/ack recorded; PM identity status documented; no production changes.

### Phase 1 — Readiness and read-only audit (all engineers)
1. Back up before any change: gateway state/log/lock; dispatcher state/log/lock/checkpoints; Room SQLite snapshot/read-only copy and mirror hash; ledger epoch metadata; git status/diff/stash candidate if needed. Record hashes and paths.
2. Run current baseline audits: ledger verify/health; readRoomSnapshot/verifyMirror; duplicate/nullSeq counts; #21829 duplicate/audit; reporting gate; scheduled task states; process/PIDs; gateway status; dispatcher checkpoints/logs; git status/diff; repo branch/side-branch state.
3. Produce a readiness/audit report: what is current, what is stale, what is ambiguous, what needs a business decision, what needs escalation, rollback per item.
Exit: backup manifest + audit report; no production/state changes.

### Phase 2 — #21829 delivery decision and gateway recovery (PM/Mustarq decision; gateway engineer prepares)
1. Determine #21829 true status from gateway log/controller/recovery audit and, if available, Telegram-side proof. Do not rely on sentChunks 0 alone.
2. If proof shows already delivered: use no-resend cursor settlement with a proof artifact binding sequence/eventId/recordHash/chunksConfirmed/confirmedBy/authorizationRef/canonical Room record; dry-run first; only after gateway is down/owns authoritative lock; commit in controlled window; verify cursor advanced, latch gone, no new retry; backlog audit zero gaps; mark any uncertainty UNKNOWN.
3. If proof shows not delivered: controlled replay with explicit duplicate authorization; backup state; clear outboundFailure/outboundProgress while keeping roomLastSeq 21828; remove stale lock only if PID 91104 dead; start existing supervisor; verify log delivered #21829/cursor advanced, state cursor==head, failure/progress null, status Preflight PASS/lock HELD/HEALTHY; post one labeled Room message and confirm delivery line; no new ambiguous latch.
4. If proof is absent or the decision is unresolved: keep the latch; do not replay/clear; escalate to Mustarq; restore only the gateway process to a latched/stopped state, not a replay.
Exit: documented decision, controlled execution or deliberate continued latch, verified delivery/cursor or explicit blocked state, no duplicate, rollback ready.

### Phase 3 — Dispatcher adapter and restart (ops-dispatcher; PM supervision)
1. Capture stop cause/log/exit before restart; no blind restart.
2. Build a small adapter from legacy `herdr agent list` / `herdr agent prompt` to `hc` equivalents (`hc ls --json`/`hc get` discovery; `hc send`/`hc wait` wake), mapping live pane labels/IDs to old `w1:pN`/project/agent targets. Test `--dry-run` first.
3. Review the 6 keeper held items (20218, 20219, 20220, 20223, 20243, 20249); expire/review stale ones. Do not replay the default one-shot's 140 held items or its historical log blindly.
4. Start one controlled instance using the keeper state dir (`room-dispatch-codex-live`); advance checkpoint only after delivery confirmations; monitor `agent_not_found`, `agent_not_ready`, `SOURCE UNREACHABLE`, duplicate wakes.
5. Clear stale locks 28080/16364 only if PIDs dead; consolidate state directories and document authoritative state. Verify with `hc ls/get`, dry-run/once, checkpoint/held change, and one labeled wake/readback.
Exit: dispatcher healthy/current or documented blocked; held items dispositioned; no legacy errors; no duplicate/missed wakeups; rollback ready.

### Phase 4 — Watchdog/reliability (PM + ops-gateway)
1. Re-enable keeper tasks via existing scheduled-task mechanism (elevation/Administrator; do not retry from a medium-integrity shell) or run a supervised start. Preserve missing-only/no-reset-cursor/no-replay/no-release-holds behavior.
2. Add hung-process/health watchdog: stale locks, AMBIGUOUS_BLOCKED, cursor lag, last-log age; alert/stop rather than auto-clear ambiguous latch.
3. Log `error.cause.code`/HTTP status for ambiguous sends; separate pre-dispatch vs ambiguous; log duplicate-risk checks.
4. Add bounded pre-dispatch retries; no automatic ambiguous retry; bounded EPERM/EBUSY/EACCES rename retries per the draft runbook; tests for pre-dispatch retry, ambiguous non-retry, rename exhaustion, post-send ambiguity, duplicate settlement.
Exit: tasks/supervised start active; watchdog tested safely; logging/tests in place; rollback documented. Do not enable watchdog until gateway is stable.

### Phase 5 — Repository/docs reconciliation (ops-repo)
1. Reconcile git: current branch/HEAD, dirty files, untracked ledger/lessons/brief/ops-room, side branch 12-09 state, PR/upstream state, migration/status contradictions, legacy herdr verbs, START.md w3:p3 contradiction, contract generation 4 vs live 6, path corrections, verifyMirror reason field.
2. Prepare a reconciliation report and proposed diff/commit/push/merge plan. Do not commit/push/merge/deploy without explicit Founder authorization. No destructive overwrites; back up working tree if needed.
3. Update docs/mark historical records; run a current drift inventory; preserve history; identify duplicates/ambiguities; escalate business ambiguities.
Exit: reconciliation report/proposed diff; explicit authorization request; working tree clean or documented; no unauthorized git/network changes.

### Phase 6 — Independent verification/acceptance (ops-qa + PM)
1. Verify each item with readback/log/state/checksum; builder != reviewer; no self-close; evidence matrix; residual risks; rollback tests where possible.
2. PM consolidates; Mustarq final acceptance. Anything unresolved escalates. No claim of completion beyond verified evidence.
Exit: verification matrix; acceptance readiness; escalations/blockers explicit.

## 5. Task table (indicative)

| ID | Work | Owner | Dependency | Approval | Rollback | Evidence/acceptance |
|---|---|---|---|---|---|---|
| T0 | Acknowledge/create seats/plan/identity status | PM | None | Charter | None (documentation/seats reversible) | Seats live; plan/ack; PM identity status |
| T1 | Backups/audit/readiness | All engineers | T0 | Routine | Restore backup/stop process | Backup manifest; audit report; hashes |
| T2 | #21829 decision/audit | ops-gateway + PM/Mustarq | T1 | Business decision | Keep latch/restore backup | Decision record; proof; no duplicate |
| T3 | Gateway recovery/execution | PM + ops-gateway | T2 decision | Explicit for replay/clear | Restore backup/re-latch/stop | Status/log/state; cursor==head; one labeled delivery |
| T4 | Dispatcher adapter/dry-run | ops-dispatcher | T1 | Routine code/test | Stop/adapter revert | Dry-run; mapping; no blind replay |
| T5 | Dispatcher restart/held disposition | PM + ops-dispatcher | T4, T2 if wakes touch gateway | Explicit for restart/replay | Stop/revert/restore checkpoint | Single instance; checkpoint/held; one labeled wake; no legacy errors |
| T6 | Watchdog/task enablement | PM + ops-gateway | T3 stable | Routine/enable (elevated) | Disable/revert | Tasks/next run; watchdog test; logs |
| T7 | Repo/docs reconciliation | ops-repo | T1 | Prepare; authorization for commit/push/merge | Backup/revert docs | Diff/status; proposed plan; current drift |
| T8 | Independent verification/acceptance | ops-qa + PM | T1–T7 | None (verification) | N/A | Verification matrix; evidence; residual risks |

## 6. Escalation rules and triggers

Escalate to Mustarq (via PD VISION if needed) for:
- Any irreversible action: deletion, overwrite, production change, credential change, governance change, data destruction.
- #21829 pre/mid-send/duplicate or any unresolved delivery ambiguity requiring a business decision.
- Any material governance change: new PM identity/lease, authority framework, branch merge/release, project scope, cross-division routing.
- Any unresolved business-delivery ambiguity or acceptance gate not met.
- Any action outside delegated scope or that risks Hoadhaa/StarqERP/Platform Alpha.
- Commit/push/merge/deploy/deployment without explicit authorization.

No self-close. Builder != independent reviewer. Final acceptance is Founder-only. Evidence over assertion. No secrets in reports. No PD/vision identity/lease claim.

## 7. Verification/acceptance

- Ledger: `ledger-epoch verify/health` current 0 failures; readRoomSnapshot OK; mirror/DB SHA match; historical 8,304 preserved; no new duplicates/lost records.
- Gateway: Preflight PASS, lock HELD, Relay HEALTHY, cursor==head, failure/progress null; log delivery lines; one labeled Room message delivery; no duplicate/new latch.
- Dispatcher: dry-run/once passes; checkpoint advances; held items reviewed; no legacy `herdr` errors; one labeled wake/readback; stale locks cleared only when PIDs dead.
- Watchdog: tasks/supervised start active; hung-process detection tested safely; alert path tested; logging/tests in place.
- Repo: diff/status clean or documented; no secrets; commit/push/merge proposal explicit; current drift run.
- QA: independent evidence; builder != reviewer; no self-close; acceptance readiness with residual risks.

## 8. Communication/Room and identity

- PM reports directly to Mustarq in this pane and, when authorized, through the established Operations Room channel.
- No PD VISION/vision identity or lease is claimed. `vision.json` is the PD lease; no pm-vision/ops-room PM lease was found.
- A dedicated PM identity/lease must be authorized/registered before any Room post. Until then: pane reporting only; Room posting pending identity/lease authorization. This is a governance/escalation item for Mustarq.
- No secrets. No production/credential changes.

## 9. Immediate next actions (PM)

1. Acknowledge in this pane: ownership, delegated authority, boundaries, baseline/escalation, immediate next actions.
2. Create the dedicated seats/roles in the ops-room workspace with focus:false; verify live/labeled; do not touch Hoadhaa/ERP/Platform.
3. Assign role tasks; require read-before-send, evidence, and independent QA.
4. Run Phase 1 readiness/read-only audits; produce backup manifest and audit report.
5. Escalate #21829 delivery ambiguity and PM identity/lease to Mustarq; no replay/clear/commit/push/merge/deploy until decisions.
6. Execute only PM-authorized routine restoration; report progress/blockers/acceptance readiness; maintain decision/evidence log.

## 10. PM Mandate §6 — repository/docs execution (2026-12-11)

Mustarq's PM Mandate authorizes §6 repository/docs work: reconcile repository state and operational documentation; update `ops-room/project-*`, audits, readiness/escalation/workforce records and status; commit/push/merge as authorized for this project; preserve `a750910`, PR #6, and the incomplete side branch `a64223c`; no production deployment; QA review before publication; address the dirty worktree, `START.md` modification, untracked `ops-room/` docs, the `DRIFT_INVENTORY_2026-11-07.md` finding, and incomplete `a64223c`; do not rewrite history; report exact diff/commit/push/merge state and residual blockers.

Planned sequence: local documentation commits; independent QA review; push the recovery branch; merge PR #6 (docs-only, head `076c290`, already in the recovery branch); merge the recovery branch; preserve `a64223c` unmerged as incomplete; record the post-merge execution state. Residual blockers: project acceptance is not ready (#21829 execution/proof, dispatcher stop cause/held disposition, guard/backup metadata corrections, formal qa-ops lease record); repository/docs publication is gated on QA PASS. No production deploy.
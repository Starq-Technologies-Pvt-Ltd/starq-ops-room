# Starq Operations Room Recovery and Modernization Project — Charter

Date: 2026-12-11 (MVT, UTC+05:00)
Sponsor / sole human authority: Mustarq (Founder)
Project Owner: Ops Room PM VISION (seat t18, ops-room workspace)
Central Director: PD VISION (this operator) — central project direction, departmental coordination, strategic oversight; not day-to-day management after handover
Status: Commissioned; PM acknowledged 2026-12-11; PM Mandate issued 2026-12-11; §6 repo/docs reconciliation in execution; project acceptance NOT ready (final acceptance Founder-only).

## 0. PM Mandate addendum — 2026-12-11

Mustarq issued `ops-room/project-mandate-20261211.md` on 2026-12-11 with direct executive oversight. PM VISION (t18) operates under the dedicated Room identity `pm-ops` / lease `pm-ops-t18-20261211`; QA uses `qa-ops` / lease `qa-ops-t1t-20261211`. Seats still use the default Hermes profile `vision` as an internal context limitation, but Room identity/lease separation is resolved; `@vision` and `@mustarq` are not PM/QA identities.

Section 6 (Repository/documentation, t1s) authorizes: reconcile repository state and operational documentation; update `ops-room/project-*`, audits, readiness/escalation/workforce records and status; commit/push/merge as authorized for this project; preserve `a750910`, PR #6, and the incomplete side branch `a64223c`; no production deployment; QA review before publication; address the dirty worktree, `START.md` modification, untracked `ops-room/` docs, the `DRIFT_INVENTORY_2026-11-07.md` finding, and incomplete `a64223c`; do not rewrite history; report exact diff/commit/push/merge state and residual blockers.

The 2026-12-11 diagnostic baseline remains valid with the QA-recorded corrections D1–D5 (current head 22,293; gap 465; current epoch 12,550/0; backup 22,252/22,292). This addendum governs repository/docs publication only. Final acceptance remains Founder-only.

## 1. Purpose
Restore and modernize the Starq Operations Room: StarqBot/Telegram communications, automated dispatch, cross-machine routing, watchdogs and associated operational services; reconcile outstanding repository changes, delivery checkpoints and held messages; preserve ledger integrity and the existing authority framework; establish a dedicated engineering workforce within the Operations Room workspace; and maintain engineering controls, backups, rollback procedures, documentation and independent assurance under DEC-072.

## 2. Authority and delegation
Mustarq delegates to Ops Room PM VISION authority to:
- Establish and manage a dedicated engineering workforce within the Operations Room workspace.
- Develop the execution plan using the 2026-12-11 diagnostic report as the baseline.
- Assign, coordinate, supervise and verify engineering work independently.
- Restore StarqBot, Telegram communications, automated dispatch, cross-machine routing, watchdogs and associated operational services.
- Reconcile outstanding repository changes, delivery checkpoints and held messages.
- Maintain engineering controls, backups, rollback procedures, documentation and independent assurance under DEC-072.
- Make routine technical, operational and workforce decisions without requiring continued intervention.
- Report directly to Mustarq on progress, significant blockers, material risks and final acceptance readiness.

The PM must preserve ledger integrity and the existing authority framework. Escalate to Mustarq: any irreversible action; any unresolved delivery ambiguity requiring a business decision; any material change to organizational governance.

DEC-072 binds all seats: evidence over assertion; builder != independent reviewer; never self-close; final acceptance is Founder-only.

## 3. Operating boundaries
- Dedicated resources: use the Operations Room workspace and seats/tabs created for this project. Do not disrupt Hoadhaa (DEADPOOL, JARVIS, AG/CC), StarqERP (PICARD), or the Starq Platform Alpha team (Codex/Claude panes t1g/t1h).
- Routine restoration within the delegated scope may proceed. Irreversible actions (deletions, overwrites, production changes, credential changes, governance changes) require escalation or explicit authorization.
- Back up before changes; record rollback per item; verify after changes; do not claim a fix without evidence.
- Ledger integrity: SQLite room.db is authoritative; room.jsonl is a mirror; preserve history and identify duplicates/ambiguities; no unlogged or destructive writes.
- Do not claim PD VISION's identity or lease. Use your own verified seat identity/lease for Ops Room PM records; if a specific identity/lease is required, say so before posting. No secrets in reports.

## 4. Baseline evidence — 2026-12-11 diagnostic
Report: ops-room/comms-troubleshoot-20261211.md (434 lines, ~38 KB). Prior resume brief: ops-manager-brief-20261211.md.

Communications:
- StarqBot gateway stopped and latched ambiguous at outbound #21829; last confirmed #21828; cursor 21828 vs Room head 22292 (464-sequence gap).
- #21829 pre/mid-send is UNVERIFIED: fetch failed, sentChunks 0, no retry, no message ID or cause code.
- Dispatcher stopped/stalled: keeper checkpoint lastSeq 20251 with 6 held items; default one-shot last seq 19636 with 140 held; legacy herdr 0.9.5 absent; hc 0.1.23 has no agent subcommand; stop causes UNVERIFIED; keeper tasks disabled; stale lock/PIDs dead.

Ledger:
- SQLite room.db authoritative; room.jsonl mirror; current epoch 12,549 / 0 failures intact; historical seq 8,304 preserved; 1,404–1,413 are historical import duplicates, not current; mirror/DB SHA match.
- Recovery guard expects head 21,539 vs live 22,292; the guard is a recovery utility, not a health check. Drift inventory is 2026-11-07 point-in-time, not current.

Prior checkpoint context:
- GitHub issue #30 comment 7468439508 (2026-12-07 05:58:53Z) recorded all five acceptance gates complete; PRs #34/#35 were drafts at that checkpoint. A prior note also records them as merged on 2026-12-07; verify current state rather than trusting either.
- Ops-room git: branch vision/room-recovery-utility-20261203 @ a750910, 4 commits ahead of main, no upstream, no PR; working tree dirty (START.md modified; LESSONS-LEARNED-20261207.md, OPERATIONS-LEDGER-20261207.md, ops-manager-brief-20261211.md, ops-room/ untracked).
- Side branch protocol/consolidated-20261209 @ a64223c is an incomplete branch based on 2026-11-25 main; not a safe merge base.
- The repo is a documentation/recovery/proxy sandbox, not a live operations system; live Room data is not in the repo.

## 5. Organizational structure
Mustarq (Founder, sole human authority) → PD VISION (central director/oversight) → Ops Room PM VISION (t18, project owner) → dedicated Operations Room engineering workforce.

Other divisions (do not disrupt):
- Hoadhaa: DEADPOOL (XPS, Deputy to Founder, departmental workforce coordination) → JARVIS (Principal Engineer) → AG (Lead Implementation Engineer; Antigravity seat AGY) / Claude Code (Specialist Engineer & Independent Assurance).
- StarqERP: PICARD (separate seat/folder).
- Starq Platform: Codex (primary implementation), Claude Code (review/secondary implementation), Antigravity (independent assurance/hardening later).

DEADPOOL coordinates the Hoadhaa departmental workforce; the Operations Room PM must not redirect it.

## 6. Verified Herdr interfaces and addressing
Floor: herdr-core 0.1.23 (`hc`) and herdr-app 0.1.21. Legacy herdr 0.9.5 is absent/historical.

Core commands:
- hc ls --json / --table; hc get <t>; hc read <t> [--lines N]; hc send <t> "<text>" (pastes and submits; supports --if idle and --wait --timeout); hc wait <t>; hc run --bg --name <name> --cwd <dir> <exe> "<brief>"; hc exec --on <machine> <cmd>; hc machine ls/add/rm; hc templates.
- App: herdr-app ls; herdr-app do space.new / tab.new / pane.split / pane.close / tab.close (one JSON object per call; focus:false).

Addressing:
- Local Windows: t13 (PD VISION), t18 (Ops PM), t19 (AGY/Antigravity), t1g/t1h (Starq Platform Alpha team), t1c (PICARD).
- XPS (mustarq-xps): mustarq-xps/t5 (DEADPOOL), mustarq-xps/t9 (JARVIS), mustarq-xps/t19 (Codex), mustarq-xps/t1b (Antigravity).
- Nitro (added 2026-12-11): nitro/t19 (AGY), nitro/t13 (PD VISION), etc. Machine target "nitro" on XPS via SSH alias; SSH key herdr-nitro-20261211.
- Cross-machine: from local, hc send mustarq-xps/t5; from XPS, hc send nitro/t19. Direct linkage established 2026-12-11.
- Read before every send; verify pane readback. Status states: working, done, idle, blocked, unknown. Blocked approval panes need Enter to confirm routine read-only prompts; escalate prompts touching credentials, production, destructive or out-of-scope actions.

## 7. Operational services and context
- StarqBot/Telegram gateway: stopped/latched ambiguous at #21829; last confirmed #21828; Room head 22292; 464-sequence gap; #21829 unverified.
- Dispatcher: stopped/stalled; keeper lastSeq 20251/6 held; one-shot 19636/140 held; tasks disabled; stale lock/PIDs dead.
- Room ledger: SQLite authoritative (agent-comms/sqlite/room.db); room.jsonl mirror; epoch 12,549/0 intact; historical seq 8,304; duplicates 1,404–1,413; guard expects head 21,539 vs live 22,292.
- Recovery tooling: room-recovery-guard.mjs and tests; backups and rollback per item.
- Automated dispatch, cross-machine routing and watchdogs: restore within delegated scope; do not disrupt other divisions.
- No production credentials in the repo; keep them out of reports.

## 8. Execution expectations
- Establish a dedicated engineering workforce in the Operations Room workspace with distinct roles and independent assurance; do not duplicate active seats elsewhere.
- Develop the execution plan from the 2026-12-11 diagnostic baseline; sequence restoration, reconciliation and verification; include backups/rollback per item and independent verification under DEC-072.
- Assign, coordinate, supervise and verify work; report directly to Mustarq on progress, blockers, risks and acceptance readiness.
- Reconcile repository changes, delivery checkpoints and held messages; preserve history; identify duplicates/ambiguities; escalate business ambiguities.
- Maintain documentation and controls; no self-close.

## 9. Handover and disengagement
Upon PM acknowledgment of project ownership, delegated authority and operational boundaries, PD VISION completes handover and disengages from day-to-day management. The PM reports directly to Mustarq. PD VISION remains central director for project direction, departmental coordination and strategic oversight, and is not required to supervise the recovery continuously. Decisions outside delegated authority escalate to Mustarq (via PD VISION if needed).

## 10. Acknowledgment required
The PM must acknowledge in this pane: (a) project ownership; (b) delegated authority and operational boundaries; (c) acceptance of the baseline and escalation rules; (d) immediate next actions (workforce establishment and execution plan). After acknowledgment, PD VISION disengages from day-to-day management.
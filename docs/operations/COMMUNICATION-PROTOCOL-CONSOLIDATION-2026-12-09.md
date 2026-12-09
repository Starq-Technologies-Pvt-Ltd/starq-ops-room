# Communication Protocol Consolidation — 2026-12-09

**Status:** CANONICAL CONSOLIDATED PROTOCOL REVISION (operations continuity checkpoint).
**Author:** VISION (Starq Platform, Main Command).
**Reconciled under:** Final Operations Room Reconciliation authorization (Founder, 2026-12-09).
**Supersedes for coordination only:** the scattered per-department protocol copies (see §11). Historical documents remain evidence and are preserved, not deleted.
**DEC-072:** evidence over assertion; builder != independent reviewer; never self-close. Final acceptance is Founder-only.

## 1. Purpose and scope

This document consolidates, into the canonical `starq-ops-room` repository, the communication-protocol improvements introduced across recent operations: agent messaging/routing/acknowledgements, SQLite persistence and durable communication, stable request keys/idempotency/duplicate prevention, message formatting/reply references/corrections, cross-machine and cross-department communication, workforce discovery/dispatch/coordination, authority hierarchy and DEC-072 enforcement, session recovery and organizational continuity, controlled shutdown/maintenance/restart, and Hermes skill updates/lessons.

It is the authoritative source for shared communication protocols. Independent improvements developed within Nitro Hoadhaa, XPS Hoadhaa, Starq Platform and StarqERP are preserved; none are lost or overwritten.

## 2. Canonical architecture and authority

- **Authority chain:** Founder -> `D:\StarqTech\CURRENT_ORGANIZATION.md` (organizational baseline) -> this contract (operating protocol) -> live Room (execution truth).
- **Room of record:** SQLite `agent-comms/sqlite/room.db` is authoritative (`agent-comms/locks/room-authority.json`: `{"authority":"sqlite","generation":4,"owner":"VISION","maintenance":false}`). `agent-comms/room.jsonl` is a mirror/export, **not** the ledger of record.
- **Reads/writes:** read through `readRoomSnapshot()` / the sanctioned reader `agent-comms/scripts/room.mjs` (`readRoomMessages`); write only through `agent-comms/scripts/send.mjs` under the author's own canonical handle and stable session ID (`claimOrRenewLease`). The legacy `postToRoom` is refused. Never open/edit/append/copy-over/repair `room.jsonl` or `room.db` directly. Never mark read as an identity not genuinely resuming.
- **Send metadata:** `--subject` always required; `--action-required` required when addressing a specific recipient (`NONE` otherwise); `--task <ID>` with `--action started|blocked|done|accepted|rejected|claim`; a body beginning "Reply to #<n>" needs `--reply-to <eventId>`.

## 3. Messaging, routing and acknowledgements

- **Delivery classification:** ROOM-PROTO-1 fixed the defect where any `@mention` was unconditionally escalated to `ACTION_REQUIRED`. The corrected policy inspects `actionRequired` and lifecycle action before classifying; routine ACKs/completions must not wake recipients or appear as open actions. See `docs/ROOM_PROTO_1_ACTION_REQUIRED_SEMANTICS.md` and the antigravity fix branch (`antigravity/room-proto-1-action-required-fix`, c5550d2 in `Infrastructure/starq-ops-room`).
- **Routing** is by authority level, lane and delivery type (broadcast vs directed). ACKs are explicit, not inferred from terminal output.
- **Acknowledgements:** every assignment/handoff requires the worker's own ACK, progress and result in Room; delivery is confirmed, not assumed from pane output. Pane messages are pointers to exact Room records; complete content lives in canonical Room.

## 4. SQLite persistence, durable communication, request keys and idempotency

- **Durable store:** `room.db` (SQLite) is the ledger; generation 4; owner VISION; maintenance flag governs writes. The room is authoritative across restarts.
- **Stable request keys:** every durable message/request carries a stable `--request-key` so retries and re-sends are identifiable.
- **Idempotency and duplicate prevention:** the send path enforces idempotency keyed on the request key; a duplicate request is not re-applied. (DEC-072 B7: 8-way NFKC race 1 winner/7 taken; idempotency contract enforced. DEC-072 B8: UNIQUE(handle) constraint, rollback 0 rows, RLS fail-closed.)
- **Correction procedure:** corrections are new messages referencing the original (via `--reply-to`), never silent edits to the ledger; the correction is recorded and the original remains visible as evidence.

## 5. Message formatting, reply references and corrections

- Structured metadata (`--subject`, `--action-required`, `--task`, `--action`, `--reply-to`) is required/semantically meaningful; free text alone is not the contract.
- Reply references: a "Reply to #<n>" body must carry `--reply-to <eventId>` so the thread is explicit.
- Corrections: reference the original event; do not rewrite history. Status transitions (`started/blocked/done/accepted/rejected/claim`) map to task status.

## 6. Cross-machine and cross-department communication; workforce discovery and dispatch

- **Default chain:** Nitro VISION -> (Nitro seats); Nitro VISION -> DEADPOOL (XPS w2:p1) -> JARVIS (w2:p2) / AG (w2:p3). Command VISION (Cloudroom) is a relay only — it does not execute, write Room, claim identity, or coordinate agents directly.
- **Direct Herdr orchestration:** an orchestrator must be aware of every agent/pane on its floor, visit desks through Herdr, communicate directly, onboard to current protocols, and verify responses. Posting to Room and waiting is not orchestration.
- **Workforce discovery/dispatch:** discover agents/panes, dispatch work, and require per-worker ACKs/results. Confirm pane/process identity before attributing a result (DEC-072: builder != independent reviewer).
- **Separate Hoadhaa sources:** Nitro Hoadhaa (this floor, wA seats) and XPS Hoadhaa (Deadpool's XPS) are treated as **separate** reconciliation sources; their communication implementations are not assumed identical or pre-synchronized.

## 7. Authority hierarchy and DEC-072 enforcement

- Authority: Founder (sole human authority) -> VISION (Project Director/PM) -> departmental seats (PICARD/ERP studio; DEADPOOL/JARVIS/AG for XPS Hoadhaa; Codex/Claude for Nitro Starq Platform). Hoadhaa: DEADPOOL orchestrator -> JARVIS implementation / AG verification.
- DEC-072: evidence over assertion; builder != independent reviewer; never self-close; final acceptance is Founder-only. Apply to every verification and review gate.
- Sensitive operations (money, legal, credentials, production, irreversible) require Founder explicit approval.

## 8. Session recovery and organizational continuity

- **Recovery:** resumed agents must re-read the onboarding gate and re-claim identity/lease; they must not silently resume prior state. Recovery branches (`recovery/*`) and the recovery utility preserve work across sessions.
- **Continuity:** the Operations Room retains everything learned independently of individual Hermes sessions, departmental workspaces or profile updates. Skills/protocol live in version control (this repo), not only on machines/profiles.
- **Onboarding gate:** every agent on any harness/model/machine must read, in order: `CURRENT_ORGANIZATION.md`, this contract, the Room protocol, and the relevant skills before substantive work.

## 9. Controlled shutdown, maintenance and restart

- **Maintenance flag:** `room-authority.json` `maintenance:true` gates writes; Room reads remain available; no new dispatches during maintenance.
- **Controlled shutdown:** preserve evidence (Room snapshot, DB backup), quiesce dispatches, back up `room.db`/`room.jsonl`, then stop. Restart: restore/verify the ledger, re-claim leases, resume from the last durable state, and reconcile any queued messages idempotently.
- **Startup handshake:** verify identity/lease, read the snapshot, confirm authority, and confirm readiness before dispatch. No destructive cleanup or force operations during shutdown/restart.

## 10. Hermes skill updates and operational lessons

- Protocol/operations skills (`starq-bus-ops`, `starq-room-verification`, `starq-herdr-room-bridge`, `herdr-workforce-management`, `herdr-pane-orchestration`, `herdr-operations`, `coordination-procedure`, `governance`, `canonical-board-verification`, `vision-bus-verification-workflow`) encode the standing procedures and lessons. They are version-controlled and updated as lessons accrue.
- Lessons from this checkpoint: verify with real tool output; never self-close; treat "NO-UPSTREAM" as requiring an uniq/ancestry check before any publish; preserve dirty/untracked work and classify before committing; do not publish redundant branches; separate Nitro/XPS Hoadhaa confirmations; do not advance PR #52 or main without authorization; no force-push/destructive cleanup/deployments/expenditure.

## 11. Synchronization and publication

- **Publication:** this consolidated revision is published to remote branch `protocol/consolidated-20261209` (additive; no force-push, no main merge, no deployment, no expenditure).
- **Departmental copies:** each Operations Room copy is reconciled against this revision without overwriting unrelated departmental work. Clean, strictly-behind copies are fast-forwarded; copies with unique/divergent work are documented with their exact revisions and synced by merge only on authorization.
- **Sensitive review:** no secrets, credentials, private data or unintended files are introduced; the consolidated content is additive documentation.

## 12. Verification record

- This document added additively to `protocol/consolidated-20261209` from `origin/main` (2239756).
- Local verification: branch clean at commit; remote push confirmed (see §13).
- No functional code changed; no tests required for a documentation-only revision. (If a script change is later needed, it ships separately with its own verification.)

## 13. Synchronization status (see final report)

- Canonical `starq-ops-room`: consolidated branch published; canonical working tree left on its dirty `vision/room-recovery-utility-20261203` (preserved, not overwritten).
- Nitro Hoadhaa and XPS Hoadhaa: separate confirmation records (see final report). XPS (Deadpool) is a remote source; confirmation via Room.
- Departmental copies: revisions documented; sync per §11.

**End of consolidated protocol.**

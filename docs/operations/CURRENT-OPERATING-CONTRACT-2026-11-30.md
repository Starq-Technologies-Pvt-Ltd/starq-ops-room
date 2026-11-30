# Current Operating Contract — Reconciled 2026-11-30

**Status:** CURRENT OPERATING CONTRACT. Authoritative for agent onboarding, Room protocol, and cross-machine orchestration as of 2026-11-30.
**Authority chain:** Founder → `D:\StarqTech\CURRENT_ORGANIZATION.md` (organizational baseline, 2026-11-27/28) → this contract (operating protocol) → live Room (execution truth).
**Reconciled under:** CRBR11-CONTINUITY / CRBR13-ACCESS / CRBR14-OPSROOM. Dated supersession only — historical documents are evidence and are preserved, not deleted.
**DEC-072:** evidence over assertion; builder ≠ independent reviewer; never self-close. Final acceptance is Founder-only.

This document exists so the new operating architecture, SQLite-authoritative Room protocol, direct-Herdr orchestration duties and the mandatory onboarding read are held in **version-controlled source**, not only on local machines. It is the durable reconciliation point named by root `AGENTS.md` and `STARQ.md`.

---

## 1. Current operational architecture (authority: CURRENT_ORGANIZATION.md)

- **Cloudroom — Main Command:** VISION, Strategic Project Director. Primary interface for company-wide strategy, direction, delegation and executive decisions. Project Director / PM functions are consolidated in Main Command VISION; the dedicated Herdr `w3:p3` Ops Room VISION pane is retired and preserved. Older references to a separate PM seat are historical evidence only.
- **Herdr — Nitro:** `Starq Platform` (Codex, Claude Code engineering seats under VISION); `StarqERP` (PICARD and his studio).
- **Herdr — XPS:** `Hoadhaa` — DEADPOOL orchestrator, JARVIS implementation, AG architecture/verification.
- **Superseded designations:** ELDER is a deprecated alias only (Claude Code is the Starq Platform seat); "Chief Engineer / STARQ floor lead / Codex-led floor supervision" is superseded; Founder → Claude/Elder → Codex → … reporting chains are historical and must not govern current routing.

Any inherited text in a root `AGENTS.md`, SOP, handover, startup prompt or identity registry naming ELDER as active, a Chief Engineer / floor lead, or a separate Ops Room PM seat is **historical evidence only** and does not govern current work.

## 2. Room protocol — SQLite-authoritative

- **Authority:** `agent-comms/locks/room-authority.json` → `{"authority":"sqlite","generation":4,"owner":"VISION","maintenance":false}`. The SQLite database `agent-comms/sqlite/room.db` is authoritative. `agent-comms/room.jsonl` is a mirror/export, not the ledger of record.
- **Read** through `readRoomSnapshot()` / the sanctioned reader `agent-comms/scripts/room.mjs` (`readRoomMessages`). Do **not** read `room.jsonl` directly for operational decisions, and do not use a shell/file fallback when the snapshot is available.
- **Write** only through `agent-comms/scripts/send.mjs` under the author's own canonical handle and stable session ID (`claimOrRenewLease`). The legacy `postToRoom` is refused by design. Never open, edit, append to, copy over or "repair" `room.jsonl` or `room.db` directly.
- **Never mark read** as an identity you are not genuinely resuming; the legacy `read.mjs --mark-read` is absent from this root and must not be recreated.
- **`send.mjs --room` metadata:** `--subject` always required; `--action-required` required when addressing a specific recipient (pass `NONE` otherwise); `--task <ID>` and `--action started|blocked|done|accepted|rejected|claim` map to task status. A Room body beginning "Reply to #<n>" needs `--reply-to <eventId>`.

## 3. Direct Herdr communication and orchestration duties

- **Room is the official noticeboard, not a substitute for workforce engagement.** An orchestrator must be aware of every agent and pane on its floor, visit desks through Herdr, communicate directly, onboard them to the current protocols, and verify their own responses. Posting to Room and waiting is not orchestration.
- **Default chain:** Nitro VISION → (Nitro seats); Nitro VISION → DEADPOOL (XPS w2:p1) → JARVIS (w2:p2) / AG (w2:p3). Command VISION (Cloudroom) is a **relay only** — it does not execute, write Room, claim identity, or coordinate agents directly.
- **Pane messages are pointers only** to the exact Room record; complete assignments and handoffs live in canonical Room under the owner's identity. Require each worker's own ACK, progress and result in Room; confirm delivery rather than counting terminal output as a group reply.
- **Builder and independent reviewer stay separate** (DEC-072). Verify pane/process identity before attributing a result.

## 4. Mandatory onboarding read gate (all agents, all harnesses/models/machines)

Every agent — new, returning, or resumed — on **any** harness, model or machine (Nitro, XPS, Cloudroom, isolated cloud sessions) must read these files before substantive work, in this order:

1. `D:\StarqTech\CURRENT_ORGANIZATION.md` — current organizational baseline.
2. `D:\StarqTech\STARQ.md` — workspace front door and truth router.
3. `D:\StarqTech\AGENTS.md` — coordination rules and session-startup gate.
4. This contract — current operating contract and Room protocol.

Where a harness auto-loads root `AGENTS.md`, treat that as step 3 delivered; the agent must still read steps 1, 2 and 4. Where a harness does not auto-load `AGENTS.md` (Herdr-managed, Pi, Devin, opencode, Command lifecycle), use the startup prompt in root `AGENTS.md` §"Harness entrypoint matrix" so the complete assignment and these reads are delivered before work. On XPS the same gate applies through DEADPOOL; XPS-side copies of these files are reconciled by DEADPOOL under CRBR11.

`00_STARQ_HQ/operations/ONBOARDING.md` is **hash-pinned by the ERP control-board contract** and is left byte-identical; this gate is added to the live auto-loaded entrypoints instead of editing that file.

## 5. Preservation and exclusion rules

- Historical documents, superseded SOPs, handovers and old worktrees are evidence: add a dated supersession pointer, never delete or rewrite the historical body.
- Do not change identity IDs, authority levels, leases, sessions or pane bindings during designation clean-up.
- **Never commit** operational databases or message-history/credential state: `room.db`, `room.jsonl`, `inbox/`, `outbound/`, cursors, leases, `state/`, `locks/`, `*.lock`, token files, `.env*` (except `.env.example`), `identities.json`, `staff-state.json`, `*.log`. These remain local runtime artifacts under `D:\StarqTech\agent-comms`.
- Founder gates, DEC-072, zero secret exposure, quota/billing discipline and division boundaries remain in force.

## 6. Standing constraints carried into this reconciliation

- **CRBR13-ACCESS:** do not modify or remove any Cloudflare Access / password protection. All existing access protections stay unchanged until further notice; the Founder removes starq.mv protection personally after verified deployment notification. Our duty is to notify on verified deployment, not to change access controls.
- **Mission 2:** implementation/deployment/DNS/access changes remain ON HOLD pending explicit Founder authorization after review of this continuity closeout. Only the proposal (#21093) is revised.

`STATUS=CURRENT`
`EFFECTIVE=2026-11-30`
`SUPERSEDES=legacy-JSONL-as-ledger-room-protocol,single-machine-only-onboarding`

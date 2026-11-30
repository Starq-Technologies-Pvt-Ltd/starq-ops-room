# Stray Prompt / Pane-Routing Anomaly — Observed 2026-11-21, logged for separate investigation

> **HISTORICAL EVIDENCE (reconciled 2026-11-30, CRBR15-DIRTY):** dated operational record, preserved verbatim as evidence — not active authority. Current authority is `CURRENT_ORGANIZATION.md` (Cloudroom Main Command VISION = Strategic Project Director; DEADPOOL owns Hoadhaa; PICARD owns StarqERP). Seats/designations named below (e.g. w2:p8, w3:p3, AG w2:p3 as active, ELDER, Chief Engineer) are historical as of 2026-11-27. Room is SQLite-authoritative; see `docs/operations/CURRENT-OPERATING-CONTRACT-2026-11-30.md`.

**Status: OBSERVED, NOT INVESTIGATED.** Logged by Command Vision for later follow-up. Did not interrupt Operation Nexus Archaeology — DEADPOOL self-recovered and resumed from checkpoint without this being chased down.

## What was observed
Identical-pattern generic/stray prompts appeared, unprompted by Command, in multiple agent panes on BOTH Nitro and XPS during today's session:
- Nitro w4:p1 (ERP Vision): "Test message from founder", "Research this topic and write me a brief"
- Nitro w2:p8 (Hoadhaa Vision): "Turn these notes into a to-do list"
- XPS w2:p1 (DEADPOOL): "Retry failed operation" / "Explain this error and how to fix it" — referenced a nonexistent session ID (`local-0e144166d2701576af2b286d3dcb5c94554129ba5bae`), triggering a derailment into session-resume confusion.
- XPS w2:p2 (JARVIS): pane had reset to a bare, freshly-launched default Hermes session (YOLO mode auto-enabled) with "Research this topic and write me a brief" queued — JARVIS's prior session context/identity was not active.

## Effect
- DEADPOOL's pane got stuck on an interactive session-resume menu at the same moment AG tried to deliver a Stage-2 correction, breaking the live handoff (AG persisted the correction to file instead of forcing it into DEADPOOL's blocked pane — correct fail-safe behavior on AG's part).
- JARVIS's pane lost its prior identity/session context and needed re-tasking from DEADPOOL before real work resumed.
- AG's own pane was unaffected throughout and kept working.

## Open questions (for separate investigation, not now)
- Source of the stray prompts: unclear. Candidates to rule in/out — a test/health-check script, a leftover automation, a Herdr pane-routing bug delivering one pane's queued input to another, or an external process restarting Hermes panes and replaying a stale buffer.
- Why did DEADPOOL's and JARVIS's Hermes processes appear to restart/reset mid-session while Nitro panes only received a stray prompt without a full restart?
- Is this isolated to today, or a recurring pattern worth monitoring?

## Current disposition
Not pursued further per Founder instruction to keep this separate from and non-blocking to the archaeology mission. Will investigate on explicit request, with Herdr/pane logs as primary evidence.

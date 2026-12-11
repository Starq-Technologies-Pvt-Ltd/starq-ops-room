# LESSONS LEARNED — 2026-12-07 (Recovery Campaign)

**Session:** Operations Room VISION, wB:p1, starq-ops-room
**Branch:** vision/room-recovery-utility-20261203
**Date (MVT, UTC+05):** Monday, 2026-12-07

These lessons are written to survive session restarts, context compression, and model changes. Each is an enforceable rule with its source event.

## Lesson 1 — Read the pane before every send

**Rule:** Always run `herdr pane read <pane>` before sending any message to a pane. Never send blind messages ("OK", "ping", test probes).

**Why:** This seat incorrectly launched AG in wD:p5 and sent blind messages, creating a duplicate-seat and confusion event that had to be corrected. A pane read confirms binding, identity, and current state before any message goes out.

**Source:** VISION erroneous AG launch in wD:p5 + blind messages (corrected).

## Lesson 2 — Verify session binding before assigning work

**Rule:** Confirm which workspace/pane/seat a task belongs to before assigning or launching anything. A seat in the wrong workspace is a duplicate seat, not a reinforcement.

**Why:** PM Vision pane wD:p1 ran Hermes inside the Starq Platform workspace, duplicating the Platform seats. It was closed; AG/Grok/Claude remain the three bound Platform panes.

**Source:** Erroneous PM Vision pane wD:p1 closed as duplicate seat.

## Lesson 3 — Separate verified facts from assumptions in every record

**Rule:** Every operational record must mark each claim as verified fact (evidence-backed) or assumption (unverified). Never present an assumption as a fact.

**Why:** The ledger distinguishes AG credit-block status and migration state (verified) from credit recovery, device auth, and Gate 1 E2E (assumptions). Mixing them risks acting on guesses.

**Source:** Ledger fact/assumption split established 2026-12-07.

## Lesson 4 — Preserve terminal evidence, not summaries

**Rule:** Copy actual pane/tool output into records. Summaries are secondary; raw output is the evidence of record.

**Why:** Continuity across session restarts and model changes depends on reproducible evidence, not recollected summaries.

**Source:** Enforceable procedure adopted 2026-12-07.

## Lesson 5 — Elevated services cannot be managed from a non-elevated shell

**Rule:** Herdr elevated-server (PIDs 12916, 3756, gpui 22956) runs as elevated Windows Services. Do not attempt to kill or reconfigure them from a non-elevated shell; use `--machine XPS` for Herdr workspace/pane/agent list.

**Why:** Local shell attempts hit os error 5. Non-elevated shells lack authority over elevated services.

**Source:** Herdr elevated-server blocked on local shell; process observation.

## Lesson 6 — One VISION Ops Room seat per campaign

**Rule:** Maintain exactly one Operations Room VISION seat for continuity (wB:p1 this session). Do not launch parallel VISION/Ops Room seats in delivery workspaces.

**Why:** Duplicate seats cause blind-message and assignment-confusion events (see Lessons 1 and 2).

**Source:** wD:p1 erroneous pane closed; wB:p1 established as sole Ops Room seat.

# Operations Room Dedicated Engineering Workforce — 2026-12-11

Created: 2026-12-11 (MVT, UTC+05:00)
Workspace: `ops-room` (`spefcf01f35afbddc06ff112c648b72f81`)
Created by: Ops Room PM VISION (t18)
Method: `herdr-app do tab.new` in the ops-room workspace, `focus:false`; no changes to hoadhaa, StarqERP, or Starq Platform Alpha tabs.

## Seats

| Role | Terminal | Tab | Status | Scope |
|---|---|---|---|---|
| PM VISION (project owner/coordinator) | t18 | tb26fb0aada64b7e901acb0ab11bc3278c | live/working | Governance, assignment, escalation, evidence consolidation, reporting |
| Gateway / Telegram Engineer | t1p | tbf6d6ffe0d8edd96becce93c3eb4c8f14 | live/working | Gateway state/log/lock recovery prep, #21829 duplicate/audit, watchdog/reliability, reporting-gate check |
| Dispatcher / Routing Engineer | t1q | tb207774ee13e36963110e6e4f8762fab3 | live/working | Stop-cause capture, hc adapter, dry-run, held-item review, single-instance restart prep |
| Ledger / Recovery Engineer | t1r | tb80c050b7ec25ac8e1ad1d71e50c3b02d | live/working | SQLite/mirror/guard/held-message reconciliation, backups/rollback, current drift |
| Repo / Docs / Reconciliation Engineer | t1s | tbc571a1bce6f73459cc540d997df122af | live/working | Git/branch/untracked/doc reconciliation, current drift, proposed commit/push/merge plan |
| Independent Assurance / QA | t1t | tb9d562b23f487995f42675469a271fbf5 | live/working | Verification-only; no build/modify; evidence matrix; DEC-072 |

A broken exploratory shell tab `ops-qa`/t1n was closed after it failed to start Hermes; it is not a workforce seat. The earlier broken `t1m` was closed/finished and is not a workforce seat.

## Identity/profile note — important

All new seats are Hermes chat instances using the default Hermes profile `vision`. They are separate Herdr terminals/session contexts, not separate Room authority identities or leases. The PM Mandate 2026-12-11 §7 registers `pm-ops`/`pm-ops-t18-20261211` and `qa-ops`/`qa-ops-t1t-20261211`; seats still use the default profile as an internal context limitation. Do not treat these seats as independent Room identities without the registered leases; no `@vision`/`@mustarq` identity is claimed. QA must claim/renew the qa-ops lease before a formal QA record.

## Boundaries

- Do not contact or modify Hoadhaa (DEADPOOL/JARVIS/AG/CC), StarqERP (PICARD), or the Starq Platform Alpha team (Codex/Claude panes t1g/t1h).
- Do not use secrets in reports.
- No production/credential/governance changes without PM/Mustarq authorization.
- No replay of #21829, latch clear, commit/push/merge/deploy, or destructive ledger write without explicit approval.
- Read before every send; verify pane readback; report evidence to PM t18.

## Next actions

1. PM: baseline backup at `D:\StarqTech\agent-comms\backups\20261211T163000Z` (11 files, 210,973,844 bytes; manifest SHA-256 `b3c184f784feaacf826c2fb0961d069cc08629225aa268baee975104032823d8`).
2. Engineers: produce scoped readiness/audit reports; no production changes.
3. PM: escalate #21829 delivery ambiguity and the PM/QA identity/lease gap to Mustarq; no replay/clear/commit/push/merge/deploy until decisions.
4. QA: verify builder work with readback/log/state/checksum; flag any shared-profile/identity limitation.
5. PM: consolidate verification and report acceptance readiness.

## Mandate update — 2026-12-11

- PM/QA leases: `pm-ops`/`pm-ops-t18-20261211` and `qa-ops`/`qa-ops-t1t-20261211` are registered per mandate §7. Seats still use the default Hermes profile `vision` as an internal context limitation; the registered leases are the Room authority.
- Boundaries: the mandate authorizes routine technical/operational/workforce decisions and controlled recovery within project scope, plus §6 repo/docs commit/push/merge; it does not authorize production deploy, credential/governance changes, or actions outside scope. Hoadhaa/StarqERP/Platform Alpha remain untouched.
- Next actions: complete §6 repo/docs reconciliation; obtain QA review before publication; preserve `a750910`/PR #6/`a64223c`; report exact diff/commit/push/merge state and residual blockers; no production deploy.

# OPERATIONS LEDGER — 2026-12-07 (Recovery Campaign)

**Session:** Operations Room VISION
**Pane / seat:** wB:p1 (starq-ops-room)
**CWD:** D:\StarqTech\starq-ops-room
**Branch:** vision/room-recovery-utility-20261203
**Hermes profile:** vision
**Date (MVT, UTC+05):** Monday, 2026-12-07
**Model:** nvidia/nemotron-3.5-super-vl-120b-a12b (Nvidia)

## Scope and constraint

This ledger is **documentation and continuity only**. It does not interrupt, reassign, or message the active Starq Platform delivery campaign:

- AG — wD:p5 (Starq Platform workspace)
- Grok Build — wD:p6 (Starq Platform workspace)
- Claude Code — wD:p7 (Starq Platform workspace)

All three Platform panes remain bound and oriented to Gate assignments. This session (wB:p1) is a separate Ops Room seat for continuity, not a duplicate Platform seat.

## Verified facts (evidence-backed)

| # | Fact | Evidence / source |
|---|------|-------------------|
| 1 | Herdr elevated-server blocked on local shell (os error 5); `herdr workspace/pane/agent list` requires `--machine XPS` | Observed Herdr attempt |
| 2 | Herdr server PIDs 12916, 3756, gpui 22956 run as elevated Windows Services; cannot be killed from a non-elevated shell | Process observation |
| 3 | Workspace wD ("Starq Platform") exists locally with panes wD:p5 (AG), wD:p6 (Grok Build), wD:p7 (Claude Code) | Herdr workspace inspection |
| 4 | Workspace w9 ("VISION - Projects Director") exists with pane w9:p1 | Herdr workspace inspection |
| 5 | PR #33 merged to main at 4bd3bf4; 8/8 CI green | GitHub / CI status |
| 6 | Foundation migration 20261203010000 applied on production jlsdisflbpocllgiryjw; `sb_private.accounts` EXISTS, `sb_activate` EXISTS | Supabase production schema verification |
| 7 | Recovery migration 20261207000100 NOT in applied migration history, but its schema objects exist | Migration history vs schema state |
| 8 | AG credit-blocked: "AI credits balance too low to continue" | AG pane/output report |
| 9 | GitHub #30 is the coordination channel; all workforce posts go there | Channel assignment |
| 10 | VISION (this seat) incorrectly launched AG in wD:p5 and sent blind messages; corrected | Session error log, corrected |
| 11 | Erroneous PM Vision pane wD:p1 closed (was running Hermes in Starq Platform workspace — duplicate seat) | Pane close action |
| 12 | Operations Room VISION session launched in wB:p1 (this session) | Session start record |
| 13 | All three Platform panes (wD:p5/p6/p7) oriented to Gate assignments | Assignment record |

## Assumptions (NOT verified)

- Whether AG recovers credits before the 10:00 AM MVT deadline
- Whether Grok Build and Claude Code can complete GitHub device auth
- Whether Gate 1 live E2E can proceed without AG

## Corrective actions taken

1. Closed erroneous PM Vision pane wD:p1 (duplicate Hermes seat in Starq Platform workspace).
2. Retained AG wD:p5, Grok Build wD:p6, Claude Code wD:p7 in Starq Platform workspace; oriented all three to Gate assignments.
3. Launched Operations Room VISION session in wB:p1 (this session).
4. Began this operational ledger and companion lessons-learned file (LESSONS-LEARNED-20261207.md).

## Current state (as of ledger creation)

- Platform delivery campaign: active, undisturbed, three panes bound in wD.
- Ops Room VISION seat: active in wB:p1; ledger and lessons files established.
- GitHub #30 checkpoint: NOT yet posted (pending Founder go / confirmation; ledger established is the trigger).
- git status: 1 modified file (START.md — Founder repository supersession banner added 2026-12-01; uncommitted).

### Workstream C — SISS (task t_9b921f8d) — 2026-12-07

- Assignment source: Room #22043 (work packages created, Founder Acceptance Round II), dispatched to wB:p1 in Room #22049.
- Session startup gate completed: canonicalHandle `vision` resolved in identities.json (active, CORE_AGENT); prior `vision` lease held by dead instance pid 34852 (absent-holder proof via `ps`); lease reclaimed via `send.mjs --takeover` (visible handoff posted as Room #22051).
- Task ACK posted to Room as record **#22052** (taskId `t_9b921f8d`, action `started`, subject "ACK t_9b921f8d Workstream C SISS", broadcast CC_CONTEXT).
- Herdr cycle stage: INSPECT → EVALUATE → CONTINUE (SISS document drafted & registered; results posted to Room #22060, action done awaiting Founder/security review; no implementation yet). No modifications to accepted auth/reservation/authorization infra.
- Blocker: none.

### Workstream C — SISS INSPECT findings (2026-12-07, read-only audit)

Session infrastructure located (all reads, no writes):

1. Supabase-js client path (`apps/starq-account-portal/public/src/`):
   - `account-hooks.js` createAccountClient: signInWithPassword/signUp/verifyOtp/resetPasswordForEmail/getUser/getSession(updateUser/signOut/handle/reserve). getSession hydrates + refreshes when expiresAtMs <= now (POST /auth/v1/token?grant_type=refresh_token) + GET /auth/v1/user.
   - `auth.js`: refreshAccessToken, signOutRemote (/auth/v1/logout), beginGoogleSignIn (PKCE). Token bundle stored via resolveAuthStorage() → sessionStorage (key starq-account.real.tokens.v1).
   - `session.js` createSessionStore: DEV-ONLY convenience, NOT a security boundary; localStorage, DEFAULT_SESSION_TTL_MS=30min, refresh/revoke/nonce-replay.

2. SA-SB BFF adapter path (`services/account/src/`):
   - `sa-sb-client.js`: signIn(persistent=false), me(), renew() (/api/renew), signOut(), register, changePassword, updateProfile. Transport carries sb_sid cookie with rotation (Max-Age=0 clears).
   - `local-account-store.js`: SESSION_TTL_MS=8h (least-privilege default). issueSession (expiresAt=now+8h, revokedAt=null), verifySession (null if revoked || now>=expiresAt — server-side expiration), rotateSession (refresh), logout (revoke). File-backed Map keyed by tokenHash.
   - `local-http-server.js`: /api/me|signin|renew|signout|register|legal|status. sb_sid cookie host-only/HttpOnly/SameSite=Lax/Max-Age=8h (Secure only on HTTPS). CSRF x-sb:1, exact Origin+Host. No bearer token in body/browser storage.

3. Cross-service boundary (`services/digital-media/.../[[path]].js`): forwards rotated sb_sid cookies from Account origin; verified actor from Account session service; media roles use revoked_at.

4. Middleware (`apps/starq-account-portal/functions/_middleware.js`): security headers only (CSP, HSTS, X-Frame-Options DENY, COOP, CORP, Referrer-Policy, Permissions-Policy). No auth gate (retired); auth enforced by API.

Lifecycle matrix (verified by source read):
| Lifecycle | Local (SA-SB) | Supabase-js (account-hooks) |
|---|---|---|
| Creation | /api/signin → sb_sid cookie (8h Max-Age) | signInWithPassword → sessionStorage tokens |
| Expiration | verifySession: now>=expiresAt → null (server-side) | getSession: expiresAtMs<=now → refresh (client-side check) |
| Refresh/rotation | /api/renew → rotateSession (revoke old+issue new) | refreshAccessToken → /auth/v1/token?grant_type=refresh_token |
| Restoration | /api/me verifies cookie | getSession reads sessionStorage + hydrates /auth/v1/user |
| Revocation | /api/signout → logout (revoke) + clear cookie | signOutRemote → /auth/v1/logout + clear storage |

CONFIRMED GAPS vs SISS requirements (all read-only, none remediated yet):
- REQ #3 Universal inactivity logout: NOT PRESENT anywhere. Zero matches for lastActivity/inactivity/idleTimeout/heartbeat/keepalive across all .js/.ts. No last-activity tracking, no idle logout for privileged or non-privileged holders.
- REQ #4 Cross-tab synchronization: NOT reliably present. Supabase-js path uses sessionStorage (tab-isolated) — logout/expiry in one tab not propagated. Local path uses sb_sid cookie (shared) but no explicit cross-tab sync (no BroadcastChannel/storage listener).
- REQ #4 Cross-service session boundaries: sb_sid cookie relayed Account→Digital Media; boundary exists, consistency across all services to be confirmed.
- Server-side expiration: present for local path (verifySession). Supabase-js expiry is client-side; external Supabase Auth is the issuer.

Constraint honored: no modification to accepted auth/reservation/authorization infra.

### Workstream C — SISS RESULTS (2026-12-07, documentation complete — awaiting review)
- SISS document registered under STARQ SHIELD: `D:\StarqTech\00_STARQ_HQ\operations\security\starq-identity-security-standard.md` (SISS-001, draft/proposed).
- Covers: registration under security governance programme; session expiration/refresh/restoration/revocation audit; universal inactivity logout (ALL holders); server-side enforcement; cross-tab sync; cross-service session boundaries; independent assurance inputs for Aikido assessment.
- Confirmed gaps documented (G1–G7): universal inactivity logout ABSENT; cross-tab sync NOT reliable; cross-service boundaries partial.
- Results posted to Room as record **#22060** (taskId `t_9b921f8d`, action `done`, subject "SISS results — document registered under STARQ SHIELD; gaps identified", broadcast CC_CONTEXT).
- Next: Founder / security review of SISS-001 draft; then requirements implementation + Aikido independent assurance inputs.

## Enforceable procedures (to prevent recurrence)

1. Read pane before every send: `herdr pane read <pane>` first.
2. Never send blind messages ("OK", "ping", test probes).
3. Verify session binding before assigning work.
4. Distinguish verified facts from assumptions in all records.
5. Preserve terminal evidence — copy actual pane output, not summaries.
6. Lessons must survive session restarts and model changes (held in this ledger + LESSONS-LEARNED-20261207.md).

## Checkpoint status

- Ledger file: established — D:\StarqTech\starq-ops-room\OPERATIONS-LEDGER-20261207.md
- Lessons file: established — D:\StarqTech\starq-ops-room\LESSONS-LEARNED-20261207.md
- GitHub #30 checkpoint: posted (comment 7467831920 at 05:20 MVT; Gate 1 evidence at 7468365588; Gate 1 sign-off at 7468382618)

## Gate campaign status (as of 06:15 MVT, 2026-12-07)

| Gate | Status | PR | Evidence |
|------|--------|----|----------|
| 1 Recovery hardening | Signed off (PASS_WITH_WARNING) | #33 merged @ 4bd3bf4 | AG E2E Steps 1-8 PASS; founder grant preserved on D1; Claude Code review conditional sign-off accepted |
| 2 Admin user-mgmt + target-validation | BLOCKED — Claude Code review | #34 Ready for review | 54 tests pass, secret scan clean, branch 74eefb4 pushed |
| 3 Media role grant | BLOCKED — Claude Code review | #35 Ready for review | 5/5 tests, migration collision with PR #34 |
| 4 Audio upload pipeline | BLOCKED — Claude Code review | #35 Ready for review | Media role enforced, migration collision with PR #34 |
| 5 Guest playback + visual acceptance | BLOCKED — Claude Code review | #35 Ready for review | Tests pass, but draft playback (no live bucket) |

## Blocking issues (Claude Code independent review)

1. **Migration version collision**: PR #34 and PR #35 both use `20261207000200` for different migrations. PR #34 keeps `000200` (validate_target). PR #35 must renumber media_role_grant to `000300` and audio_pipeline to `000400`. Grok Build fixing.

2. **Two sources of truth for media role**: Gate 3 defines `sb_private.media_role_grants` in Postgres/Supabase, but runtime writes to D1 `media_role_grants`. D1 is the runtime authority. Grok Build must remove Supabase media_role_grants table from migration. Grok Build fixing.

3. **Merge conflicts**: PR #35 not based on PR #34 commit. Rebase required after PR #34 merges.

4. **Gate 5 guest playback**: Draft implementation, no live bucket. Non-blocking.

## Founder-authorized production operations (in progress)

- STARQ_ADMIN_INTERNAL_TOKEN secret: Generated, ready to bind on starq-admin + starq-account Pages
- Migration application: Ready after PRs merge and migrations renumbered
- PR approval: Pending Claude Code re-review after fixes
- Deployment: Pending PR merge

## Pull Requests (ready for review, NOT deployed, NOT approved)
- PR #34: Gate 2 — feat/issue30-gate2-admin-user-mgmt-20261207 @ 74eefb4
- PR #35: Gates 3-5 — feat/issue30-gate3-media-role-20261207 @ 78bc9c6

## Next steps
1. Grok Build completes migration renumber + D1 authority reconciliation, pushes
2. Claude Code re-reviews both PRs
3. VISION approves PRs (if review passes)
4. VISION merges PRs (sequence: #34 first, then #35)
5. VISION binds STARQ_ADMIN_INTERNAL_TOKEN on both Pages projects
6. VISION applies migrations to production
7. VISION deploys to Cloudflare Pages
8. Full production journey verification (auth → manage → upload/publish → play/share)


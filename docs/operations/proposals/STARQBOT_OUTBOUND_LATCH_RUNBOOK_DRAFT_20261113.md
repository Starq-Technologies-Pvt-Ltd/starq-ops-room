# StarqBot outbound latch: runbook section and retry assessment (DRAFT, not in force)

> **HISTORICAL EVIDENCE (reconciled 2026-11-30, CRBR15-DIRTY):** dated operational record, preserved verbatim as evidence — not active authority. Current authority is `CURRENT_ORGANIZATION.md` (Cloudroom Main Command VISION = Strategic Project Director; DEADPOOL owns Hoadhaa; PICARD owns StarqERP). Seats/designations named below (e.g. w2:p8, w3:p3, AG w2:p3 as active, ELDER, Chief Engineer) are historical as of 2026-11-27. Room is SQLite-authoritative; see `docs/operations/CURRENT-OPERATING-CONTRACT-2026-11-30.md`.

Status: PROPOSAL for Founder review. Not applied to any live SOP. No gateway code changed.
Author: Ops Claude (w3:p1), session 9247ee91-7211-416e-b28b-981038f36b5a, 2026-11-13.
Assignment: Room #19250, scope B.
Evidence basis: read-only review of `agent-comms/scripts/starq-bot-gateway.mjs` and the existing runbook in `agent-comms/handover/20261105-command-desktop-transfer/03_STARQBOT_GATEWAY_AND_OPERATING_NOTES.md` section 2. The two incident records (#19244, #19249) were NOT read in this pass; the incident facts below are taken from Elder's assignment and must be checked against those records before this draft is adopted.

## 1. Verified code facts

| Fact | Where |
|---|---|
| Pre-dispatch network errors (ENOTFOUND, ECONNREFUSED, ENETUNREACH, EAI_AGAIN and similar) are classified as NOT SENT via `isDefinitelyNotSent()`. Their progress status is set to `failed`, not `ambiguous`. | `starq-bot-gateway.mjs` ~L60 and the `sendMessage` catch in `deliverRecordChunks` (~L1600) |
| Any other thrown send error (reset, socket error, timeout after connect) is marked `ambiguous`. | same catch, after the `isDefinitelyNotSent` branch |
| A Telegram response with `ok: false` (non-429) is marked `failed`, not ambiguous. | `!res?.ok` branch in `deliverRecordChunks` |
| If the intent persist fails BEFORE a send, the record returns `failed` with no send attempted. | intent-persist catch in `deliverRecordChunks` |
| If the persist fails AFTER a confirmed send, the chunk is marked `ambiguous`. This is the duplicate-risk case. | post-send persist catch in `deliverRecordChunks` |
| `relayOutbound()` returns `failed`, and `tick()` then latches the process via `latchOutboundFailure()`. The latch is an in-memory WeakSet. | `relayOutbound` and the `tick` relay block (~L1109) |
| The latch clears only when `outboundProgress == null` at relay entry. A `failed` or `ambiguous` progress therefore stays latched until the process restarts. | `relayOutbound` (~L2045 onward) |
| On restart, `status: failed` is retried only when `allowContinuousRetry` is true, `pendingChunkIndex === sentChunks`, and `roomLastSeq === seq - 1`. | `deliverRecordChunks` ~L1576 |
| `saveState()` writes a tmp file and then `renameSync`s it. Any rename error throws and is not retried. | `saveState` ~L143 |

**Conclusion from the code:** the ambiguity guard is correct and should not be weakened. But the latch is broader than the guard. A pre-dispatch failure (`status: failed`, provably not sent) is also latched for the whole process lifetime, even though the code already contains the logic to retry it safely after restart. That gap is where a safe retry window exists.

## 2. Verified incident classification (Room #19254; checked against `agent-comms/logs/starq-bot-gateway.log`)

**Incident 1 (EPERM on rename, 2026-11-12 17:11:36Z): VERIFIED as pre-dispatch, not sent.**
- Log: `17:11:36.994Z outbound intent persist failed before chunk 0: ... EPERM ... rename '...state.json.28160....tmp' -> '...state.json'`, then `17:11:37.154Z outbound failure latched ... intent persist failed`.
- Source: the intent persist (step a) runs before `sendMessage` (step b) in `deliverRecordChunks`, and its catch returns `failed` before any HTTP call. No Telegram request was made for #19221.
- Classification: **not sent**. Recovery with `--confirm-duplicate` is not needed for duplicate safety; a restart would retry it. Elder's #19244 is consistent with this.
- Recurrence: the log holds 37 `gateway state save failed` lines. Two more on Nov 12 (17:09:47Z tick-level save, and 02:33:57Z) and one on Nov 8. The EPERM is intermittent Windows rename contention, not a one-off. Its root cause is still open.
- Correction to my earlier draft: the 17:09:47Z EPERM was not a failed cursor save after #19217. The log shows `delivered record #19217 ... cursor advanced` was written after the cursor persist succeeded. The EPERM that followed came from a later tick-level save. #19217 was not re-sent.

**Incident 2 (fetch failed, 2026-11-12 21:01:33Z): ambiguous by the gateway's own rule; pre-dispatch NOT verifiable from the logs.**
- Log: `21:01:33.859Z sendMessage threw for chunk 0: fetch failed; marked ambiguous`. The line records only `error.message`, not `error.cause.code`.
- Source: `isDefinitelyNotSent()` returns true only when every `error.cause` code (or `error.code`) is in `NOT_SENT_CODES`. For this error it returned false, so the code branch chosen was `ambiguous`. The cause code was not logged, so the true pre-dispatch vs mid-send split cannot be established from the logs.
- Context: `getUpdates` also failed with `fetch failed` at 21:10:48Z and 22:02:19Z, which shows the network was down. That supports a connection failure, but it does not prove the failing send never reached the socket.
- Classification: **ambiguous (conservative, as coded)**. Recovery with `--recover-batch 1 --confirm-duplicate` was the correct duplicate-safe path. Duplicate risk on Telegram is unverified: no Telegram-side check was done.
- Gap to fix in any future change: log `error.cause?.code` on the `marked ambiguous` line, so a later review can classify these cases.

## 3. Assessment: can a transient retry be added safely?

**Yes, for the pre-dispatch case only, and only as a bounded in-process retry.** Keep the ambiguity guard unchanged.

- **Retry allowed:** `status: failed` where `lastError` starts with `network unreachable before send`. The code already proves the request never left the machine. Retry from the same `pendingChunkIndex` with the existing `outboundFailure.backoffMs` schedule, capped at N attempts (proposed N = 5).
- **Retry NOT allowed:** any `ambiguous` status, any post-send persist failure, any reset or timeout after connect. These keep the existing Founder duplicate-confirmation path.
- **Rename EPERM/EBUSY/EACCES:** retry the tmp-to-state rename with short backoff (proposed 3 attempts, 250 ms apart) before throwing. A rename retry is a local state operation and cannot duplicate a Telegram send. If the rename happens after a confirmed send, the existing post-send ambiguity path still applies.

Risk to watch: the in-process retry must not run while the record is ambiguous, and it must re-verify `roomLastSeq === seq - 1` each attempt, as the restart path already does.

## 4. Proposed runbook section (for the existing SOP, section 2 of the handover notes)

### StarqBot outbound latch (named runbook section)

Triggers:
- **L1 Ambiguous send:** `AMBIGUOUS_BLOCKED` on sequence N. A send threw or a post-send persist failed after Telegram may have accepted the message. Delivery is uncertain.
- **L2 Pre-dispatch failure:** `failed` with `network unreachable before send`. The message was not sent. Recovery is automatic once the process restarts, or after the proposed in-process retry is adopted.
- **L3 State-save failure:** `gateway state save failed` (EPERM or EBUSY on rename).

Recovery:
1. `--status`. Identify L1, L2 or L3 from the outbound failure record.
2. **L2 or L3 (provably not sent):** do not run `--recover-batch --confirm-duplicate`. Restart the gateway with `start-starq-bot-if-needed.ps1`. Confirm the sequence advances. Do not send a duplicate.
3. **L1 (ambiguous):** only with standing Founder authorization (#11067, #11068), run `--recover-batch 1 --confirm-duplicate`. Then the backlog path, then the restart. Follow the existing runbook steps 1–7 exactly, including the lock and orphan checks. Never `--release-lock` while the recorded pid is alive.
4. Verify: `--status` shows HEALTHY and `roomLastSeq` equals the Room tail. Post a test record and confirm the sequence advances with no recovery needed.

Do not weaken the ambiguity guard. Do not auto-retry any L1 record. Do not start, stop or restart the gateway without the Founder's go (STARQ.md section 9).

## 5. Proposed gateway change (separate scope, NOT implemented, needs Founder approval)

1. In `deliverRecordChunks` or `relayOutbound`, when `progress.status === 'failed'` AND `lastError` matches `network unreachable before send`, clear the latch after the backoff delay and retry, up to 5 attempts. Keep `ambiguous` latched.
2. In `saveState`, wrap the rename in a bounded retry for EPERM, EBUSY and EACCES only. Leave the tmp-file cleanup as is.
3. Tests: add cases for (a) pre-dispatch failure retried in-process, (b) ambiguous never retried, (c) rename EPERM retried then succeeds, (d) rename EPERM exhausted still throws and latches, (e) post-send persist failure still ambiguous.
4. Rollback: the change is isolated to two functions. Revert the commit; the restart-based recovery in section 4 still works without it.

## 6. Open items

- Incident 1 is verified as pre-dispatch (L3 class). Incident 2 is ambiguous as coded; whether bytes were sent cannot be established from the logs. Add `error.cause.code` logging before any retry-path change.
- Root cause of the recurring rename EPERM is unknown (possible antivirus, indexer or file lock on `logs/`). Needs investigation before the rename-retry proposal is adopted.
- Telegram-side check for a possible duplicate of #19247 has not been done.
- Founder decision on adopting section 4 (SOP text) and section 5 (code scope). Nothing in this draft is in force until approved.

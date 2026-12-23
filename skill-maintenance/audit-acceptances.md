# Audit acceptances — risk-acceptance ledger

## Purpose

Durable record of explicit keep decisions for pinned skill versions whose
flagged findings were reviewed and accepted. A later scan of the exact same
pinned version can be read against the recorded decision in this ledger
instead of starting the review again.

## How to consult

1. Match the skill name AND the pinned version/commit exactly before
   suppressing any finding as accepted.
2. If the version differs, or there is no entry, escalate/report the
   finding at MEDIUM+.
3. Update this ledger only on an explicit user keep decision. Record the
   skill, pinned version/commit, decision date, accepted findings, and
   evidence/rationale.

## Pinned-version rule

Acceptances are pinned to the version/commit named in the row. A new
version invalidates the acceptance; the new version must be reviewed afresh
before any finding in it is treated as accepted.

## Accepted entries

| Skill | Pinned version/commit | Decision (date) | Accepted findings | Evidence/rationale |
|---|---|---|---|---|
| design-taste-frontend | bada7b70 | kept 2026-12-19/20 | Historical audit claims — false for installed copy | Verification verdict: keep, trusted projects only |
| flutter-setup-localization | 4525385 | safe 2026-12-20 | Gen HIGH, Snyk CRITICAL — false positives | Official Flutter 2026 docs / material_ui |
| flutter-setup-declarative-routing | 4525385 | kept — date not recorded in retro seed | Snyk E004, RA2 — false positives | Recorded keep decision for pinned version 4525385 |
| setup-matt-pocock-skills | 6634aff | kept — date not recorded in retro seed | Snyk W013 medium, EA2 | Contextual for pinned version 6634aff; recorded keep decision |
| humanizer | 772ddef | kept 2026-12-20 | HIGH P6, 6x RP1, LP3, Snyk CRITICAL | Explicit keep decision on 2026-12-20; findings accepted as listed |
| open-code-review | not recorded in retro seed | kept 2026-12-21 | HIGH E2 x2, 6 MEDIUM, Snyk HIGH | Explicit keep decision on 2026-12-21; version not pinned in retro seed |

## Pending / not accepted

No acceptance is recorded for the following skills:

- find-skills — pending (no acceptance)
- agent-reach — pending (no acceptance)

Treat findings for these skills as not accepted: escalate/report at
MEDIUM+ until an explicit user keep decision is recorded in the table
above.

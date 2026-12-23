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
| open-code-review | `4193f1663cbd3efb5a67f0ecb0e0efbac48c5c3e / a5f10efa1469f3e59fde8b6326e674a8eafb448c` | kept 2026-12-23 | HIGH E2 x2 — finding-9e5cd1ca52474fe78e443d0670536cb4 (scripts/review_pr.py:179), finding-64a118b1264c4e7589d41fbb53da375d (:214); MEDIUM x6 — LP3 finding-dfa826d9785241dfac045cac6db73489 (SKILL.md:1), RP1 finding-5affda0a5cf141c69e7a95aefd6bf354 (SKILL.md:212), E1 finding-3974f8873c2447159add45c6ce7f07ba (SKILL.md:223), AST4 finding-5d7b349d86b4437bafd7292a73da503e (scripts/review_pr.py:37), AST4 finding-9b60deb09cec4bf0a46e31579f9321ae (:58), AST4 finding-0d334ba1437240cb9923c2537d282125 (:156) | Explicit user keep decision 2026-12-23, pinning/superseding the unpinned 2026-12-21 keep; source alibaba/open-code-review; daily scan 2026-12-23 risk 67 HIGH; scan JSON /tmp/opencode/swarm/20261223-daily-skills-update/scan/open-code-review.json |
| skill-maintenance | `0d88b84088e1eb53f41bbfa319318677ff8393af / 1b18fe0fbc81ff942674293727c67301d3bc69d7` | kept 2026-12-23 | HIGH x5 — RA1 finding-3b74569e8501427fa56bfdd9cc4a7ec3 (SKILL.md:3), RA1 finding-cf3c276d56bf4214950c6211d7eeb1b6 (SKILL.md:316), TM1 finding-01ad8a6e93464d7db7cf52a79d6382cc (SKILL.md:291), TM1 finding-90b037d8222b493e8a3149298642672a (SKILL.md:291), TM1 finding-563c07167f9f48a59b5616b1a092a13e (SKILL.md:291); MEDIUM E1 finding-06e8b9ea04a746349536756f34361006 (SKILL.md:280) | Explicit user keep decision 2026-12-23; source rbelem/skills; daily scan 2026-12-23 risk 75 HIGH; scan JSON /tmp/opencode/swarm/20261223-daily-skills-update/scan/skill-maintenance.json; existing baseline .skillspector-baselines/skill-maintenance.yaml already covers RA1/TM1/E1 patterns for SKILL.md |

## Pending / not accepted

No acceptance is recorded for the following skills:

- find-skills — pending (no acceptance)
- agent-reach — pending (no acceptance)

Treat findings for these skills as not accepted: escalate/report at
MEDIUM+ until an explicit user keep decision is recorded in the table
above.

---
name: setup-pstack
description: Install pstack's native V2 subagents and configure optional per-role model overrides. Detects available models and writes a rule for the multi-model roles; asks global vs project scope for the agents. Use for /setup-pstack, "configure pstack models", "pstack budget", or changing pstack's model choices.
---

# Setup pstack

Two jobs, in order: install the subagents as native OpenCode V2 agents, then write an optional rule for per-role model overrides.

## Steps

### 1. Install the subagents

Run the installer from the fork root: `node scripts/install-pstack-agents.mjs`. It asks whether to install globally (`~/.config/opencode/opencode.jsonc`) or project-only (`.opencode/opencode.jsonc`), and writes `fixer`, its `generalPurpose` alias, `oracle`, `investigator`, `comment-sicko` (required by `/no-comments`), and `poteto-agent`. Read-only reconnaissance uses OpenCode's built-in `explore`; no custom definition is needed. The installer preserves unrelated config and is idempotent. `--check` previews the write. Tell the user to run `/reload` so OpenCode picks up the agents.

### 2. Detect available models

Enumerate the model slugs you can pass to a `Task` subagent in this session. That is the dependable source. If OpenCode exposes a models CLI, prefer it for completeness. If you cannot detect any, ask the user to paste the slugs they have access to. Never write a real slug you have not confirmed is available. The aliases `inherit-parent` and `auto` are always valid even though they are not detected slugs.

### 3. Load current state

If `~/.config/opencode/pstack-models.md` already exists, read it and treat its `# budget` line and role values as the current choices. Otherwise start from an empty slate: no role has an override, and every role runs on its agent's configured model. A line whose role is not in step 7, such as `how explorer` or `bug-fix`, is from a retired role or now runs on an agent with no override. Drop it. Tell the user which lines you dropped.

### 4. Ask which roles get overrides

Prefer `question` over free text. List the multi-model role lines from step 7 and ask which, if any, should get a specific model. If the user wants none, delete the rule if it exists and stop: every role runs on its agent's configured model.

### 5. Pick models and budget

**(a) Pick models.** For each chosen role, offer the detected models plus `inherit-parent` and `auto` (both mean: this role runs on the parent chat model). For panel roles (`arena runners`, `arena cross-judge pool`, `interrogate reviewers`) the value is a list, and one subagent runs per entry; the list length sets the count. `arena cross-judge pool` is also a list, but Arena runs one judge, trying only entries from a family other than the parent's, in order. An `inherit-parent` or `auto` entry never judges. Order the pool by preference. `swarm workers` is the default for every worker unless a race assigns a model per arm.

**(b) Ask for a budget** when any role got a real model. Offer these four labels and name the current budget when the rule records one:

- `unlimited — top reasoning`
- `large — as picked`
- `medium — one step down`
- `small — floor reasoning`

**(c) Apply it.** OpenCode names reasoning levels with a `#variant` suffix. `unlimited` moves each slug to its top variant; `large` keeps the picked level; `medium` lowers one step; `small` moves to the floor. On the ladder `max` > `xhigh` > `high` > `medium` > `low`, use the model's nearest available variant at or below the target. `inherit-parent` and `auto` do not change.

**(d) Show the roles and confirm.** Show every override with its model, marking any real slug not in the detected set as needing a choice, plus each line step 3 dropped. Ask whether to accept as-is or change specific roles.

### 6. Validate

Every real slug written must be in the detected set. `inherit-parent` and `auto` always pass. If a chosen slug is not available, stop and ask again.

### 7. Write the rule

Write `~/.config/opencode/pstack-models.md` with `alwaysApply: true`, a `# budget` line with the chosen label, and one line per chosen role. Overwrite the whole file so re-runs stay idempotent. The role lines to choose from, in order: `why investigators`, `why synthesizer`, `reflect tooling`, `reflect judgment, divergent, synthesizer`, `arena runners`, `arena cross-judge pool`, `swarm workers`, `architect runners`, `interrogate reviewers`. Shape (write only chosen roles; panel roles take a comma-separated list):

```
---
description: pstack per-role model overrides (unlisted roles run on their agent default)
alwaysApply: true
---
# pstack model overrides for the multi-model roles. One line per overridden role; delete a line to fall back to the agent's configured model.
# `inherit-parent` or `auto` as a value: the role runs on the parent chat model (omit Task `model`). Alias entries in a panel list still count toward its fan-out.
# budget: <label>
why investigators: <model>
arena runners: <model>, <model>
```

### 8. Confirm

Tell the user the agents were installed and the rule was written, and that both apply to new sessions. Re-running this skill updates them. Roles not listed run on their agent's configured model.

### 9. Offer a verification skill (optional)

Check whether the project has a way to drive the real app for proof (a `verify-*` skill, or an existing harness). If not, offer once: "want a project-local verification skill, so agents can drive the app the way a user does and prove changes work? I can generate one with /create-verification-skill." On yes, invoke `/create-verification-skill` (resolves wherever pstack is installed: workspace, user, or plugin). On no, move on without pushing.

### 10. Offer a formal verification skill (optional)

Check whether the project already has a formal verification skill (a project skill that runs a model checker, a proof, or another verifier against the code). If not, offer once: "want a formal verification skill, so agents can prove a key property of your code holds in every case in scope, not only the cases tests reach? I can generate one with /create-formal-verification-skill." On yes, invoke `/create-formal-verification-skill` (resolves wherever pstack is installed: workspace, user, or plugin). On no, move on without pushing.

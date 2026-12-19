# pstack (OpenCode port)

Port of the **pstack** Cursor plugin by Lauren Tan ([poteto](https://github.com/poteto)) — source: <https://github.com/cursor/plugins/tree/main/pstack>, v0.15.51, MIT (see `LICENSE.upstream`).

This port targets **OpenCode**. Skill bodies are otherwise verbatim upstream prose with the mechanical substitutions below.

**Upstream of record** is the GitHub URL above, cloned fresh by `pstack-update`/`scripts/port-pstack.mjs`. The local `~/Workspace/github.com/cursor/plugins/pstack/` tree is a cache and may be stale; never infer drift from it. Read the version from `.cursor-plugin/plugin.json`. For OpenCode tool signatures, query the local tool catalog (the `search` tool) before web docs: snippets are often truncated and the catalog is authoritative.

## Substitutions applied

| Upstream (Cursor) | Here (OpenCode) |
|---|---|
| the `Ask…Question` tool (one token upstream) | `question` tool |
| Cursor rules file `pstack-models.md` (Cursor user config `rules` dir) | `~/.config/opencode/pstack-models.md` |
| Cursor skills paths (user-level `~/…cursor…/skills`, workspace `.cursor`-relative) | `~/.config/opencode/skills/` / `.opencode/skills/` |
| Cursor rules paths (workspace `.cursor/rules/`) | `.opencode/rules/` |
| Cursor cloud agent | background agent |
| `generalPurpose` / `general` subagent type | native agents `fixer` + `generalPurpose` alias, `oracle`, `investigator`; built-in `explore` for read-only recon |
| `deslop` skill from `cursor-team-kit` | `stop-slop` skill (`/stop-slop`) |
| direct CLI runs (CLI/TUI verification) | direct CLI runs |
| the `agent-browser` skill / "control skill" (UI verification) | the `agent-browser` skill |
| the `write-a-skill` skill | the `write-a-skill` skill |
| `agent-transcripts/` directory | session transcript store (`opencode` sessions; query via `opencode` session commands, not the filesystem) |
| Leftover Cursor config paths and "Cursor" product references | adapted to OpenCode equivalents |
| Cursor's `/loop` command | native **automation** tool (`at` / `every` / `cron` / MCP `event` triggers; `prompt` / `code` / `shell` actions) |
| "read `<path>/SKILL.md` first" in delegate prompts | `@poteto-mode` mention in the spawn prompt, so OpenCode loads the skill by id |
| Cursor Cloud Automations | native automation with an MCP `event` trigger (where the server advertises push events) |

`skills/unslop/SKILL.md` additionally carries `metadata: opencode/autoinvoke: "true"`.

Skills with `disable-model-invocation: true` are user-invoked on Cursor via the slash menu. OpenCode (this build) does not derive slash commands from skills, so `commands/<name>.md` wraps each such skill (principles and `recall` excluded) in a slash command that loads the skill by exact id. Agents install through `scripts/install-pstack-agents.mjs` as native V2 agents (see below); `pstack/agents/` keeps their Markdown definitions for portability.

## Native V2 subagents and model routing

`scripts/install-pstack-agents.mjs` installs pstack's subagents as native OpenCode V2 agents in `opencode.jsonc`. Run it from `/setup-pstack`; it asks global (`~/.config/opencode/`) vs project-only (`.opencode/`) scope. `--check` previews the write. Installation is idempotent and preserves unrelated config.

| Role | Spawn | Defined by |
|---|---|---|
| code delegates (`feature, refactoring`, `bug-fix`, `perf-issue`, `hillclimb`), panel runners/workers | `fixer` (also `generalPurpose`, its alias, so upstream's spawn name works unchanged) | installer |
| judgment, prose, design review, arena cross-judge | `oracle` (read-only) | installer |
| read-only reconnaissance (`how` explorers, recall, transcript mining) | `explore` | OpenCode built-in |
| evidence roles needing shell + MCP (`why` investigators/synthesizer, `reflect` reviewers/synthesizer) | `investigator` (not read-only) | installer |
| `/no-comments` reviewer | `comment-sicko` (read-only) | installer |
| full poteto-mode delegate for playbook steps | `poteto-agent` | installer |

Models and variants are configured on the agents themselves. `/setup-pstack` optionally writes per-role overrides to `~/.config/opencode/pstack-models.md` for the multi-model panel roles; every other spawn omits `model`. The `oh-my-opencode-slim` seats and their `oh-my-opencode-slim.jsonc` chains are retired.

Upstream's `poteto-agent` requires every delegate to read `poteto-mode/SKILL.md` in full before work and warns that substituting a generic agent skips that read and drifts. The installer gives `fixer` and its `generalPurpose` alias that instruction; delegates load the skill with a `@poteto-mode` mention in the spawn prompt, so no filesystem path search is needed.

## Native V2 features used in place of Cursor

- **Automations** replace Cursor's `/loop` and cloud automations. `poteto-mode/SKILL.md` → "Wake-ups and polling" is the canonical reference: `trigger` is `at`, `every`, `cron`, or an MCP `event`; `action` is a `prompt`, a `code` script with persistent `state`, or a `shell` command. `list_mcp_events` checks whether an event trigger is available; otherwise use a timer. Always delete the automation when the run ends.
- **Agent-level permissions** replace per-spawn `readonly: true`: `oracle` denies edits, `investigator` keeps shell + MCP, and `explore` is read-only.
- **Skill loading by id** (`@poteto-mode` in a prompt) replaces "find the skill folder by path" in delegate kickoffs.
- **Session tools** replace the `agent-transcripts/` directory: transcript mining goes through OpenCode sessions, never a filesystem glob across projects.
- **Structured model variants** (`{providerID, model, variant}` and per-provider `variants`) are what the `#variant` suffix in `pstack-models.md` refers to.

## Maintenance

`/pstack-update` delegates the mechanical re-port to `scripts/port-pstack.mjs`: `--check` prints the plan and runs the retired-token residue gate; `--apply` copies and substitutes, refusing to overwrite files with hand-written V2 adaptations unless `--force`. The substitution table is defined in that script and documented above. `scripts/check-skills.sh` validates frontmatter across the nested skills, agents and commands that top-level discovery misses.

## Install

```sh
# one pass: all 60 skills, 27 command wrappers, and the native V2 agents
# asks global vs project scope; --check previews and writes nothing
scripts/install-pstack.sh
```

## Not ported

- `automations/benny/` (Cursor cloud-automation workflows)
- `docs/guide/` (Cursor-oriented walkthrough)
- `.cursor-plugin/`, plugin manifest, upstream README

These rely on Cursor-plugin infrastructure that has no OpenCode equivalent; port on demand.

## Guardrails

This repo's SkillSpector gate (`scripts/scan-skills.sh`) scans top-level skill directories only, so `pstack/skills/` is outside CI. A manual scan of the fork reports upstream's own findings, and they are carried verbatim on purpose — do not baseline them away:

- `poteto-mode` — TM1 HIGH on `git push --force` (matched inside `git push --force-with-lease` in `playbooks/babysit.md`, a step that forbids the babysitter from force-pushing). The string is upstream's.
- `typescript-best-practices` — AE1 HIGH, a partial reference analysis of `references/patterns.md`; the file exists.
- `poteto-mode` — also accepted as upstream-verbatim (recorded decision, 2026-12-19 daily skills update; identical in upstream v0.15.51, none introduced by the port): LP3 MEDIUM at `SKILL.md:1` (no `permissions`/`allowed-tools` scope declared while the bundled scripts use env/network/shell — this is a playbook index meant to run with the agent's full permissions, so a restrictive declaration would misdescribe it), EA2 MEDIUM at `SKILL.md:79` ("proceed without asking" in Autonomy — deliberate autonomy on reversible work is the skill's purpose), and SC1 LOW x2 at `scripts/package.json:13-14` (`"bun-types": "latest"`, `"typescript": "latest"` in a private tool package whose `bun.lock` is tracked). With those recorded, a complete-analyzer manual scan of `poteto-mode` shows no findings beyond TM1 HIGH plus these accepted items, and `typescript-best-practices` shows only AE1 HIGH.


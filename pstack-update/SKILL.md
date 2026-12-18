---
name: pstack-update
description: Update the rbelem/skills pstack fork (OpenCode port of poteto's pstack) from upstream cursor/plugins. Use when the user says "update pstack", "sync pstack", "pull pstack upstream", or asks what changed in pstack upstream.
---

# pstack update

Mechanical re-porting is `scripts/port-pstack.mjs`. This skill owns only the judgement calls the tool cannot make.

## Run the tool

```sh
# Fresh upstream clone (the local ~/Workspace/github.com/cursor/plugins/pstack/ tree is a cache, not the upstream of record)
git clone --depth 1 --filter=blob:none --sparse https://github.com/cursor/plugins.git /tmp/opencode/cursor-plugins
cd /tmp/opencode/cursor-plugins && git sparse-checkout set pstack

cd ~/Workspace/github.com/rbelem/skills
node scripts/port-pstack.mjs --check        # plan + residue gate; never writes
node scripts/port-pstack.mjs --apply        # copy + substitute; refuses to clobber adapted files
bash scripts/check-skills.sh                # frontmatter of nested skills, agents, commands
bash scripts/test-pstack.sh                 # statechart, poteto-mode, tsc --strict
```

`--apply` exits 2 when the write set contains a file with hand-written V2 adaptations; those must be re-applied by hand or accepted with `--force`. The tool never touches `commands/`, `agents/`, `README.md`, `LICENSE` or `scripts/`: those are fork-owned. Its `--check` includes the retired-token residue gate; a hit fails the run.

## Judgement calls

- **Upstream of record** is the URL above. Read the version from `/tmp/opencode/cursor-plugins/pstack/.cursor-plugin/plugin.json`. The local Cursor tree may be stale; do not infer drift from it.
- **Substitution table** lives in `pstack/README.md` for humans and in `scripts/port-pstack.mjs` for execution. When upstream introduces a new Cursor-only token, add it to *both*, then re-run `--check`. For OpenCode tool signatures, query the local tool catalog (the `search` tool) before web docs; snippets are often truncated.
- **Required substitutions** are Cursor paths/tools with an OpenCode equivalent. A long hand-written essay about agent seats, variants, or transcripts is *not* a substitution: restore upstream prose unless it encodes a V2 constraint (per-spawn `readonly`, MCP event triggers, skill loading by id).
- **Fork-owned files** keep their names and frontmatter: `skills/pstack-tdd`, `skills/pstack-teach` (lock-file collisions), `unslop`'s `metadata: opencode/autoinvoke`, the `commands/` wrappers, and `agents/`. A new upstream skill that collides with a lock-tracked name gets a `pstack-` prefix and a `name:` to match; a new user-invoked skill also needs a `commands/<name>.md` wrapper.
- **V2 adaptations** the port deliberately keeps: native agents in `opencode.jsonc` (installed by `scripts/install-pstack.sh`), agent-level permissions instead of `readonly: true`, the automation tool instead of `/loop`, `@poteto-mode` skill loading instead of path search, and session tools instead of `agent-transcripts/`.
- **Do not port** `automations/benny/` (Cursor+Slack) or `docs/guide/` (Cursor-install oriented) without asking.

## Ship

Stage only `pstack/`, `pstack-update/` and the changed `scripts/` files; the repo carries unrelated uncommitted work. Never `git add -A`; do not amend or rebase. The repo's pre-commit hook prunes untracked `.opencode/` artifacts before a commit, so check `git status` first and expect unrelated scratch files there to disappear.

Reinstall with `scripts/install-pstack.sh --global` (or `--project`). It copies all 60 skills, the command wrappers and the native agents in one idempotent pass; `--check` previews it. `skills update -g -y` cannot apply `pstack/skills/*` entries, so do not rely on it. `scripts/check-models.mjs` validates that every pinned agent model exists; run it before shipping an agent change.

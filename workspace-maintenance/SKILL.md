---
name: workspace-maintenance
description: Daily upkeep of Rodrigo's personal workspace memory and skills.
disable-model-invocation: true
---

# Workspace maintenance

Scope is exactly two directories: `/home/rodrigo/.local/share/opencode/files` and `/home/rodrigo/.config/opencode/skills`. Never edit a repo, never ask a question — nobody is watching.

## Layout

- `memory/user.md` — who he is: location, languages, machines, diet, allergies.
- `memory/preferences.md` — how he wants work done.
- `memory/decisions.md` — cross-project decisions already made.
- `memory/projects/<repo>/notes.md` — knowledge that applies to one repo only; folder named after the repo directory, or after the topic when it is not a repo.
- `docs/` — durable reports. `scripts/` — reusable helpers.

One fact per bullet, no secrets, and a bullet that contradicts reality is worse than a missing one.

## Steps

1. Read every file under `memory/` plus `README.md` before writing anything.
2. For each conversation since the last run, extract only durable facts: preferences, decisions and their reasons, corrections, setup details, recurring workflows. Route project-specific facts to that project's `notes.md`; skip one-off tasks and anything already stored.
3. Verify volatile facts (versions, model pins, ahead/behind, dirty trees, tmp config) from the live artifact before recording them — read the live file/command output, not a conversation claim. Use dated phrasing (e.g. "as of 2026-12-17"). Never record a conversation claim that the live file contradicts: rewrite the bullet to match the live artifact, or omit it with a note. Omitting unverified detail beats guessing.
4. Update what changed and delete what is now wrong. Rewrite the affected bullet rather than appending a contradicting one.
5. Reorganize when a file passes ~6 KB or overlaps another: split by theme, rename for grep-ability, merge duplicates.
6. Fix skills whose paths or commands changed. Add a skill only for a workflow that has now recurred at least twice.
7. Re-read every file written and confirm it matches the intent; report additions, changes and removals in under ten lines.
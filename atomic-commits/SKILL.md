---
name: atomic-commits
description: Split a dirty worktree into atomic, per-concern commits and verify each one. Use when the user says "split changes in atomic commits", "commit this in atomic commits", "commit each fix separately", or asks to untangle mixed work before committing.
---

Turn a dirty tree into a sequence of small commits, each one a single change that stands on its own.

## Steps

1. **Read the state.** Run `git status --porcelain=v1 --untracked-files=all`, `git diff`, `git diff --cached`, and `git log --oneline -8` (match the existing subject style and prefixes).

2. **Inventory and group.** List every changed path and classify it by concern. One concern is one commit; a file touched for two reasons (e.g. a rename plus a logic fix) is two commits, split with `git add -p` or a staged patch. Untracked scratch files the user did not ask to commit stay out.

3. **Protect unrelated work.** Never stage, stash, revert, or delete a change that belongs to the user's in-flight work. If a path is unrelated to the requested commits, leave it dirty and say so in the report.

4. **Commit one concern at a time.** Stage only that concern's paths or hunks. Run the repo's own check on the staged index when it has one (`bash tests/run-checks.sh`, `bun run check`, `nix flake check`, …); if it fails, fix only this concern before committing. Subject in the repo's style, often `fix(scope):`, `chore(scope):`, or `feat(scope):`.

5. **Verify at the end.** Exactly the intended paths landed in each commit (`git show --stat`), the tree is clean except the untouched unrelated files, and every new commit passes the check command.

6. **Report.** Hashes and a one-line description per commit, the checks that passed, and what was deliberately left dirty.

## Rules

- Stage explicit paths or hunks only; never `git add -A`.
- Never use `--no-verify` manually; it is pipeline-only, after explicit checks pass.
- Report push or hook failures instead of working around them.
- Do not amend, rebase, or rewrite commits you did not create — including an unattended updater's commits.
- Do not push unless asked.
- Prefer a slightly larger honest commit over a commit that does not build or pass its checks.

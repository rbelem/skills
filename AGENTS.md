# AGENTS.md
- Skills live in top-level skill dirs in this repo.
- pstack skills: `pstack/skills/`
- `pstack-update/` + `skill-maintenance/` are skills here.
- Guardrails: `scripts/check-skills.sh`, `scripts/check-skill-sync.sh`, `scripts/scan-skills.sh`, `scripts/test-pstack.sh`
- Never stage/touch: `?? .agents/`
- Never stage/touch: `?? skills-lock.json`
- Stage explicit paths only; never `git add -A`.
- No amend / rebase / force-push.
- Pre-commit hook must pass; never bypass.

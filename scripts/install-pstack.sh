#!/usr/bin/env bash
# install-pstack: install the pstack skills and native V2 agents in one idempotent pass.
#
# Usage: scripts/install-pstack.sh [--global|--project] [--check]
#
# With no scope flag the script asks. --check prints the plan and writes nothing.
# Skills are copied from pstack/skills/<name> into the skills root; commands and
# agents come from the fork. The skills CLI cannot apply pstack/skills/* entries,
# so direct copy is the supported path (see pstack-update/SKILL.md).

set -euo pipefail

ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
FORK="$ROOT/pstack"
CHECK=0
SCOPE=""
PROJECT_DIR=""

while [ "$#" -gt 0 ]; do
  case "$1" in
    --global) SCOPE=global ;;
    --project) SCOPE=project ;;
    --check) CHECK=1 ;;
    --project-dir) [ "$#" -gt 0 ] || { printf "install-pstack: --project-dir needs a path\n" >&2; exit 2; }; PROJECT_DIR=$2; shift ;;
    *) printf 'install-pstack: unknown option %s\n' "$1" >&2; exit 2 ;;
  esac
  shift
done

if [ -z "$SCOPE" ]; then
  if [ ! -t 0 ]; then
    SCOPE=project
  else
    printf 'Install pstack [g]lobal or [p]roject only? (g/p) [p]: '
    read -r answer || answer=p
    case "$answer" in
      g|global) SCOPE=global ;;
      *) SCOPE=project ;;
    esac
  fi
fi

if [ "$SCOPE" = global ]; then
  SKILLS_DIR="${HOME}/.agents/skills"
  COMMANDS_DIR="${HOME}/.config/opencode/command"
  AGENT_SCOPE=--global
else
  TARGET="${PROJECT_DIR:-$ROOT}"
  SKILLS_DIR="$TARGET/.opencode/skills"
  COMMANDS_DIR="$TARGET/.opencode/command"
  AGENT_SCOPE="--project --project-dir $TARGET"
fi

printf 'scope: %s\n  skills: %s\n  commands: %s\n' "$SCOPE" "$SKILLS_DIR" "$COMMANDS_DIR"

if [ "$CHECK" = 1 ]; then
  printf 'check: %s skill(s) would be installed\n' "$(find "$FORK/skills" -mindepth 1 -maxdepth 1 -type d | wc -l)"
  # shellcheck disable=SC2086
  node "$ROOT/scripts/install-pstack-agents.mjs" --check $AGENT_SCOPE
  exit 0
fi

mkdir -p "$SKILLS_DIR" "$COMMANDS_DIR"

installed=0
for src in "$FORK"/skills/*/; do
  name=$(basename "$src")
  dest="$SKILLS_DIR/$name"
  # Overwrite the skill body; copy only files the fork ships.
  mkdir -p "$dest"
  cp "$src/SKILL.md" "$dest/SKILL.md"
  for extra in "$src"worker.md "$src"references; do
    if [ -e "$extra" ]; then
      if [ -d "$extra" ]; then
        cp -R "$extra" "$dest/"
      else
        cp "$extra" "$dest/"
      fi
    fi
  done
  installed=$((installed + 1))
done

for src in "$FORK"/commands/*.md; do
  [ -f "$src" ] || continue
  cp "$src" "$COMMANDS_DIR/$(basename "$src")"
done

# shellcheck disable=SC2086
node "$ROOT/scripts/install-pstack-agents.mjs" $AGENT_SCOPE
printf 'installed %s skill(s), %s command(s), and the native agents\n' \
  "$installed" "$(find "$FORK/commands" -name '*.md' | wc -l)"
printf 'Run /reload in OpenCode to pick up the changes.\n'

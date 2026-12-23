#!/usr/bin/env bash
# test-pstack: run the pstack fork's TypeScript test suites.
#
# Two trees, two runners:
#   pstack/skills/statechart/scripts   node --test  (needs fast-check)
#   pstack/skills/poteto-mode/scripts  bun test     (needs commander) + tsc
#
# The statechart TLC tests skip themselves unless TLA2TOOLS points at
# tla2tools.jar. With nix available this script realises nixpkgs#tlaplus and
# uses its jar, so a plain run exercises all 334 tests.
#
# Statechart declares Node 22.18-22.x / 23.6+ (its SKILL.md). Node 26
# changes uncaught `throw null` stderr to include a module_job frame,
# breaking upstream cli.test.ts's exact-stderr assertion, so this script
# selects a supported runtime (STATECHART_NODE overrides) instead of
# editing that upstream-verbatim test.
#
# Usage: scripts/test-pstack.sh [--no-tlc]
# Exit 0 = every suite passed.

set -uo pipefail

REPO_ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
SKILLS="$REPO_ROOT/pstack/skills"
STATECHART="$SKILLS/statechart/scripts"
POTETO_MODE="$SKILLS/poteto-mode/scripts"
status=0

if [[ "${1:-}" != "--no-tlc" && -z "${TLA2TOOLS:-}" ]] && command -v nix >/dev/null 2>&1; then
    TLA2TOOLS="$(nix build --no-link --print-out-paths nixpkgs#tlaplus 2>/dev/null)/share/java/tla2tools.jar"
fi
if [[ -n "${TLA2TOOLS:-}" && ! -f "$TLA2TOOLS" ]]; then
    echo "test-pstack: TLA2TOOLS=$TLA2TOOLS is not a file — TLC tests will skip" >&2
    TLA2TOOLS=""
fi
export TLA2TOOLS
[[ -n "${TLA2TOOLS:-}" ]] || echo "test-pstack: no tla2tools.jar — TLC tests will skip" >&2

node_supported() {
    local bin="$1" version major minor _patch
    [[ -x "$bin" ]] || return 1
    version="$("$bin" --version 2>/dev/null)" || return 1
    IFS=. read -r major minor _patch <<<"${version#v}"
    [[ "$major" =~ ^[0-9]+$ && "$minor" =~ ^[0-9]+$ ]] || return 1
    if [[ $major -eq 22 ]]; then
        [[ $minor -ge 18 ]]
    elif [[ $major -ge 23 && $major -lt 26 ]]; then
        [[ $major -gt 23 || $minor -ge 6 ]]
    else
        return 1
    fi
}

STATECHART_NODE="${STATECHART_NODE:-}"
if [[ -n "$STATECHART_NODE" ]]; then
    if [[ "$STATECHART_NODE" != */* ]]; then
        echo "test-pstack: STATECHART_NODE=$STATECHART_NODE must be a path containing '/' (bare command names are not allowed)" >&2
        exit 1
    fi
    if [[ ! -x "$STATECHART_NODE" ]]; then
        echo "test-pstack: STATECHART_NODE=$STATECHART_NODE is not executable" >&2
        exit 1
    fi
    if ! node_supported "$STATECHART_NODE"; then
        echo "test-pstack: STATECHART_NODE=$STATECHART_NODE ($("$STATECHART_NODE" --version 2>/dev/null)) is not a supported Node (expected 22.18-22.x / 23.6-25.x)" >&2
        exit 1
    fi
fi
if [[ -z "$STATECHART_NODE" ]] && command -v node >/dev/null 2>&1 && node_supported "$(command -v node)"; then
    STATECHART_NODE="$(command -v node)"
fi
if [[ -z "$STATECHART_NODE" ]] && command -v nix >/dev/null 2>&1; then
    _node22="$(nix build --no-link --print-out-paths nixpkgs#nodejs_22 2>/dev/null)"
    if [[ -n "$_node22" && -x "$_node22/bin/node" ]] && node_supported "$_node22/bin/node"; then
        STATECHART_NODE="$_node22/bin/node"
    fi
    unset _node22
fi
if [[ -z "$STATECHART_NODE" ]]; then
    for _candidate in /nix/store/*nodejs*-22.*/bin/node; do
        if [[ -x "$_candidate" ]] && node_supported "$_candidate"; then
            STATECHART_NODE="$_candidate"
            break
        fi
    done
    unset _candidate
fi
if [[ -z "$STATECHART_NODE" ]]; then
    echo "test-pstack: no supported Node (22.18-22.x / 23.6-25.x) found" >&2
    exit 1
fi
echo "test-pstack: statechart node: $STATECHART_NODE ($("$STATECHART_NODE" --version 2>/dev/null))"
export STATECHART_NODE
if [[ "$STATECHART_NODE" == */* ]]; then
    PATH="$(dirname "$STATECHART_NODE"):$PATH"
    export PATH
fi

run() {
    local label="$1" dir="$2"
    shift 2
    echo "== $label"
    ( cd "$dir" && "$@" ) || {
        echo "test-pstack: FAILED — $label" >&2
        status=1
    }
}

install_deps() {
    local dir="$1"
    [[ -d "$dir/node_modules" ]] && return 0
    echo "== installing dependencies in ${dir#"$REPO_ROOT"/}"
    ( cd "$dir" && bun install ) || {
        echo "test-pstack: bun install failed in $dir" >&2
        status=1
    }
}

install_deps "$STATECHART"
install_deps "$POTETO_MODE"

run "statechart (node --test)" "$STATECHART" \
    "$STATECHART_NODE" --disable-warning=ExperimentalWarning --test test/*.test.ts
run "poteto-mode (bun test)" "$POTETO_MODE" \
    bun test watch-pr
run "poteto-mode (tsc --strict)" "$POTETO_MODE" \
    ./node_modules/.bin/tsc --project watch-pr/tsconfig.json --noEmit --strict

if [[ $status -eq 0 ]]; then
    echo "test-pstack: OK"
else
    echo "test-pstack: FAILED" >&2
fi
exit "$status"

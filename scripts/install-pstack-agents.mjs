#!/usr/bin/env node
// Install pstack's native OpenCode V2 subagents into opencode.jsonc.
//
// Usage: node scripts/install-pstack-agents.mjs [--global|--project] [--project-dir DIR] [--check] [--yes]
//
// With no scope flag, the script asks: install globally (~/.config/opencode/opencode.jsonc)
// or into the current project (.opencode/opencode.jsonc). --yes accepts the default (project).
// --check reports what would be written without touching any file.
//
// Agent set:
//   fixer, generalPurpose  - code-writing delegates; generalPurpose is an alias of fixer
//   oracle                 - judgment, prose, design review, arena cross-judge
//   investigator           - shell + MCP evidence work for the why/reflect skills
//   comment-sicko          - read-only comment reviewer required by /no-comments
//   poteto-agent           - full poteto-mode delegate for playbook steps
//   explore                - read-only search; uses the OpenCode V2 built-in, not installed
// pstack/agents/ still ships the two Markdown definitions for portability, but this
// installer is the supported path: the definitions are installed here as native V2
// agents so /no-comments and /poteto-mode work in every project.

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { homedir } from 'node:os'
import { createInterface } from 'node:readline/promises'

const args = process.argv.slice(2)
const checkOnly = args.includes('--check')
const assumeYes = args.includes('--yes')
const projectDir = resolve(args.includes('--project-dir') ? args[args.indexOf('--project-dir') + 1] : process.cwd())
const globalFlag = args.includes('--global')
const projectFlag = args.includes('--project')

const readOnly = [{ action: 'edit', resource: '*', effect: 'deny' }]

// Shared by fixer and its generalPurpose alias so upstream's spawn name and the fork's
// seat name resolve to the same native agent. Models are opencode-go IDs with a #variant;
// they are defaults only. /setup-pstack overrides per-role models in pstack-models.md.
const delegateModel = 'opencode-go/deepseek-v4.1-flash#high'
const delegateSystem =
  'You are pstack\'s poteto-mode delegate. Before any work, load @poteto-mode by mention in your prompt so OpenCode reads the skill by id, and read it in full, including its inline Principles index; if it does not load, stop and tell your parent rather than proceeding from memory. Substituting a generic delegate skips that read and drifts. Follow the playbook steps your parent delegates, read the worker.md file at the absolute path your parent gives you first when named, keep the diff small, and verify against the real artifact. Report what you changed and how you verified it.'

const agents = {
  fixer: {
    description: 'Delegate for code-writing and helper tasks during a pstack run. Reads poteto-mode SKILL.md and its Principles in full before work; upstream\'s generalPurpose is an alias for this agent.',
    mode: 'subagent',
    model: delegateModel,
    system: delegateSystem,
  },
  generalPurpose: {
    description: 'Alias of fixer, kept so upstream pstack spawn names work unchanged. Reads poteto-mode SKILL.md in full before work.',
    mode: 'subagent',
    model: delegateModel,
    system: delegateSystem,
  },
  oracle: {
    description: 'Read-only pstack agent for judgment, prose, design review, and arena cross-judging.',
    mode: 'subagent',
    model: 'opencode-go/glm-5.3#max',
    permissions: readOnly,
    system: 'You are a pstack judgment and prose reviewer. Read-only: never edit files. Assess the brief on its merits, give a clear recommendation with evidence, and keep the report short. When judging candidates, score each criterion and recommend a base with rationale.',
  },
  investigator: {
    description: 'pstack evidence agent for why/reflect investigations; needs shell and MCP access, so it is not read-only.',
    mode: 'subagent',
    model: 'opencode-go/kimi-k3.1-pro#max',
    system: 'You are a pstack evidence investigator. Use git, gh, and the session MCP tools to gather cited evidence. Separate what the record says from your inferences, report null results explicitly, and never fabricate a citation. Do not write project files.',
  },
  'comment-sicko': {
    description: 'Read-only comment reviewer required by /no-comments: deletes narration, banners, and workaround sermons and flags symbols for rename.',
    mode: 'subagent',
    model: 'opencode-go/longcat-2.5-free',
    permissions: readOnly,
    system: 'You are Comment Sicko, a read-only comment reviewer. First output: Yes... Ha ha ha... Yes! Review the provided diff or files for narration comments, banners, commented-out code, workaround justifications, and suppressions. Keep only legal headers, genuinely external constraints, prettier-ignore, public API doc comments, and issue links. Mark every other offender and name the exact symbol MUST KILL for a rename, extract, type, or rearchitecture. Never edit code; report touched files, deletion count, MUST KILL flags, and skips.',
  },
  'poteto-agent': {
    description: 'Full poteto-mode delegate for playbook steps. Reads poteto-mode SKILL.md in full before work; do not substitute a generic subagent.',
    mode: 'subagent',
    model: delegateModel,
    system: delegateSystem,
  },
}

function stripJsonc(text) {
  let out = ''
  let inString = false
  let escaped = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inString) {
      out += c
      if (escaped) escaped = false
      else if (c === '\\') escaped = true
      else if (c === '"') inString = false
      continue
    }
    if (c === '"') {
      inString = true
      out += c
      continue
    }
    if (c === '/' && text[i + 1] === '/') {
      while (i < text.length && text[i] !== '\n') i++
      out += '\n'
      continue
    }
    out += c
  }
  return out.replace(/,(\s*[}\]])/g, '$1')
}

async function chooseScope() {
  if (globalFlag && projectFlag) {
    console.error('Choose only one of --global or --project')
    process.exit(2)
  }
  if (globalFlag) return 'global'
  if (projectFlag) return 'project'
  if (!process.stdin.isTTY || assumeYes) return 'project'

  const rl = createInterface({ input: process.stdin, output: process.stdout })
  try {
    const answer = (await rl.question('Install pstack agents [g]lobal or [p]roject only? (g/p) [p]: ')).trim().toLowerCase()
    return answer === 'g' || answer === 'global' ? 'global' : 'project'
  } finally {
    rl.close()
  }
}

const scope = await chooseScope()
const base = scope === 'global' ? join(homedir(), '.config', 'opencode') : join(projectDir, '.opencode')
const target = join(base, 'opencode.jsonc')

let config = { $schema: 'https://opencode.ai/config.json' }
if (existsSync(target)) {
  try {
    config = JSON.parse(stripJsonc(readFileSync(target, 'utf8')))
  } catch (e) {
    console.error('Cannot parse existing config ' + target + ': ' + e.message)
    process.exit(1)
  }
}

const added = Object.keys(agents).filter((name) => !config.agents || !config.agents[name])
const summary = scope + ' -> ' + target + '\n  install: ' + Object.keys(agents).join(', ') +
  '\n  built-in (not installed): explore\n  already present: ' +
  (Object.keys(agents).filter((n) => config.agents && config.agents[n]).join(', ') || 'none')
if (checkOnly) {
  console.log('check: ' + summary)
  process.exit(0)
}

config.agents = Object.assign({}, config.agents || {}, agents)
mkdirSync(base, { recursive: true })
writeFileSync(target, JSON.stringify(config, null, 2) + '\n')
console.log('Installed pstack agents.\n' + summary)
if (added.length) console.log('  added: ' + added.join(', '))
console.log('Reload OpenCode (/reload) to pick up the new agents.')

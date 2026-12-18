#!/usr/bin/env node
// port-pstack: re-port upstream pstack into this OpenCode fork, and check the
// result. One tool, rerunnable, with --check for review before --apply.
//
// Usage:
//   node scripts/port-pstack.mjs --check            # diff plan + residue check
//   node scripts/port-pstack.mjs --apply            # copy + substitute upstream prose
//   node scripts/port-pstack.mjs --apply --force     # also overwrite adapted files
//   node scripts/port-pstack.mjs --check --upstream DIR --fork DIR
//
// --check never writes. --apply copies only markdown under upstream skills/
// into the fork's skills/. Commands, README, agents, LICENSE and scripts are
// fork-owned and never touched. The substitution table here is the single
// source of truth; README documents it for humans, pstack-update points here.

import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

const args = process.argv.slice(2)
const val = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback)
const apply = args.includes('--apply')
const check = args.includes('--check') || !apply
const upstream = resolve(val('--upstream', '/tmp/opencode/cursor-plugins/pstack'))
const fork = resolve(val('--fork', '/home/rodrigo/Workspace/github.com/rbelem/skills/pstack'))

const SUBSTITUTIONS = [
  ['~/.cursor/rules/pstack-models.mdc', '~/.config/opencode/pstack-models.md'],
  ['~/.cursor/rules/pstack-models.md', '~/.config/opencode/pstack-models.md'],
  ['.cursor/rules/', '.opencode/rules/'],
  ['~/.cursor/skills/', '~/.config/opencode/skills/'],
  ['.cursor/skills/', '.opencode/skills/'],
  ['AskQuestion', 'question'],
  ['/deslop', '/stop-slop'],
  ['cursor-team-kit', 'OpenCode'],
  ['control-ui', 'agent-browser'],
  ['control-cli', 'direct CLI runs'],
  ['Cursor cloud agent', 'background agent'],
  ['If Cursor also exposes', 'If OpenCode also exposes'],
  ['create-skill', 'write-a-skill'],
  ['/tdd', '/pstack-tdd'],
  ['/teach', '/pstack-teach'],
]

const RENAMES = { 'skills/tdd': 'skills/pstack-tdd', 'skills/teach': 'skills/pstack-teach' }
const SKIP = new Set(['README.md', 'LICENSE'])

// Retired tokens checked against the fork's prose. README.md is excluded: it
// documents them. The one canonical poteto-mode line that names them is exempt.
const RESIDUE = [
  '.cursor/', 'AskQuestion', 'cursor-team-kit', 'deslop', 'control-cli',
  'control-ui', 'claude-', 'grok-', 'composer-', '-fast', 'oh-my-opencode-slim',
  '/loop', 'heartbeat', 'subagent_type: general', 'Custom Modes',
  'Cursor subagent', 'Cursor cloud',
]

function replaceAll(text, from, to) {
  return text.split(from).join(to)
}

function* walk(dir) {
  if (!existsSync(dir)) return
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue
    const path = join(dir, entry.name)
    if (entry.isDirectory()) yield* walk(path)
    else if (entry.name.endsWith('.md')) yield path
  }
}

function destRelFor(rel) {
  for (const [from, to] of Object.entries(RENAMES)) {
    if (rel.startsWith(from + '/')) return to + rel.slice(from.length)
  }
  return rel
}

function portText(src, destRel) {
  let out = src.replace(/^disable-model-invocation: true\n/m, '')
  for (const [from, to] of SUBSTITUTIONS) out = replaceAll(out, from, to)
  if (destRel.endsWith('pstack-tdd/SKILL.md')) out = out.replace(/^name:.*$/m, 'name: pstack-tdd')
  if (destRel.endsWith('pstack-teach/SKILL.md')) out = out.replace(/^name:.*$/m, 'name: pstack-teach')
  if (destRel === 'skills/unslop/SKILL.md') {
    out = out.replace(/^---\n/m, '---\nmetadata:\n  opencode/autoinvoke: "true"\n')
  }
  return out
}

function nameOf(text) {
  const match = text.match(/^name:\s*(.+)$/m)
  return match ? match[1].trim().replace(/^["']|["']$/g, '') : ''
}

function residue(scope) {
  const hits = []
  for (const root of ['skills', 'agents', 'commands']) {
    for (const file of walk(join(scope, root))) {
      const rel = relative(scope, file)
      if (rel.endsWith('README.md')) continue
      readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
        if (!RESIDUE.some((token) => line.toLowerCase().includes(token.toLowerCase()))) return
        // The canonical section that documents the retired tokens is exempt.
        if (rel === 'skills/poteto-mode/SKILL.md' && line.includes('The native tool replaces Cursor')) return
        hits.push(rel + ':' + (i + 1) + ': ' + line.trim().slice(0, 120))
      })
    }
  }
  return hits
}

const residueOnly = args.includes('--residue-only')
if (!residueOnly && !existsSync(upstream)) {
  console.error('Upstream not found: ' + upstream + '\nClone it first: see pstack-update/SKILL.md.')
  process.exit(1)
}

const plan = []
for (const file of residueOnly ? [] : walk(join(upstream, 'skills'))) {
  const rel = relative(upstream, file)
  if (SKIP.has(rel)) continue
  const destRel = destRelFor(rel)
  const ported = portText(readFileSync(file, 'utf8'), destRel)
  const dest = join(fork, destRel)
  const changed = !existsSync(dest) || readFileSync(dest, 'utf8') !== ported
  const name = nameOf(ported)
  const dirName = destRel.split('/')[1]
  plan.push({ destRel, ported, changed, nameIssue: name && name !== dirName ? name + ' != ' + dirName : '' })
}

const writes = plan.filter((p) => p.changed)
if (!residueOnly) {
  console.log('re-port plan: ' + plan.length + ' skill files, ' + writes.length + ' would be written')
  for (const p of writes) console.log('  WRITE ' + p.destRel)
}
const nameIssues = plan.filter((p) => p.nameIssue)
for (const p of nameIssues) console.log('  NAME  ' + p.destRel + ': ' + p.nameIssue)

// The fork carries hand-written V2 adaptations in these files. A raw --apply
// would silently erase them, so require --force when any is in the write set.
const ADAPTED = new Set([
  'skills/poteto-mode/SKILL.md', 'skills/how/SKILL.md', 'skills/arena/SKILL.md',
  'skills/swarm/SKILL.md', 'skills/recall/SKILL.md', 'skills/setup-pstack/SKILL.md',
  'skills/poteto-help/SKILL.md', 'skills/automate-me/SKILL.md',
])
const adaptedWrites = writes.filter((p) => ADAPTED.has(p.destRel))
if (apply && adaptedWrites.length && !args.includes('--force')) {
  console.error('\n--apply would overwrite hand-written V2 adaptations in:\n' +
    adaptedWrites.map((p) => '  ' + p.destRel).join('\n') +
    '\nRe-apply those adaptations after the copy, or pass --force to accept the loss.')
  process.exit(2)
}

if (apply) {
  for (const p of writes) {
    const dest = join(fork, p.destRel)
    mkdirSync(join(dest, '..'), { recursive: true })
    writeFileSync(dest, p.ported)
  }
  console.log('Applied ' + writes.length + ' files.')
}

const hits = residue(fork)
if (hits.length) {
  console.error('\nRESIDUE: ' + hits.length + ' retired token(s) still in fork prose:')
  for (const hit of hits) console.error('  ' + hit)
  process.exitCode = 1
} else {
  console.log('residue: clean')
}
if (nameIssues.length) process.exitCode = 1
if (check && !apply) console.log('--check only; pass --apply to write.')

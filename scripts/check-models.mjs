#!/usr/bin/env node
// check-models: verify every model pinned in this repo resolves to an available model.
// Usage: node scripts/check-models.mjs [--allow-missing-list]
// When `opencode models` is unavailable (CI without credentials), extraction still
// runs and the resolution step is skipped with a note.

import { readFileSync, existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

const args = process.argv.slice(2)
const quietSkip = args.includes('--allow-missing-list')
const ROOT = new URL('..', import.meta.url).pathname

const FILES = ['.opencode/opencode.jsonc', 'scripts/install-pstack-agents.mjs']
// Match only quoted model IDs, so comments, imports and file paths are ignored.
// A model ID has the shape provider/model with an optional #variant suffix.
const PIN = /['"]([a-z][a-z0-9-]*\/[a-zA-Z0-9][a-zA-Z0-9._-]*)(?:#[a-zA-Z0-9-]+)?['"]/g

const pins = new Map()
for (const file of FILES) {
  const path = ROOT + file
  if (!existsSync(path)) continue
  readFileSync(path, 'utf8').split(String.fromCharCode(10)).forEach((line, i) => {
    for (const m of line.matchAll(PIN)) {
      const slug = m[1]
      if (!pins.has(slug)) pins.set(slug, [])
      pins.get(slug).push(file + ':' + (i + 1))
    }
  })
}

console.log('model pins: ' + pins.size + ' distinct')
for (const [slug, places] of [...pins].sort()) console.log('  ' + slug + '  <- ' + places.join(', '))

const proc = spawnSync('opencode', ['models'], { encoding: 'utf8', timeout: 30000 })
const available = proc.status === 0 ? new Set(proc.stdout.trim().split(String.fromCharCode(10)).filter(Boolean)) : null
if (!available) {
  if (!quietSkip) console.log('check-models: note - opencode models unavailable; resolution skipped')
  process.exit(0)
}

let bad = 0
for (const [slug, places] of pins) {
  if (available.has(slug)) continue
  console.error('check-models: FAIL ' + slug + ' not available; pinned at ' + places.join(', '))
  bad++
}
if (bad) {
  console.error('check-models: ' + bad + ' unavailable model pin(s)')
  process.exit(1)
}
console.log('check-models: OK (' + available.size + ' models available)')

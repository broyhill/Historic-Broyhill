// Fails if any file in src/ui imports something from outside src/ui (the design system must be copyable on its own).
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve, dirname } from 'node:path'

const root = resolve('src/ui')
const bad = []

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p)
    else if (/\.(ts|tsx)$/.test(name)) check(p)
  }
}

function check(file) {
  const src = readFileSync(file, 'utf8')
  for (const m of src.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
    const spec = m[1]
    if (spec.startsWith('@/')) bad.push(`${relative('.', file)} → ${spec} (use a relative path inside src/ui)`)
    else if (spec.startsWith('.')) {
      const target = resolve(dirname(file), spec)
      if (!target.startsWith(root)) bad.push(`${relative('.', file)} → ${spec}`)
    }
  }
}

walk(root)
if (bad.length) {
  console.error('src/ui imports from outside itself:\n' + bad.join('\n'))
  process.exit(1)
}
console.log('src/ui is portable ✓')

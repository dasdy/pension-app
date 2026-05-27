/**
 * Rails-style `bin/ci`: runs every check in sequence — type-check, format, lint,
 * unit tests and e2e tests. It never stops at the first failure; it runs all of
 * them and then exits non-zero listing exactly which task(s) failed.
 *
 *   npm run ci
 */
import { spawnSync } from 'node:child_process'

const bold = (s) => `\x1b[1m${s}\x1b[0m`
const red = (s) => `\x1b[31m${s}\x1b[0m`
const green = (s) => `\x1b[32m${s}\x1b[0m`

// [label, npm script, extra args]. The `dot` reporters keep passing runs to one
// char per test; both vitest and Playwright still print full detail on failure.
const tasks = [
  ['Type check', 'typecheck'],
  ['Format check', 'format:check'],
  ['Lint', 'lint'],
  ['Unit tests', 'test', ['--reporter=dot']],
  ['E2E tests', 'test:e2e', ['--reporter=dot']],
]

const failed = []

for (const [label, script, extraArgs = []] of tasks) {
  const args = ['run', script, ...(extraArgs.length ? ['--', ...extraArgs] : [])]
  console.log(`\n${bold(`▶ ${label}`)}  (npm ${args.join(' ')})`)
  const result = spawnSync('npm', args, {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  })
  if (result.status !== 0) {
    failed.push(label)
  }
}

console.log(`\n${'─'.repeat(60)}`)
if (failed.length > 0) {
  console.error(red(`✖ CI failed — ${failed.length} task(s): ${failed.join(', ')}`))
  process.exit(1)
}
console.log(green('✓ CI passed — all checks green.'))

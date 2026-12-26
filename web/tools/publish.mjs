// Puts dist, with the aggregates in it, on the gh-pages branch: npm run build && node tools/publish.mjs <repository address>
// This cannot be a GitHub Action: the aggregates come from match data, which GitHub never gets to see.
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const repository = process.argv[2]
if (!repository) throw new Error('Which repository?')
const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const files = readdirSync(dist, { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
const strange = files.filter((f) => !['.html', '.js', '.css', '.json', '.woff2', '.svg', '.png', '.txt', '.mp3'].includes(extname(f.name)))
if (strange.length) throw new Error(`These do not belong on a website: ${strange.map((f) => f.name).join(', ')}`)
if (!existsSync(join(dist, 'data', 'files.json'))) throw new Error('No data in dist. Run "pipeline export" first.')
const { home, fixtures } = JSON.parse(readFileSync(join(dist, 'data', 'index.json'), 'utf8'))
if (fixtures.some((f) => !f.teams.some((t) => home.includes(t)))) throw new Error('This export covers every team. The public demo only shows matches of our own: run "pipeline export" without --all.')

const work = mkdtempSync(join(tmpdir(), 'pages-'))
const git = (...args) => execFileSync('git', ['-C', work, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
git('init', '-q', '-b', 'gh-pages')
git('remote', 'add', 'origin', repository)
// The identity set for this project, never the global one: nobody should publish a private address by accident.
for (const key of ['name', 'email']) {
  const own = process.env[`GIT_COMMITTER_${key.toUpperCase()}`] ?? execFileSync('git', ['config', '--local', `user.${key}`], { cwd: dist, encoding: 'utf8' }).trim()
  git('config', `user.${key}`, own)
}
if (git('ls-remote', '--heads', 'origin', 'gh-pages')) {
  git('fetch', '-q', '--depth', '1', 'origin', 'gh-pages')
  git('reset', '-q', '--hard', 'FETCH_HEAD')
}
for (const f of readdirSync(work)) if (f !== '.git') rmSync(join(work, f), { recursive: true })
cpSync(dist, work, { recursive: true })
writeFileSync(join(work, '.nojekyll'), '')
git('config', 'core.autocrlf', 'false')
git('add', '-A')
if (git('status', '--porcelain')) {
  git('commit', '-q', '-m', `Demo of ${new Date().toISOString().slice(0, 10)}`)
  git('push', '-q', 'origin', 'gh-pages')
  console.log(`${files.length} files published`)
} else console.log('Nothing has changed')
rmSync(work, { recursive: true, force: true })

// Lets IntelliJ IDEA read the whole project without opening a window, using the profile in .idea/inspectionProfiles.
// It gets a configuration of its own, so your IDE and its settings are left alone.
//
//   node tools/inspect.mjs "C:/Program Files/JetBrains/IntelliJ IDEA 2026.1"
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { platform, tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const home = process.argv[2] ?? process.env['IDEA_HOME']
if (!home) throw new Error('Tell me where IntelliJ IDEA is installed')
const project = fileURLToPath(new URL('..', import.meta.url)).replace(/[\\/]$/, '')
const work = mkdtempSync(join(tmpdir(), 'inspect-'))
const out = join(work, 'out')
mkdirSync(out)
const slashes = (p) => p.replaceAll('\\', '/')
writeFileSync(
  join(work, 'idea.properties'),
  ['config', 'system', 'log'].map((d) => `idea.${d}.path=${slashes(join(work, d))}`).join('\n') + '\nidea.trust.all.projects=true\n',
)

const windows = platform() === 'win32'
const quote = (s) => (windows ? `"${s}"` : s)
const profile = join(project, '.idea', 'inspectionProfiles', 'Project_Default.xml')
const run = spawnSync(quote(join(home, 'bin', windows ? 'inspect.bat' : 'inspect.sh')), [project, profile, out, '-v1'].map(quote), {
  shell: windows,
  env: { ...process.env, IDEA_PROPERTIES: join(work, 'idea.properties') },
  encoding: 'utf8',
  maxBuffer: 1 << 28,
})
if (run.status !== 0) throw new Error(`The IDE gave up (${run.status}):\n${(run.stdout + run.stderr).slice(-2000)}`)

/** What the IDE writes is HTML inside XML. Without the links and the formatting it reads like a sentence. */
const text = (xml, tag) =>
  (xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))?.[1] ?? '')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replace(/&lt;.*?&gt;/g, ' ')
    .replaceAll('&amp;', '&')
    .replace(/\s+/g, ' ')
    .replace(/ ([,.])/g, '$1')
    .trim()
/** What Git ignores is not part of the project, but the IDE reads it all the same: builds, match data, notes. */
const git = spawnSync('git', ['-c', 'core.quotePath=off', 'ls-files', '--cached', '--others', '--exclude-standard'], { cwd: project, encoding: 'utf8' })
const ours = git.status === 0 ? new Set(git.stdout.split('\n')) : undefined
/** Written by a program, by others, or quoted word for word. Nobody would act on a remark. */
const untouchable = /(^|\/)(build|node_modules|dist|\.gradle|kotlin-js-store|docs\/results|docs\/junie\/\d[^/]*|resources\/rebuild|licenses)(\/|$)|(^|\/)(gradlew(\.bat)?|package-lock\.json|maps\.json)$/
const findings = readdirSync(out)
  .filter((f) => f.endsWith('.xml') && !f.startsWith('.') && !f.endsWith('_aggregate.xml'))
  .flatMap((f) =>
    (readFileSync(join(out, f), 'utf8').match(/<problem>[\s\S]*?<\/problem>/g) ?? []).map((p) => ({
      rule: f.slice(0, -4),
      file: text(p, 'file').replace('file://$PROJECT_DIR$/', ''),
      line: text(p, 'line'),
      what: text(p, 'description').replace(/^(.{200}).+$/, '$1 …'),
    })),
  )
  .filter((p) => p.file && !p.file.startsWith('file:') && !untouchable.test(p.file) && (!ours || ours.has(p.file)))
  // Cypher is a person. The proofreader keeps suggesting "cipher".
  .filter((p) => !p.what.includes("'cipher'"))
  // The IDE asks GitHub whether the actions exist. After sixty questions in an hour GitHub stops answering.
  .filter((p) => !p.what.includes('API rate limit exceeded'))
rmSync(work, { recursive: true, force: true })

for (const [rule, list] of Object.entries(Object.groupBy(findings, (f) => f.rule)).sort((a, b) => b[1].length - a[1].length)) {
  console.log(`${rule} (${list.length})`)
  for (const f of list) console.log(`  ${f.file}:${f.line}  ${f.what}`)
}
console.log(findings.length ? `${findings.length} findings` : 'Nothing to report')
process.exitCode = findings.length ? 1 : 0

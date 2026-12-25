// Does the text still say what the code does? Junie, JetBrains' coding agent, writes the forecast once more from
// docs/METHODOLOGY.md alone, in as many sessions as you like. They know nothing of each other. RebuildTest compares
// each program with the engine in 41 made-up leagues. Where one differs, its log says how it read the text.
//
//   node tools/rebuild.mjs 5      needs Python 3 and the Junie CLI, logged in: https://junie.jetbrains.com
import { spawn, spawnSync } from 'node:child_process'
import { copyFileSync, createWriteStream, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { platform, tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const project = fileURLToPath(new URL('..', import.meta.url))
const windows = platform() === 'win32'

// Without the paragraph that says where the last program is.
const text = readFileSync(join(project, 'docs', 'METHODOLOGY.md'), 'utf8').replace(/^\*\*Is that enough\?.*$/m, '')
if (text.includes('forecast.py')) throw new Error('The text leads to the last program')
const brief = readFileSync(join(project, 'docs', 'junie', '5-from-the-text-alone.md'), 'utf8').split(/^## .*$/m)[1]

/** One session, in a folder of its own that has the text and a league, but not the code. */
const write = () =>
  new Promise((done, failed) => {
    const folder = mkdtempSync(join(tmpdir(), 'rebuild-'))
    writeFileSync(join(folder, 'METHODOLOGY.md'), text)
    copyFileSync(join(project, 'pipeline', 'src', 'test', 'resources', 'rebuild', 'film.csv'), join(folder, 'film.csv'))
    const junie = spawn('junie', ['--trust-project', '--skip-update-check'], { cwd: folder, shell: windows })
    const log = createWriteStream(join(folder, 'junie.log'))
    junie.stdout.pipe(log)
    junie.stderr.pipe(log)
    junie.on('error', failed)
    junie.on('close', () => done(folder))
    junie.stdin.end(brief)
  })

const compare = (folder) => {
  spawnSync(join(project, windows ? 'gradlew.bat' : 'gradlew'), [':pipeline:test', '--tests', 'dejavu.habit.RebuildTest', '--rerun', '--quiet'], {
    cwd: project,
    env: { ...process.env, REBUILD: join(folder, 'forecast.py') },
    shell: windows,
  })
  const report = readFileSync(join(project, 'pipeline', 'build', 'test-results', 'test', 'TEST-dejavu.habit.RebuildTest.xml'), 'utf8')
  return /([\d,]+) of ([\d,]+) .* leagues/.exec(report) ?? ['it does not run']
}

for (const folder of await Promise.all(Array.from({ length: Number(process.argv[2] ?? 1) }, write))) {
  const [result, same, all] = compare(folder)
  console.log(`${folder}: ${result}`)
  if (!same || same !== all) process.exitCode = 1
}

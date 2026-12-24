// Copies the published aggregates into public/data, so the app runs on a machine without the hackathon data.
// node tools/demo-data.mjs [address of a published demo]
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const site = process.argv[2] ?? 'https://gyulbbe.github.io/202612_cloud9/'
const target = fileURLToPath(new URL('../public/data/', import.meta.url))

async function copy(name) {
  const r = await fetch(new URL(`data/${name}`, site))
  if (!r.ok) throw new Error(`${r.url}: ${r.status}`)
  const text = await r.text()
  await mkdir(dirname(join(target, name)), { recursive: true })
  await writeFile(join(target, name), text)
  return text
}

const files = JSON.parse(await copy('files.json'))
if (!files.every((f) => /^[\w-]+(\/[\w-]+)*\.json$/.test(f))) throw new Error('files.json names something that is not a data file')
const queue = [...files]
await Promise.all(Array.from({ length: 8 }, async () => { while (queue.length) await copy(queue.shift()) }))
console.log(`${files.length} files in ${target}`)

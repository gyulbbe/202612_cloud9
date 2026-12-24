// Opens every brief there is and looks for anything a coach should never see: node tools/tour.mjs [address] [width] [height]
import { createRequire } from 'node:module'
import { chromium } from 'playwright'

const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js')

const [, , site = 'http://localhost:5177/', width = '1440', height = '900'] = process.argv
const read = async (name) => (await fetch(new URL(`data/${name}`, site))).json()
const index = await read('index.json')

const stops = ['#/proof']
await Promise.all([
  ...index.fixtures.map(async ({ id }) => {
    for (const b of (await read(`fixture/${id}.json`)).briefs) add(id, b)
  }),
  ...index.teams.map(async ({ id }) => add('next', await read(`upcoming/${id}.json`))),
])
function add(match, brief) {
  for (const { map } of brief.maps) {
    for (const side of ['attack', 'defense']) {
      const path = `#/brief/${match}/${brief.team}/${map}/${side}`
      stops.push(path, `${path}?show=did`)
      if (match !== 'next') stops.push(`${path}?round=6`)
    }
  }
}

const problems = []
/** Accessibility rules are slow to check, and the same components are on every page: every fiftieth will do. */
const audited = new Set(stops.filter((_, i) => i % 50 === 0))
const seen = { marks: 0 }
const browser = await chromium.launch({ channel: 'chrome' })
const total = stops.length
await Promise.all(Array.from({ length: 5 }, async () => {
  const page = await browser.newPage({ viewport: { width: +width, height: +height }, reducedMotion: 'reduce' })
  let here = ''
  const report = (what) => problems.push(`${here}: ${what}`)
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && report(m.text().slice(0, 200)))
  page.on('pageerror', (e) => report(e.message))
  await page.goto(site)
  while (stops.length) {
    here = stops.shift()
    await page.evaluate((h) => { location.hash = h }, here)
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
    await page.waitForSelector('h1', { timeout: 5000 }).catch(() => report('no headline'))
    const found = await page.evaluate(() => {
      const out = []
      const text = document.body.innerText + [...document.querySelectorAll('[aria-label],[title]')].map((e) => `${e.getAttribute('aria-label')} ${e.getAttribute('title') ?? ''}`).join(' ').replaceAll('null', '')
      const odd = text.match(/.{0,30}\b(undefined|NaN|Infinity|null|\[object)\b.{0,30}/)
      if (odd) out.push(`odd text "${odd[0]}"`)
      if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`${document.documentElement.scrollWidth - innerWidth}px too wide`)
      for (const b of document.querySelectorAll('button, select, a')) if (!(b.textContent.trim() || b.getAttribute('aria-label') || ('labels' in b && b.labels.length))) out.push(`a control without a name: ${b.outerHTML.slice(0, 80)}`)
      const stage = document.querySelector('main')?.getBoundingClientRect()
      const marks = [...document.querySelectorAll('main [data-mark]')]
      for (const m of marks) {
        const r = m.getBoundingClientRect()
        if (r.left < stage.left - 1 || r.right > stage.right + 1 || r.top < stage.top - 1) out.push(`a mark outside the map: ${m.getAttribute('data-mark')}`)
      }
      return { out, marks: marks.length }
    })
    seen.marks += found.marks
    found.out.forEach(report)
    if (audited.has(here)) {
      await page.waitForTimeout(700)
      if (!(await page.evaluate(() => 'axe' in window))) await page.addScriptTag({ path: axe })
      const { violations } = await page.evaluate(() => window.axe.run(document, { resultTypes: ['violations'] }))
      for (const v of violations) report(`accessibility: ${v.id}, ${v.help}: ${v.nodes.slice(0, 2).map((n) => n.html.slice(0, 120)).join(' | ')}`)
    }
  }
}))
await browser.close()
console.log(`${total} views, ${audited.size} of them audited for accessibility, ${seen.marks} marks on maps, ${problems.length} problems`)
for (const p of problems.slice(0, 40)) console.log(' ', p)
process.exitCode = problems.length ? 1 : 0

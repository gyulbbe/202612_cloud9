// Opens every page there is and looks for anything a coach should never see: node tools/tour.mjs [address] [width] [height] [language]
// Needs Google Chrome.
import { createRequire } from 'node:module'
import { chromium } from 'playwright'

const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js')

const [, , site = 'http://localhost:5177/', width = '1440', height = '900', language = 'en'] = process.argv
/** What the controls that this tour uses are called. */
const CALLED = {
  en: { printAll: /^Print all \d+$/, live: 'During the match' },
  ko: { printAll: /^\d+장 모두 인쇄$/, live: '경기 중 기록' },
}[language]
const read = async (name) => (await fetch(new URL(`data/${name}`, site))).json()
const index = await read('index.json')

/** Names of players, teams, products and companies stay in Latin letters in every language. Any other word that does was forgotten in the translation. */
const wordsOf = (text) => text.match(/\p{Script=Latin}[\p{Script=Latin}\d]+/gu) ?? []
const names = new Set([...index.teams.map((t) => t.name), ...Object.values(index.names), 'Déjà Vu English GC JetBrains IntelliJ IDEA Riot Games GRID eSports GmbH Kotlin JavaScript IP country.is Esc'].flatMap(wordsOf))
if (language !== 'en') {
  const files = await Promise.all((await read('files.json')).map(read))
  const people = files.flatMap(({ briefs, players }) => briefs ?? [{ players }]).flatMap(({ players = [] }) => players)
  for (const { name } of people) wordsOf(name).forEach((w) => names.add(w))
}

const stops = ['#/', '#/proof', '#/write', '#/write/abyss.attack']
// Rounds written by hand. Nobody could play the last two.
for (const round of [...Object.values(index.warmUps), 'haven.defense~viper_.c-link_50.c-garage_60..snake-bite~sova_.c-x', 'haven.defense~viper_.c-x']) stops.push(`#/rehearse/~${round}`, `#/seat/~${round}/viper`, `#/write/~${round}?seat=viper`)
await Promise.all([
  ...index.rehearsals.map(async (deck) => {
    const { agents, rounds } = await read(`rehearsal/${deck}.json`)
    stops.push(`#/rehearse/${deck}`, `#/look/${deck}`, ...agents.flatMap((a) => [`#/seat/${deck}/${a}`, `#/seat/${deck}/${a}?round=${rounds.length}`]))
  }),
  ...index.fixtures.map(async ({ id }) => {
    const fixture = await read(`fixture/${id}.json`)
    for (const b of fixture.briefs) add(id, b, fixture)
  }),
  ...index.next.map(async ({ team }) => add('next', await read(`upcoming/${team}.json`))),
])
function add(match, brief, fixture) {
  stops.push(`#/brief/${match}/${brief.team}`)
  for (const { map } of brief.maps) {
    const rounds = fixture?.games.find((g) => g.map === map).rounds ?? []
    for (const side of ['attack', 'defense']) {
      const path = `#/brief/${match}/${brief.team}/${map}/${side}`
      const mine = rounds.filter((r) => (r.attackers === fixture.match.teams.indexOf(brief.team)) === (side === 'attack'))
      stops.push(path, `${path}?show=did`)
      if (mine.length) stops.push(`${path}?round=${mine[Math.min(5, mine.length - 1)].number}`)
    }
  }
}

const problems = []
/** Accessibility rules are slow to check, and the same components are on every page: one of each kind will do, and every fiftieth brief. */
const audited = new Set([...['#/proof', '#/write', '#/rehearse/~', '#/rehearse/2', '#/look', '#/seat/2'].map((kind) => stops.find((s) => s.startsWith(kind))), ...stops.filter((_, i) => i % 50 === 0)])
const seen = { marks: 0, sheets: 0, allSheets: 0 }
/** Every map and side is meant to be handed out on one sheet of paper. It is the same sheet at every size, so one tour prints them. */
const isPrinted = (stop) => +width >= 1400 && /^#\/brief(\/[^/?]+){4}$/.test(stop)
/** A4 in landscape inside the margins that app.css sets, in CSS pixels. */
const PAPER = { width: 1054, height: 725 }
const isTeamBrief = (stop) => /^#\/brief\/[^/?]+\/[^/?]+$/.test(stop)
/** Runs in the page. An empty map has hardly more than one color. */
const isDrawn = () => [...document.querySelectorAll('canvas')].filter((c) => c.ariaLabel).every((map) => {
  const small = Object.assign(document.createElement('canvas'), { width: 60, height: 60 }).getContext('2d')
  small.drawImage(map, 0, 0, 60, 60)
  const count = {}
  for (const color of new Uint32Array(small.getImageData(0, 0, 60, 60).data.buffer)) count[color] = (count[color] ?? 0) + 1
  return Math.max(...Object.values(count)) < 3600 * 0.95
})
const browser = await chromium.launch({ channel: 'chrome' })
const total = stops.length
await Promise.all(Array.from({ length: 5 }, async () => {
  const page = await browser.newPage({ viewport: { width: +width, height: +height }, reducedMotion: 'reduce' })
  // Chosen by hand, so nobody has to look up a country.
  await page.addInitScript((code) => localStorage.setItem('dejavu/language', code), language)
  let here = ''
  const report = (what) => problems.push(`${here}: ${what}`)
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && report(m.text().slice(0, 200)))
  page.on('pageerror', (e) => report(e.message))
  await page.goto(site)
  while (stops.length) {
    here = stops.shift()
    await page.evaluate((h) => { location.hash = h }, here)
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
    await page.waitForSelector('h1', { timeout: 15_000 }).catch(() => report('no headline'))
    // The floor plan can come later than the headline.
    await page.waitForFunction(isDrawn, undefined, { timeout: 5000 }).catch(() => report('the map is empty'))
    const found = await page.evaluate(() => {
      const out = []
      const text = document.body.innerText + [...document.querySelectorAll('[aria-label],[title]')].map((e) => `${e.getAttribute('aria-label')} ${e.getAttribute('title') ?? ''}`).join(' ').replaceAll('null', '')
      const odd = text.match(/.{0,30}\b(undefined|NaN|Infinity|null|\[object)\b.{0,30}/)
      if (odd) out.push(`odd text "${odd[0]}"`)
      if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`${document.documentElement.scrollWidth - innerWidth}px too wide`)
      for (const b of document.querySelectorAll('button, select, a')) if (!(b.textContent.trim() || b.getAttribute('aria-label') || ('labels' in b && b.labels.length))) out.push(`a control without a name: ${b.outerHTML.slice(0, 80)}`)
      const panel = document.querySelector('aside')
      if (panel && panel.scrollWidth > panel.clientWidth + 1) out.push(`${panel.scrollWidth - panel.clientWidth}px of the panel are cut off`)
      const controls = [...document.querySelectorAll('header :is(button, select, a)')].map((e) => [e.textContent, e.getBoundingClientRect()]).filter(([, r]) => r.width)
      for (const [i, [name, a]] of controls.entries()) for (const [other, b] of controls.slice(i + 1)) {
        if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push(`"${name.slice(0, 20)}" and "${other.slice(0, 20)}" are on top of each other`)
      }
      const stage = document.querySelector('main')?.getBoundingClientRect()
      for (const tag of document.querySelectorAll('main svg rect + text')) {
        const [words, pill] = [tag, tag.previousElementSibling].map((e) => e.getBoundingClientRect().width)
        if (words > pill * 0.9) out.push(`"${tag.textContent}" does not fit on its tag`)
      }
      const marks = [...document.querySelectorAll('main [data-mark]')]
      for (const m of marks) {
        // Not the ripple of what just happened: it grows over the edge while it fades.
        const r = m.querySelector(':scope > :not(.animate-ripple)').getBoundingClientRect()
        if (r.left < stage.left - 1 || r.right > stage.right + 1 || r.top < stage.top - 1) out.push(`a mark outside the map: ${m.getAttribute('data-mark')}`)
      }
      return { out, marks: marks.length, text }
    })
    seen.marks += found.marks
    found.out.forEach(report)
    const foreign = language === 'en' ? [] : [...new Set(wordsOf(found.text))].filter((w) => !names.has(w))
    if (foreign.length) report(`not translated: ${foreign.join(', ')}`)
    if (isPrinted(here)) {
      // Whatever is open on the screen, the sheet is the same.
      const habit = page.locator('aside ol > li button[aria-expanded=false]').first()
      if (await habit.count()) await habit.click()
      const sheets = (await page.pdf({ preferCSSPageSize: true })).toString('latin1').match(/\/Type\s*\/Page\b/g).length
      if (sheets !== 1) report(`takes ${sheets} sheets of paper`)
      seen.sheets++
      // What is wider than its column runs over the edge of the paper, and the number of sheets does not tell.
      await page.setViewportSize(PAPER)
      await page.emulateMedia({ media: 'print' })
      const cut = await page.evaluate(() => [...document.querySelectorAll('aside section')].map((s) => [s.querySelector('h2')?.textContent, s.scrollWidth - s.clientWidth]).filter(([, over]) => over > 1))
      for (const [title, over] of cut) report(`${over}px of "${title}" are cut off on paper`)
      await page.emulateMedia({ media: null })
      await page.setViewportSize({ width: +width, height: +height })
    }
    if (isTeamBrief(here)) {
      const button = page.getByRole('button', { name: CALLED.printAll })
      if (await button.count()) {
        const expected = Number((await button.innerText()).match(/\d+/)?.[0])
        await page.evaluate(() => {
          window.printCalled = false
          window.print = () => { window.printCalled = true }
        })
        await button.click()
        const called = await page.waitForFunction(() => window.printCalled, undefined, { timeout: 5000 }).then(() => true, () => false)
        if (!called) report('Print all did not call window.print')
        else {
          const sheets = (await page.pdf({ preferCSSPageSize: true })).toString('latin1').match(/\/Type\s*\/Page\b/g)?.length ?? 0
          if (sheets !== expected) report(`Print all says ${expected} but takes ${sheets} sheets of paper`)
        }
        seen.allSheets++
        await page.evaluate(() => window.dispatchEvent(new Event('afterprint')))
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
      }
    }
    if (audited.has(here)) {
      // With a habit open, and the questions for a match in progress.
      for (const what of ['aside ol > li button[aria-expanded=false]', `[aria-label="${CALLED.live}"] ol button`]) {
        const button = page.locator(what).first()
        if (await button.count()) await button.click()
      }
      await page.waitForTimeout(700)
      if (!(await page.evaluate(() => 'axe' in window))) await page.addScriptTag({ path: axe })
      const { violations } = await page.evaluate(() => window.axe.run(document, { resultTypes: ['violations'] }))
      for (const v of violations) report(`accessibility: ${v.id}, ${v.help}: ${v.nodes.slice(0, 2).map((n) => n.html.slice(0, 120)).join(' | ')}`)
    }
  }
}))
await browser.close()
console.log(`${total} views, ${audited.size} of them audited for accessibility, ${seen.marks} marks on maps, ${seen.sheets} printed, ${seen.allSheets} all-sheet batches, ${problems.length} problems`)
for (const p of problems.slice(0, 40)) console.log(' ', p)
process.exitCode = problems.length ? 1 : 0

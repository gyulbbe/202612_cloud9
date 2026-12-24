// Does what a coach does on a match day, and checks that the screen answers: node tools/match-day.mjs [address]
// Needs Google Chrome.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const site = process.argv[2] ?? 'http://localhost:5177/'
const index = await (await fetch(new URL('data/index.json', site))).json()
const nrg = index.scores.find((s) => s.match === '2843069' && s.team === '97')
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
page.on('pageerror', (e) => assert.fail(e.message))
const headline = () => page.locator('h1').innerText().then((t) => t.replace(/\s+/g, ' '))
const chance = () => page.locator('ol > li .font-extrabold.font-stretch-expanded').first().innerText().then((t) => parseInt(t))
const step = async (what, run) => { await run(); console.log('ok ', what) }

await step('opens with what the next opponent will do again', async () => {
  await page.goto(site)
  await page.getByRole('radio', { name: 'What they’ll do again', checked: true }).waitFor()
  assert.match(await headline(), /^\d things? NRG will do again defending on Haven$/)
})

await step('a habit opens its evidence: matches, opponents and round numbers', async () => {
  await page.locator('ol > li button[aria-expanded]').first().click()
  await page.getByRole('heading', { name: 'Rounds to look up on the VOD' }).waitFor()
  assert.ok((await page.getByText(/^[A-Z][a-z]{2} \d+, \d{4}: v /).count()) >= 2)
})

await step('the rounds they lost with it are outlined, as many as the row says', async () => {
  const [, lost] = (await page.getByText(/^Beaten in \d+ of \d+ rounds/).first().innerText()).match(/in (\d+) of/)
  assert.equal(await page.locator('[title^="Round"].outline-ink').count(), Number(lost))
})

await step('the headline leads to all the film, and back', async () => {
  await page.getByRole('button', { name: 'See them all, with filters' }).click()
  await page.getByLabel('Patch').waitFor()
  await page.getByRole('radio', { name: 'What they’ll do again' }).click()
})

await step('the match can be replayed to the end, and is graded', async () => {
  const before = await chance()
  await page.getByRole('button', { name: 'Play the rounds' }).click()
  await page.getByText('whole match').waitFor({ timeout: 20_000 })
  assert.match(await page.getByText(/We said \d+, they did it/).innerText(), new RegExp(`We said \\d+, they did it \\d+ times · whole match ${Math.round(nrg.expected)} and ${nrg.actual}$`))
  assert.notEqual(await chance(), before)
})

await step('the kind of round moves the chances', async () => {
  const any = await chance()
  await page.getByRole('radio', { name: 'Pistol' }).click()
  assert.ok((await chance()) < any)
  await page.getByRole('radio', { name: 'Any round' }).click()
  assert.equal(await chance(), any)
})

await step('arrow keys walk through the rounds', async () => {
  const round = () => Number(new URL(page.url()).hash.match(/round=(\d+)/)[1])
  const last = round()
  await page.getByRole('heading', { level: 1 }).click()
  await page.keyboard.press('ArrowLeft')
  assert.equal(round(), last - 1)
  await page.getByText(new RegExp(`^Round ${last - 1}, `)).waitFor()
})

await step('film can be filtered, and says how much it oversells', async () => {
  await page.getByRole('radio', { name: 'What they did' }).click()
  await page.getByText(/comes back \d+% of the time/).waitFor()
  const all = await headline()
  await page.getByLabel('Player').selectOption({ index: 1 })
  assert.notEqual(await headline(), all)
  await page.getByRole('radio', { name: 'Operator' }).click()
  await page.getByText('Where NRG held the Operator').waitFor()
})

await step('the back button goes back', async () => {
  await page.goBack()
  await page.getByRole('radio', { name: 'What they’ll do again', checked: true }).waitFor()
})

await step('the tabs work with the keyboard', async () => {
  await page.getByRole('radio', { name: 'Haven' }).focus()
  await page.keyboard.press('ArrowRight')
  await page.getByRole('radio', { name: 'Corrode', checked: true }).waitFor()
  assert.match(await page.evaluate(() => document.activeElement.textContent), /^Corrode/)
})

await step('during the next match, squares move the forecast and survive a reload', async () => {
  await page.getByRole('combobox', { name: 'Match' }).selectOption('next/52324')
  await page.getByText('The evening before').waitFor({ state: 'hidden' })
  await page.getByText('tap its square under each habit').waitFor()
  const start = await chance()
  const square = (n) => page.getByRole('button', { name: new RegExp(`^Round ${n}:`) }).first()
  await square(1).click()
  const up = await chance()
  assert.ok(up > start, `${up} should be more than ${start}`)
  await square(1).click()
  const down = await chance()
  assert.ok(down < start, `${down} should be less than ${start}`)
  await page.reload()
  await page.getByText('tap its square under each habit').waitFor()
  assert.equal(await chance(), down)
  await page.getByRole('button', { name: 'Clear all squares' }).click()
  assert.equal(await chance(), start)
})

await step('the proof page lists every brief, and what it says is what the replay shows', async () => {
  await page.goto(`${site}#/proof`)
  const row = page.getByRole('row').filter({ has: page.getByRole('link', { name: 'Leviatán Esports' }) })
  await row.waitFor()
  const [said, did] = (await row.getByRole('cell').allInnerTexts()).slice(-2)
  await row.getByRole('link').click()
  await page.getByText('The evening before').waitFor()
  await page.getByRole('button', { name: /^Round \d+, / }).last().click()
  assert.ok((await page.getByText(/We said \d+, they did it/).innerText()).endsWith(`whole match ${said} and ${did}`))
})

await step('a broken link still ends up somewhere useful', async () => {
  await page.goto(`${site}#/brief/nonsense/0/atlantis/up?round=banana`)
  await page.waitForFunction(() => /will do again|worth a look|sets \w+ apart/.test(document.querySelector('h1')?.innerText.replace(/\s+/g, ' ') ?? ''))
})

await browser.close()

// Does what a coach does on a match day, and checks that the screen answers: node tools/match-day.mjs [address]
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const site = process.argv[2] ?? 'http://localhost:5177/'
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
page.on('pageerror', (e) => assert.fail(e.message))
const headline = () => page.locator('h1').innerText().then((t) => t.replace(/\s+/g, ' '))
const chance = () => page.locator('ol > li .font-extrabold.font-stretch-expanded').first().innerText().then((t) => parseInt(t))
const step = async (what, run) => { await run(); console.log('ok ', what) }

await step('opens with what the next opponent will do again', async () => {
  await page.goto(site)
  await page.getByRole('radio', { name: 'What they’ll do again', checked: true }).waitFor()
  assert.match(await headline(), /^\d things NRG will do again defending on Haven$/)
})

await step('a habit opens its evidence: matches, opponents and round numbers', async () => {
  await page.locator('ol > li button[aria-expanded]').first().click()
  await page.getByText('Rounds to look up on the VOD').waitFor()
  assert.ok((await page.locator('caption + tbody tr').count()) >= 2)
})

await step('the match can be replayed to the end, and is graded', async () => {
  const before = await chance()
  await page.getByRole('button', { name: 'Play the rounds' }).click()
  await page.getByText('whole match').waitFor({ timeout: 20_000 })
  assert.match(await page.getByText(/We said/).innerText(), /We said \d+, they did it \d+ times · whole match 69 and 69/)
  assert.notEqual(await chance(), before)
})

await step('arrow keys walk through the rounds', async () => {
  await page.locator('body').press('ArrowLeft')
  assert.equal(new URL(page.url()).hash.match(/round=(\d+)/)[1], '10')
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
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Corrode')
})

await step('during the next match, squares move the forecast and survive a reload', async () => {
  await page.getByRole('combobox', { name: 'Match' }).selectOption({ label: 'Next match v FlyQuest Red' })
  await page.getByText('The evening before').waitFor({ state: 'hidden' })
  await page.getByRole('radio', { name: 'Haven' }).click()
  await page.getByText('Tap a square per round').waitFor()
  const start = await chance()
  const square = (n) => page.getByRole('button', { name: new RegExp(`^Round ${n}:`) }).first()
  await square(1).click()
  const up = await chance()
  assert.ok(up > start, `${up} should be more than ${start}`)
  await square(1).click()
  const down = await chance()
  assert.ok(down < start, `${down} should be less than ${start}`)
  await page.reload()
  await page.getByText('Tap a square per round').waitFor()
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
  assert.ok((await page.getByText(/We said/).innerText()).endsWith(`whole match ${said} and ${did}`))
})

await step('a broken link still ends up somewhere useful', async () => {
  await page.goto(`${site}#/brief/nonsense/0/atlantis/up?round=banana`)
  await page.waitForFunction(() => /will do again|gives away|Nothing certain/.test(document.querySelector('h1')?.innerText.replace(/\s+/g, ' ') ?? ''))
})

await browser.close()

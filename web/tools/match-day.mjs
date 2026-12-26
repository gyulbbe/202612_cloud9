// Does what a coach does on a match day, and checks that the screen answers: node tools/match-day.mjs [address]
// Needs Google Chrome.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const site = process.argv[2] ?? 'http://localhost:5177/'
const index = await (await fetch(new URL('data/index.json', site))).json()
const nrg = index.scores.find((s) => s.match === '2843069' && s.team === '97')
const browser = await chromium.launch({ channel: 'chrome' })
/** Instead of a country: the service cannot be reached, or never answers. */
const [REFUSED, SILENT] = [undefined, null]
/** Somebody whose address is in this country. Nobody asks the real service. */
async function visitor(country, locale = 'en-US') {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale })
  await context.route('https://api.country.is/**', (r) => (country ? r.fulfill({ json: { ip: '192.0.2.1', country } }) : country === REFUSED && r.abort()))
  const page = await context.newPage()
  page.on('pageerror', (e) => assert.fail(e.message))
  return page
}
const page = await visitor('US')
const headline = (on = page) => on.locator('h1').innerText().then((t) => t.replace(/\s+/g, ' '))
const chance = () => page.locator('ol > li .font-extrabold.font-stretch-expanded').first().innerText().then((t) => parseInt(t))
const step = async (what, run) => { await run(); console.log('ok ', what) }

await step('opens with what the next opponent will do again', async () => {
  await page.goto(`${site}#/brief`)
  await page.getByRole('radio', { name: 'What they’ll do again', checked: true }).waitFor()
  assert.match(await headline(), /^\d things? NRG will do again defending on Haven$/)
})

await step('a habit opens its evidence: matches, opponents and round numbers', async () => {
  await page.locator('ol > li button[aria-expanded]').first().click()
  await page.getByText('Rounds to look up on the VOD').waitFor()
  assert.ok((await page.getByText(/^[A-Z][a-z]{2} \d+, \d{4}: v /).count()) >= 2)
})

await step('the rounds they lost with it are outlined, as many as the sites add up to', async () => {
  const told = await page.getByText(/^They lost \d+ of \d+ rounds with it/).innerText()
  const [, lost, rounds] = told.match(/(\d+) of (\d+)/).map(Number)
  assert.equal(await page.locator('[title^="Round"].outline-ink').count(), lost)
  const nowhere = Number(told.match(/In (\d+) rounds? the attack never/)?.[1] ?? 0)
  const sites = [...(await page.getByText(/^With it, attacks won/).first().innerText()).matchAll(/(\d+) of (\d+) on [ABC]/g)]
  const [won, played] = [1, 2].map((i) => sites.reduce((n, s) => n + Number(s[i]), 0))
  assert.equal(played + nowhere, rounds)
  assert.ok(won <= lost && lost - won <= nowhere, `${won} on the sites, ${lost} in all, ${nowhere} without a site`)
})

await step('a few rounds are picked to watch first, all of them lost', async () => {
  const [, some, all] = (await page.getByText(/^Watch \d+ of their \d+ rounds first/).innerText()).match(/(\d+) of their (\d+)/).map(Number)
  assert.ok(some < all / 5, `${some} of ${all} is not a few`)
  await page.getByRole('button', { name: 'Show them' }).click()
  const picked = await page.locator('table', { hasText: 'Habits' }).locator('tbody tr').evaluateAll((rows) => rows.map((r) => [...r.querySelectorAll('td')].slice(0, 2).map((c) => c.innerText)))
  assert.equal(picked.length, some)
  const lost = await page.locator('[title^="Round"].outline-ink').allInnerTexts()
  for (const [round, habits] of picked) if (habits.startsWith('1')) assert.ok(lost.includes(round), `round ${round} was not lost with the first habit`)
})

await step('the headline leads to the words that need explaining', async () => {
  const round = page.getByText('Five attackers against five defenders.')
  await round.waitFor({ state: 'hidden' })
  await page.getByRole('button', { name: 'Glossary' }).click()
  await round.waitFor()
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
  await page.getByLabel('Player').selectOption('s0m')
  assert.match(await headline(), /^\d+ things s0m did defending on Haven$/)
  await page.getByLabel('Player').selectOption('skuba')
  assert.match(await headline(), /^\d+ things skuba did /)
  await page.getByRole('radio', { name: 'Operator' }).click()
  await page.getByText('Where skuba held the Operator').waitFor()
  assert.equal(await page.getByLabel('Player').locator('option:checked').textContent(), 'skuba', 'the player stays when the layer changes')
  await page.getByLabel('Player').selectOption('All players')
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

await step('during the next match, yes and no move the forecast and survive a reload', async () => {
  await page.getByRole('combobox', { name: 'Match' }).selectOption('next/52324')
  await page.getByText('The evening before').waitFor({ state: 'hidden' })
  await page.getByText('Match on?').waitFor()
  const start = await chance()
  const round = (n) => page.getByRole('button', { name: new RegExp(`^Round ${n}, (nothing said yet|\\d+ habits? seen)$`) })
  const say = (n, answer) => page.getByRole('button', { name: new RegExp(`^Round ${n}, .*: ${answer}$`) }).first()
  await round(1).click()
  await say(1, 'Yes').click()
  const up = await chance()
  assert.ok(up > start, `${up} should be more than ${start}`)
  await say(1, 'No').click()
  const down = await chance()
  assert.ok(down < start, `${down} should be less than ${start}`)
  await page.reload()
  await round(1).waitFor()
  assert.equal(await chance(), down)
  await page.getByRole('button', { name: 'Clear all' }).click()
  assert.equal(await chance(), start)
})

await step('one tap says no to the rest and moves on, and the headline follows the numbers', async () => {
  const start = await chance()
  const said = await headline()
  assert.match(said, /^\d things? FlyQuest Red will do again /)
  await page.getByRole('button', { name: /^Round 1, nothing/ }).click()
  for (let next = 2; next <= 7; next++) await page.getByRole('button', { name: `None of these, on to round ${next}` }).click()
  assert.ok((await chance()) < start)
  assert.match(await headline(), /^\d things? worth a look: FlyQuest Red /)
  await page.getByRole('button', { name: 'Clear all' }).click()
  assert.equal(await headline(), said)
})

await step('a side can go to overtime', async () => {
  const start = await chance()
  await page.getByRole('button', { name: /^Round 1, nothing/ }).click()
  for (let next = 2; next <= 12; next++) await page.getByRole('button', { name: `None of these, on to round ${next}` }).click()
  await page.getByRole('button', { name: 'None of these', exact: true }).click()
  const low = await chance()
  await page.getByRole('button', { name: 'Add a round of overtime' }).click()
  await page.getByRole('button', { name: /^Round 13, .*: Yes$/ }).first().click()
  const up = await chance()
  assert.ok(up > low, `${up} should be more than ${low}`)
  await page.reload()
  await page.getByRole('button', { name: 'Round 13, 1 habit seen' }).waitFor()
  assert.equal(await chance(), up)
  await page.getByRole('button', { name: 'Clear all' }).click()
  assert.equal(await page.getByRole('button', { name: /^Round \d+, nothing said yet$/ }).count(), 12)
  assert.equal(await chance(), start)
})

await step('another team starts with the evening before', async () => {
  await page.getByRole('button', { name: /^Round 3, nothing/ }).click()
  await page.getByText(/^Round 3: did they do it/).waitFor()
  await page.getByRole('combobox', { name: 'Match' }).selectOption('next/57787')
  await page.getByText('Match on?').waitFor()
  await page.getByRole('combobox', { name: 'Match' }).selectOption('next/52324')
  await page.getByText('Match on?').waitFor()
})

await step('an agent that stays home takes its habits along, on both sides', async () => {
  const [who, agent] = (await page.getByRole('button', { name: / on [A-Z].*: No$/ }).first().getAttribute('aria-label')).match(/^(.+) on (.+): No$/).slice(1)
  await page.getByRole('button', { name: `${who} on ${agent}: No` }).click()
  const gone = page.getByText(`Did not pick ${agent} this time`).first()
  await gone.waitFor()
  await page.getByRole('radio', { name: /^Attacking/ }).click()
  await page.getByRole('radio', { name: /^Attacking/, checked: true }).waitFor()
  await page.getByRole('radio', { name: /^Defending/ }).click()
  await gone.waitFor()
  await page.getByRole('button', { name: 'Clear all' }).click()
  await gone.waitFor({ state: 'hidden' })
})

await step('film from another team says so, in both views', async () => {
  await page.goto(`${site}#/brief/2819676/99/bind/defense`)
  await page.getByText('This is film of adverso with KRÜ Esports.').waitFor()
  await page.getByRole('radio', { name: 'What they did' }).click()
  await page.getByText('The forecast comes from film of adverso with KRÜ Esports.').waitFor()
})

await step('the proof page lists every brief, and what it says is what the replay shows', async () => {
  await page.goto(`${site}#/proof`)
  const row = page.getByRole('row').filter({ has: page.getByRole('link', { name: 'Leviatán Esports' }) })
  await row.waitFor()
  const [said, did] = (await row.getByRole('cell').allInnerTexts()).slice(-2)
  await row.getByRole('link').click()
  await page.getByText('Nothing below has happened yet').waitFor()
  assert.equal(await page.getByRole('button', { name: /^Round \d+, not played yet$/ }).count(), 12, 'nobody knows yet how many rounds there will be')
  await page.getByRole('button', { name: /^Round \d+, / }).last().click()
  assert.ok((await page.getByText(/We said \d+, they did it/).innerText()).endsWith(`whole match ${said} and ${did}`))
})

await step('a broken link still ends up somewhere useful', async () => {
  for (const link of ['nonsense/0/atlantis/up?round=banana', '%E0%A4%A/97/haven/defense']) {
    await page.goto('about:blank')
    await page.goto(`${site}#/brief/${link}`)
    await page.waitForSelector('h1')
    assert.match(await headline(), /^\d things? NRG will do again defending on Haven$/)
  }
})

await step('a visitor from Korea reads Korean, and English is one button away', async () => {
  const guest = await visitor('KR')
  await guest.goto(`${site}#/brief`)
  await guest.getByRole('radio', { name: '또 할 행동', checked: true }).waitFor()
  assert.match(await headline(guest), /^NRG 팀이 헤이븐 수비에서 또 할 행동 \d가지$/)
  assert.equal(await guest.evaluate(() => document.documentElement.lang), 'ko')
  await guest.getByRole('button', { name: 'English' }).click()
  assert.match(await headline(guest), /^\d things? NRG will do again defending on Haven$/)
  await guest.reload()
  await guest.getByRole('button', { name: '한국어' }).waitFor()
  assert.equal(await guest.evaluate(() => document.documentElement.lang), 'en', 'the choice survives a reload')
  await guest.goto(`${site}#/proof`)
  await guest.getByRole('button', { name: '한국어' }).click()
  assert.match(await headline(guest), /^‘매우 유력’/)
})

await step('where nobody knows the country, the browser decides', async () => {
  for (const [country, locale, button] of [[REFUSED, 'ko-KR', 'English'], [REFUSED, 'fr-FR', '한국어'], [SILENT, 'ko-KR', 'English']]) {
    const guest = await visitor(country, locale)
    await guest.goto(site)
    await guest.getByRole('button', { name: button }).waitFor()
  }
})

await step('without a connection, the page says in the visitor’s language which file is missing', async () => {
  const guest = await visitor('KR')
  await guest.route('**/data/index.json', (r) => r.abort())
  await guest.goto(site)
  await guest.getByText('index.json 파일을 불러오지 못했습니다', { exact: true }).waitFor()
})

await browser.close()

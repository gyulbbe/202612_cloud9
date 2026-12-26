// Plays the first page to its end, and an evening with five phones: node tools/evening.mjs [address]
// Needs Google Chrome, and two minutes, because the voice does not speak any faster.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const site = process.argv[2] ?? 'http://localhost:5177/'
const read = async (name) => (await fetch(new URL(`data/${name}`, site))).json()
const DECK = '2843069-97-haven-defense'
const [solo, deck, { warmUps }] = await Promise.all([read('solo.json'), read(`rehearsal/${DECK}.json`), read('index.json')])
const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] })
/** Like the one inside IntelliJ, in which a page may speak before somebody has touched it. */
const editor = await chromium.launch({ channel: 'chrome', args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] })

const plain = (text) => text.replace(/\s+/g, ' ').trim()
const headline = (page) => page.locator('h1').innerText().then(plain)
const step = async (what, run) => { await run(); console.log('ok ', what) }

/** Somebody with a laptop or a phone. */
async function visitor(phone = false, inside = browser) {
  const context = await inside.newContext(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1440, height: 900 } })
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(site).origin })
  const page = await context.newPage()
  await page.addInitScript(() => {
    localStorage.setItem('dejavu/language', 'en')
    addEventListener('click', () => (window.tapped = Date.now()), true)
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      window.sound = this
      return play.call(this)
    }
  })
  page.on('pageerror', (e) => assert.fail(e.message))
  page.on('console', (m) => assert.ok(!['error', 'warning'].includes(m.type()) || /ERR_INTERNET_DISCONNECTED/.test(m.text()), m.text()))
  return page
}
/** How far something was from where it should have been, or that it was not there. */
const MARK = /\d m off|not done/
/** Waits until a sound is running on this page. */
const hears = (page) => page.waitForFunction(() => window.sound && !window.sound.paused && !window.sound.error && window.sound.currentTime > 0.2, undefined, { timeout: 5000 })

/** Every headline that is on the screen until one of them is the last, in order and with the moment at which it came. */
async function headlinesUntil(page, last, seconds) {
  await page.evaluate(() => {
    const said = (window.said = [])
    const look = () => {
      const text = document.querySelector('h1')?.innerText.replace(/\s+/g, ' ').trim()
      if (text && text !== said.at(-1)?.[0]) said.push([text, Date.now()])
      requestAnimationFrame(look)
    }
    look()
  })
  await page.waitForFunction((text) => window.said.some(([t]) => new RegExp(text).test(t)), last, { timeout: seconds * 1000 })
  return page.evaluate(() => window.said)
}

/** The first page, by somebody who only presses buttons. The app walks for them. */
async function alone() {
  const page = await visitor()
  const main = page.locator('section button').first()

  await step('the first page offers a seat, and says why this round', async () => {
    await page.goto(site)
    await page.getByRole('button', { name: 'Take the seat' }).waitFor()
    assert.equal(await headline(page), 'Play tomorrow’s opponent tonight')
    await page.getByRole('link', { name: 'Why this round?' }).waitFor()
  })

  await step('the voice leads through a real round, without anybody touching the map', async () => {
    await main.click()
    const said = (await headlinesUntil(page, '^The app just played ', 75)).map(([text]) => text)
    const { player, start, setUp, orders } = solo.rehearsal.rounds[0].seats.find((s) => s.agent === solo.rehearsal.habits[solo.habit].agent)
    const wanted = [
      ...setUp.map((o) => new RegExp(`^\\w+ (from|at) ${o.place}$`)),
      new RegExp(`^Wait at ${start.label}$`),
      ...orders.flatMap((o) => (o.what ? [/^\w+$/, /^3$/, /^2$/, /^1$/, /^Now$/] : [new RegExp(`^(Go to|Move towards) ${o.towards ?? o.place}$`)])),
      new RegExp(`^The app just played ${player} for you$`),
    ]
    assert.equal(said.length, wanted.length, said.join(' | '))
    wanted.forEach((words, i) => assert.match(said[i], words))
    assert.equal(await page.locator('section li', { hasText: MARK }).count(), 0, 'nobody gets marks for what the app did')
    await page.getByRole('button', { name: 'Now you' }).waitFor()
  })

  await step('the same round from the other side ends with a meeting', async () => {
    await page.getByRole('button', { name: 'Now attack it' }).click()
    assert.equal(await headline(page), 'Now walk into it')
    await headlinesUntil(page, '^You met ', 45)
    console.log('    ', await headline(page))
  })

  await step('one question about the match that came later, and what really happened', async () => {
    await page.getByRole('button', { name: 'One last question' }).or(page.getByRole('button', { name: 'Skip this' })).click()
    await page.getByText('Point at the map.').waitFor()
    await page.waitForTimeout(1500)
    const { x, y, width, height } = await page.locator('canvas').boundingBox()
    await page.mouse.click(x + width * 0.64, y + height * 0.5)
    await page.getByText(/^\d+ of 11 came from (there|[A-Z][\w ]+)$/).waitFor({ timeout: 15_000 })
    const usual = [...solo.seen].filter((c) => c === '1').length
    await page.getByText(`in ${usual} of ${solo.seen.length} rounds. The evening before, we had said ${Math.round(solo.rehearsal.habits[solo.habit].p * 100)}%.`).waitFor()
  })

  await step('from there it goes on to the rehearsal with five friends', async () => {
    await page.getByRole('link', { name: 'Play it with five friends' }).click()
    await page.getByRole('heading', { name: 'Play NRG on Haven tonight' }).waitFor()
    assert.ok(page.url().endsWith(`#/rehearse/${DECK}`))
  })
  await page.close()
}

/** Somebody with a phone who takes over from the app, and then goes back. */
async function mine() {
  const phone = await visitor(true)
  await step('whoever moves the dot gets marks for it, and the back button leads to the first page', async () => {
    await phone.goto(site)
    const sit = phone.getByRole('button', { name: 'Take the seat' })
    await sit.tap()
    const { x, y, width, height } = await phone.locator('canvas').boundingBox()
    await phone.touchscreen.tap(x + width / 2, y + height * 0.3)
    await headlinesUntil(phone, '^You just played as ', 75)
    assert.ok((await phone.locator('section li', { hasText: MARK }).count()) > 0, 'no marks')
    await phone.goBack()
    await sit.waitFor()
    assert.equal(phone.url(), site)
  })
  await phone.context().close()
}

/** A coach, five friends with a phone each, and one round. */
async function together() {
  const coach = await visitor()

  await step('the forecast leads to a rehearsal', async () => {
    await coach.goto(`${site}#/brief/${DECK.replaceAll('-', '/')}`)
    await coach.getByRole('link', { name: 'Rehearse this' }).click()
    await coach.getByRole('heading', { name: 'Play NRG on Haven tonight' }).waitFor()
  })

  const seats = coach.locator('aside ol').first().getByRole('link')
  await step('there is a code for each of the five, and every round can be looked at', async () => {
    assert.equal(await seats.count(), 5)
    assert.equal(await seats.locator('svg').count(), 5)
    for (const [i, { habits }] of deck.rounds.entries()) {
      const round = coach.locator('aside').getByRole('button', { name: new RegExp(`^Round ${i + 1} `) })
      await round.click()
      assert.equal(await round.getAttribute('aria-pressed'), 'true')
      assert.equal(await round.getByText('’s ').count(), habits.length)
    }
  })

  const links = await seats.evaluateAll((all) => all.map((a) => a.getAttribute('href')))
  const phones = await Promise.all(links.map(() => visitor(true)))
  const all = (what) => Promise.all(phones.map((phone, i) => what(phone, deck.rounds[0].seats[i])))
  const tap = (phone, name) => phone.getByRole('button', { name }).tap()

  await step('five phones open a seat each and hear the voice', () =>
    all(async (phone, { player }) => {
      await phone.goto(new URL(links[phones.indexOf(phone)], site).href)
      await phone.getByRole('heading', { name: `Tonight you are ${player}` }).waitFor()
      await phone.getByText('From here on it needs no connection.').waitFor({ timeout: 30_000 })
      await phone.context().setOffline(true)
      await tap(phone, 'Hear the voice')
      await hears(phone)
      await tap(phone, 'I can hear it')
    }))

  await step('before the round each of them hears what to put down, without a connection', () =>
    all(async (phone, { setUp }) => {
      await tap(phone, 'It has begun')
      await hears(phone)
      const text = plain(await phone.locator('main').innerText())
      assert.match(text, setUp.length ? new RegExp(`Before the round, 0 of ${setUp.length} in place`) : /Wait at /)
    }))

  await step('all start at 0:05, stay together, and hear every order at its second', async () => {
    const watched = all((phone) => headlinesUntil(phone, '^Now play freely$', 45))
    await phones[0].waitForTimeout(300)
    await all((phone) => tap(phone, /^Tap at 0:05/))
    const said = await watched
    const starts = await all((phone) => phone.evaluate(() => window.tapped))
    const ends = said.map((s) => s.at(-1)[1])
    assert.ok(Math.max(...ends) - Math.min(...ends) < Math.max(...starts) - Math.min(...starts) + 300, 'the phones drift apart')
    said.forEach((s, i) => {
      const { player, orders } = deck.rounds[0].seats[i]
      const begins = starts[i] + 5000
      for (const o of orders.filter((o) => o.what)) {
        const off = Math.min(...s.filter(([text]) => text === 'Now').map(([, at]) => Math.abs((at - begins) / 1000 - o.at)))
        assert.ok(off < 0.25, `${player}: "Now" for ${o.what} is ${off} s off`)
      }
    })
    console.log('     tapped within', Math.max(...starts) - Math.min(...starts), 'ms, ended within', Math.max(...ends) - Math.min(...ends), 'ms')
  })

  await step('the next round is one tap away, and a phone that forgets the page finds it again', async () => {
    await all(async (phone, { player }) => {
      await tap(phone, /^Round 2/)
      await phone.getByText(`${player}, round 2 of 6`).waitFor()
      await phone.context().setOffline(false)
    })
    await phones[0].reload()
    await phones[0].getByText(/, round 2 of 6/).waitFor()
    await phones[0].getByRole('button', { name: 'It has begun' }).waitFor()
  })
  await Promise.all(phones.map((phone) => phone.context().close()))

  await step('afterward somebody counts what worked, with two keys', async () => {
    await coach.getByRole('link', { name: 'Count the orders' }).click()
    await coach.getByRole('heading', { name: 'How many orders worked?' }).waitFor()
    const [, of] = plain(await coach.getByText(/^Order 1 of \d+$/).innerText()).match(/of (\d+)/).map(Number)
    const asked = deck.rounds.flatMap((r) => r.seats.flatMap((s) => [...s.setUp, ...s.orders.filter((o) => o.what)]))
    assert.equal(of, asked.length)
    for (let i = 0; i < of - 1; i++) await coach.keyboard.press(i % 4 ? '1' : '2')
    await coach.getByText('1 order to go.').waitFor()
    // It is still there tomorrow.
    await coach.reload()
    await coach.getByText(`Order ${of} of ${of}`).waitFor()
    await coach.keyboard.press('1')
    const done = of - Math.ceil((of - 1) / 4)
    await coach.getByText(`${done} of ${of} orders done`).waitFor()
    await coach.getByText(/^That is enough\. With 5 friends, 6 rounds need 60%/).waitFor()
    await coach.getByRole('button', { name: 'Copy the count' }).click()
    await coach.getByRole('button', { name: 'Copied' }).waitFor()
    assert.match(await coach.evaluate(() => navigator.clipboard.readText()), new RegExp(`^${DECK}: ${done}/${of} \\(${of}\\); killjoy \\d+/\\d+, `))
  })
  await coach.close()
}

/** A round that nobody has played, on a phone before the first real one. */
async function warmUp() {
  const phone = await visitor(true)
  await step('whoever is new warms up with a made-up round, and goes on with the real ones', async () => {
    await phone.goto(`${site}#/seat/${DECK}/viper`)
    await phone.getByRole('link', { name: 'Warm up with a made-up round' }).tap()
    await phone.getByRole('heading', { name: 'Tonight you are Viper' }).waitFor()
    for (const name of ['Hear the voice', 'I can hear it', 'It has begun', /^Tap at 0:05/]) {
      await phone.getByRole('button', { name }).tap()
      await phone.waitForTimeout(400)
    }
    await headlinesUntil(phone, '^Now play freely$', 45)
    await phone.getByRole('button', { name: 'Now the real rounds' }).tap()
    await phone.getByText(`${deck.rounds[0].seats.find((s) => s.agent === 'viper').player}, round 1 of 6`).waitFor()
    await phone.getByRole('button', { name: 'It has begun' }).waitFor()
  })
  await phone.context().close()
}

/** The same, in the editor of whoever wrote it. */
async function writer() {
  const page = await visitor(false, editor)
  await step('somebody who writes a round hears it without touching the page', async () => {
    await page.goto(`${site}#/seat/~${warmUps['haven-defense']}/omen?now=1`)
    await hears(page)
    const said = (await headlinesUntil(page, '^That was the last one$', 60)).map(([text]) => text)
    for (const words of ['Smoke from Defender Spawn', 'Wait at B Back', '5', 'Go to B Site', 'Now']) assert.ok(said.includes(words), `${words} is not in ${said.join(' | ')}`)
  })
}

/** A coach who has seen something that is on no film. */
async function byHand() {
  const page = await visitor()
  const places = page.getByLabel('Where', { exact: true })
  const verdict = page.getByRole('status')
  await step('a coach writes a round line by line, and the page says what nobody could do', async () => {
    await page.goto(`${site}#/write/haven.defense`)
    await page.getByRole('button', { name: 'Viper' }).click()
    await page.getByRole('button', { name: 'Something to put down' }).click()
    assert.equal(await places.first().inputValue(), 'defender-spawn')
    // Whatever is closest to the middle of the map.
    const { x, y, width, height } = await page.locator('canvas').boundingBox()
    await page.mouse.click(x + width / 2, y + height / 2)
    await page.waitForFunction(() => /toxic-screen/.test(location.hash) && !/viper_\.defender-spawn/.test(location.hash))
    await places.nth(1).selectOption('c-link')
    await page.getByRole('button', { name: 'Next order' }).click()
    await places.last().selectOption('a-long')
    await page.getByRole('button', { name: 'Next order' }).click()
    await page.getByText(/^\d+ meters in 6 seconds is too far\.$/).waitFor()
    assert.equal(await verdict.innerText(), 'Nobody could do all of this. Look at Viper.')
    assert.equal(await page.getByRole('link', { name: 'Play it with five friends' }).count(), 0)
  })
  await step('one change makes it possible, and five friends can play it', async () => {
    await places.nth(2).selectOption('c-garage')
    await page.getByLabel('Clock').last().selectOption({ label: '1:18' })
    assert.equal(await verdict.innerText(), 'A person can do every line of this.')
    await page.getByRole('link', { name: 'Play it with five friends' }).click()
    await page.getByRole('heading', { name: 'Play a round of your own on Haven' }).waitFor()
    assert.equal(await page.locator('aside ol').first().locator('svg').count(), 5)
    await page.getByRole('link', { name: /^Viper/ }).click()
    await page.getByRole('heading', { name: 'Tonight you are Viper' }).waitFor()
    await page.goBack()
    await page.getByRole('link', { name: 'Change this round' }).click()
    assert.equal(await page.getByLabel('Agent').inputValue(), 'killjoy')
    await page.getByRole('button', { name: 'Viper' }).click()
    assert.equal(await page.getByLabel('Clock').last().inputValue(), '22')
  })
  await page.close()
}

// The five phones have to be on time, so nothing else runs beside them that could wait.
await Promise.all([alone(), together().then(() => Promise.all([warmUp(), writer(), mine(), byHand()]))])
await Promise.all([browser.close(), editor.close()])

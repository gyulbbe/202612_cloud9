// Takes a picture of a page with the Chrome that is already installed: node tools/shot.mjs <url|file> <out.png> [width] [height]
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
const [, , target, out, width = '1600', height = '1000'] = process.argv
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: +width, height: +height } })
page.on('console', (m) => m.type() === 'error' && console.log('console:', m.text()))
page.on('pageerror', (e) => console.log('page error:', e.message))
await page.goto(/^https?:/.test(target) ? target : pathToFileURL(target).href, { waitUntil: 'networkidle' })
await page.screenshot({ path: out })
await browser.close()

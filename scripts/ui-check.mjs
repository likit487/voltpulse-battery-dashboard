import { chromium } from 'playwright-core'
import { existsSync, mkdirSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const OUT = path.join(os.tmpdir(), 'voltpulse')
mkdirSync(OUT, { recursive: true })

function findChrome() {
  const programFiles = process.env.ProgramFiles || 'C:/Program Files'
  const programFilesX86 = process.env['ProgramFiles(x86)'] || 'C:/Program Files (x86)'
  const candidates = [
    process.env.CHROME_PATH,
    process.env.EDGE_PATH,
    `${programFiles}/Google/Chrome/Application/chrome.exe`,
    `${programFilesX86}/Google/Chrome/Application/chrome.exe`,
    `${programFiles}/Microsoft/Edge/Application/msedge.exe`,
    `${programFilesX86}/Microsoft/Edge/Application/msedge.exe`,
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean)

  const found = candidates.find((candidate) => existsSync(candidate))
  if (!found) {
    throw new Error('No Chrome/Edge executable found. Set CHROME_PATH to your browser executable.')
  }
  return found
}

const browser = await chromium.launch({
  executablePath: findChrome(),
  headless: true,
})
const page = await browser.newPage({ viewport: { width: 1500, height: 1000 }, deviceScaleFactor: 1 })
const errors = []
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(`[console] ${msg.text()}`)
})
page.on('pageerror', (error) => errors.push(`[pageerror] ${error.message}`))
page.on('requestfailed', (request) => {
  const url = request.url()
  if (!url.includes('socket.io')) errors.push(`[requestfailed] ${url} :: ${request.failure()?.errorText}`)
})

const routes = [
  ['/', 'overview'],
  ['/battery', 'battery'],
  ['/temperature', 'temperature'],
  ['/voltage', 'voltage'],
  ['/current', 'current'],
  ['/analytics', 'analytics'],
  ['/alerts', 'alerts'],
  ['/sensors', 'sensors'],
  ['/settings', 'settings'],
]

const results = []
for (const [route, name] of routes) {
  await page.goto(`http://localhost:5173${route}`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(2500)
  const h1 = await page.locator('h1').first().textContent().catch(() => 'NO H1')
  const bodyText = await page.locator('body').innerText()
  results.push({ route, h1, hasDemoLabel: bodyText.includes('DEMO DATA') })
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: false })
}

// Interaction checks
await page.goto('http://localhost:5173/alerts', { waitUntil: 'networkidle' })
await page.waitForTimeout(1000)
const beforeAlerts = await page.locator('article').count()
const scenarioButton = page.getByRole('button', { name: /Overheat pack/i })
await scenarioButton.click()
await page.waitForTimeout(2500)
const afterAlerts = await page.locator('article').count()

await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' })
await page.waitForTimeout(1200)
const tempBefore = await page.locator('body').innerText()
await page.waitForTimeout(2500)
const tempAfter = await page.locator('body').innerText()

// Mobile navigation check
const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })
const mobileErrors = []
mobile.on('console', (msg) => {
  if (msg.type() === 'error') mobileErrors.push(`[console] ${msg.text()}`)
})
mobile.on('pageerror', (error) => mobileErrors.push(`[pageerror] ${error.message}`))
await mobile.goto('http://localhost:5173/', { waitUntil: 'networkidle' })
await mobile.waitForTimeout(2000)
await mobile.getByRole('button', { name: 'Open navigation' }).click()
await mobile.waitForTimeout(600)
await mobile.getByRole('link', { name: 'Temperature Analysis' }).click()
await mobile.waitForTimeout(1500)
const mobileH1 = await mobile.locator('h1').first().textContent()
const mobileText = await mobile.locator('body').innerText()
await mobile.screenshot({ path: path.join(OUT, 'mobile-temperature.png'), fullPage: false })

console.log(JSON.stringify({ results, beforeAlerts, afterAlerts, dashboardChanged: tempBefore !== tempAfter, mobileH1, mobileHasDemo: mobileText.includes('DEMO DATA'), errors, mobileErrors }, null, 2))
await browser.close()

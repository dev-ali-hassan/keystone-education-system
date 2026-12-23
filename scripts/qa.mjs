import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'
import { chromium } from 'playwright-core'

const url = process.env.TARGET_URL || 'http://127.0.0.1:3000'
const sizes = [[1440, 900], [390, 844], [1920, 1080], [1280, 800], [768, 1024], [360, 800]]
const sections = ['about', 'academics', 'faculty', 'results', 'academy-life', 'contact']
const report = { url, timestamp: new Date().toISOString(), viewports: [], accessibility: {}, errors: [] }

// Decode lazy images too, but only after recording initial-load performance.
async function images(scope) {
  await scope.locator('img').evaluateAll(async nodes => {
    await Promise.all(nodes.map(async image => {
      image.loading = 'eager'
      try { await image.decode() }
      catch { throw new Error('Image failed to decode: ' + (image.currentSrc || image.src)) }
    }))
  })
}

async function resources(page) {
  return page.evaluate(() => {
    const entries = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')]
    const sum = (key, list = entries) => list.reduce((total, e) => total + e[key], 0)
    return {
      requests: entries.length, transferredBytes: sum('transferSize'), encodedBytes: sum('encodedBodySize'),
      scriptBytes: sum('encodedBodySize', entries.filter(e => e.initiatorType === 'script')),
      imageBytes: sum('encodedBodySize', entries.filter(e => /\.(webp|svg|avif|png)|_next\/image/.test(e.name))),
    }
  })
}

async function measureScene(page) {
  // Sample browser frame cadence only while the WebGL loop is running at a fixed viewport.
  return page.locator('.scene canvas').evaluate(async canvas => {
    const gl = canvas.getContext('webgl2')
    const debug = gl?.getExtension('WEBGL_debug_renderer_info')
    const renderer = gl?.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
    const start = await frame()
    const intervals = []
    const resolutions = new Set()
    let elapsed = 0, frames = 0
    while (elapsed < 3000) {
      const next = (await frame()) - start
      intervals.push(next-elapsed)
      resolutions.add(canvas.width+'x'+canvas.height)
      elapsed = next
      frames++
    }
    intervals.sort((a,b)=>a-b)
    const percentile=p=>+intervals[Math.floor(p*frames)].toFixed(2)
    return {
      medianMs:percentile(.5), p95Ms:percentile(.95), over34ms:intervals.filter(dt=>dt>34).length,
      resolutions:[...resolutions],
      renderer, frames, elapsedMs: Math.round(elapsed), rafFps: +(frames * 1000 / elapsed).toFixed(1),
      buffer: [canvas.width, canvas.height], css: [canvas.clientWidth, canvas.clientHeight],
    }
  })
}

async function accessibility(page, label) {
  const { violations, passes, incomplete } = await new AxeBuilder({ page }).analyze()
  report.accessibility[label] = {
    passedRules: passes.length, incompleteRules: incomplete.length,
    violations: violations.map(({ id, impact, help, helpUrl, nodes }) => ({
      id, impact, help, helpUrl,
      nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
    })),
  }
  if (violations.length) report.errors.push(label + ' axe violations: ' + violations.map(v => v.id).join(', '))
}

async function dialogTest(page, trigger, inspect) {
  await trigger.press('Enter')
  const dialog = page.locator('dialog[open]')
  await dialog.waitFor()
  assert(await dialog.evaluate(d => d.contains(document.activeElement)), 'Focus must enter the dialog')
  await inspect(dialog)
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  assert(await trigger.evaluate(el => el === document.activeElement), 'Escape must return focus to the trigger')
}

async function exercise(page, section) {
  if (section === 'academics') {
    const tabs = page.locator('#academics [role=tab]')
    assert.equal(await tabs.count(), 5)
    await tabs.first().focus()
    for (const [key, grade] of [['ArrowRight', 9], ['End', 12], ['Home', 8], ['ArrowLeft', 12]]) {
      await page.keyboard.press(key)
      await page.locator('#course h3').filter({ hasText: 'Class ' + grade }).waitFor()
      assert.equal(await page.locator('[role=tab]:focus').getAttribute('aria-selected'), 'true')
    }
    await tabs.nth(2).click()
    await page.getByRole('heading', { name: 'Class 10', exact: true }).waitFor()
  }
  if (section === 'faculty') {
    const portraits = page.locator('#faculty .portrait')
    assert.equal(await portraits.count(), 10)
    const next=page.getByRole('button',{name:'Next teacher',exact:true})
    await next.click()
    await page.waitForFunction(()=>document.querySelector('.teacher-bio[aria-hidden=false] h3').textContent==='Hina Farooq')
    await page.waitForTimeout(500)
    await next.press('ArrowLeft')
    await page.waitForFunction(()=>document.querySelector('.portrait').getAttribute('aria-pressed')==='true')
  }
  if (section === 'results') {
    const filters = page.locator('#results select')
    for (const [grade, year] of [['9', '2025'], ['9', '2024'], ['10', '2024'], ['10', '2025']]) {
      await filters.first().selectOption(grade)
      await filters.last().selectOption(year)
      await page.locator('.honours[aria-busy=false]').waitFor()
      assert.equal(await filters.first().inputValue(), grade)
      assert.equal(await filters.last().inputValue(), year)
      const scores = await page.locator('#results .rank').allTextContents()
      assert.equal(scores.length, 3)
      assert(scores.every(score => score.includes('%')))
      await images(page.locator('#results'))
    }
  }
  if (section === 'academy-life') {
    await dialogTest(page, page.locator('#academy-life .gallery-item[aria-expanded=true]'), async dialog => {
      const caption = dialog.locator('figcaption')
      await caption.waitFor()
      const initial = await caption.innerText()
      await images(dialog)
      await page.keyboard.press('ArrowRight')
      assert.notEqual(await caption.innerText(), initial)
      await images(dialog)
      await page.keyboard.press('ArrowLeft')
      assert.equal(await caption.innerText(), initial)
    })
  }
}

async function visit(page, test) {
  const desktop = test.width === 1440
  const mobile = test.width === 390
  await page.goto(url, { waitUntil: 'load', timeout: 120_000 })
  await page.evaluate(() => document.fonts.ready.then(() => {}))
  if (desktop || mobile) {
    await page.locator('.hero.live').waitFor({ timeout: 60_000 })
    await page.waitForTimeout(2000) // Let the initial camera movement settle.
    test.scene = await measureScene(page)
    test.initial = await resources(page)
    await page.screenshot({ path: desktop ? 'qa/pass-06/desktop-hero.png' : 'qa/pass-06/mobile-hero.png' })
    const control = page.locator('.scene-controls button')
    await control.press('Enter')
    await page.locator('.hero.live.paused').waitFor()
    await control.press('Enter')
    await page.locator('.hero.live:not(.paused)').waitFor()
    test.pauseResume = true
    const canvas=page.locator('.scene canvas')
    const startState=await canvas.elementHandle()
    const travel=async position=>{
      await page.evaluate(fraction=>scrollTo({top:innerHeight*fraction,behavior:'instant'}),position)
      await page.waitForTimeout(600)
      assert(await canvas.evaluate((node,original)=>node===original,startState))
    }
    for(const [fraction,name] of [[.91,'turn'],[1.45,'open'],[1.72,'paper'],[2.12,'story'],[2.52,null],[.48,null],[0,null]]){
      await travel(fraction)
      if(name) await page.screenshot({path:'qa/pass-06/'+(mobile?'mobile-':'desktop-')+name+'.png'})
    }
    await page.locator('.hero:not([data-departed])').waitFor()
    test.reverse=true
  } else {
    test.fallback = await page.locator('.hero').evaluate(async scene => {
      const image = new Image()
      image.src = getComputedStyle(scene).backgroundImage.match(/url\("(.+)"\)/)[1]
      await image.decode()
      return [image.naturalWidth, image.naturalHeight]
    })
    assert.equal(await page.locator('.hero.live, .scene-controls').count(), 0)
  }

  const layout = await page.evaluate(ids => {
    const geometry = {}
    for (const id of ids) {
      const { x, y, width, height } = document.getElementById(id).getBoundingClientRect()
      geometry[id] = [x, y, width, height].map(Math.round)
    }
    return { scrollWidth: document.documentElement.scrollWidth, geometry }
  }, ['home', ...sections])
  Object.assign(test, layout)
  assert(layout.scrollWidth <= test.width, 'Horizontal overflow at ' + test.width)
  if (!desktop && !mobile) return

  assert.match(await page.locator('meta[name=robots]').getAttribute('content'), /\bnoindex\b/i)
  const links = await page.locator('a[href]').evaluateAll(anchors => anchors.map(a => a.getAttribute('href')))
  for (const link of links) {
    assert.doesNotMatch(link, /^(?:tel:|geo:|whatsapp:)|wa\.me|whatsapp\.com|maps\.|\/maps\/|openstreetmap\.org/i)
    if (link.startsWith('#')) assert.equal(await page.locator(link).count(), 1, 'Broken link ' + link)
  }
  await accessibility(page, desktop ? 'desktop' : 'mobile')
  if (mobile) {
    const menu = page.locator('.masthead > .menu-button')
    await dialogTest(page, menu, async dialog => {
      assert.equal(await dialog.locator('nav a').count(), sections.length + 1)
    })
    await menu.click()
    await page.locator('dialog[open] a[href="#contact"]').click()
    await page.waitForURL(/#contact$/)
    await page.locator('dialog[open]').waitFor({ state: 'hidden' })
    test.mobileNavigation = true
    return
  }

  for (const id of sections) {
    console.log('Checking #' + id)
    const section = page.locator('#' + id)
    await section.evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }))
    await images(section)
    await page.waitForTimeout(['faculty','results'].includes(id)?1550:id==='about'?1200:600)
    await page.screenshot({ path: 'qa/pass-06/' + id + '.png' })
    await exercise(page, id)
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Overflow at #' + id)
  }
  await images(page)
  test.afterNavigation = await resources(page)
}

await mkdir('qa/pass-06', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
report.browser = browser.version()
try {
  for (const [width, height] of sizes) {
    console.log('Checking ' + width + '×' + height)
    const reducedMotion = width === 1440 || width === 390 ? 'no-preference' : 'reduce'
    const test = { width, height, reducedMotion }
    report.viewports.push(test)
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion, hasTouch: width <= 768 })
    const page = await context.newPage()
    const fail = message => report.errors.push(width + 'px: ' + message)
    page.on('pageerror', error => fail(error.stack || error.message))
    page.on('console', message => { if (message.type() === 'error') fail(message.text()) })
    page.on('response', response => { if (response.status() >= 400) fail(response.status() + ' ' + response.url()) })
    page.on('requestfailed', request => {
      const reason = request.failure()?.errorText
      if (reason !== 'net::ERR_ABORTED') fail(reason + ' ' + request.url())
    })
    try {
      await visit(page, test)
      test.completed = true
    } catch (error) {
      fail(error.stack || error.message)
      console.error(error.message)
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
  await writeFile('qa/pass-06/report.json', JSON.stringify(report, null, 2) + '\n')
}
console.log('QA report saved to qa/pass-06/report.json')
if (report.errors.length) {
  console.error(report.errors.join('\n'))
  process.exitCode = 1
}

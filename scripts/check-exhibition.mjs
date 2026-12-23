import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import sharp from 'sharp'
const dest='qa/pass-06'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const report=[]
try{
  for(const [width,height,hasTouch,reduced] of [[1440,900,false,false],[390,844,true,false],[1280,800,false,true],[360,740,true,false],[768,1024,true,false],[1920,1080,false,false]]){
    if(process.argv.length>2&&!process.argv.includes(String(width)))continue
    const dir=dest+'/'+width
    await mkdir(dir,{recursive:true})
    const page=await browser.newPage({viewport:{width,height},hasTouch,isMobile:hasTouch,reducedMotion:reduced?'reduce':'no-preference'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))})
    await page.goto(process.env.TARGET_URL||'http://127.0.0.1:3100',{waitUntil:'load'})
    await page.locator('.portrait').first().waitFor()
    await page.evaluate(async()=>{
      await document.fonts.ready
      await Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode()}))
      window.shifts=0
      new PerformanceObserver(list=>{
        for(const entry of list.getEntries())if(!entry.hadRecentInput)window.shifts+=entry.value
      }).observe({type:'layout-shift'})
    })
    const shot=async name=>{
      const buffer=await page.screenshot({path:dir+'/'+name+'.jpg',type:'jpeg',quality:94})
      await sharp(buffer).resize(Math.min(width,740)).toFile('tmp/'+width+'-'+name+'.jpg')
    }
    const sample=(selector,offset)=>page.evaluate(async([selector,offset])=>{
      const row=document.querySelector(selector)
      const next=()=>new Promise(requestAnimationFrame)
      let previous=await next()
      const start=previous,deltas=[]
      scrollTo({top:row.getBoundingClientRect().top+scrollY-offset,behavior:'instant'})
      const layouts=new Set()
      const anchor=document.querySelector('#academy-life')
      while(previous-start<1570){
        const now=await next()
        deltas.push(now-previous)
        previous=now
        layouts.add(anchor.offsetTop)
      }
      deltas.sort((a,b)=>a-b)
      return {fps:+(1000*deltas.length/(previous-start)).toFixed(1),p95Ms:+deltas[Math.floor(deltas.length*.95)].toFixed(1),
        shiftPx:Math.max(...layouts)-Math.min(...layouts)}
    },[selector,offset])
    const selectors=await page.evaluate(()=>{
      const css=s=>getComputedStyle(document.querySelector(s)).userSelect
      return ['h1','.portrait','.podium','.class-tabs','.body-copy','.teacher-bio','.contact dd','.statistics','.masthead'].map(css)
    })
    assert(selectors.every(value=>value==='none'))
    if(!reduced){
      await page.locator('.hero.live').waitFor()
      await page.waitForTimeout(1700)
      assert.equal(await page.locator('h1').textContent(),'Only seekers find knowledge.')
      const stops=width===1440?[0,.15,.37,.64,.88,1.13,1.45,1.56,1.7,2.18,1.61]:[0,1.58,2.2]
      for(const fraction of stops){
        if(fraction===.15)await page.mouse.wheel(0,135)
        else await page.evaluate(f=>scrollTo({top:innerHeight*f,behavior:'instant'}),fraction)
        await page.waitForTimeout(500)
        if(fraction===.15)assert.equal(await page.evaluate(()=>scrollY),135)
        await shot('hero-'+fraction)
      }
      if(width===1440){
        await page.setViewportSize({width:1190,height:758})
        await page.evaluate(()=>scrollTo({top:1.6*innerHeight,behavior:'instant'}))
        await page.mouse.move(300,187,{steps:8})
        await page.waitForTimeout(400)
        await shot('join-resize')
        await page.setViewportSize({width,height})
        await page.waitForTimeout(480)
      }
    }
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
    const faculty=await sample('.portraits',72)
    const portrait=page.locator('.portrait').first()
    const style=await portrait.evaluate(el=>getComputedStyle(el).cursor)
    if(hasTouch)assert(!style.includes('nib.svg'))
    else assert.match(style,/nib.svg.*1 2/)
    await shot('wheel')
    const next=page.locator('.teacher-copy .pager button').last()
    const back=page.locator('.teacher-copy .pager button').first()
    if(hasTouch)await next.tap()
    else await next.click()
    if(!reduced){await page.waitForTimeout(205);await shot('flight')}
    await page.waitForTimeout(720)
    await shot('profile')
    assert.equal(await page.locator('.teacher-bio[aria-hidden=false] h3').innerText(),'Hina Farooq')
    await back.press('Enter')
    await page.waitForTimeout(770)
    assert.equal(await portrait.getAttribute('aria-pressed'),'true')
    const results=await page.evaluate(async reduced=>{
      const root=document.getElementById('results')
      const y=root.offsetTop-innerHeight*.34
      const distance=root.offsetHeight-innerHeight*.66
      const marks=new Set(),layouts=new Set(),times=[]
      const target=document.querySelector('.rank-1 [data-marks]')
      const next=()=>new Promise(requestAnimationFrame)
      let then=await next()
      const start=then
      while(then-start<3000){
        const p=reduced?.32:Math.min(1,(then-start)/2850)
        scrollTo({top:y+distance*p,behavior:'instant'})
        const now=await next()
        times.push(now-then)
        then=now
        marks.add(target.textContent)
        layouts.add(root.offsetHeight)
      }
      times.sort((a,b)=>a-b)
      return {fps:+(1000*times.length/(then-start)).toFixed(1),p95Ms:+times[Math.floor(.95*times.length)].toFixed(1),marksSeen:marks.size,shiftPx:Math.max(...layouts)-Math.min(...layouts)}
    },reduced)
    const at=async t=>{
      await page.evaluate(p=>{
        const section=document.getElementById('results')
        scrollTo({top:section.offsetTop-.34*innerHeight+p*(section.offsetHeight-.66*innerHeight),behavior:'instant'})
      },t)
      await page.waitForTimeout(420)
      return page.locator('.rank').evaluateAll(els=>els.map(el=>Number(getComputedStyle(el).getPropertyValue('--rise'))))
    }
    if(!reduced){
      assert(results.marksSeen>4)
      for(const t of [.97,.71,.5,.32,.115,.53,.98]){
        const [first,second,third]=await at(t)
        if(t===.115)assert(first===0&&second===0&&third===0)
        if(t===.32)assert(first>0&&first<1&&second===0&&third===0)
        if(t===.5||t===.53)assert(first===1&&second===0&&third===0)
        if(t===.71)assert(first===1&&second>third&&second<1)
        if(t>.95)assert(first===1&&second===1&&third===1)
        if(width===1440||width===390||t===.98)await shot('stage-'+t)
      }
    }
    const marks=()=>page.locator('[data-marks]').evaluateAll(nodes=>nodes.map(n=>n.textContent===n.dataset.marks))
    assert((await marks()).every(Boolean))
    if(!hasTouch)await page.locator('.rank-1 .rank-photo').hover()
    await page.waitForTimeout(580)
    await shot('podium')
    const top=()=>page.locator('#academy-life').evaluate(e=>e.offsetTop)
    const baseline=await top()
    const filters=page.locator('.filters select')
    for(const grade of ['9','10','9','10','9'])await filters.first().selectOption(grade)
    await filters.last().selectOption('2024')
    await page.waitForTimeout(reduced?130:1310)
    assert((await marks()).every(Boolean))
    assert.equal(await filters.first().inputValue(),'9')
    assert.equal(await filters.last().inputValue(),'2024')
    const diff=await top()-baseline
    assert.equal(diff,0)
    assert.equal(await page.locator('.rank-1 h3').innerText(),'Hafsa')
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
    assert.equal(faculty.shiftPx,0)
    assert.equal(results.shiftPx,0)
    await shot('switched')
    const cls=await page.evaluate(()=>window.shifts)
    report.push({width,faculty,results,diff,cls,errors})
    console.log(report.at(-1))
    assert.deepEqual(errors,[])
    await page.close()
  }
  await writeFile(dest+'/exhibition.json',JSON.stringify(report,null,2)+'\n')
}finally{await browser.close()}

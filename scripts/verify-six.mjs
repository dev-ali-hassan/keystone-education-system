import {chromium} from 'playwright-core'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const url=process.env.TARGET_URL||'http://127.0.0.1:3200'
const dir='qa/pass-06'
await mkdir(dir+'/details',{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const report={errors:[],layouts:[],teachers:[],albums:[]}
try{
 const page=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1.65})
 page.on('pageerror',e=>report.errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,450))})
 page.setDefaultTimeout(8000)
 await page.goto(url,{timeout:60000})
 await page.waitForSelector('.hero.live')
 const pause=t=>page.waitForTimeout(t)
 const go=async y=>{await page.evaluate(top=>scrollTo({top,behavior:'instant'}),y);await pause(810)}
 const nav=page.locator('.masthead')
 const box=loc=>page.locator(loc).boundingBox()
 await pause(1950)
 const original=await nav.boundingBox()
 await page.mouse.wheel(0,116);await pause(670)
 const between=await nav.boundingBox()
 await go(430)
 const reduced=await nav.boundingBox()
 await go(0)
 assert(original.width>between.width&&between.width>reduced.width)
 assert(Math.abs((await nav.boundingBox()).width-original.width)<1)
 report.nav=[original.width,between.width,reduced.width]
 const before=await box('.contact-link i')
 await page.locator('.contact-link').hover();await pause(550)
 assert((await box('.contact-link i')).x<before.x-60)
 await page.screenshot({path:dir+'/contact-hover.png'})
 await page.mouse.move(721,460)
 for(const width of [1440,390]){
   const height=width===1440?900:844
   await page.setViewportSize({width,height})
   await pause(450)
   for(const t of [1.5,1.54,1.58,1.61,1.68,1.78,1.9]){
     await go(height*t)
     const shot=await page.screenshot({clip:width===1440?{x:555,y:144,width:660,height:690}:{x:98,y:133,width:292,height:610},path:dir+'/details/join-'+width+'-'+t+'.png'})
     await sharp(shot).resize(335).toFile('tmp/seam-'+width+'-'+t+'.jpg')
   }
 }
 for(const width of [320,360,390,768,961,1024,1280,1440]){
   await page.setViewportSize({width,height:width===1440?900:800})
   await pause(320)
   const result=await page.evaluate(()=>({w:document.documentElement.scrollWidth,
     gap:document.querySelector('.contact-link').getBoundingClientRect().left-document.querySelector('.brand').getBoundingClientRect().right,
     userSelect:[...document.querySelectorAll('h1,h2,p,.contact dd,.teacher-bio,.gallery-item')].every(el=>getComputedStyle(el).userSelect==='none')}))
   report.layouts.push(result)
   assert(result.w<=width&&result.userSelect&&result.gap>=0)
 }
 await go((await box('#faculty')).y+await page.evaluate(()=>scrollY)-28)
 const teacher=page.locator('.teacher-bio[aria-hidden=false] h3')
 const active=page.locator('.portrait[aria-pressed=true]')
 const check=async()=>{
   const name=await teacher.innerText()
   assert.equal(await active.getAttribute('aria-label'),name)
   report.teachers.push(name)
 }
 await check()
 await page.locator('.portrait').nth(1).click()
 await pause(780);await check()
 assert.equal(await teacher.innerText(),'Hina Farooq')
 await page.locator('.teacher-copy .pager button').last().focus()
 for(let i=0;i<7;i++)await page.keyboard.press('ArrowRight')
 await pause(1080);await check()
 assert.equal(await teacher.innerText(),'Sana Aftab')
 for(let i=0;i<3;i++)await page.keyboard.press('ArrowLeft')
 await pause(1010);await check()
 const card=await active.boundingBox()
 await page.mouse.move(card.x+card.width/2,card.y+65)
 await page.mouse.down()
 await page.mouse.move(card.x+card.width/2,card.y+320,{steps:21})
 await page.mouse.up();await pause(800);await check()
 assert.notEqual(report.teachers.at(-1),report.teachers.at(-2))
 assert.equal(await page.evaluate(()=>window.getSelection().toString()),'')
 await page.mouse.move(25,445)
 await page.mouse.wheel(0,228);await pause(400)
 assert((await box('#faculty')).y<-105)
 const life=page.locator('#academy-life')
 await life.evaluate(el=>el.scrollIntoView({behavior:'instant'}))
 await pause(650)
 for(let i=0;i<5;i++){
   const panel=page.locator('.gallery-item').nth(i)
   if(i)await panel.press('Enter')
   await pause(790)
   await panel.press('Enter')
   const view=page.locator('.viewer[open]')
   await view.waitFor()
   const initial=await view.locator('figcaption').innerText()
   await page.keyboard.press('ArrowRight')
   await pause(360)
   assert.notEqual(await view.locator('figcaption').innerText(),initial)
   await view.locator('img').first().evaluate(img=>img.decode())
   await page.keyboard.press('Escape')
   await view.waitFor({state:'hidden'})
   report.albums.push(initial)
 }
 assert.equal(report.errors.length,0)
 console.log(JSON.stringify(report))
}finally{
 await writeFile(dir+'/interactions.json',JSON.stringify(report,null,2))
 await b.close()
}

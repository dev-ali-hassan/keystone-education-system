import {chromium} from 'playwright-core'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const url=process.env.TARGET_URL||'http://127.0.0.1:3102'
const report={viewports:[],errors:[]}
try {
 for(const [width,height] of [[1440,900],[1280,720],[1024,768],[768,1024],[390,844],[360,740]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<=768,deviceScaleFactor:1})
  page.on('pageerror',e=>report.errors.push(e.message))
  const dir='qa/pass-07/'+width
  await mkdir(dir,{recursive:true})
  await page.goto(url,{waitUntil:'load'})
  await page.locator('.hero.live').waitFor({timeout:60000})
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.allSettled([...document.images].map(i=>{i.loading='eager';return i.decode()}))})
  await page.waitForTimeout(1000)
  const shot=async name=>{await page.waitForTimeout(1100);await page.screenshot({path:dir+'/'+name+'.jpg',type:'jpeg',quality:91})}
  const goto=async selector=>page.locator(selector).evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}))
  const logo=()=>page.locator('.masthead>.brand').evaluate(el=>{const b=el.getBoundingClientRect();return b.x+b.width/2})
  const test={width,height,logoBefore:await logo()}
  await shot('hero')
  await goto('#faculty')
  await shot('faculty')
  test.logoAfter=await logo()
  assert(Math.abs(test.logoBefore-width/2)<1&&Math.abs(test.logoAfter-width/2)<1,'Logo is not centered')
  assert.equal(await page.locator('.masthead .brand').count(),1)
  test.nav=await page.locator('.masthead').evaluate(el=>[...el.children].filter(n=>getComputedStyle(n).display!=='none').map(n=>{const r=n.getBoundingClientRect();return [n.className,r.x,r.right]}))
  const positions=await page.locator('#results').evaluate(el=>({top:el.getBoundingClientRect().top+scrollY,travel:el.offsetHeight-innerHeight}))
  for(const [i,p] of [.14,.43,.69,.96].entries()){
   await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),positions.top+positions.travel*p)
   await shot('results-'+(i+1))
   const rises=await page.locator('.rank').evaluateAll(els=>els.map(el=>+getComputedStyle(el).getPropertyValue('--rise')))
   assert.deepEqual(rises,[0,1,2].map(j=>j<i?1:0),'Stage '+(i+1)+' at '+width)
  }
  await goto('#academy-life')
  await shot('gallery')
  test.gallery=await page.locator('.gallery').evaluate(el=>{const r=el.getBoundingClientRect();const bar=document.querySelector('.masthead').getBoundingClientRect();return {top:r.top,bottom:r.bottom,navbarBottom:bar.bottom,panels:[...el.children].map(n=>{const b=n.getBoundingClientRect();return {top:b.top,bottom:b.bottom,radius:getComputedStyle(n).borderRadius}})}})
  assert(test.gallery.top>test.gallery.navbarBottom,'Gallery behind navbar')
  if(width>900)assert(test.gallery.bottom<=height+2,'Gallery below laptop frame')
  await goto('#contact')
  await shot('schedule')
  await goto('.closing-title')
  await shot('contact')
  await page.evaluate(()=>scrollTo({top:document.body.scrollHeight,behavior:'instant'}))
  await shot('footer')
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Horizontal overflow')
  test.completed=true
  report.viewports.push(test)
  console.log(JSON.stringify(test))
  await page.close()
 }
}catch(error){report.errors.push(error.stack);throw error}
finally {await browser.close();await writeFile('qa/pass-07/layout-report.json',JSON.stringify(report,null,2))}

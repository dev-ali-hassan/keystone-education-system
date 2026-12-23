// Same viewport and scroll targets, with and without the portrait entrances.
// Start just above the faculty rail to keep the 3D stage offscreen.
import {chromium} from 'playwright-core'
import {writeFile} from 'node:fs/promises'

const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const samples=[]
try{
  for(const reducedMotion of ['reduce','no-preference','no-preference','reduce']){
    const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion})
    await page.goto(process.env.TARGET_URL||'http://127.0.0.1:3100')
    if(reducedMotion==='no-preference')await page.locator('.hero.live').waitFor()
    await page.evaluate(async()=>{
      await document.fonts.ready
      await Promise.all([...document.querySelectorAll('.portrait img,.podium img')].map(img=>{
        img.loading='eager'
        return img.decode()
      }))
      scrollTo({top:document.querySelector('.portraits').getBoundingClientRect().top+scrollY-innerHeight-100,behavior:'instant'})
    })
    await page.waitForTimeout(1400)
    const measure=await page.evaluate(async()=>{
      const sample=async selector=>{
        const next=()=>new Promise(requestAnimationFrame)
        const el=document.querySelector(selector)
        const top=el.getBoundingClientRect().top+scrollY-290
        let then=await next()
        const start=then,frames=[]
        scrollTo({top,behavior:'instant'})
        while(then-start<1600){
          const now=await next()
          frames.push(now-then)
          then=now
        }
        frames.sort((a,b)=>a-b)
        return {fps:+(1000*frames.length/(then-start)).toFixed(1),p95Ms:+frames[Math.floor(frames.length*.95)].toFixed(1),
          longFrames:frames.filter(duration=>duration>34).length}
      }
      return {faculty:await sample('.portraits'),results:await sample('.podium')}
    })
    samples.push({reducedMotion,...measure})
    console.log(samples.at(-1))
    await page.close()
  }
  await writeFile('qa/pass-04/compare.json',JSON.stringify(samples,null,2)+'\n')
}finally{await browser.close()}

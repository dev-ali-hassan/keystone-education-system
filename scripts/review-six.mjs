import {chromium} from 'playwright-core'
import sharp from 'sharp'
import {mkdir} from 'node:fs/promises'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try {
for(const width of process.argv[2].split(',').map(Number)){
 const height=({1440:900,390:844,1280:800,360:740,768:1024,1920:1080,1024:768})[width]||800
 const page=await b.newPage({viewport:{width,height},hasTouch:width<801,isMobile:width<801,deviceScaleFactor:1})
 const dir='qa/pass-06/'+width
 await mkdir(dir,{recursive:true})
 page.on('pageerror',e=>console.log(e.message))
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,1800))})
 await page.goto(process.env.TARGET_URL||'http://127.0.0.1:3000',{waitUntil:'load'})
 await page.waitForSelector('.live',{timeout:30000})
 await page.evaluate(async()=>{await document.fonts.ready;await Promise.allSettled([...document.images].map(i=>{i.loading='eager';return i.decode()}))})
 await page.waitForTimeout(1800)
 const geo=await page.evaluate(()=>{
   const el=s=>document.querySelector(s)
   const pos=s=>el(s).getBoundingClientRect().top+scrollY
   return {w:document.documentElement.scrollWidth,f:pos('#faculty'),fh:el('#faculty').offsetHeight,r:pos('#results'),
     a:pos('#academics'),about:pos('#about'),l:pos('#academy-life'),c:pos('#contact')}
 })
 console.log(width,geo)
 for(const id of process.argv.slice(3)){
   const top=id==='a'?geo.a-73:id==='f'||id==='next'?geo.f+(geo.fh-height-73)*.5:id==='l'||id==='panel'||id==='viewer'?geo.l-73:
   id==='c'?geo.c-73:id.startsWith('r')?geo.r-.34*height+Number(id.slice(1))*(geo.l-geo.r-.66*height):Number(id)*height
   await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),top)
   if(id==='next')await page.locator('.teacher-copy button').last().click()
   if(id==='panel')await page.locator('.life .inner .pager button').last().click()
   if(id==='viewer')await page.locator('.gallery-item[aria-expanded=true]').click()
   await page.waitForTimeout(880)
   const buf=await page.screenshot({type:'jpeg',quality:96,path:dir+'/'+id+'.jpg'})
   await sharp(buf).resize(Math.min(width,768)).toFile('tmp/6-'+width+'-'+id+'.jpg')
   if(id==='viewer'){await page.keyboard.press('Escape');await page.waitForTimeout(520)}
 }
 await page.close()
}
}finally{await b.close()}

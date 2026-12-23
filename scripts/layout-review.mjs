import {chromium} from 'playwright-core'
import {mkdir,writeFile} from 'node:fs/promises'
import sharp from 'sharp'
import assert from 'node:assert/strict'

const dest=process.env.REVIEW_DIR||'qa/pass-04'
const sizes=[[1440,900],[390,844],[768,1024],[1280,800],[1920,1080],[360,800]]
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const report=[]
try{
  for(const [width,height] of sizes){
    if(process.argv.length>2&&!process.argv.includes(String(width)))continue
    const folder=dest+'/'+width
    await mkdir(folder,{recursive:true})
    const page=await browser.newPage({viewport:{width,height},hasTouch:width<=800,isMobile:width<=800})
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,170))})
    await page.goto(process.env.TARGET_URL||'http://127.0.0.1:3100',{waitUntil:'load'})
    await page.locator('.hero.live').waitFor()
    await page.evaluate(async()=>{
      await document.fonts.ready
      await Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode()}))
    })
    await page.waitForTimeout(1600)
    const layout=await page.evaluate(()=>{
      const sections=['home','about','academics','faculty','results','academy-life','contact'].map(id=>{
        const r=document.getElementById(id).getBoundingClientRect()
        return {id,y:Math.round(r.top),end:Math.round(r.bottom)}
      })
      return {sections,scrollWidth:document.documentElement.scrollWidth,full:document.documentElement.scrollHeight,
        cursor:getComputedStyle(document.querySelector('#home')).cursor,headline:document.querySelector('h1').textContent}
    })
    console.log(width,layout.sections.map(s=>s.end-s.y))
    assert.equal(layout.scrollWidth,width)
    assert.equal(layout.headline,'Only seekers find knowledge.')
    if(width>800)assert.match(layout.cursor,/nib.svg.*1 2/)
    const panels=[]
    const tabX=await page.locator('#academics .class-tabs').evaluate(e=>e.getBoundingClientRect().left)
    if(width>800)assert(tabX>width*.51)
    // A sticky WebGL stage cannot be captured by expanding the document
    // viewport. Freeze idle motion, scroll the real viewport, and stitch
    // contiguous strips without repeating the fixed masthead.
    const capture=()=>page.screenshot({type:'jpeg',quality:95})
    const first=await capture()
    panels.push({input:first,left:0,top:0})
    await page.locator('.scene-controls button').click()
    await page.waitForSelector('.hero.paused')
    await page.addStyleTag({content:'.masthead{visibility:hidden} .gallery .picture,.story .picture {animation:none!important}'})
    const travel=async y=>page.evaluate(async top=>{
      scrollTo({top,behavior:'instant'})
      for(let k=0;k<4;k++)await new Promise(requestAnimationFrame)
    },y)
    for(const i of [3,4]){
      await travel(layout.sections[i].y)
      await page.waitForTimeout(1550)
    }
    await travel(layout.sections[1].y)
    await page.waitForTimeout(1100)
    // The first 17% of the pinned camera move is another view of the
    // same book. Include one clean spread after the closed cover.
    const overlap=Math.ceil(height*.17)
    let top=height+overlap
    while(top<layout.full){
      const scrolling=top<layout.sections[2].y+height*.25
      // The leading edge is still in motion at the lower end of the
      // viewport. Stitch above it, from the section already unfurled.
      const y=Math.min(top===height+overlap?top:scrolling?top-Math.round(height*.04):top,layout.full-height)
      const end=Math.min(layout.full,top===height+overlap?y+Math.round(height*.69):scrolling?y+Math.round(height*.275):y+height)
      await travel(y)
      const input=await sharp(await capture()).extract({left:0,top:top-y,width,height:end-top}).png().toBuffer()
      panels.push({input,left:0,top:top-overlap})
      top=end
    }
    const full=await sharp({create:{width,height:layout.full-overlap,channels:3,background:'#070d19'}}).composite(panels).png().toBuffer()
    await sharp(full).jpeg({quality:93}).toFile(folder+'/full.jpg')
    for(const {id,y,end} of layout.sections){
      await sharp(full).extract({left:0,top:id==='home'?0:y-overlap,width,height:end-y}).jpeg({quality:94}).toFile(folder+'/'+id+'.jpg')
    }
    await travel(Math.round(1.025*height))
    await page.screenshot({path:folder+'/open.jpg',quality:95})
    await travel(Math.round(.595*height))
    await page.screenshot({path:folder+'/turn.jpg',quality:95})
    await travel(Math.round(1.27*height))
    await page.screenshot({path:folder+'/emergence.jpg',quality:95})
    const tabs=page.locator('[role=tab]')
    const positions=[]
    for(let i=0;i<5;i++){
      const tab=tabs.nth(i)
      await tab.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
      const {x,y,width:w,height:h}=await tab.boundingBox()
      if(width>800)await page.mouse.click(x+w*.5,y+h*.5)
      else await page.touchscreen.tap(x+w*.5,y+h*.5)
      await page.waitForFunction(n=>document.querySelector('#grade-'+n).getAttribute('aria-selected')==='true',i)
      positions.push(await page.locator('#faculty').evaluate(el=>el.offsetTop))
    }
    assert.equal(new Set(positions).size,1,'Class height changed')
    assert.equal(errors.length,0,JSON.stringify(errors))
    await sharp(full).resize(width>800?290:170).jpeg().toFile('tmp/review-'+width+'.jpg')
    report.push({width,height,...layout,facultyTopByClass:positions,errors})
    await page.close()
  }
  await writeFile(dest+'/layout.json',JSON.stringify(report,null,2))
}finally{await browser.close()}

// Step the browser clock to capture the actual GSAP animation without
// dropping frames when screen capture competes with the local GPU.
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const encoder=process.env.FFMPEG_PATH||require('../tmp/recorder/node_modules/@ffmpeg-installer/ffmpeg').path
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}})
 const url=process.env.TARGET_URL||'http://127.0.0.1:3100'
 await page.clock.install({time:new Date('2026-01-01T10:00:00Z')})
 await page.goto(url,{waitUntil:'load',timeout:120000})
 await page.locator('.live').waitFor({timeout:40000})
 await page.evaluate(async()=>{
   const el=document.querySelector('#faculty')
   scrollTo({top:el.offsetTop+(el.offsetHeight-innerHeight-76)*.5,behavior:'instant'})
   await document.fonts.ready
   await Promise.all([...el.querySelectorAll('img')].map(i=>{i.loading='eager';return i.decode()}))
 })
 await page.waitForTimeout(1450)
 const now=await page.evaluate(()=>Date.now())
 await page.clock.pauseAt(new Date(now+3000))
 const button=async selector=>{
   const b=await page.locator(selector).boundingBox()
   return [b.x+b.width/2,b.y+b.height/2]
 }
 const pos=await button('.portrait[aria-pressed=true]')
 const forward=await button('.teacher-copy .pager button:last-of-type')
 const back=await button('.teacher-copy .pager button:first-of-type')
 const pen=await page.evaluateHandle(()=>{
   const el=document.createElement('img')
   el.src='/brand/nib.svg'
   el.style.cssText='width:42px;height:42px;position:fixed;z-index:9999;pointer-events:none'
   document.body.append(el)
   return el
 })
 const file='qa/pass-06/faculty-motion.mp4'
 const child=spawn(encoder,['-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-threads','2','-preset','superfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',file],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 const done=once(child,'close')
 const seen=new Set()
 try{
  let previous=[1080,530]
  async function pointer(x,y){
    await page.mouse.move(x,y)
    await pen.evaluate((el,[x,y])=>{el.style.left=x-1+'px';el.style.top=y-2+'px'},[x,y])
    previous=[x,y]
  }
  const step=async target=>pointer(...previous.map((v,k)=>v+(target[k]-v)*.224))
  for(let f=0;f<390;f++){
    if(f<=27)await step(forward)
    if([28,79,115,126].includes(f))await page.mouse.click(...forward)
    if(f>=153&&f<181)await step([pos[0],pos[1]-60])
    if(f===181)await page.mouse.down()
    if(f>=181&&f<=230){
      const t=(f-181)/49
      await pointer(pos[0]-32*Math.sin(Math.PI*t)**2,pos[1]-60+266*(.5-.5*Math.cos(Math.PI*t)))
    }
    if(f===231)await page.mouse.up()
    if(f>=249&&f<277)await step([pos[0]-45,pos[1]+184])
    if(f===277)await page.mouse.click(...previous)
    if(f>=304&&f<333)await step(back)
    if(f===333)await page.mouse.click(...back)
    await page.clock.runFor(f%3===0?34:33)
    if(f%30===0){
      const name=await page.locator('.teacher-bio[aria-hidden=false] h3').innerText()
      seen.add(name)
      console.log(f,name)
    }
    const jpeg=await page.screenshot({type:'jpeg',quality:94,timeout:15000})
    if(!child.stdin.write(jpeg))await once(child.stdin,'drain')
  }
 }finally{child.stdin.end()}
 const [code]=await done
 if(code||seen.size<4)throw Error('Inspect faculty capture')
}finally{await browser.close()}

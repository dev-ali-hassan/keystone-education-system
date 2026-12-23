import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdir} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {setTimeout as delay} from 'node:timers/promises'
import {chromium} from 'playwright-core'

const require=createRequire(import.meta.url)
const ffmpeg=require('../tmp/recorder/node_modules/@ffmpeg-installer/ffmpeg').path
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1})
const cdp=await page.context().newCDPSession(page)
const frames=[]
cdp.on('Page.screencastFrame',({metadata,data,sessionId})=>{
  void cdp.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
  frames.push({time:metadata.timestamp,jpeg:Buffer.from(data,'base64')})
})
await cdp.send('Page.startScreencast',{format:'jpeg',quality:88,maxWidth:1280,maxHeight:800,everyNthFrame:1})
await page.goto(process.env.TARGET_URL||'http://127.0.0.1:3102',{waitUntil:'load'})
await page.locator('.hero.live').waitFor({timeout:60000})
await page.evaluate(()=>document.fonts.ready)
const start=Date.now()/1000
const until=async s=>delay(Math.max(0,(start+s)*1000-Date.now()))
const scroll=async(id,offset=0)=>page.locator(id).evaluate((el,o)=>scrollTo({top:el.getBoundingClientRect().top+scrollY+o,behavior:'instant'}),offset)
const geo=await page.locator('#results').evaluate(el=>({top:el.getBoundingClientRect().top+scrollY,travel:el.offsetHeight-innerHeight}))
try {
 await until(2);await scroll('#faculty',220)
 await until(34);await page.mouse.move(980,490)
 await until(38);await page.mouse.move(30,760)
 await until(40);await page.getByRole('button',{name:'Next teacher'}).click()
 await until(42);await page.locator('.teacher-copy .circle').first().click()
 await until(44);await page.mouse.move(30,760)
 for(const [second,p] of [[46,.14],[51,.43],[56,.69],[61,.96],[65,.69],[69,.43],[73,.14]]){
   await until(second);await page.evaluate(y=>scrollTo({top:y,behavior:'smooth'}),geo.top+geo.travel*p)
 }
 await until(77);await scroll('#academy-life',-100)
 await until(81);await scroll('#contact')
 await until(86);await scroll('.closing-title',-130)
 await until(90);await page.evaluate(()=>scrollTo({top:document.body.scrollHeight,behavior:'smooth'}))
 await until(95);await page.locator('footer a[href="#home"]').click()
 await until(100)
}finally {await cdp.send('Page.stopScreencast');await browser.close()}
const output='qa/pass-07/review.mp4',fps=30,duration=100
const child=spawn(ffmpeg,['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-preset','superfast','-threads','3','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',output],{stdio:['pipe','ignore','inherit'],windowsHide:true})
const done=once(child,'close')
let cursor=0
for(let i=0;i<duration*fps;i++){
 const t=frames[0].time+i/fps
 while(cursor+1<frames.length&&t>=(frames[cursor].time+frames[cursor+1].time)/2)cursor++
 if(!child.stdin.write(frames[cursor].jpeg))await once(child.stdin,'drain')
}
child.stdin.end()
const [code]=await done
if(code)throw Error('Video encoder failed')
console.log(output,frames.length,'captured frames')

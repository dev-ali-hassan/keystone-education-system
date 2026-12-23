// Run the website, then run node scripts/record.mjs. If ffmpeg isn't on PATH,
// npm install --prefix tmp/recorder @ffmpeg-installer/ffmpeg --ignore-scripts
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright-core'

const require = createRequire(import.meta.url)
const url = process.env.TARGET_URL || 'http://127.0.0.1:3000'
const mobile = process.argv.includes('--mobile')
const detail = process.argv.includes('--detail')
const macro = process.argv.includes('--macro')
const output = process.env.REVIEW_VIDEO || 'qa/pass-06-' + (macro ? 'macro' : detail ? 'connection' : mobile ? 'mobile' : 'desktop') + '.mp4'
const viewport = mobile ? {width:392,height:844} : { width: 1280, height: 800 }
const scale = mobile || detail ? 1.5 : 1
const fps = 30
const duration = macro ? 12 : detail ? 27 : 100
let ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg'
if (!process.env.FFMPEG_PATH) {
  try { ffmpeg = require('../tmp/recorder/node_modules/@ffmpeg-installer/ffmpeg').path }
  catch { /* Use the system encoder. */ }
}

// Keep screen capture independent of encoder throughput on integrated graphics.
// Chrome can omit frames during a hold and send more than 30 per second in motion.
async function encode(frames, start) {
  if (!frames.length) throw Error('Chrome produced no frames.')
  const count = duration * fps
  const inRange = frames.filter(({ time }) => time >= start && time <= start + duration)
  if (!inRange.length) throw Error('Missing capture timestamps.')
  console.log(inRange.length, 'source frames,', (inRange.length / duration).toFixed(1), 'fps average')
  await mkdir('qa', { recursive: true })
  const child = spawn(ffmpeg, [
    '-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps),
    '-vcodec', 'mjpeg', '-i', 'pipe:0', '-an', '-c:v', 'libx264', '-preset', 'superfast', '-threads', '3',

    '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', output,
  ], { stdio: ['pipe', 'ignore', 'inherit'], windowsHide: true })
  const closed = once(child, 'close')
  let cursor = 0
  let unique = 0
  let previous = -1
  for (let i = 0; i < count; ++i) {
    const t = start + i / fps
    while (cursor + 1 < frames.length && t >= (frames[cursor].time + frames[cursor + 1].time) / 2) cursor++
    if (cursor !== previous) unique++
    previous = cursor
    if (!child.stdin.write(frames[cursor].jpeg)) await once(child.stdin, 'drain')
  }
  child.stdin.end()
  const [code] = await closed
  if (code) throw Error('ffmpeg exited with code ' + code)
  console.log(output, count, 'frames at', fps, 'fps,', unique, 'distinct samples')
}

// For the supplemental magnified study only, sample each frame of the live
// WebGL renderer with a fixed timestep. No smoothing or frame interpolation.
// Keep real-time recordings and timing measurements separate from this pass.
async function magnify(browser){
  const page=await browser.newPage({viewport,deviceScaleFactor:1.5})
  await page.goto(url)
  await page.locator('.hero.live').waitFor()
  await page.waitForTimeout(2200)
  await page.evaluate(async()=>{
    const canvas=document.querySelector('.scene canvas')
    const crop=new OffscreenCanvas(960,600)
    const ctx=crop.getContext('2d')
    const native=requestAnimationFrame.bind(window)
    const queue=new Map()
    let id=0,time=0
    await new Promise(resolve=>native(now=>{
      time=now
      window.requestAnimationFrame=cb=>{queue.set(++id,cb);return id}
      window.cancelAnimationFrame=k=>queue.delete(k)
      native(resolve)
    }))
    const keys=[[0,1.24],[1.8,1.46],[4.7,1.63],[6,1.75],[6.65,1.75],[7.6,1.38],[8.4,1.73],[10.2,1.52],[12.1,1.65]]
    window.sampleJoin=async (t,save=true)=>{
      const i=keys.findIndex(([end])=>end>t)
      const [a,x]=keys[i-1],[b,y]=keys[i]
      const amount=x+(y-x)*(.5-.5*Math.cos(Math.PI*(t-a)/(b-a)))
      scrollTo({top:amount*innerHeight,behavior:'instant'})
      const batch=[...queue.values()]
      queue.clear()
      time+=1000/60
      for(const fn of batch)fn(time)
      if(!save)return
      const w=canvas.width,h=canvas.height
      // Once the cover leaves, the transparent layer sits on the navy page.
      ctx.fillStyle='#070d19'
      ctx.fillRect(0,0,960,600)
      ctx.drawImage(canvas,w*.355,h*.36,w*.5,h*.5,0,0,960,600)
      const jpeg=await crop.convertToBlob({type:'image/jpeg',quality:.973})
      return new Promise(resolve=>{
        const reader=new FileReader()
        reader.onload=()=>resolve(reader.result.split(',')[1])
        reader.readAsDataURL(jpeg)
      })
    }
  })
  const frames=[]
  for(let i=0;i<duration*fps;i++){
    const time=i/fps
    if(i%3===0)await page.mouse.move(640+360*Math.sin(time*1.28),420+130*Math.cos(time*1.81))
    const jpeg=await page.evaluate(async t=>{
      await window.sampleJoin(t,false)
      return window.sampleJoin(t+1/60)
    },time)
    frames.push({time,jpeg:Buffer.from(jpeg,'base64')})
    if(i%60===0)console.log(i,frames.at(-1).jpeg.length)
  }
  return {frames,start:0}
}

// Use actual pointer input for the book's parallax and the class tab.
async function move(page, from, to, seconds) {
  const start = performance.now()
  for (;;) {
    const p = Math.min(1, (performance.now() - start) / (1000 * seconds))
    const ease = 0.5 - 0.5 * Math.cos(Math.PI * p)
    await page.mouse.move(from.x + (to.x - from.x) * ease,
      from.y + (to.y - from.y) * ease - 48 * Math.sin(p * Math.PI))
    if (p >= 1) break
    await delay(12)
  }
}

async function record(browser) {
  const page = await browser.newPage({viewport,deviceScaleFactor:scale,isMobile:mobile,hasTouch:mobile,reducedMotion:'no-preference'})
  page.on('pageerror', error => console.error(error.message))
  // Chrome's video stream omits the pointer. Mark real input events only in this recording.
  await page.addInitScript(phone=>{
    const observer=new MutationObserver(()=>{
      if(!document.querySelector('.hero.live'))return
      observer.disconnect()
      window.entrance=performance.now()
      const dot=document.createElement('div')
      dot.style.cssText='position:fixed;z-index:10000;pointer-events:none;border-radius:50%;width:11px;height:11px;background:white;border:1px solid #0921438f;box-shadow:0 1px 7px #0006;transform:translate(-50%,-50%);opacity:0'
      document.body.append(dot)
      // CDP captures omit native pointers. Use the same bitmap and hotspot.
      const pen=document.createElement('img')
      if(!phone){
        pen.src='/brand/nib.svg'
        pen.style.cssText='pointer-events:none;position:fixed;z-index:10001;width:42px;height:42px;display:none'
        document.body.append(pen)
      }
      function position(e){
        dot.style.left=e.clientX+'px'
        dot.style.top=e.clientY+'px'
      }
      if(!phone)addEventListener('pointermove',e=>{
        const host=document.querySelector('dialog[open]')||document.body
        if(pen.parentNode!==host)host.append(pen)
        pen.style.display='block'
        const rect=host===document.body?{x:0,y:0}:host.getBoundingClientRect()
        pen.style.left=(e.clientX-rect.x-1)+'px'
        pen.style.top=(e.clientY-rect.y-2)+'px'
      })
      addEventListener('pointerdown',e=>{
        position(e)
        dot.animate([{opacity:1,transform:'translate(-50%,-50%) scale(1)'},{opacity:0,transform:'translate(-50%,-50%) scale(3.5)'}],400)
      })
    })
    observer.observe(document,{attributes:true,attributeFilter:['class'],subtree:true})
  },mobile || detail)
  const cdp = await page.context().newCDPSession(page)
  const frames = []
  cdp.on('Page.screencastFrame', ({ metadata, data, sessionId }) => {
    void cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
    frames.push({ time: metadata.timestamp, jpeg: Buffer.from(data, 'base64') })
  })
  await cdp.send('Page.startScreencast', {
    format: 'jpeg', quality: Number(process.env.CAPTURE_QUALITY || 91), maxWidth: viewport.width*scale, maxHeight: viewport.height*scale, everyNthFrame: 1,
  })
  await page.goto(url,{timeout:120000,waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.entrance!==undefined,null,{timeout:60000})
  const start=await page.evaluate(([phone,detail])=>{
    const pos=selector=>document.querySelector(selector).getBoundingClientRect().top
    const bottom=selector=>document.querySelector(selector).getBoundingClientRect().bottom-innerHeight
    const story=pos('#about')-72
    const tab=pos('.class-tabs')-(phone?140:233)
    const faculty=pos('#faculty')-72, rail=phone?faculty+36:(pos('#faculty')+pos('#results')-innerHeight-72)/2
    const life=pos('#academy-life')-(phone?54:35)
    const gallery=phone?life+163:life
    const contact=pos('#contact')-72
    const results=pos('#results')-72
    const honours=progress=>pos('#results')-.34*innerHeight+progress*(pos('#academy-life')-pos('#results')-.66*innerHeight)
    const vh=x=>innerHeight*x
    const points=detail?[
      [0,.68],[3,1.45],[4,1.45],[7,1.61],[9,1.61],[12,1.86],[15,2.18],[16.5,2.18],
      [19,pos('#academics')/innerHeight],[20.5,pos('#academics')/innerHeight],[22,2.04],[24,1.61],[25,1.61],[27.5,0]
    ].map(([s,t])=>[s,innerHeight*t]):[
      [4.7,0],[5.2,vh(.065)],[5.65,vh(.065)],[6.1,vh(.14)],[6.7,vh(.14)],
      [7.45,vh(.259)],[8.05,vh(.259)],[9.9,vh(.56)],[10.6,vh(.56)],
      [12.4,vh(.866)],[13.1,vh(.866)],[15,vh(1.214)],[15.6,vh(1.214)],
      [17.15,vh(1.453)],[17.9,vh(1.453)],[19.86,vh(1.67)],[20.3,vh(1.67)],
      [22.7,story],[23.55,story],[25,bottom('#about')+32],[27.8,pos('#academics')-70],
      [28.8,tab],[36,tab],[37.7,bottom('#academics')],[38.4,bottom('#academics')],
      [40,faculty],[41.75,rail],[49,rail],[51.6,results],[53,results],
      [56.6,honours(.48)],[58.3,honours(.55)],[61.7,honours(.965)],[63,honours(.965)],
      [65.45,honours(.49)],[66.25,honours(.49)],[68.4,honours(.965)],[76,honours(.965)],
      [77.65,life],[79,life],[80,gallery],[89,gallery],[90.4,rail],[91.7,story],[93,0],[95.1,0],[96.9,contact],[98,contact],[99.8,0]
    ]
    const durationLimit=detail?27.2:100.2
    function tick(now){
      const time=(now-window.entrance)/1000
      const i=points.findIndex(([t])=>t>=time)
      if(time>95&&time<97.8){
        // Allow the real Contact anchor to complete smooth navigation.
      }else if(i>0){
        const [a,first]=points[i-1], [b,last]=points[i]
        const top=first+(last-first)*(.5-.5*Math.cos(Math.PI*(time-a)/(b-a)))
        window.scrollTo({top,behavior:'instant'})
      }else if(i===-1)window.scrollTo({top:0,behavior:'instant'})
      if(time<durationLimit)requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
    return (performance.timeOrigin+window.entrance)/1000
  },[mobile,detail])
  const until = t => delay(Math.max(0, (start + t) * 1000 - Date.now()))
  const center={x:640,y:432},left={x:210,y:502},right={x:1053,y:283}
  if(detail){
    await until(4.6)
    await move(page,center,left,1.1)
    await move(page,left,right,1.65)
    await move(page,right,center,.66)
    await until(duration+.2)
    await cdp.send('Page.stopScreencast')
    await page.close()
    return {frames,start}
  }
  await until(1.45)
  if(!mobile){
    await move(page,center,left,1.83)
    await move(page,left,right,.33)
    await until(4.08)
    await move(page,right,center,.65)
  }else{
    const swipe=(type,x)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:380}]})
    await swipe('touchStart',124)
    for(let i=1;i<=44;i++){await swipe('touchMove',124+i*2.65);await delay(19)}
    await swipe('touchEnd')
  }
  let previous=center
  for(let i=1;i<=4;i++){
    await until(29.1+(i-1)*1.68)
    const tab=page.locator('#grade-'+i)
    const box=await tab.boundingBox()
    if(!box || box.y<0 || box.y>viewport.height)throw Error('Class control outside preview.')
    const target={x:box.x+box.width*.5,y:box.y+box.height*.5}
    if(mobile)await page.touchscreen.tap(target.x,target.y)
    else {
      await move(page,previous,target,.31)
      await page.mouse.click(target.x,target.y)
    }
    previous=target
    await page.locator('#course h3').filter({hasText:'Class '+(8+i)}).waitFor({timeout:1400})
  }
  const point=async(locator,activate=true)=>{
    const box=await locator.boundingBox()
    if(!box)throw Error('Missing '+locator)
    const target={x:box.x+box.width*.5,y:box.y+box.height*.5}
    if(target.y<0||target.y>=viewport.height||target.x<0||target.x>=viewport.width)throw Error('Out of shot '+locator)
    if(mobile){
      if(activate)await page.touchscreen.tap(target.x,target.y)
    }else{
      await move(page,previous,target,.36)
      if(activate)await page.mouse.click(target.x,target.y)
      previous=target
    }
  }
  const close=async()=>{
    await page.locator('dialog[open]').waitFor({timeout:2000})
    await point(page.locator('dialog[open] .close'))
    await page.locator('dialog[open]').waitFor({state:'hidden',timeout:1800})
  }
  await until(41.92)
  const forward=page.locator('.teacher-copy .pager button').last()
  await point(forward)
  await until(43.25)
  await point(forward)
  await until(44.6)
  const main=await page.locator('.portrait[aria-pressed=true]').boundingBox()
  const p={x:main.x+main.width*.5,y:main.y+main.height*.5}
  if(mobile){
    const touch=(type,x)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:p.y}]})
    await touch('touchStart',p.x+60)
    for(let i=1;i<=32;i++){await touch('touchMove',p.x+60-5*i);await delay(22)}
    await touch('touchEnd')
  }else{
    await move(page,previous,p,.32)
    await page.mouse.down()
    previous={x:p.x-42,y:p.y+245}
    await move(page,p,previous,1)
    await page.mouse.up()
  }
  await until(47.15)
  await point(page.locator('.teacher-copy button').first())
  await until(68.9)
  if(!mobile)await point(page.locator('.rank-1 .rank-photo'),false)
  await until(70.05)
  for(const [i,value] of ['9','2024'].entries()){
    const select=page.locator('#results select').nth(i)
    await point(select,false)
    await select.selectOption(value)
    await delay(1470)
  }
  if(!mobile)await point(page.locator('.rank-2 .rank-photo'),false)
  await until(78.15)
  await point(page.locator('.life .inner .pager button').last())
  await until(80.35)
  await point(page.locator('.gallery-item').nth(2),mobile)
  await until(81.6)
  await point(page.locator('.gallery-item').nth(3),mobile)
  await until(82.9)
  await point(page.locator('.gallery-item').nth(4),mobile)
  await until(84.3)
  await point(page.locator('.gallery-item[aria-expanded=true]'))
  await until(85.75)
  await point(page.locator('.viewer .pager button').last())
  await until(87.43)
  await close()
  await until(93.32)
  const contact=page.locator('.contact-link')
  if(!mobile)await point(contact,false)
  await until(94.65)
  await point(contact)
  await until(duration + .2)
  await cdp.send('Page.stopScreencast')
  await page.close()
  return { frames, start }
}

console.log('Recording', url)
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
const capture = await (macro?magnify(browser):record(browser)).finally(() => browser.close())
await encode(capture.frames, capture.start)

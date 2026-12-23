// Exercise the production renderer without screen capture or a video encoder.
import { chromium } from 'playwright-core'
import { writeFile } from 'node:fs/promises'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const reports=[]
try{
  for(const [width,height,scale] of [[1440,900,1],[392,844,2]]){
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:scale,isMobile:scale>1,hasTouch:scale>1})
    await page.addInitScript(()=>{
      const prototype=WebGL2RenderingContext.prototype
      const stat=window.counters={draws:0,triangles:0}
      for(const name of ['drawElements','drawArrays']){
        const draw=prototype[name]
        prototype[name]=function(...args){
          if(this.canvas.closest('.scene')){
            stat.draws++
            if(args[0]===this.TRIANGLES)stat.triangles+=args[name==='drawElements'?1:2]/3
          }
          return draw.apply(this,args)
        }
      }
    })
    await page.goto(process.env.TARGET_URL||'http://127.0.0.1:3100')
    await page.locator('.hero.live').waitFor()
    await page.waitForTimeout(1900)
    const result=await page.evaluate(async()=>{
      const canvas=document.querySelector('.scene canvas')
      const gl=canvas.getContext('webgl2')
      const info=gl.getExtension('WEBGL_debug_renderer_info')
      const renderer=gl.getParameter(info?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
      const next=()=>new Promise(resolve=>requestAnimationFrame(resolve))
      const about=document.querySelector('#about').offsetTop-76
      const course=document.querySelector('#academics').offsetTop
      const metrics=[]
      async function segment(name,seconds,run){
        const start=await next()
        let last=start,maxDraws=0,maxTriangles=0,total=0
        const buffers=new Set(),deltas=[]
        do {
          run(Math.min(1,total/seconds))
          const stat=window.counters
          stat.draws=stat.triangles=0
          const now=await next()
          deltas.push(now-last)
          last=now
          total=(now-start)/1000
          maxDraws=Math.max(maxDraws,stat.draws)
          maxTriangles=Math.max(maxTriangles,stat.triangles)
          buffers.add(canvas.width+'x'+canvas.height)
        } while(total<seconds)
        deltas.sort((a,b)=>a-b)
        const percentile=p=>+deltas[Math.floor(p*deltas.length)].toFixed(1)
        metrics.push({name,rafFps:+(deltas.length/total).toFixed(1),medianMs:percentile(.5),p95Ms:percentile(.95),
          longestMs:+deltas.at(-1).toFixed(1),over34ms:deltas.filter(x=>x>34).length,buffers:[...buffers],maxDraws,maxTriangles})
      }
      const travel=(a,b)=>t=>scrollTo({top:a+(b-a)*t,behavior:'instant'})
      await segment('opening',6,travel(0,innerHeight*1.45))
      await segment('paper and about',4,travel(innerHeight*1.45,about+.25*innerHeight))
      await segment('academics approach',2,travel(about+.25*innerHeight,course))
      await segment('class changes',5,t=>{
        const tab=document.querySelector('#grade-'+Math.floor(t*5))
        if(tab?.getAttribute('aria-selected')==='false')tab.click()
      })
      await segment('fast reverse',1.6,travel(course,0))
      return {renderer,metrics}
    })
    reports.push({width,height,scale,...result})
    console.log(width,JSON.stringify(result.metrics))
    await page.close()
  }
  await writeFile('qa/pass-06/motion-profile.json',JSON.stringify(reports,null,2)+'\n')
}finally{await browser.close()}

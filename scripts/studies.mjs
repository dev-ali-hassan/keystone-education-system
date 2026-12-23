// Render the same models for reduced-motion and non-WebGL displays.
// No network access or running development server is needed.
import { stripTypeScriptTypes } from 'node:module'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import sharp from 'sharp'

const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1120,height:1000}})
  const source=stripTypeScriptTypes(await readFile('components/scene/instruments.ts','utf8'))
  const local=new Map([
    ['/','<style>body{margin:0}</style><script type="importmap">{"imports":{"three":"/build/three.module.js","three/":"/"}}</script><div style="height:100vh"></div>'],
    ['/instruments.js',source]
  ])
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url())
    if(url.hostname!=='render.invalid')return route.abort()
    if(local.has(url.pathname))return route.fulfill({contentType:url.pathname==='/'?'text/html':'text/javascript',body:local.get(url.pathname)})
    if(!/^\/(build|examples\/jsm)\/[\w./-]+\.js$/.test(url.pathname))return route.abort()
    return route.fulfill({contentType:'text/javascript',path:'node_modules/three'+url.pathname})
  })
  await page.goto('http://render.invalid/')
  const figures=await page.evaluate(async()=>{
    const THREE=await import('three')
    const {science}=await import('/instruments.js')
    const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(26,1.12,.5,90)
    const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true})
    renderer.setSize(innerWidth,innerHeight)
    const holder=document.querySelector('div')
    const group=science(scene,false,holder)
    group.measure()
    return [0,1,2,3,4].map(i=>{
      holder.dataset.index=String(i)
      group.update(cam,innerWidth,innerHeight,0,2.39,0,0,true)
      renderer.render(scene,cam)
      return renderer.domElement.toDataURL().split(',')[1]
    })
  })
  for(const [i,img] of figures.entries()){
    const data=Buffer.from(img,'base64')
    const stats=await sharp(data).stats()
    if(!stats.channels[3].max)throw Error('Empty rendering '+i)
    await sharp(data).resize(896).webp({quality:93}).toFile('public/scene/study-'+(8+i)+'.webp')
  }
}finally{await browser.close()}

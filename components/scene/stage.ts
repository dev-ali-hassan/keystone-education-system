import * as THREE from 'three'
import {makeRibbon} from './ribbon'
import {model} from './model'
import {science} from './instruments'
import {Response,coverProgress} from './folio'
import {plates} from './textures'
import {materials} from './materials'

export interface Stage { pause: (pause:boolean)=>void; dispose:()=>void }

export async function createStage(canvas:HTMLCanvasElement, titles:readonly string[], lost:()=>void):Promise<Stage> {
  const compact=canvas.clientWidth<820
  const textures=await plates(titles,compact)
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
  const scene=new THREE.Scene()
  const camera=new THREE.PerspectiveCamera(26,1,.5,90)
  const finishes=materials(textures)
  const {book,open,dais,floor,dispose,preload,source}=model(scene,finishes)
  const hero=document.getElementById('home')!
  const story=document.getElementById('about')!
  const academic=document.getElementById('academics')!
  const course=document.getElementById('course')!
  const sequence=hero.parentElement!
  const holder=academic.querySelector<HTMLElement>('.instrument')!
  const studies=science(scene,compact,holder)
  const ribbon=makeRibbon(scene,compact,source)
  const smooth=THREE.MathUtils.smoothstep
  const pointX=new Response(), pointY=new Response(), airflow=new Response()
  const scrub=new Response()
  let priorY=window.scrollY
  let angleLag=0, lastCaption=-1, headroom=0, missed=0

  let width=0,height=0,aspect=1
  let dpr=1, maxDpr=1, slowFrames=0, sampled=0
  let raf=0, last=0, time=0, paused=false, visible=true, disposed=false
  let px=0,py=0,mx=0,my=0,spin=0,drag=0,start=0,tilt=0,contact:number|null=null
  let aboutY=0,academicY=0,courseY=0,maxScroll=0
  const events=new AbortController()
  const options={signal:events.signal,passive:true}

  function render(dt:number){
    const follow=1-Math.exp(-dt*5.5)
    mx=pointX.step(Math.tanh(1.65*px),dt,13.8)
    my=pointY.step(Math.tanh(1.55*py),dt,12.8)
    spin+=(drag-spin)*(1-Math.exp(-dt*(contact===null?4:14)))
    tilt+=((contact!==null?.09:0)-tilt)*follow
    const y=THREE.MathUtils.clamp(window.scrollY,0,maxScroll)
    const progress=y/height
    // Let the hinge absorb wheel impulses without applying any scroll
    // interception. Document coordinates stay exact during fast navigation.
    if(!dt||Math.abs(progress-scrub.value)>.65){
      scrub.value=progress
      scrub.speed=0
    }
    const t=scrub.step(progress,dt,19)
    const velocity=THREE.MathUtils.clamp((y-priorY)/(height*Math.max(.001,dt)),-1.8,1.8)
    priorY=y
    const wind=airflow.step(velocity,dt,8.5)
    angleLag+=(wind*.038-angleLag)*follow
    const unfold=coverProgress(t)
    const travel=.18*smooth(t,0,.48)+.82*smooth(t,.17,1.43)
    const free=1-travel
    const intro=(1-smooth(time,0,1.52))*free
    const angle=.842+mx*.293+.34*intro+spin+angleLag
    book.position.x=mx*.092*free
    const drop=aspect>1.1?.445:aspect>.86?.31:0
    const clearanceLift=Math.max(0,-my)*.206
    book.position.y=1.61+(clearanceLift-drop)*free+Math.sin(time*1.12)*.041+intro*.064+tilt
    book.rotation.order='YXZ'
    book.rotation.set((.125-my*.144)*free+Math.sin(time*.69)*.013,
      angle*free+(.108+.067*mx)*travel,.008-mx*.04+Math.sin(time*.94)*.012)
    book.visible=progress<2.42
    // A deep link can start below the book while the paper is on screen.
    if(book.visible || y<courseY+height*.36)open(unfold,wind)
    dais.rotation.y=.837-mx*.056
    // Recess the base below the slate instead of sliding it towards
    // the far edge, which can stay in shot in tall phone viewports.
    dais.position.y=-smooth(t,.02,.57)*.55
    dais.visible=t<.57
    floor.visible=y<aboutY
    finishes.metal.uniforms.spin.value=book.rotation.y
    finishes.floor.uniforms.frame.value.set(canvas.width,canvas.height,t*.65,(aboutY-y)/height)
    finishes.floor.uniforms.viewOffset.value.set(mx,my,t*.63)
    const caption=smooth(t,0,.265)
    if(lastCaption!==caption){
      lastCaption=caption
      hero.style.setProperty('--caption',String(1-smooth(t,0,.265)))
      hero.toggleAttribute('data-departed',t>=.265)
    }

    const distance=15+free*(aspect>1.1?.46:0)+1.46*intro+(aspect<.94?1.32:-.62)*travel+1.12*Math.sin(Math.PI*travel)
    const pitch=.56+intro*.082+.55*travel-my*.068
    const focusY=.675+travel*.955
    const focusX=-1.33*smooth(t,.41,1.34)
    camera.position.set(focusX+mx*1.1,focusY+Math.sin(pitch)*distance,Math.cos(pitch)*distance)
    camera.lookAt(focusX,focusY,0)
    const base=width<=700 && height>width?-.12:aspect<1?-.068:.046
    const depart=progress<1.30?0:progress>1.56?progress-1.43:(progress-1.30)**2/.52
    const clearance=Math.sin(Math.PI*unfold)**2*(aspect<.86?.085:.20)
    camera.projectionMatrix.elements[9]=base*free-.043*travel+clearance-2*depart
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.updateMatrixWorld()
    ribbon.draw(camera,width,height,y,aboutY,academicY,courseY,time,mx,my,wind,t)
    studies.update(camera,width,height,y,time,mx,my,paused)
    renderer.render(scene,camera)
  }
  function measure(){
    aboutY=story.offsetTop
    academicY=academic.offsetTop
    courseY=holder.getBoundingClientRect().top+window.scrollY+holder.clientHeight*.48
    maxScroll=sequence.offsetHeight-height
    studies.measure()
  }
  function resize(){
    width=Math.max(canvas.clientWidth,1)
    height=Math.max(canvas.clientHeight,1)
    aspect=width/height
    maxDpr=Math.min(window.devicePixelRatio, width<768?2:1.7,Math.sqrt(3200000/(width*height)))
    dpr=maxDpr
    sampled=slowFrames=missed=headroom=0
    renderer.setPixelRatio(dpr)
    renderer.setSize(width,height,false)
    camera.aspect=aspect
    camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.max(7.22,6.03/aspect)/30))
    camera.updateProjectionMatrix()
    measure()
    render(0)
  }
  function frame(now:number){
    if(disposed || !visible || document.hidden || window.scrollY>maxScroll+height*.96) {raf=0;return}
    const delta=last?now-last:16
    last=now
    const dt=paused?0:Math.min(delta/1000,.07)
    time+=dt
    if(time>1 && !paused){
      // Ignore isolated pauses. Lower resolution after a run of missed
      // frame budgets. Recover more slowly to avoid quality oscillation.
      sampled++
      if(delta>22 && delta<130)slowFrames++
      missed+=Math.min(delta,50)
      if(sampled===60){
        const saturated=slowFrames>=13 && missed>1190
        headroom=slowFrames<4 && missed<1100?headroom+1:0
        const floor=Math.min(maxDpr,Math.max(.76,maxDpr*.65))
        const target=saturated?Math.max(floor,dpr*.86):headroom>=5?Math.min(maxDpr,dpr*1.105):dpr
        if(Math.abs(target-dpr)>.01){
          dpr=target
          renderer.setPixelRatio(dpr)
          headroom=0
        }
        sampled=slowFrames=missed=0
      }
    }
    render(dt)
    raf=paused?0:requestAnimationFrame(frame)
  }
  function wake(){
    if(!raf && !disposed){last=0;raf=requestAnimationFrame(frame)}
  }
  const onResize=new ResizeObserver(resize)
  const onLayout=new ResizeObserver(()=>{measure();wake()})
  window.addEventListener('scroll',()=>{if(visible&&!raf)wake()},options)
  const onView=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting; wake()})
  canvas.addEventListener('webglcontextlost',lost,options)
  document.addEventListener('visibilitychange',wake,options)
  hero.addEventListener('pointerdown',e=>{
    if((e.target as HTMLElement).closest('button,a'))return
    if(e.button || !e.isPrimary || paused) return
    contact=e.pointerId
    start=e.clientX
    hero.setPointerCapture(contact)
  },options)
  window.addEventListener('pointermove',e=>{
    if(paused) return
    if(e.pointerType!=='touch'){ px=e.clientX/width*2-1;py=e.clientY/height*2-1 }
    if(e.pointerId===contact) drag=THREE.MathUtils.clamp((e.clientX-start)*6/width,-3.7,3.7)
  },options)
  hero.addEventListener('lostpointercapture',()=>{contact=null;drag=0},options)
  document.addEventListener('pointerleave',()=>{px=0;py=0},options)
  resize()
  // Spread setup work over spare frames, ahead of the first scroll.
  // An immediate scroll or direct link still prepares each item on demand.
  const warmups=[
    ()=>preload(renderer),
    ()=>ribbon.preload(renderer),
    ()=>studies.prepare(0),
    ()=>renderer.compile(scene,camera),
    ...[1,2,3,4].map(i=>()=>studies.prepare(i))
  ]
  let idle=0
  function schedule(){
    if(disposed||!warmups.length||!window.requestIdleCallback)return
    idle=window.requestIdleCallback(budget=>{
      if(disposed)return
      if(budget.timeRemaining()>6||budget.didTimeout)warmups.shift()?.()
      schedule()
    },{timeout:650})
  }
  schedule()
  const tabs=new MutationObserver(()=>{if(paused)wake()})
  tabs.observe(holder,{attributes:true,attributeFilter:['data-index']})
  onResize.observe(canvas)
  for(const el of [hero,sequence,course,story,academic,holder])onLayout.observe(el)
  onView.observe(canvas)
  wake()
  return {
    pause(value){paused=value;wake()},
    dispose(){
      disposed=true
      if(idle)window.cancelIdleCallback(idle)
      events.abort()
      cancelAnimationFrame(raf)
      onView.disconnect()
      onResize.disconnect()
      onLayout.disconnect()
      tabs.disconnect()
      studies.dispose()
      ribbon.dispose()
      dispose()
      hero.style.removeProperty("--caption")
      hero.removeAttribute("data-departed")
      scene.traverse(item=>{if(item instanceof THREE.Mesh)item.geometry.dispose()})
      Object.values(finishes).forEach(m=>m.dispose())
      Object.values(textures).forEach(t=>t.dispose())
      renderer.dispose()
    }
  }
}

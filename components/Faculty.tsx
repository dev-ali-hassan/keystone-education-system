'use client'

import {useLayoutEffect,useRef,useState} from 'react'
import type {PointerEvent} from 'react'
import Image from 'next/image'
import {ArrowLeft,ArrowRight,Pause,Play} from 'lucide-react'
import {gsap} from 'gsap'
import {reduced} from './exhibition'
import type {Teacher} from '@/content/people'

const wrap=(n:number,count:number)=>((n%count)+count)%count
const number=(n:number)=>String(n).padStart(2,'0')

// The reference rotates clockwise through the rightmost point of a circle.
// Keep fractional turns unbounded so reversing through 01 has no reset.
function wheel(root:HTMLElement,select:(i:number)=>void){
  const cards=Array.from(root.querySelectorAll<HTMLElement>('.portrait'))
  const bios=Array.from(root.querySelectorAll<HTMLElement>('.teacher-bio'))
  const count=cards.length
  const rotation={turn:0}
  let target=0, visible=false, hovered=false, focused=false, locked=false, dragging=false, speed=0, cooldown=0
  const media=matchMedia('(prefers-reduced-motion: reduce)')
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(!visible)hovered=false;sync()})
  // Entering the full-width section during a scroll is not an intentional hover.
  const hover=(event:globalThis.PointerEvent)=>{
    const inside=(selector:string)=>{
      const rect=root.querySelector(selector)?.getBoundingClientRect()
      return !!rect&&event.clientX>=rect.left&&event.clientX<=rect.right&&event.clientY>=rect.top&&event.clientY<=rect.bottom
    }
    hovered=visible&&event.pointerType==='mouse'&&(inside('.portraits')||inside('.teacher-copy'))
  }
  const focus=(event:FocusEvent)=>{
    focused=event.type==='focusin'||(event.relatedTarget instanceof Node&&root.contains(event.relatedTarget))
    sync()
  }
  function sync(){
    gsap.ticker.remove(tick)
    if(visible&&!document.hidden&&!media.matches)gsap.ticker.add(tick)
  }
  function tick(_time:number,delta:number){
    const dt=Math.min(delta/1000,.06)
    const stop=hovered||focused||locked||dragging||!!tween?.isActive()||performance.now()<cooldown
    if(stop){speed=0;return}
    speed+=(Number(!stop)-speed)*(1-Math.exp(-dt*5))
    if(speed<.001)return
    rotation.turn+=speed*dt/7
    target=Math.round(rotation.turn)
    paint()
  }
  observer.observe(root)
  window.addEventListener('pointermove',hover)
  root.addEventListener('focusin',focus);root.addEventListener('focusout',focus)
  document.addEventListener('visibilitychange',sync);media.addEventListener('change',sync)
  let tween:gsap.core.Tween|undefined
  const offset=(i:number)=>wrap(rotation.turn-i+count/2,count)-count/2
  let current=0
  function paint(){
    const index=wrap(Math.round(rotation.turn),count)
    if(current!==index){current=index;select(index)}
    cards.forEach((card,i)=>{
      const d=offset(i), distance=Math.abs(d)
      const a=.225*d-.028*Math.sign(d)*Math.max(0,distance-1)
      const active=i===index
      if(distance>3.45){
        card.style.visibility='hidden'
      }else{
        const falloff=Math.min(1,distance**2)
        const scale=1-.093*falloff-.069*distance
        const x=350*(Math.cos(a)-1)-falloff*7
        const y=350*Math.sin(a)
        card.style.visibility='visible'
        card.style.transform='translate3d('+x+'%,'+y+'%,0) rotate('+a+'rad) scale('+scale+')'
        card.style.zIndex=String(400-Math.round(distance*100))
        card.style.opacity=String(Math.min(1,3.45-distance))
        card.style.setProperty('--shade',String(.21*falloff+.083*distance))
      }
      const bio=bios[i]
      const mask=Math.min(1,Math.max(0,(distance-.43)/.07))
      bio.style.opacity=String(1-mask)
      bio.style.transform='translateY('+(-Math.sign(d)*mask*18)+'px)'
      bio.style.clipPath='inset('+(d>0?mask*100:0)+'% 0 '+(d<0?mask*100:0)+'% 0)'
      bio.setAttribute('aria-hidden',String(!active))
    })
  }
  function settle(to:number){
    tween?.kill()
    speed=0;cooldown=performance.now()+2300;dragging=false
    target=to
    tween=gsap.to(rotation,{turn:to,duration:reduced()?0:.57+.09*Math.min(2,Math.abs(to-rotation.turn)),
      ease:'power2.inOut',onUpdate:paint})
  }
  paint()
  return {
    move:(by:number)=>settle(target+by),
    pick:(i:number)=>settle(Math.round(rotation.turn-offset(i))),
    pause(value:boolean){locked=value;sync()},
    begin(){tween?.kill();dragging=true;speed=0;return rotation.turn},
    drag(turn:number){rotation.turn=turn;paint()},
    release(velocity:number){settle(Math.round(rotation.turn+velocity))},
    dispose(){tween?.kill();gsap.ticker.remove(tick);observer.disconnect()
      window.removeEventListener('pointermove',hover)
      root.removeEventListener('focusin',focus);root.removeEventListener('focusout',focus)
      document.removeEventListener('visibilitychange',sync);media.removeEventListener('change',sync)}
  }
}

export default function Faculty({people,note}:{people:Teacher[],note:string}){
  const section=useRef<HTMLElement>(null)
  const control=useRef<ReturnType<typeof wheel>|null>(null)
  const gesture=useRef<{x:number,y:number,start:number,time:number,last:number,axis?:string,speed:number,id:number}|null>(null)
  const ignoreClick=useRef(false)
  const [active,setActive]=useState(0)
  const [paused,setPaused]=useState(false)
  useLayoutEffect(()=>{
    const root=section.current!
    const controller=control.current=wheel(root,setActive)
    return ()=>{controller.dispose()}
  },[])
  function begin(e:PointerEvent<HTMLDivElement>){
    if(!e.isPrimary||e.button!==0)return
    ignoreClick.current=false
    gesture.current={x:e.clientX,y:e.clientY,start:control.current!.begin(),time:e.timeStamp,last:0,speed:0,id:e.pointerId}
  }
  function drag(e:PointerEvent<HTMLDivElement>){
    const g=gesture.current
    if(!g||g.id!==e.pointerId)return
    const x=g.x-e.clientX,y=e.clientY-g.y
    if(!ignoreClick.current&&Math.hypot(x,y)<6)return
    e.currentTarget.setPointerCapture(e.pointerId)
    ignoreClick.current=true
    // Mouse follows the tangent. Horizontal swipes leave native page pan intact.
    g.axis??=e.pointerType==='touch'||Math.abs(x)>Math.abs(y)?'x':'y'
    const travel=(g.axis==='x'?x:y)/Math.max(118,e.currentTarget.clientWidth*.43)
    g.speed=(travel-g.last)/Math.max(8,e.timeStamp-g.time)
    g.last=travel;g.time=e.timeStamp
    control.current?.drag(g.start+travel)
  }
  function end(e:PointerEvent<HTMLDivElement>){
    const g=gesture.current
    if(!g||g.id!==e.pointerId)return
    gesture.current=null
    control.current?.release(e.type==='pointerup'&&e.timeStamp-g.time<100?gsap.utils.clamp(-.46,.46,g.speed*72):0)
  }
  return <section ref={section} id="faculty" className="teachers band" aria-labelledby="team-heading" aria-roledescription="carousel"
    onKeyDown={e=>{
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
        e.preventDefault();control.current?.move(e.key==='ArrowRight'?1:-1)
      }
    }}>
    <div className="inner">
      <div className="portraits" role="group" aria-label="Teacher portraits" onPointerDown={begin} onPointerMove={drag}
        onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
        {people.map((p,i)=><button key={p.id} className="portrait" tabIndex={-1} aria-label={p.name} aria-pressed={i===active}
          onClick={e=>{if(!ignoreClick.current||!e.detail)control.current?.pick(i)}}>
          <Image src={p.photo} draggable={false} fill alt="" sizes="(max-width:700px) 58vw, (max-width:1100px) 32vw, 390px"/>
        </button>)}
      </div>
      <div className="teacher-copy">
        <h2 className="eyebrow" id="team-heading">Faculty</h2>
        <div className="biographies">
          {people.map((p,i)=><article className="teacher-bio" key={p.id} aria-hidden={i!==active}>
            <p className="faculty-subject">{number(i+1)} / {number(people.length)} <span>{p.subjects.join(' · ')}</span></p>
            <h3>{p.name}</h3>
            <p className="credentials">{p.qualification} <span>{p.years} years of teaching</span></p>
            <p className="body-copy">{p.background} {p.aps}</p>
            <blockquote>“{p.intro}”</blockquote>
          </article>)}
        </div>
        <div className="pager">
          <button className="circle" aria-label="Previous teacher" onClick={()=>control.current?.move(-1)}><ArrowLeft/></button>
          <button className="circle" aria-label="Next teacher" onClick={()=>control.current?.move(1)}><ArrowRight/></button>
          <button className="circle" aria-label={paused?'Play automatic rotation':'Pause automatic rotation'} aria-pressed={paused}
            onClick={()=>{control.current?.pause(!paused);setPaused(!paused)}}>{paused?<Play/>:<Pause/>}</button>
          <span role="status" className="sr-only">{people[active].name}, {active+1} of {people.length}</span>
        </div>
        <p className="fine">{note} {people[active].status==='demo'&&'Fictional profiles and generated portraits for demonstration.'}</p>
      </div>
    </div>
  </section>
}

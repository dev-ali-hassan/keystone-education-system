import { useLayoutEffect, useRef } from 'react'
import {gsap} from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'

type Moment={rise:number,score:number}
const moment=():Moment=>({rise:0,score:0})

export function useAchievement(group:string) {
  const section=useRef<HTMLElement>(null)
  const swap=useRef<(()=>void)|null>(null)
  const prior=useRef(group)
  useLayoutEffect(()=>{
    gsap.registerPlugin(ScrollTrigger)
    const root=section.current!
    const stage=root.querySelector<HTMLElement>('.achievement-stage')!
    const match=gsap.matchMedia()
    match.add('(prefers-reduced-motion: no-preference)',()=>{
      const entrance=[moment(),moment(),moment()]
      const replacement=[moment(),moment(),moment()]
      const light={amount:0}
      let filtered=false
      let transition:gsap.core.Timeline|undefined
      root.dataset.directed='true'
      function bind(){
        return Array.from(stage.querySelectorAll<HTMLElement>('.rank'),el=>{
          const counter=el.querySelector<HTMLElement>('[data-marks]')!
          return {el,counter,goal:Number(counter.dataset.marks)}
        })
      }
      let cast=bind()
      function show(){
        const values=filtered?replacement:entrance
        stage.style.setProperty('--light',String(filtered?1:light.amount))
        cast.forEach(({el,counter,goal},i)=>{
          const {rise,score}=values[i]
          el.style.setProperty('--rise',String(rise))
          el.style.setProperty('--score',String(Math.min(1,score*3.5)))
          const marks=String(Math.round(goal*score))
          if(counter.textContent!==marks)counter.textContent=marks
        })
      }
      function reset(){
        filtered=false
        transition?.kill()
        show()
      }
      // CSS owns the sticky frame. The timeline has no pin spacer and no
      // effect on reading order, focus, native scrolling or anchor targets.
      const sequence=gsap.timeline({
        onUpdate:show,
        scrollTrigger:{
          trigger:root,start:'top 34%',end:'bottom bottom',scrub:.18,
          invalidateOnRefresh:true,onLeaveBack:reset
        }
      })
      sequence.to(light,{amount:1,duration:.15,ease:'sine.out'},0)
      for(const [i,start] of [ .15,.596,.676 ].entries()){
        sequence.to(entrance[i],{rise:1,duration:i===0?.256:.211,ease:'power2.inOut'},start)
          .to(entrance[i],{score:1,duration:i===0?.134:.105,ease:'power2.out'},start+(i===0?.17:.14))
      }
      sequence.to({end:0},{end:1,duration:.078},.922)
      show()
      swap.current=()=>{
        // A filter is an explicit request to see the complete group. Keep
        // this shorter reveal independent of the first-arrival scroll track.
        transition?.kill()
        cast=bind()
        filtered=true
        transition=gsap.timeline({onUpdate:show})
        replacement.forEach((value,i)=>{
          value.rise=0
          value.score=0
          transition!.to(value,{rise:1,duration:.46,ease:'power3.out'},.052*i)
            .to(value,{score:1,duration:.52,ease:'power2.out'},.16+.052*i)
        })
        show()
      }
      let refresh=0
      const resize=new ResizeObserver(()=>{
        stage.style.top=Math.min(0,innerHeight-stage.offsetHeight)+'px'
        cancelAnimationFrame(refresh)
        refresh=requestAnimationFrame(()=>sequence.scrollTrigger?.refresh())
      })
      // The hero is mounted asynchronously and can change the page height.
      resize.observe(stage)
      resize.observe(document.body)
      return ()=>{
        resize.disconnect()
        cancelAnimationFrame(refresh)
        transition?.kill()
        swap.current=null
        delete root.dataset.directed
        stage.style.removeProperty('--light')
        stage.style.removeProperty('top')
        cast.forEach(({el,counter,goal})=>{
          el.style.removeProperty('--rise')
          el.style.removeProperty('--score')
          counter.textContent=String(goal)
        })
      }
    })
    return ()=>match.revert()
  },[])
  useLayoutEffect(()=>{
    if(prior.current!==group)swap.current?.()
    prior.current=group
  },[group])
  return section
}

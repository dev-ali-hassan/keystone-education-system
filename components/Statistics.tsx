'use client'
import {useRef,useEffect} from 'react'
import type {Site} from '@/content/site'

export default function Statistics({items}:{items:Site['about']['statistics']}){
  const section=useRef<HTMLDListElement>(null)
  useEffect(()=>{
    const el=section.current!
    const values=el.querySelectorAll<HTMLElement>('[data-count]')
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame=0
    const observer=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting)return
      observer.disconnect()
      const start=performance.now()
      function count(now:number){
        const t=reduce.matches?1:Math.max(0,Math.min(1,(now-start)/1060))
        values.forEach((v,i)=>{v.textContent=String(Math.round(items[i].value*(1-(1-t)**3)))})
        if(t<1) frame=requestAnimationFrame(count)
      }
      frame=requestAnimationFrame(count)
    },{threshold:.15})
    observer.observe(el)
    return ()=>{cancelAnimationFrame(frame);observer.disconnect()}
  },[items])
  return <dl className="statistics" ref={section}>
    {items.map(item=><div key={item.label}>
      <dt>{item.label}</dt><dd>
        <span aria-hidden="true">{item.prefix}<span data-count>{item.value}</span>{item.suffix}</span>
        <span className="sr-only">{item.prefix}{item.value}{item.suffix}</span>
      </dd>
    </div>)}
  </dl>
}

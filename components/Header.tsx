'use client'

import { Menu, X, ArrowUpRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'

const links = ['Home', 'About', 'Academics', 'Faculty', 'Results', 'Academy Life', 'Contact']
const anchor = (name: string) => name.toLowerCase().replaceAll(' ', '-')

export default function Header({name}: {name:string}) {
  const [section,setSection] = useState('home')
  const header=useRef<HTMLElement>(null)
  const nav = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  useEffect(()=>{
    const elements = links.map(s=>document.getElementById(anchor(s))).filter(x=>x!==null)
    const bar=header.current!
    const reduce=matchMedia('(prefers-reduced-motion: reduce)')
    let amount=-1, frame=0
    function ease(){
      const target=Math.min(1,scrollY/Math.min(innerHeight*.32,290))
      amount=reduce.matches||amount<0||Math.abs(target-amount)<.002?target:amount+.16*(target-amount)
      bar.style.setProperty('--compact',String(amount*amount*(3-2*amount)))
      frame=amount===target?0:requestAnimationFrame(ease)
    }
    const check = ()=>{
      if(!frame&&amount!==Math.min(1,scrollY/Math.min(innerHeight*.32,290)))ease()
      const current = elements.filter(el=>el.getBoundingClientRect().top<Math.min(122,window.innerHeight*0.25)).at(-1)
      setSection(current?.id || 'home')
    }
    check()
    window.addEventListener('scroll',check,{passive:true})
    const resize = () => { if(innerWidth>960) nav.current?.close(); check() }
    window.addEventListener('resize',resize)
    return ()=>{cancelAnimationFrame(frame); window.removeEventListener('scroll',check);window.removeEventListener('resize',resize) }
  },[])

  const item = (s:string) => <a key={s} href={'#'+anchor(s)}
    onClick={()=>nav.current?.close()} aria-current={section===anchor(s)?'location':undefined}>{s}</a>
  const logo = (light:boolean)=><a className="brand" href="#home" aria-label={name + ' home'} onClick={()=>nav.current?.close()}>
    <Image unoptimized priority src={'/brand/keystone-'+(light?'light':'dark')+'.svg'} alt={name} width="216" height="52"/>
  </a>
  return <header className="masthead" ref={header}>
    {logo(true)}
    <nav className="desktop-nav" aria-label="Primary">{links.slice(0,4).map(item)}</nav>
    <nav className="desktop-nav nav-right" aria-label="Explore">{links.slice(4,-1).map(item)}</nav>
    <a className="contact-link" href="#contact" onPointerMove={e=>{
      if(e.pointerType!=='mouse'||!matchMedia('(hover:hover) and (pointer:fine) and (any-pointer:fine) and (prefers-reduced-motion:no-preference)').matches||matchMedia('(any-pointer:coarse)').matches)return
      const el=e.currentTarget,b=el.getBoundingClientRect()
      el.style.setProperty('--drift',((e.clientX-b.left)/b.width-.5)*8+'px '+((e.clientY-b.top)/b.height-.5)*5+'px')
    }} onPointerLeave={e=>e.currentTarget.style.removeProperty('--drift')}>
      <span><b>Contact us</b><i><ArrowUpRight size={17}/></i></span>
    </a>
    <button className="menu-button" aria-label="Open navigation" aria-haspopup="dialog" aria-expanded={open}
      onClick={()=>{nav.current?.showModal();setOpen(true)}}><Menu size={26}/></button>
    <dialog className="mobile-nav" ref={nav} onClose={()=>setOpen(false)} aria-label="Navigation">
      <div><span>Explore Keystone</span><button className="menu-button" aria-label="Close navigation" onClick={()=>nav.current?.close()}><X size={28}/></button></div>
      <nav>{links.map(item)}</nav>
    </dialog>
  </header>
}

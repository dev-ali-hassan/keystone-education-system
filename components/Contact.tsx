'use client'
import {useEffect,useRef} from 'react'
import Image from 'next/image'
import {ArrowUp,ArrowUpRight} from 'lucide-react'
import type {Site} from '@/content/site'
export default function Contact({hours,location,identity,mode}:Pick<Site,'hours'|'location'|'identity'|'mode'>){
 const root=useRef<HTMLElement>(null)
 useEffect(()=>{
 const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){(e.target as HTMLElement).dataset.revealed='true';observer.unobserve(e.target)}}),{threshold:.15})
 root.current?.querySelectorAll('[data-ending]').forEach(el=>observer.observe(el))
 return ()=>observer.disconnect()
 },[])
 const phone=mode==='live'&&location.phoneVerified
 const mapping=mode==='live'&&location.addressVerified
 return <section ref={root} id="contact" className="contact band final-contact" aria-labelledby="contact-title"><div className="inner">
 <div className="compact-map area-map"><Image fill src="/brand/area.svg" alt="" unoptimized/><p>{location.area}<span>{location.city}</span></p><small>Illustrative map only</small></div>
 <div className="ending" data-ending><p className="eyebrow">The next chapter is yours</p>
 <h2 id="contact-title"><span><em>Only seekers</em></span><span><em>find knowledge.</em></span></h2>
 <div className="ending-divider"/>
 <a className="contact-link" href="#office"><span><b>Get in touch</b><i><ArrowUpRight size={17}/></i></span></a>
 <dl className="ending-details" id="office">
 <div><dt>Visit us</dt><dd>{location.address}</dd><dd>{mapping?<a href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(location.address)}>Directions</a>:<span className="fine">Directions awaiting confirmation</span>}</dd></div>
 <div><dt>Contact</dt><dd>{phone?<a href={'tel:'+location.phone.replace(/[^+0-9]/g,'')}>{location.phone}</a>:location.phone}</dd><dd className="fine">Principal’s office</dd></div>
 <div><dt>Academy hours</dt><dd>{hours.start.replace(':00','')} – {hours.end.replace(':00','')}</dd><dd className="fine">Prayer breaks follow local prayer times.</dd></div>
 </dl><footer><Image src="/brand/keystone-light.svg" alt={identity.name} width={150} height={36} unoptimized/><small>© {new Date().getFullYear()} {identity.name}{mode==='demo'?' · Demonstration content':''}</small><a href="#home" aria-label="Back to top"><ArrowUp size={20}/></a></footer>
 </div></div></section>
}

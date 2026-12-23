'use client'
import {useEffect,useRef} from 'react'
import Image from 'next/image'
import {ArrowUp,ArrowUpRight} from 'lucide-react'
import type { Site } from '@/content/site'

export default function Contact({hours,location,identity,mode}:Pick<Site,'hours'|'location'|'identity'|'mode'>){
  const root=useRef<HTMLElement>(null)
  useEffect(()=>{
    const observer=new IntersectionObserver(entries=>entries.forEach(e=>{
      if(e.isIntersecting){(e.target as HTMLElement).dataset.revealed='true';observer.unobserve(e.target)}
    }),{threshold:.15})
    root.current?.querySelectorAll('[data-entrance]').forEach(e=>observer.observe(e))
    return ()=>observer.disconnect()
  },[])
  const phone=mode==='live' && location.phoneVerified
  const mapping=mode==='live' && location.addressVerified
  const digits=location.phone.replace(/\D/g,'')
  return <section ref={root} id="contact" className="contact band" aria-labelledby="contact-title">
    <div className="inner">
      <div className="evening" data-entrance>
        <p className="eyebrow">The evening experience</p>
        <h2>Every hour,<br/><em>a step forward.</em></h2>
        <div className="evening-times">
          {[hours.start,hours.end].map((t,i)=><div key={t}><p>{t.split(' ')[0]} <small>{t.split(' ')[1]}</small></p><span>{i?'Classes conclude':'Classes begin'}</span></div>)}
        </div>
        <ol className="hour-line" aria-label="Evening hours">
          {['4:00','5:00','6:00','7:00','8:00'].map((t,i)=><li key={t} style={{'--order':i} as React.CSSProperties}><span>{t}</span></li>)}
        </ol>
        <p className="body-copy prayer">{hours.breaks}</p>
      </div>
      <div className="closing-title" data-entrance>
        <div><p className="eyebrow">Your next chapter</p><h2 id="contact-title">Great futures<br/><em>begin here.</em></h2></div>
        <a className="contact-link" href="#office"><span><b>Get in touch</b><i><ArrowUpRight size={17}/></i></span></a>
      </div>
      <div className="contact-body" data-entrance>
        <div>
          <p className="eyebrow" id="office">Visit the academy</p>
          <dl>
            <div><dt>Principal’s office</dt>
              <dd>{phone?<a href={'tel:+'+digits}>{location.phone}<ArrowUpRight/></a>:location.phone}</dd></div>
            <div><dt>Address</dt><dd>{location.address}</dd></div>
          </dl>
          {(!phone||!mapping)&&<p className="fine">Demonstration contact details. Calls, messages and directions are unavailable until the academy confirms them.</p>}
          <div className="actions">
            {phone && <a href={'https://wa.me/'+digits}>WhatsApp <ArrowUpRight/></a>}
            {mapping && <a href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(location.address)}>Directions <ArrowUpRight/></a>}
          </div>
        </div>
        <div className="area-map">
          <Image fill src="/brand/area.svg" alt="" unoptimized/>
          <p>{location.area}<span>{location.city}</span></p>
          <small>Illustrative map only</small>
        </div>
      </div>
      <div className="closing-word" data-entrance><span>KEYSTONE</span></div>
      <footer>
        <small>© {new Date().getFullYear()} {identity.name}{mode==='demo'?' · Demonstration content':''}</small>
        <a href="#home">Back to top <ArrowUp size={18}/></a>
      </footer>
    </div>
  </section>
}

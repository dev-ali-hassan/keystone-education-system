import Image from 'next/image'
import {ArrowUp,ArrowUpRight} from 'lucide-react'
import type { Site } from '@/content/site'

export default function Contact({hours,location,identity,mode}:Pick<Site,'hours'|'location'|'identity'|'mode'>){
  const phone=mode==='live' && location.phoneVerified
  const mapping=mode==='live' && location.addressVerified
  const digits=location.phone.replace(/\D/g,'')
  return <section id="contact" className="contact band" aria-labelledby="contact-title">
    <div className="inner">
      <div className="schedule">
        <div>
          <p className="eyebrow">Evening schedule</p>
          <p className="hours">{hours.start}<span> – </span>{hours.end}</p>
        </div>
        <p className="body-copy">{hours.breaks}</p>
        <div className="timeline" aria-hidden="true"/>
      </div>
      <div className="contact-body">
        <div>
          <h2 id="contact-title">Contact <em>Keystone.</em></h2>
          <dl>
            <div><dt>Principal</dt>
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
      <footer>
        <a href="#home"><Image src="/brand/keystone-light.svg" alt={identity.name} unoptimized width={190} height={44}/></a>
        <small>{mode==='demo'?'Academy preview · Demonstration content':'© '+identity.name}</small>
        <a href="#home">Back to top <ArrowUp size={18}/></a>
      </footer>
    </div>
  </section>
}

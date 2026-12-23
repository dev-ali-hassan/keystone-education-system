'use client'
import {useRef,useState} from 'react'
import Image from 'next/image'
import {ArrowLeft,ArrowRight,Maximize2,X} from 'lucide-react'
import type {Album} from '@/content/life'
import {aim,release,reduced} from './exhibition'

export default function Life({photos:albums}:{photos:Album[]}){
  const viewer=useRef<HTMLDialogElement>(null)
  const origin=useRef<HTMLButtonElement|null>(null)
  const swipe=useRef(0)
  const [index,select]=useState(0)
  const [direction,direct]=useState('forward')
  const [active,setActive]=useState<number|null>(null)
  const {photos,title}=albums[index]
  const photo=active===null?null:photos[active]
  function next(step:number){setActive(i=>((i??0)+step+photos.length)%photos.length)}
  function change(i:number){
    if(viewer.current?.open||i===index)return
    direct(i>index?'forward':'back')
    select((i+albums.length)%albums.length)
  }
  function reveal(reverse=false){
    const dialog=viewer.current!
    const bounds=origin.current!.getBoundingClientRect()
    const clipped='inset('+[bounds.top,innerWidth-bounds.right,innerHeight-bounds.bottom,bounds.left].join('px ')+'px)'
    dialog.getAnimations().forEach(a=>a.cancel())
    const motion=dialog.animate([{clipPath:clipped},{clipPath:'inset(0px)'}],{
      direction:reverse?'reverse':'normal',duration:reduced()?0:reverse?330:570,easing:'cubic-bezier(.32,.05,.15,1)'})
    if(reverse)motion.onfinish=()=>dialog.close()
  }
  return <section id="academy-life" className="life band" aria-labelledby="life-heading">
    <div className="inner">
      <div>
        <h2 className="eyebrow" id="life-heading">Academy Life</h2>
        <div className="album-copy" aria-live="polite">
          {albums.map((a,i)=><div key={a.title} className="album" aria-hidden={index!==i} data-direction={direction}>
            <p className="album-index">0{i+1} / 0{albums.length}</p>
            <h3>{a.heading} <em>{a.emphasis}</em></h3>
            <p className="body-copy">{a.description}</p>
          </div>)}
        </div>
        <div className="pager">
          <button className="circle" aria-label="Previous category" onClick={()=>change(index-1)}><ArrowLeft/></button>
          <button className="circle" aria-label="Next category" onClick={()=>change(index+1)}><ArrowRight/></button>
        </div>
        {photos.some(p=>p.origin==='generated')&&<p className="fine">Generated scenes for illustration only.</p>}
      </div>
      <div className="gallery">
        {albums.map(({title,photos:[p]},i)=><button key={title} className="gallery-item" aria-label={(index===i?'View ':'Select ')+title}
          aria-expanded={index===i} aria-haspopup={index===i?'dialog':undefined}
          onPointerEnter={e=>{if(e.pointerType==='mouse'&&matchMedia('(hover:hover)').matches)change(i)}}
          onPointerMove={aim} onPointerLeave={release}
          onClick={e=>{
            if(index!==i){change(i);return}
            origin.current=e.currentTarget
            setActive(0);viewer.current?.showModal();reveal()
          }}>
          <Image src={p.src} alt={p.alt} fill sizes="(max-width:900px) 90vw, 45vw" style={{objectPosition:p.focus}}/>
          <span className="vertical">{title}</span>
          <span className="caption">{title}<Maximize2 size={17}/></span>
        </button>)}
      </div>
    </div>
    <dialog className="viewer" ref={viewer} aria-label={title+' photographs'}
      onTouchStart={e=>{swipe.current=e.touches[0].clientX}}
      onTouchEnd={e=>{const d=swipe.current-e.changedTouches[0].clientX;if(Math.abs(d)>48)next(Math.sign(d))}}
      onCancel={e=>{e.preventDefault();reveal(true)}} onClose={()=>setActive(null)} onKeyDown={e=>{
        if(e.key==='ArrowLeft')next(-1)
        if(e.key==='ArrowRight')next(1)
      }}>
      <button className="circle close" onClick={()=>reveal(true)} aria-label="Close viewer"><X/></button>
      {photo && <figure aria-live="polite">
        <div className="full-image"><Image key={photo.src} src={photo.src} alt={photo.alt} fill unoptimized loading="eager"/></div>
        <figcaption><span>{photo.title}{photo.origin==='generated' && <small>Generated illustration</small>}</span>
          <span>{(active??0)+1} / {photos.length}</span></figcaption>
      </figure>}
      <div className="pager">
        <button className="circle" aria-label="Previous photograph" onClick={()=>next(-1)}><ArrowLeft/></button>
        <button className="circle" aria-label="Next photograph" onClick={()=>next(1)}><ArrowRight/></button>
      </div>
    </dialog>
  </section>
}

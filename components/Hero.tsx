'use client'
import { ArrowDown } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { identity as brand } from '@/content/academy'
import type { Stage } from './scene/stage'

export default function Hero({identity,children}: {identity:typeof brand, children:React.ReactNode}) {
  const surface = useRef<HTMLCanvasElement>(null)
  const stage = useRef<Stage | null>(null)
  const [ready,setReady]=useState(false)

  useEffect(()=>{
    const node = surface.current!
    const media=window.matchMedia('(prefers-reduced-motion: reduce)')
    let disposed = false
    const stop = () => {
      stage.current?.dispose()
      stage.current = null
      setReady(false)
    }
    const mount = async () => {
      if (media.matches) {stop();return}
      try {
        const {createStage} = await import('./scene/stage')
        if(disposed || media.matches) return
        const scene = await createStage(node,identity.cover,stop)
        if(disposed || media.matches) scene.dispose()
        else {
          stage.current = scene
          setReady(true)
        }
      } catch { if (!disposed) stop() }
    }
    void mount()
    media.addEventListener('change',mount)
    return ()=>{ disposed=true; media.removeEventListener('change',mount); stage.current?.dispose() }
  },[identity])
  return <div className="narrative">
    <div className="scene">
      <canvas ref={surface} aria-hidden="true"/>
    </div>
    <section id="home" className={'hero'+(ready?' live':'')} aria-labelledby="headline">
    <div className="hero-footer">
      <h1 id="headline"><span>{identity.headline[0]}</span>{' '}<span>{identity.headline[1]} <em>{identity.headline[2]}</em></span></h1>
      <a href="#about" className="explore">Explore Keystone <span><ArrowDown strokeWidth={1.6}/></span></a>
    </div>
    </section>
    <div aria-hidden="true" className="flight"/>
    {children}
  </div>
}

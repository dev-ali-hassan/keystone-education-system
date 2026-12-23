'use client'
import { ArrowDown, Rotate3d, Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { identity as brand } from '@/content/academy'
import type { Stage } from './scene/stage'

export default function Hero({identity,children}: {identity:typeof brand, children:React.ReactNode}) {
  const surface = useRef<HTMLCanvasElement>(null)
  const stage = useRef<Stage | null>(null)
  const [ready,setReady]=useState(false)
  const [paused,setPaused]=useState(false)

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
          setPaused(false)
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
    <section id="home" className={'hero'+(ready?' live':'')+(paused?' paused':'')} aria-labelledby="headline">
    {ready && <div className="scene-controls">
      <button aria-label={paused?'Play animation':'Pause animation'}
        onClick={()=>{stage.current?.pause(!paused);setPaused(!paused)}}>
        {paused?<Play size={15}/>:<Pause size={15}/>}</button>
      {!paused && <span className="rotate-hint"><Rotate3d size={17}/> Drag to rotate</span>}
    </div>}
    <div className="hero-footer">
      <h1 id="headline"><span>{identity.headline[0]}</span>{' '}<span>{identity.headline[1]} <em>{identity.headline[2]}</em></span></h1>
      <span className="hero-rule"/>
      <a href="#about" className="explore">Explore Keystone <span><ArrowDown strokeWidth={1.6}/></span></a>
    </div>
    </section>
    <div aria-hidden="true" className="flight"/>
    {children}
  </div>
}

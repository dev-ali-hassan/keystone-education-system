import type {PointerEvent} from 'react'

export const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function aim(e:PointerEvent<HTMLElement>){
  if(e.pointerType!=='mouse'||reduced())return
  const node=e.currentTarget
  const bounds=node.getBoundingClientRect()
  const x=.5-(e.clientX-bounds.left)/bounds.width
  const y=.5-(e.clientY-bounds.top)/bounds.height
  node.style.setProperty('--pan-x',x*2.6+'%')
  node.style.setProperty('--pan-y',y*2.6+'%')
}
export function release(e:PointerEvent<HTMLElement>){
  e.currentTarget.style.removeProperty('--pan-x')
  e.currentTarget.style.removeProperty('--pan-y')
}

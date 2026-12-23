'use client'
import {useState,useEffect} from 'react'
import {aim,release,reduced} from './exhibition'
import {useAchievement} from './achievement'
import Image from 'next/image'
import {ChevronDown} from 'lucide-react'
import type { ResultGroup } from '@/content/people'

function choices(values:(number|null)[]){
  return [...new Set(values)].filter((v):v is number=>v!==null).sort((a,b)=>a-b)
}

export default function Results({groups}:{groups:ResultGroup[]}){
  const [active,select]=useState(0)
  const [shown,display]=useState(0)
  const current=groups[shown]
  const section=useAchievement(current.id)
  useEffect(()=>{
    if(shown===active)return
    const timer=window.setTimeout(()=>display(active),reduced()?0:220)
    return ()=>window.clearTimeout(timer)
  },[active,shown])
  const group=groups[active]
  const grades=choices(groups.map(g=>g.grade))
  const years=choices(groups.filter(g=>!group.grade||group.grade===g.grade).map(g=>g.year)).reverse()
  function change(grade:number|null,year:number|null){
    const i=groups.findIndex(g=>g.grade===grade && g.year===year)
    if(i>=0){select(i);return}
    const candidates=groups.filter(g=>grade?g.grade===grade:g.year===year)
    candidates.sort((a,b)=>(b.year??0)-(a.year??0))
    if(candidates.length)select(groups.indexOf(candidates[0]))
  }
  return <section ref={section} className="results band" id="results" aria-labelledby="result-heading">
    <div className="achievement-stage"><div className="inner">
      <div className="result-top">
        <div>
          <p className="eyebrow">{group.status==='demo'?'Demonstration results':'Student results'}</p>
          <h2 id="result-heading">Top <em>positions.</em></h2>
        </div>
        <div className="filters">
          <label>Class
            <select value={group.grade??''} onChange={e=>change(Number(e.target.value)||null,e.target.value?group.year:null)}>
              {groups.some(g=>!g.grade)&&<option value="">Unconfirmed</option>}
              {grades.map(grade=><option key={grade} value={grade}>Class {grade}</option>)}
            </select><ChevronDown size={17}/>
          </label>
          <label>Academic year
            <select value={group.year??''} onChange={e=>change(group.grade,Number(e.target.value)||null)}>
              {!group.year&&<option value="">Unconfirmed</option>}
              {years.map(year=><option key={year} value={year}>{year}</option>)}
            </select><ChevronDown size={17}/>
          </label>
        </div>
      </div>
      <div aria-live="polite" aria-atomic="true" aria-busy={active!==shown} className="honours">
        <ol className="podium" key={current.id} data-leaving={active!==shown}>
          {current.students.map(({name,marks,photo,position})=>
            <li className={'rank rank-'+position} key={position}>
              <div className="rank-photo" onPointerMove={aim} onPointerLeave={release}>
                <div className="arch"><Image draggable={false} loading="eager" fetchPriority="low" unoptimized
                  src={photo} alt="" width={368} height={460}/></div>
                <span>{position}<sup>{['st','nd','rd'][position-1]}</sup></span>
              </div>
              <div className="score">
                <h3>{name}</h3>
                <p><b className="sr-only">{marks}</b><b aria-hidden="true" data-marks={marks}>{marks}</b> <span>/ {current.total}</span></p>
              </div>
              <strong>{(marks/current.total*100).toFixed(2)}%</strong>
            </li>
          )}
        </ol>
        {current.status==='demo'&&<p className="fine result-note">Sample marks and fictional student portraits.
          <span style={{visibility:current.grade===null?'visible':'hidden'}}>Class and academic year are awaiting confirmation.</span></p>}
      </div>
    </div></div>
  </section>
}

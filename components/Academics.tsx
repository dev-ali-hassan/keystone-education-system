'use client'
import {useState} from 'react'
import type { Site } from '@/content/site'
import Diagram from './Diagram'

export default function Academics({programs,subjects,demo}:Pick<Site,'programs'|'subjects'>&{demo:boolean}){
  const [index,select]=useState(0)
  const program=programs[index]
  function change(i:number){
    const next=(i+programs.length)%programs.length
    select(next)
    document.getElementById('grade-'+next)?.focus()
  }
  return <section className="academic band" id="academics" aria-labelledby="program-title">
    <div className="inner">
      <div className="academic-top">
        <div>
          <p className="eyebrow">Academics</p>
          <h2 id="program-title">Choose your <em>class.</em></h2>
          <p className="body-copy">Explore what you’ll study in each year, from middle school to higher secondary.</p>
        </div>
        <div role="tablist" aria-label="Class" className="class-tabs">
            <span className="chosen" aria-hidden="true" style={{transform:'translateX(calc('+index+' * 100%))'}}/>
          {programs.map(({grade},i)=><button key={grade} role="tab" aria-label={'Class '+String(grade).padStart(2,'0')}
            aria-selected={i===index} id={'grade-'+i} aria-controls="course"
            tabIndex={i===index?0:-1} onClick={()=>select(i)}
            onKeyDown={e=>{
              const positions:Record<string,number>={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:programs.length-1}
              if(e.key in positions){ e.preventDefault(); change(positions[e.key]) }
            }}>{String(grade).padStart(2,'0')}</button>)}
        </div>
      </div>
      <div role="tabpanel" tabIndex={0} id="course" aria-labelledby={'grade-'+index} className="course">
        <figure className="instrument" data-index={index}>
          <div className="engraving" aria-hidden="true"/>
          <Diagram grade={program.grade}/>
          <figcaption><span>Fig. 0{index+1}</span> <em key={index}>{program.object}</em></figcaption>
        </figure>
        <div className="program-stack">
        {programs.map((course,i)=><div key={course.grade} aria-hidden={i!==index} className="program-copy">
          <p className="level">{course.level}</p>
          <h3>Class {course.grade}</h3>
          <p className="body-copy">{course.description}</p>
          <h4>Available subjects</h4>
          <ul>{course.subjects.map(id=><li key={id}>{subjects[id]}</li>)}</ul>
          {demo && <p className="fine">Sample subject list. Availability is awaiting confirmation.</p>}
        </div>)}
        </div>
      </div>
    </div>
  </section>
}

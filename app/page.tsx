import Header from '@/components/Header'
import Hero from '@/components/Hero'
import { getSite } from '@/content/site'
import Image from 'next/image'
import Statistics from '@/components/Statistics'
import Academics from '@/components/Academics'
import Faculty from '@/components/Faculty'
import Results from '@/components/Results'
import Life from '@/components/Life'
import Contact from '@/components/Contact'
import './sections.css'
import './motion.css'
import './exhibition.css'
import './stories.css'
import './refinement.css'
import './ending.css'

export default function Home() {
  const {identity, about, programs, subjects, teaching, faculty, results, gallery, hours, location, mode} = getSite()
  return <>
    <a className="skip-link" href="#about">Skip to content</a>
    <Header name={identity.name} />
    <main>
      <Hero identity={identity}>
      <section className="about band" id="about" aria-labelledby="story">
        <div className="inner">
          <div className="story">
            <div>
              <p className="eyebrow">About Keystone</p>
              <h2 id="story">{about.title}<br/><em>{about.emphasis}</em></h2>
              {about.paragraphs.map(p=><p key={p} className="body-copy">{p}</p>)}
            </div>
            <figure>
              <div className="picture"><Image src={teaching.src} width={1536} height={1024} alt={teaching.alt}
                style={{objectPosition:teaching.focus}} sizes="(max-width:800px) 90vw,48vw"/></div>
              {teaching.origin==='generated'&&<figcaption className="fine">An evening lesson · Generated illustration</figcaption>}
            </figure>
          </div>
          <div className="facts"><Statistics items={about.statistics}/>
          {mode==='demo'&&<p className="fine status">Preview figures and academy details are awaiting confirmation.</p>}</div>
        </div>
      </section>
      <Academics programs={programs} subjects={subjects} demo={mode==='demo'}/>
      </Hero>
      <Faculty people={faculty} note={about.facultyNote}/>
      <Results groups={results}/>
      <Life photos={gallery}/>
      <Contact hours={hours} location={location} identity={identity} mode={mode}/>
    </main>
  </>
}

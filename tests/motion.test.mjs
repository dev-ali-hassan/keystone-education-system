import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera, Scene, Vector3} from 'three'
import {PaperPath, Response,coverProgress} from '../components/scene/folio.ts'
import {PaperStrip} from '../components/scene/paperStrip.ts'
import {science} from '../components/scene/instruments.ts'

test('The damped pointer has the same response at 30 and 120 Hz',()=>{
  const follow=hz=>{
    const r=new Response()
    for(let i=0;i<hz/2;i++)r.step(i<hz/5?1:-1,1/hz,13)
    return r.value
  }
  assert(Math.abs(follow(60)-follow(120))<1e-6)
  assert(Math.abs(follow(30)-follow(120))<1e-6)
})

test('The cover has a lead-in, a bounded rotation rate and a fully open hold',()=>{
  assert.equal(coverProgress(.16),0)
  assert.equal(coverProgress(1.45),1)
  for(let t=0;t<1.5;t+=.01){
    const delta=coverProgress(t+.15)-coverProgress(t)
    assert(delta>=0 && delta<.14)
    assert(Math.abs(coverProgress(t)+coverProgress(1.63-t)-1)<1e-7)
  }
})

test('Paper cross sections retain breadth and the cut edges have finite normals',()=>{
  const path=new PaperPath(),strip=new PaperStrip(176,10)
  for(const width of [360,768,801,1280,1920,2560])for(const wind of [-1.8,0,1.8]){
    const phone=width<=800
    const w=phone?Math.min(63,width*.103):Math.min(112,width*.065)
    path.layout(w,width*.604,1420,width,1456,2410,2900,.5,.4,wind,22)
    const length=path.measure()
    strip.deform(path,length,w,phone,22,wind,.4,1)
    assert(strip.vertices.array.every(Number.isFinite))
    const {ruling,normal,uv}=strip.geometry.attributes
    for(let r=0;r<=176;r++){
      const i=r*13
      const a=new Vector3().fromBufferAttribute(ruling,i+1),b=new Vector3().fromBufferAttribute(ruling,i+11)
      assert(Math.abs(a.distanceTo(b)/w-1)<.022)
      assert(Math.hypot(a.x-b.x,a.y-b.y)>.29*w)
      assert(Math.abs(new Vector3().fromBufferAttribute(normal,i+6).length()-1)<.001)
      assert(Math.abs(uv.getY(i)-length*r/(176*8*w))<1e-5)
    }
  }
  strip.geometry.dispose()
})

test('The suspended centreline keeps its material length through extension and reversal',()=>{
  const path=new PaperPath(),strip=new PaperStrip(352,10)
  const w=98
  path.layout(w,866,1550,1440,1740,2750,3210,0,0,.6,1)
  const total=path.measure()
  const cache=new Map()
  for(const f of [.005,.04,.13,.39,.8,1,.8,.39,.13,.04,.005]){
    const length=f*total
    strip.deform(path,length,w,false,1,.6,0,f===1?1:0)
    const {station}=strip.geometry.attributes
    const a=new Vector3(),b=new Vector3()
    a.fromBufferAttribute(station,6)
    assert(a.distanceTo(path.start)<.001)
    for(let i=1;i<=352;i++){
      b.fromBufferAttribute(station,i*13+6)
      assert(Math.abs(a.distanceTo(b)-length/352)<.0005)
      a.copy(b)
    }
    if(cache.has(f))assert.deepEqual(cache.get(f),strip.vertices.array)
    else cache.set(f,strip.vertices.array.slice())
  }
  strip.geometry.dispose()
})

test('Arc length increases along the ribbon in either scroll direction',()=>{
  const path=new PaperPath(),p=new Vector3()
  for(const width of [360,768,801,1280,1920,2560])for(const wind of [-1.8,0,1.8]){
    const w=Math.min(144,width*.087)
    path.layout(w,width*.58,1420,width,1456,2410,2700,.5,.4,wind,22)
    const total=path.measure()
    let previous=-1
    for(let i=0;i<=512;i++){
      const t=path.parameter(i*total/512)
      assert(t>previous)
      path.sample(t,p)
      assert(Number.isFinite(p.length()))
      if(i===0)assert(p.equals(path.start))
      previous=t
    }
    assert(Math.abs(previous-path.segments)<.001)
  }
})

test('All five assemblies have finite vertices, including the rods and cables',()=>{
  const camera=new PerspectiveCamera(26,1.6,.5,90)
  const scene=new Scene()
  const holder={dataset:{index:'0'},getBoundingClientRect:()=>({top:120,left:90,width:520,height:465})}
  globalThis.window={scrollY:0}
  const exhibit=science(scene,false,holder)
  try{
    exhibit.measure()
    for(let i=0;i<5;i++){
      holder.dataset.index=String(i)
      exhibit.update(camera,1440,900,0,i,0,0,true)
      let meshes=0
      scene.traverseVisible(node=>{
        if(!node.isMesh)return
        meshes++
        for(const attribute of Object.values(node.geometry.attributes)){
          assert(attribute.array.every(Number.isFinite))
        }
      })
      assert(meshes>0)
    }
  }finally{
    exhibit.dispose()
    delete globalThis.window
  }
})

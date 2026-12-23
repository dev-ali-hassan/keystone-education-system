import * as THREE from 'three'

// A spring follows *velocity*, not position. The layout always travels with
// the document. The amount of bend lags a flick and settles after it stops.
export class Response {
  value=0
  speed=0
  step(target:number,dt:number,omega:number) {
    const e=Math.exp(-omega*dt)
    const b=this.speed+omega*(this.value-target)
    this.value=target+(this.value-target+b*dt)*e
    this.speed=e*(this.speed-b*omega*dt)
    return this.value
  }
}

export const clamp=THREE.MathUtils.clamp
export const smooth=THREE.MathUtils.smoothstep

// Integrate a trapezoidal velocity profile. Most of the opening has a
// constant angular speed, with equal ramps at either end for reversing.
export function coverProgress(t:number) {
  const x=clamp((t-.18)/1.27,0,1), ramp=.14
  const start=(v:number)=>v*v/(2*ramp*(1-ramp))
  return x<ramp?start(x):x>1-ramp?1-start(1-x):(x-.5*ramp)/(1-ramp)
}
type V=THREE.Vector3

// A sequence of cubic arcs sharing derivatives. Coordinates live in the
// document's projection plane. The third coordinate is lift towards the eye.
export class PaperPath {
  private points=Array.from({length:26},()=>new THREE.Vector3())
  count=0
  readonly start=this.points[0]
  readonly arcLengths=new Float32Array(385)

  private add(x:number,y:number,z:number){
    this.points[this.count++].set(x,y,z)
  }
  layout(w:number,rootX:number,rootY:number,width:number,about:number,academics:number,
    course:number,px:number,py:number,wind:number,time:number){
    const phone=width<=800
    const d=academics-about
    const sway=(.068*Math.sin(.81*time)+wind*.14+px*.103)*w
    const lift=w*(1+.073*Math.sin(.59*time+1)+py*.09)
    const grid=Math.min(width,1782)
    const column=(x:number)=>width*.5+grid*(x-.5)
    this.count=0
    this.add(rootX,rootY,0)
    const reach=Math.max((phone?1.16:1.7)*w,about-rootY)
    this.add(rootX+.028*w,rootY+.70*reach,-.074*w)
    const arc=(x:number,y:number,z:number,k=0)=>this.add(column(x)+sway*k,about+y*d,z*lift)
    const point=(x:number,y:number,z:number)=>this.add(column(x),y,z*lift)
    if(phone){
      arc(.826,-.075,.30)
      arc(.851,.102,.75,.37)
      arc(.876,.279,1.2,.74)
      arc(.94,.358,.44,.32)
      arc(.906,.489,-.28,.24)
      arc(.872,.62,-1,.16)
      arc(.822,.633,.19,-.29)
      arc(.873,.784,.76,-.17)
      arc(.924,.935,1.33,-.05)
      point(.952,academics+1.12*w,.16)
      point(.703,academics+1.06*w,-.28)
      point(.454,academics+1*w,-.72)
      point(.336,academics-.055*w,.52)
      point(.118,academics+1.02*w,.68)
    }else{
      // The top of the strip hangs in free space. A high sweeping shoulder
      // reaches around the photograph and descends toward the instrument.
      arc(.532,.054,-.69,.17)
      arc(.546,.19,.29,.6)
      arc(.56,.326,1.27,1.03)
      arc(.686,.326,1.49,.5)
      arc(.636,.461,.15,.22)
      arc(.586,.596,-1.19,-.06)
      arc(.484,.554,-1.29,-.5)
      arc(.486,.667,.08,-.24)
      arc(.488,.78,1.45,.02)
      arc(.552,.845,.74,.46)
      arc(.465,.952,-.16,.16)
      arc(.378,1.059,-1.06,-.14)
      point(.315,academics+.179*(course-academics),-.62)
      point(.305,academics+.48*(course-academics),-.18)
      point(.295,academics+.781*(course-academics),.26)
      point(.402,course+.39*w,.32)
      point(.283,course+.15*w,-.16)
    }
  }
  get segments(){return (this.count-1)/3}
  sample(t:number,v:V){
    const section=Math.min(this.segments-1,Math.floor(t))
    const i=3*section,s=t-section,r=1-s
    v.copy(this.points[i]).multiplyScalar(r*r*r)
      .addScaledVector(this.points[i+1],3*r*r*s)
      .addScaledVector(this.points[i+2],3*r*s*s)
      .addScaledVector(this.points[i+3],s*s*s)
  }
  // Map progress to the material's arc length. A short, highly curved
  // fold now receives the same number of vertices per centimetre as a run.
  private readonly samplePoint=new THREE.Vector3()
  private readonly before=new THREE.Vector3()
  measure(){
    this.before.copy(this.start)
    let sum=0
    for(let i=1;i<=this.segments*48;i++){
      this.sample(i/48,this.samplePoint)
      sum+=this.before.distanceTo(this.samplePoint)
      this.arcLengths[i]=sum
      this.before.copy(this.samplePoint)
    }
    return sum
  }
  parameter(length:number){
    let l=0,r=this.segments*48
    const a=this.arcLengths
    while(r-l>1){
      const i=(r+l)>>1
      if(a[i]<length)l=i
      else r=i
    }
    return (l+clamp((length-a[l])/(a[r]-a[l]||1),0,1))/48
  }
}

import * as THREE from 'three'
import type {PaperPath} from './folio'

const {smoothstep:smooth,clamp}=THREE.MathUtils
const vector=()=>new THREE.Vector3()
const edgeStock=.00134

// Arc lengths are material coordinates. Sample them before applying the
// travelling disturbance, so printed marks cannot swim with the breeze.
export class PaperStrip {
  readonly vertices:THREE.InterleavedBuffer
  readonly geometry:THREE.PlaneGeometry
  private stations:THREE.Vector3[]
  private spans:THREE.Vector3[]
  private samples:Float32Array
  private twist:Float32Array
  private tangents:THREE.Vector3[]
  private previous=vector()
  private carried=vector()
  private axis=vector()
  private transverse=vector()
  private normal=vector()
  private rotation=new THREE.Quaternion()
  private positions:Float32Array
  private pitch:number
  private delta=vector()
  private bends:Float32Array

  private readonly rows:number
  private readonly cols:number
  constructor(rows:number,cols:number){
    this.rows=rows
    this.cols=cols
    this.pitch=cols+3
    this.stations=Array.from({length:rows+1},vector)
    this.spans=Array.from({length:rows+1},vector)
    this.tangents=Array.from({length:rows+1},vector)
    this.samples=new Float32Array(rows+1)
    this.bends=new Float32Array(rows+1)
    this.twist=new Float32Array(rows+1)
    this.positions=new Float32Array((rows+1)*this.pitch*3)
    // One additional ruling on either side forms the two thin cut edges.
    const geometry=this.geometry=new THREE.PlaneGeometry(1,1,cols+2,rows)
    const stream=this.vertices=new THREE.InterleavedBuffer(new Float32Array((rows+1)*this.pitch*13),13)
    stream.setUsage(THREE.DynamicDrawUsage)
    geometry.setAttribute('station',new THREE.InterleavedBufferAttribute(stream,4,0))
    geometry.setAttribute('ruling',new THREE.InterleavedBufferAttribute(stream,4,4))
    geometry.setAttribute('normal',new THREE.InterleavedBufferAttribute(stream,3,8))
    geometry.setAttribute('uv',new THREE.InterleavedBufferAttribute(stream,2,11))
  }

  deform(path:PaperPath,length:number,w:number,phone:boolean,time:number,wind:number,py:number,last:number){
    const {rows,cols,pitch,stations,spans,positions,samples,twist,previous,carried,tangents,rotation,axis,transverse,normal}=this
    const data=this.vertices.array
    const ds=length/rows
    // The guide is an art-directed rest shape. Deflect the free end in
    // depth and let scroll velocity load the long unsupported spans.
    for(let r=0;r<=rows;r++){
      const u=samples[r]=path.parameter(ds*r)
      const p=stations[r]
      path.sample(u,p)
      const d=r*ds/w,loose=smooth(d,.08,2.25)
      const tip=smooth(d,length/w-1.88,length/w)*(1-last)
      const load=wind*Math.exp(-.093*d)
      const flutter=.027*Math.sin(d*.61-time*.87)
      p.x+=loose*w*(phone?.53:1)*(flutter+.104*load)
      p.z+=loose*w*(.095*load*(1-.24*d)+tip*(.57+flutter+.12*wind)+.038*py)
    }
    // Discrete elastic rod. Diffuse changes in heading in both directions
    // over a fixed material distance. Integrate unit segments from the
    // pinned end: the centre cannot stretch when the tip is bent.
    const {delta,bends}=this
    const decay=Math.exp(-ds/(.18*w))
    for(let i=1;i<=rows;i++){
      const heading=tangents[i].subVectors(stations[i],stations[i-1]).normalize()
      if(i>1)heading.lerp(tangents[i-1],decay).normalize()
    }
    for(let i=rows-1;i>0;i--)tangents[i].lerp(tangents[i+1],decay).normalize()
    for(let i=1;i<=rows;i++)stations[i].copy(stations[i-1]).addScaledVector(tangents[i],ds)
    // Transport an orthonormal frame along the sheet. The camera-facing
    // reference sets only a target bank, never a per-frame lookAt.
    previous.set(0,1,0)
    carried.set(1,0,0)
    let unwrapped=0
    for(let r=0;r<=rows;r++){
      const direction=tangents[r].subVectors(stations[Math.min(rows,r+1)],stations[Math.max(0,r-1)]).normalize()
      carried.applyQuaternion(rotation.setFromUnitVectors(previous,direction))
      previous.copy(direction)
      spans[r].copy(carried)
      const u=samples[r],d=r*ds/w
      let bank=Math.atan2(carried.z,carried.x*direction.y-carried.y*direction.x)
      bank+=2*Math.PI*Math.round((unwrapped-bank)/(2*Math.PI))
      unwrapped=bank
      const bankTarget=phone?
        .93*smooth(u,.28,1.24)-1.84*smooth(u,1.44,2.36)+1.71*smooth(u,2.47,3.64)-1.02*smooth(u,3.75,4.87):
        -.74*smooth(u,.10,.83)+1.79*smooth(u,.86,1.76)-1.98*smooth(u,1.9,2.81)
        +1.47*smooth(u,3.03,3.76)-1.37*smooth(u,4.11,4.89)+1.19*smooth(u,5.08,5.95)
      const free=smooth(d,0,1.87)
      const end=smooth(d,length/w-1.64,length/w)*(1-last)
      twist[r]=free*(bank+bankTarget+.038*Math.sin(.66*time-d*.62)+.067*py+.09*wind+end*.16)
    }
    // Bidirectional curvature limit in material space. A short segment
    // cannot take up an entire turn when the free tip changes direction.
    const maxDelta=.94*ds/w
    for(let i=1;i<=rows;i++)twist[i]=clamp(twist[i],twist[i-1]-maxDelta,twist[i-1]+maxDelta)
    for(let i=rows-1;i>=0;i--)twist[i]=clamp(twist[i],twist[i+1]-maxDelta,twist[i+1]+maxDelta)

    let k=0
    for(let r=0;r<=rows;r++){
      const p=stations[r],dir=tangents[r]
      const span=spans[r].applyQuaternion(rotation.setFromAxisAngle(dir,twist[r]))
      normal.crossVectors(span,dir).normalize()
      const d=r*ds/w,free=smooth(d,0,1.64)
      // Paper resists forming a saddle. Relax cross-grain camber at
      // longitudinal bends, and retain a small curl on flatter stretches.
      delta.subVectors(tangents[Math.min(rows,r+1)],tangents[Math.max(0,r-1)]).multiplyScalar(w/(2*ds))
      bends[r]=delta.dot(normal)
      const bow=free*(.39-.58*smooth(samples[r],.8,2.07)+.46*smooth(samples[r],2.6,3.4)
        -.52*smooth(samples[r],4.3,5.7))/(1+2*delta.length())
      const cast=Math.atan2(-dir.x,dir.y)
      for(let j=0;j<pitch;j++){
        const x=clamp((j-1)/cols,0,1),b=x-.5
        const cut=j===0||j===pitch-1
        // Circular transverse section, with the length along its arc kept
        // equal to the unrolled breadth. Use the series near zero curvature.
        const a=bow*b
        const along=b*w*(1-a*a/6+a**4/120)
        const fibre=(x===0||x===1)?free*.027*Math.sin(.726*d*w+3*x):0
        const lift=w*(b*a*(.5-a*a/24)-(cut?edgeStock*free:0))
        const dx=span.x*(along+fibre)+normal.x*lift
        const dy=span.y*(along+fibre)+normal.y*lift
        const dz=span.z*(along+fibre)+normal.z*lift
        const v=3*(r*pitch+j)
        positions[v]=p.x+dx;positions[v+1]=p.y+dy;positions[v+2]=p.z+dz
        data[k]=p.x;data[k+1]=p.y;data[k+2]=p.z;data[k+3]=cast
        data[k+4]=dx;data[k+5]=dy;data[k+6]=dz;data[k+7]=cut?1:clamp(bends[r]*.18,-.4,.4)
        data[k+11]=x;data[k+12]=d/8
        k+=13
      }
    }
    // The lighting normal comes from both deformed tangents, including
    // shear from the twisting ruling and the changing transverse curl.
    for(let r=0;r<=rows;r++)for(let j=0;j<pitch;j++){
      const i=r*pitch+j,v=i*3
      const lo=r===0?v:v-3*pitch,hi=r===rows?v:v+3*pitch
      axis.set(positions[hi]-positions[lo],positions[hi+1]-positions[lo+1],positions[hi+2]-positions[lo+2])
      const l=j<=1?v:v-3,h=j>=pitch-2?v:v+3
      transverse.set(positions[h]-positions[l],positions[h+1]-positions[l+1],positions[h+2]-positions[l+2])
      normal.crossVectors(transverse,axis).normalize()
      if(j===0||j===pitch-1)normal.copy(spans[r]).multiplyScalar(j===0?-1:1)
      normal.toArray(data,i*13+8)
    }
    this.vertices.needsUpdate=true
  }
}

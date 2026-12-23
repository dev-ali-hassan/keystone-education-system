import * as THREE from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const vertexShader=/* glsl */`
  attribute float alloy;
  uniform vec3 pivot;
  varying vec3 n, eye, p;
  varying float metal;
  void main(){
    metal=alloy;
    vec4 v=modelViewMatrix*vec4(position,1.);
    // Cancel the off-axis frustum shift at the display stand. Preserve
    // perspective across its local depth, even several viewports down.
    vec3 local=v.xyz-pivot;
    eye=-local-vec3(0.,0.,pivot.z);
    v.xy+=pivot.xy*local.z/pivot.z;
    n=normalMatrix*normal;
    p=position;
    gl_Position=projectionMatrix*v;
  }
`
const fragmentShader=/* glsl */`
  varying vec3 n,eye,p;
  varying float metal;
  float strip(float a,float width){return exp(-a*a/(width*width));}
  void main(){
    vec3 N=normalize(n),V=normalize(eye),R=reflect(-V,N);
    vec3 brass=vec3(.95,.68,.33);
    vec3 cobalt=vec3(.036,.136,.347);
    vec3 pearl=vec3(.89,.9,.96);
    vec3 base=metal<.5?brass:metal<1.5?cobalt:pearl;
    float key=dot(N,normalize(vec3(-.56,.79,.48)))*.5+.5;
    float edge=pow(1.-clamp(dot(N,V),0.,1.),3.);
    float horizon=strip(R.y+.23,.138);
    float top=strip(R.y-.75,.13);
    float softbox=strip(R.x+.46,.215)*smoothstep(-.2,.4,R.y);
    float side=strip(R.x-.9,.067);
    float env=.23+.49*smoothstep(-.16,.39,R.y)+.24*strip(R.y+.64,.25);
    float spec=top*.48+softbox*.78+side*.78+strip(R.z+.4,.08)*.28;
    vec3 dielectric=base*(.19+.79*key)+vec3(.72,.84,1.)*(.24*env+.5*spec+edge*.44);
    vec3 polished=base*(env-horizon*.16+spec*.62+.14*key)+vec3(.45,.38,.29)*(spec+.37*edge);
    vec3 color=mix(polished,dielectric,smoothstep(.1,.65,metal));
    color+=vec3(.9,.98,1.)*pow(max(dot(R,normalize(vec3(-.45,.73,.5))),0.),42.)*.87;
    float grain=fract(sin(dot(p.xy,vec2(74.9,173.7)))*43422.1);
    color+=.024*(grain-.5);
    gl_FragColor=vec4(color,1.);
  }
`

const pi=Math.PI
const gold=0,blue=1,ivory=2
const Y=new THREE.Vector3(0,1,0)
type XYZ=[number,number,number]
type Geometry=THREE.BufferGeometry
const v=(x:number,y:number,z:number):XYZ=>[x,y,z]

// All fixed components of a moving assembly share one indexed draw.
function instrument(which:number,material:THREE.ShaderMaterial,compact:boolean){
  const detail=compact?20:32
  const root=new THREE.Group()
  const pending:Geometry[]=[]
  function part(g:Geometry,tone:number,at:XYZ=[0,0,0],angles:XYZ=[0,0,0]){
    if(angles[0])g.rotateX(angles[0])
    if(angles[1])g.rotateY(angles[1])
    if(angles[2])g.rotateZ(angles[2])
    g.translate(...at)
    g.deleteAttribute('uv')
    g.setAttribute('alloy',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(tone),1))
    if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
    pending.push(g)
  }
  function ball(r:number,tone:number,at:XYZ=[0,0,0]){
    part(new THREE.SphereGeometry(r,detail,detail*.75),tone,at)
  }
  function ring(r:number,radius:number,tone:number,tilt:XYZ=[0,0,0],at:XYZ=[0,0,0]){
    part(new THREE.TorusGeometry(r,radius,10,detail*3),tone,at,tilt)
  }
  function rod(a:XYZ,b:XYZ,r:number,tone=gold){
    const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b)
    const delta=end.clone().sub(start)
    const tube=new THREE.CylinderGeometry(r,r,delta.length(),12)
    tube.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y,delta.normalize()))
    part(tube,tone,v(...start.lerp(end,.5).toArray()))
  }
  const motions:((t:number)=>void)[]=[]
  function pack(){
    if(!pending.length)return
    const geo=mergeGeometries(pending)
    pending.forEach(g=>g.dispose());pending.length=0
    const mesh=new THREE.Mesh(geo,material)
    root.add(mesh)
    return mesh
  }
  if(which===0){
    // Armillary sphere. The brass meridian carries engraved five-degree
    // ticks, while the ecliptic and celestial equator rotate independently.
    ring(.905,.023,gold)
    ring(.835,.012,gold)
    for(let i=0;i<72;i++){
      const a=pi*i/36,x=Math.sin(a),y=Math.cos(a)
      part(new THREE.BoxGeometry(i%3?.009:.023,.063,.014),i%3?gold:blue,[x*.873,y*.873,0],[0,0,-a])
    }
    rod([0,-1.06,0],[0,1.06,0],.021)
    for(const sign of [-1,1]){
      ball(.068,gold,[0,sign*.97,0])
      ball(.046,blue,[0,sign*1.06,0])
    }
    const meridian=pack()!
    meridian.rotation.z=-.38
    ball(.354,blue)
    ring(.355,.011,gold,[1.57,0,-.38])
    for(const i of [-1,1])ring(.302,.005,gold,[1.57,0,-.38],[.068*i,.17*i,0])
    ring(.775,.014,gold,[.97,0,.44])
    ring(.796,.009,gold,[.97,0,.44])
    ball(.103,ivory,[.709,.332,0])
    const globe=pack()!
    motions.push(t=>{globe.rotation.y=.68*Math.sin(t*.36)})
    ring(.673,.022,gold,[.28,1.1,0])
    ring(.665,.009,gold,[.28,-.6,0])
    ring(1.005,.012,blue,[1.17,0,-.17])
    ball(.064,gold,[-.99,.17,0])
    const orbit=pack()!
    motions.push(t=>{orbit.rotation.y=.48*Math.sin(t*.58)})
  }else if(which===1){
    // Newton's cradle, with alternating terminal swings.
    part(new RoundedBoxGeometry(1.86,.14,.94,3,.06),blue,[0,-.605,0])
    part(new RoundedBoxGeometry(1.765,.025,.85,2,.012),gold,[0,-.527,0])
    for(const s of [-1,1]){
      for(const x of [-.77,.77]){
        rod([x,-.55,s*.37],[x,.70,s*.37],.034)
        ball(.054,gold,[x,.7,s*.37])
      }
      rod([-.77,.7,s*.37],[.77,.7,s*.37],.034)
    }
    part(new RoundedBoxGeometry(1.714,.022,.802,2,.009),blue,[0,-.51,0])
    pack()
    for(let i=-2;i<=2;i++){
      for(const z of [-.37,.37])rod([0,0,z],[0,-.86,0],.005,blue)
      ball(.139,i===0?gold:blue,[0,-1,0])
      ball(.027,gold,[0,-.849,0])
      const bob=pack()!
      bob.position.set(i*.279,.70,0)
      if(Math.abs(i)===2)motions.push(t=>{bob.rotation.z=i>0?Math.max(0,.48*Math.sin(3.2*t)):Math.min(0,.48*Math.sin(3.2*t))})
    }
    root.rotation.set(.27,-.42,0)
  }else if(which===2){
    // A hexagonal carbon ring with six bonded hydrogens.
    const polar=(i:number,r:number)=>v(Math.cos(i*pi/3)*r,Math.sin(i*pi/3)*r,0)
    for(let i=0;i<6;i++){
      ball(.179,blue,polar(i,.57));ball(.108,ivory,polar(i,1))
      rod(polar(i,.57),polar(i+1,.57),.044)
      rod(polar(i,.57),polar(i,1),.034)
    }
    ring(.274,.014,gold)
    root.rotation.set(-.53,.38,.35)
  }else if(which===3){
    // Two polarised oscillations around a common direction of travel.
    for(let axis=0;axis<2;axis++){
      const line=[]
      for(let i=0;i<=96;i++){
        const x=i/48-1,y=Math.sin(i*pi/24)*.47
        const p=axis?v(x,0,y):v(x,y,0)
        line.push(new THREE.Vector3(...p))
        if(i%4===0&&i%24)rod([x,0,0],p,.009,axis?gold:blue)
      }
      part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line),100,.036,10,false),axis?gold:blue)
    }
    rod([-1.06,0,0],[1.06,0,0],.011)
    root.rotation.set(.68,-.48,.54)
    motions.push(t=>{root.rotation.x=.82+Math.sin(t*.91)*.48})
  }else{
    // A trefoil, with an inlaid gold thread running along its surface.
    part(new THREE.TorusKnotGeometry(.537,.153,172,20,2,3),blue)
    const guide=[]
    for(let j=0;j<=180;j++){
      const a=j*pi/45,b=a*1.5,r=.2685*(2+Math.cos(b))
      guide.push(new THREE.Vector3(r*Math.cos(a),r*Math.sin(a),.2685*Math.sin(b)))
    }
    const path=new THREE.CatmullRomCurve3(guide)
    const normal=path.computeFrenetFrames(180,true).normals
    const points=normal.map((n,i)=>path.getPointAt(i/180).addScaledVector(n,.154))
    part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),190,.012,8,true),gold)
    root.rotation.z=.43
    motions.push(t=>{root.rotation.y=.48*Math.sin(t*.64)})
  }
  pack()
  return {root,motions}
}

export function science(scene:THREE.Scene, compact:boolean, holder:HTMLElement) {
  const pivot=new THREE.Vector3()
  const mat=new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms:{pivot:{value:pivot}}})
  const models=new Map<number,ReturnType<typeof instrument>>()
  const stage=new THREE.Group()
  scene.add(stage)
  let selected=-1,since=0,x=0,y=0,r=1
  const start=new Map<number,{amount:number,offset:number}>()
  function prepare(target:number){
    if(!models.has(target)){
      const made=instrument(target,mat,compact)
      made.root.visible=false
      stage.add(made.root)
      models.set(target,made)
    }
  }
  function measure(){
    const rect=holder.getBoundingClientRect()
    x=rect.left+rect.width*.49
    y=rect.top+window.scrollY+rect.height*.476
    r=Math.min(rect.width,rect.height)*.405
  }
  function update(camera:THREE.PerspectiveCamera,width:number,height:number,scroll:number,time:number,mx:number,my:number,paused:boolean){
    if(y-scroll>height+r*1.4 || y-scroll< -r*1.4){stage.visible=false;return}
    stage.visible=true
    const target=Number(holder.dataset.index||0)
    if(selected!==target){
      since=selected<0?time-1:time
      selected=target
      prepare(target)
      for(const [i,{root}] of models){
        start.set(i,root.visible?{amount:root.scale.x**(1/.78),offset:root.position.x}:{amount:0,offset:.77})
      }
    }
    const progress=paused?1:THREE.MathUtils.smoothstep(time-since,0,.77)
    const z=5.3,unit=2*z*Math.tan(camera.fov*Math.PI/360)/height
    stage.position.copy(camera.position)
    stage.quaternion.copy(camera.quaternion)
    stage.translateZ(-z)
    pivot.set((x-width*.5)*unit,(height*.5*(1+camera.projectionMatrix.elements[9])+scroll-y)*unit,-z)
    stage.translateX(pivot.x)
    stage.translateY(pivot.y)
    stage.scale.setScalar(unit*r)
    stage.rotateX(.16+my*.12)
    stage.rotateY(.16*Math.sin(.52*time)+mx*.24)
    for(const [i,model] of models){
      const initial=start.get(i)
      if(!initial)continue
      const active=i===selected
      const amount=active?THREE.MathUtils.smoothstep(progress,initial.amount?0:.255,1):
        THREE.MathUtils.smoothstep(progress,0,.615)
      const part=THREE.MathUtils.lerp(initial.amount,active?1:0,amount)
      model.root.visible=part>.001
      if(!model.root.visible)continue
      model.root.scale.setScalar(Math.pow(part,.78))
      model.root.position.x=THREE.MathUtils.lerp(initial.offset,active?0:-.77,amount)
      model.motions.forEach(move=>move(time))
    }
  }
  return {measure,update,prepare,dispose:()=>mat.dispose()}
}

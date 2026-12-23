import * as THREE from 'three'

// Both sides of a leaf share one atlas. The left illustration is sampled
// from the reverse face, so the print reads correctly throughout the turn.
function printAtlas(){
  const canvas=document.createElement('canvas')
  const scale=window.innerWidth<750 ? .64 : 1
  canvas.width=1600*scale
  canvas.height=1110*scale
  const ctx=canvas.getContext('2d')!
  ctx.scale(scale,scale)
  const blue='#143765',gold='#b08344',fine='#7793ac',ink='#294873'
  ctx.fillStyle='#fffcf1'
  ctx.fillRect(0,0,1600,1110)
  function text(value:string,x:number,y:number,size:number,color=blue,italic=false){
    ctx.fillStyle=color
    ctx.font=(italic?'italic ':'')+size+'px Georgia, serif'
    ctx.fillText(value,x,y)
  }
  function line(x:number,y:number,x2:number,y2:number,color=blue,width=2){
    ctx.strokeStyle=color
    ctx.lineWidth=width
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(x2,y2)
    ctx.stroke()
  }
  function arc(x:number,y:number,r:number,start:number,end:number,color=blue,width=2){
    ctx.strokeStyle=color
    ctx.lineWidth=width
    ctx.beginPath()
    ctx.arc(x,y,r,start,end)
    ctx.stroke()
  }
  function folio(left:boolean){
    line(84,96,716,96,gold,3)
    line(84,1016,716,1016,gold)
    text('K E Y S T O N E',84,75,22)
    text('G E O M E T R Y',532,75,21)
    text(left?'24':'25',left?84:690,1060,22)
    text(left?'I.   The arch':'II.   Circular measure',84,201,61)
    text(left?'A semicircle spans half a turn.':'An angle is measured at the centre of a circle.',86,258,28,ink,true)
  }
  folio(true)
  // Masonry elevation. The central wedge is the keystone.
  const pi=Math.PI
  for(let i=0;i<15;i++){
    const angle=pi+i*pi/15
    ctx.beginPath()
    ctx.arc(400,658,279,angle,angle+pi/15)
    ctx.arc(400,658,214,angle+pi/15,angle,true)
    ctx.closePath()
    ctx.fillStyle=i===7?gold:i%2?'#e5e8e6':'#ccd7de'
    ctx.fill()
    ctx.strokeStyle=blue
    ctx.lineWidth=3
    ctx.stroke()
    line(400,658,400+214*Math.cos(angle),658+214*Math.sin(angle),fine,1.1)
  }
  for(const x of [121,614]){
    ctx.strokeStyle=blue
    ctx.lineWidth=3
    ctx.strokeRect(x,678,65,103)
    ctx.strokeRect(x-12,658,89,20)
    ctx.strokeRect(x-12,781,89,20)
    for(let i=1;i<4;i++) line(x,678+26*i,x+65,678+26*i,ink,2)
  }
  line(83,801,717,801)
  line(94,658,706,658)
  line(400,345,400,722,ink,1.8)
  line(212,700,588,700,gold,3)
  for(const x of [212,588]) line(x-8,710,x+8,690,gold,3)
  text('2r',387,743,29,blue,true)
  text('Fig. 1    /    Elevation of a semicircular arch',154,855,25,ink,true)
  text('The span of the arch is its diameter. The keystone',84,924,27)
  text('is the central wedge at the crown.',84,965,27)
  ctx.translate(800,0)
  folio(false)
  // The radius, arc and sector are the same construction as the elevation.
  for(let i=0;i<=16;i++){
    line(94+i*38,324,94+i*38,780,'#c5cdd1',1)
    if(i<=12) line(94,324+i*38,702,324+i*38,'#c5cdd1',1)
  }
  const theta=pi/3, cx=400,cy=552,r=207
  ctx.beginPath()
  ctx.moveTo(cx,cy)
  ctx.arc(cx,cy,r,-theta,0)
  ctx.closePath()
  ctx.fillStyle='#a2b8ce'
  ctx.fill()
  arc(cx,cy,r,0,2*pi,blue,4)
  arc(cx,cy,r,-theta,0,gold,8)
  arc(cx,cy,66,-theta,0,blue,3)
  line(120,cy,680,cy,blue)
  line(cx,309,cx,796,blue)
  line(cx,cy,cx+r*Math.cos(theta),cy-r*Math.sin(theta),blue,4)
  text('θ',474,523,38,blue,true)
  text('r',425,455,36,blue,true)
  text('s',600,436,39,gold,true)
  text('Fig. 2    /    Arc length and sector area',184,843,25,ink,true)
  text('s = r θ',164,942,51,blue,true)
  text('A = ½ r² θ',412,942,51,blue,true)
  const atlas=new THREE.CanvasTexture(canvas)
  atlas.anisotropy=4
  return atlas
}

// Alternate printed leaves revealed briefly while the signatures turn.
// One shared low-resolution atlas for all intervening rectos and versos.
function turningAtlas() {
  const c=document.createElement('canvas')
  const scale=window.innerWidth<750?.7:1
  c.width=1080*scale
  c.height=1500*scale
  const g=c.getContext('2d')!
  g.fillStyle='#fffcf1'
  g.fillRect(0,0,c.width,c.height)
  const sides=[2,3,5,3,4,5,6,7,8]
  const topics=[
    ['Parallel lines','α + β = 180°'],['Triangles','a² + b² = c²'],['Polygons','(n − 2) × 180°'],
    ['Equilateral triangles','A = √3 a² / 4'],['Quadrilaterals','A = b × h'],['Pentagons','Σ θ = 540°'],
    ['Hexagons','Σ θ = 720°'],['Regular figures','θ = 360° / n'],['Symmetry','θ = 45°'],
  ]
  topics.forEach(([title,equation],i)=>{
    g.save()
    g.scale(scale,scale)
    g.translate(i%3*360,Math.floor(i/3)*500)
    g.fillStyle='#183766'
    g.font='11px Georgia'
    g.fillText('K E Y S T O N E',38,35)
    g.fillText(String(15+i),308,475)
    g.font='26px Georgia'
    g.fillText(title,38,84)
    g.fillStyle='#bb965c'
    g.fillRect(38,46,284,1)
    g.fillRect(38,452,284,1)
    g.strokeStyle='#31547e'
    g.lineWidth=1.5
    g.beginPath()
    for(let j=0;j<=sides[i];j++){
      const a=Math.PI*2*j/sides[i]-Math.PI/2
      g.lineTo(180+111*Math.cos(a),224+111*Math.sin(a))
    }
    g.fillStyle='#d4e0e8'
    g.fill();g.stroke()
    if(i===0){
      g.beginPath()
      g.moveTo(65,160);g.lineTo(300,197)
      g.moveTo(65,245);g.lineTo(300,282)
      g.stroke()
    }
    for(let j=0;j<sides[i];j++){
      const a=Math.PI*2*j/sides[i]-Math.PI/2
      g.beginPath()
      g.moveTo(180,224)
      g.lineTo(180+111*Math.cos(a),224+111*Math.sin(a))
      g.stroke()
    }
    g.fillStyle='#193966'
    g.textAlign='center'
    g.font='italic 23px Georgia'
    g.fillText(equation,180,396)
    g.restore()
  })
  const texture=new THREE.CanvasTexture(c)
  texture.anisotropy=2
  return texture
}

const vertexShader=/* glsl */`
  varying vec2 st;
  varying vec3 n, world;
  void main(){
    st=uv;
    n=mat3(modelMatrix)*normal;
    world=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }
`

// The page and its continuation share the paper response.
export const paperLighting=/* glsl */`
  vec3 leafColour(vec3 page,vec3 N,vec3 world,vec2 st,float opening,float occlusion){
    vec3 V=normalize(cameraPosition-world);
    float light=dot(N,normalize(vec3(-.58,.87,-.53)));
    float rim=pow(1.-clamp(dot(V,N),0.,1.),3.);
    float fibres=texture2D(grain,st*vec2(1.4,2.)).g-.5;
    vec3 diffuse=vec3(.68,.7,.78)+light*vec3(.43,.39,.3);
    diffuse+=vec3(.1,.06,.01)*max(0.,N.x);
    float gutter = 1.-.65*exp(-st.x*26.)-.13*exp(-st.x*5.);
    float shadow=1.-occlusion*(1.-smoothstep(.15,1.,st.x)*.6);
    // Pages below the moving fan fall into the cover's penumbra.
    float fan=sin(3.14159*opening);
    float penumbra=1.-.34*fan*smoothstep(.15,.87,st.x)*smoothstep(.0,.6,1.-abs(N.y));
    shadow*=1.-.27*fan*(1.-smoothstep(.22,.98,st.x+.22*sin(st.y*3.14)));
    vec3 c=(page*diffuse+fibres*.055)*gutter*shadow*penumbra;
    c+=vec3(.12,.15,.2)*rim;
    return c;
  }
`
const fragmentShader=/* glsl */`
  uniform sampler2D ink,grain,interior;
  uniform float leaf,opening;
  uniform float occlusion;
  ${paperLighting}
  varying vec2 st;
  varying vec3 n,world;
  void main(){
    vec2 atlasUV = vec2(.5+(gl_FrontFacing ? .5 : -.5)*st.x,st.y);
    vec3 page=texture2D(ink,atlasUV).rgb;
    if(gl_FrontFacing?leaf<5.5:leaf<4.5){
      float cell=mod(leaf*2.+(gl_FrontFacing?0.:1.),9.);
      vec2 offset=vec2(mod(cell,3.),2.-floor(cell/3.));
      page=texture2D(interior,(offset+vec2(gl_FrontFacing?st.x:1.-st.x,st.y))/3.).rgb;
    }
    vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
    gl_FragColor=vec4(leafColour(page,N,world,st,opening,occlusion),1.);
  }
`

export const columns=38,rows=12
function sheetGeometry(){
  const geometry=new THREE.BufferGeometry()
  const position=new THREE.BufferAttribute(new Float32Array((columns+1)*(rows+1)*3),3)
  const uv=[],index=[]
  for(let j=0;j<=rows;j++) for(let i=0;i<=columns;i++){
    uv.push(i/columns,1-j/rows)
    const a=j*(columns+1)+i,b=a+columns+1
    if(i<columns && j<rows)index.push(a,b,a+1,a+1,b,b+1)
  }
  geometry.setAttribute('position',position.setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
  geometry.setIndex(index)
  return geometry
}

export function pages(book:THREE.Group,grain:THREE.Texture){
  const atlas=printAtlas(),interior=turningAtlas()
  const group=new THREE.Group()
  book.add(group)
  const count=6
  const sheets=Array.from({length:count+1},(_,k)=>{
    const material=new THREE.ShaderMaterial({
      vertexShader,fragmentShader,side:THREE.DoubleSide,
      uniforms:{leaf:{value:k},opening:{value:0},interior:{value:interior},grain:{value:grain},ink:{value:atlas},occlusion:{value:0}}
    })
    const mesh=new THREE.Mesh(sheetGeometry(),material)
    mesh.frustumCulled=false
    group.add(mesh)
    return mesh
  })
  function update(p:number,hinge:THREE.Group,spineX:number,visible:boolean,wind:number){
    group.visible=visible
    if(!visible)return
    const smooth=THREE.MathUtils.smoothstep
    const spread=smooth(p,.07,.86)
    const x=spineX+.024*(1-spread)
    const y=.067
    const a=hinge.rotation.z
    // The two solid paper blocks set the endpoints of the flexible leaves.
    // Turned leaves follow the front board while the final leaf stays put.
    const dx=hinge.position.x+2.59*Math.cos(a)+.123*Math.sin(a)-x
    const dy=hinge.position.y+2.59*Math.sin(a)-.123*Math.cos(a)-y
    const leftAngle=Math.atan2(dy,dx)+(dy<0?2*Math.PI:0)
    const rightLength=1.304-x,leftLength=Math.hypot(dx,dy)
    sheets.forEach((sheet,k)=>{
      // Once settled, the last turned leaf covers the five underneath.
      sheet.visible=p<1 || k>=count-1
      if(!sheet.visible)return
      const {geometry,material}=sheet
      const right=k===count
      const turn=right?0:smooth(p-.022*wind*Math.sin(Math.PI*p),.038+.069*k,.50+.091*k)
      const angle=turn*(leftAngle-.006*k*spread)
      const c=Math.cos(angle),s=Math.sin(angle)
      const length=THREE.MathUtils.lerp(rightLength,leftLength,turn)
      // Limit the lag near the closed state to keep the sheets in order.
      const flex=Math.sin(turn*Math.PI)*Math.min(1,leftAngle*.65)
      const release=1-turn*(1-smooth(p,.46,.56))
      const position=geometry.getAttribute('position')
      // Angle-dependent sag delays the free corner on each turn. The
      // remaining transverse curl lifts the pages clear of the binding.
      for(let j=0;j<=rows;j++){
        const z=2*j/rows-1
        for(let i=0;i<=columns;i++){
          const u=i/columns
          const arch=2.96*u*Math.exp(-6*u)+.043*u**5*(1+z*.73)
          // The bound edge leads the loose corners. Store some of the
          // page length in the arc and let the bottom corner lag on a flick.
          const curl=(.33+.075*Math.cos(k*2.61))*(1+.26*z)
          const wave=flex*(curl*Math.sin(Math.PI*(u**1.22))-.29*z*u*u+
            .135*Math.sin(k+u*5.)*z*z*u+.19*wind*u**3*(z+.12))
          const lip=right?.072*smooth(p,.65,.945)*smooth(z,.39,1)*Math.exp(-((u-.344)**2)*40):0
          const lift=lip+spread*(arch+turn*k*(.018*Math.sin(Math.PI*u)+.008*u*u))
          const bend=wave-c*lift*release
          const reach=length*u-.146*flex*flex*u*(1+.29*z)
          position.setXYZ(j*(columns+1)+i,
            x+c*reach+s*bend,
            y+s*reach-c*bend+.0014*(count-k)*(1-turn),
            z*(1.788-k*.0007))
        }
      }
      position.needsUpdate=true
      geometry.computeVertexNormals()
      material.uniforms.opening.value=p
      material.uniforms.occlusion.value=right ? .42*(1-smooth(p,.35,.93)) : .28*(1-flex)*(1-k/count)
    })
  }
  function dispose(){
    interior.dispose()
    atlas.dispose()
    for(const sheet of sheets)sheet.material.dispose()
  }
  function preload(renderer:THREE.WebGLRenderer){
    renderer.initTexture(atlas)
    renderer.initTexture(interior)
  }
  return {update,dispose,preload,source:sheets[count]}
}

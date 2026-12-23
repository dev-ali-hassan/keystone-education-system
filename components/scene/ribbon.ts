import * as THREE from 'three'
import {columns,rows as pageRows,paperLighting} from './pages'
import {manuscript} from './manuscript'
import {PaperPath, smooth, clamp} from './folio'
import {PaperStrip} from './paperStrip'

// Centre points use document coordinates. Project the material across each
// ruling with its true depth, keeping the paper registered to the book and
// the photo as the camera lens shifts. The shadow projects onto the wall.
const vertex=/* glsl */`
  attribute vec4 ruling;
  attribute vec4 station;
  varying vec2 st;
  varying float lightHeight,cutFace;
  varying vec3 paperNormal,foldPosition;
  uniform vec3 viewport;
  uniform vec3 edge[11], slope[11], curve[11], surface[11];
  uniform mat4 leafWorld;
  uniform float sheetScale;
  varying vec3 pageN,pageW;
  varying vec2 paperUV;
  uniform float breadth, focal;
  void main(){
    st=uv;
    float b=uv.x-.5;
    vec3 c=station.xyz;
    lightHeight=clamp(.44+.28*c.z/breadth,.02,1.);
    vec3 offset=ruling.xyz;
    cutFace=ruling.w;
    foldPosition=(c+offset)*vec3(1.,-1.,1.);
    #ifdef SHADE
      // Spread the penumbra across the projected path. The paper's ruling
      // can flip at an edge-on twist, while the light footprint cannot.
      vec2 dir=vec2(cos(station.w),sin(station.w));
      float height=clamp(.54+.31*c.z/breadth,.04,1.);
      vec2 xy=c.xy+dir*b*breadth*(1.52+height*.94)
        +vec2(.19,.41)*breadth*(.19+height);
      float depth=8.8;
    #else
      // A tiny turned edge and transverse camber follow the local frame.
      paperNormal=normal*vec3(1.,-1.,1.);
      float scale=focal/(focal-c.z-offset.z);
      vec2 xy=c.xy+offset.xy*scale;
      float depth=7.-clamp((c.z+offset.z)*2.8/focal,-1.12,1.12);
      foldPosition=vec3(xy.x,viewport.y-xy.y+viewport.z,c.z+offset.z);
    #endif
    vec2 screen=(xy-vec2(0.,viewport.z))/viewport.xy;
    vec4 clip=projectionMatrix*vec4(0.,0.,-depth,1.);
    clip.xy=(screen*2.-1.)*vec2(1.,-1.)*clip.w;
    clip*=max(.45,1.-(c.z+offset.z)/focal);
    #ifndef SHADE
      // Continue the last two rows of the animated leaf in its own frame.
      // Ten surface facets match ten page facets one for one. Quintic
      // blending preserves position, tangent and curvature at the cut.
      float travel=8.*uv.y;
      if(travel<1.65){
        int j=int(uv.x*10.+.5);
        float d=travel*sheetScale;
        vec3 continuation=edge[j]+d*slope[j]+.5*d*(1.+d)*curve[j]/(1.+.16*d*d);
        pageW=(leafWorld*vec4(continuation,1.)).xyz;
        pageN=mat3(leafWorld)*surface[j];
        paperUV=vec2((8.+float(j))/38.,-d/12.);
        vec4 start=projectionMatrix*viewMatrix*vec4(pageW,1.);
        float t=clamp(travel/1.65,0.,1.);
        float q=t*t*t*(10.+t*(6.*t-15.));
        // In the common view plane reconstruct the blended bend, including
        // its depth. At zero feed use exactly the animated edge transform.
        vec3 leafView=(viewMatrix*vec4(pageW,1.)).xyz;
        vec2 origin=(start.xy/start.w*.5+.5)*viewport.xy;
        vec3 base=(viewMatrix*leafWorld*vec4(edge[5],1.)).xyz;
        vec3 a=vec3(origin,(leafView.z-base.z)*focal/(-base.z*1.88));
        foldPosition=mix(a,foldPosition,q);
        clip=mix(start/start.w,clip/clip.w,q)*mix(start.w,clip.w,q);
      }else{
        pageN=vec3(0.,1.,0.);
        pageW=vec3(0.);
        paperUV=vec2(.34,0.);
      }
    #endif
    gl_Position=clip;
  }`
export const paperFragment=/* glsl */`
  varying vec2 st;
  varying float lightHeight,cutFace;
  varying vec3 paperNormal,foldPosition;
  uniform sampler2D parchment,cotton,grain,ink;
  varying vec3 pageN,pageW;
  varying vec2 paperUV;
  uniform float opening,occlusion;
  ${paperLighting}
  uniform float fade,extent,pointer,finish;
  void main(){
    float rim=min(st.x,1.-st.x);
    #ifdef SHADE
      float b=st.x-.5;
      float penumbra=exp(-b*b*mix(13.,22.,lightHeight))*smoothstep(0.,.065,st.y)*smoothstep(0.,.105,extent-st.y);
      gl_FragColor=vec4(.015,.028,.059,fade*penumbra*(.34-lightHeight*.227)*(1.-smoothstep(.37,.50,abs(b))));
    #else
      float travel=st.y*8.;
      // Select an unwrapped plate before computing gradients. Derivatives
      // through fract() would produce a grey seam between adjacent plates.
      float across=gl_FrontFacing?st.x:1.-st.x;
      vec2 uvInk=vec2((floor(st.y)+across)/8.,fract(st.y));
      vec2 unrolled=vec2(across/8.,st.y);
      vec3 printColor=textureGrad(parchment,uvInk,dFdx(unrolled),dFdy(unrolled)).rgb;
      float fadeInk=smoothstep(.18,.42,travel)*(1.-smoothstep(63.5,64.,travel));
      printColor=mix(vec3(1.),printColor,fadeInk);
      // Two fine rules close the manuscript.
      float tail=(extent-st.y)*8.;
      if(tail<.25 && finish>.0){
        float x=abs(st.x-.5);
        float inkWidth=max(fwidth(tail)*.55,.003);
        float line=min(abs(tail-.117),abs(tail-.154));
        float rule=(1.-smoothstep(.002,.002+inkWidth,line))*smoothstep(.075,.08,x)*(1.-smoothstep(.38,.39,x));
        printColor=mix(printColor,vec3(.25,.14,.052),finish*rule);
      }
      vec2 tex=vec2(st.x,travel)*1.12;
      vec3 micro=texture2D(cotton,tex).rgb;
      float tooth=texture2D(cotton,tex*.31).r-.96;
      vec2 fibres=texture2D(grain,vec2(st.x,travel)*.73).rg-.5;
      vec3 N=normalize(paperNormal);
      if(N.z<0.)N=-N;
      // Derivatives see the interpolated join, including its change of
      // projection. Blend the new normal into the transported surface.
      vec3 face=cross(dFdx(foldPosition),dFdy(foldPosition));
      vec3 joined=face/max(length(face),.00001);
      if(joined.z<0.)joined=-joined;
      N=normalize(mix(N,joined,.66*(1.-smoothstep(.32,1.64,travel))));
      N=normalize(N+vec3(fibres*.065+(micro.rg-.96)*.52,0.));
      vec3 L=normalize(vec3(-.76+pointer*.21,.65,.69));
      float cosine=dot(N,L);
      float key=smoothstep(-.17,.98,cosine);
      float back=max(-cosine,0.);
      float rough=clamp(.83+fibres.x*.1,.72,.92);
      float skim=pow(max(1.-N.z,0.),3.);
      float crease=clamp(cutFace,-.4,.4);
      float cavity=1.-.69*max(0.,crease);
      float transmission=.095+.19*back;
      vec3 printLayer=mix(vec3(1.),printColor,gl_FrontFacing?.89:.47);
      float pulp=texture2D(cotton,tex*vec2(2.6,1.97)).r-.96;
      vec3 stock=vec3(.996,.956,.862)*(1.+(micro.r-.96)*1.25+tooth*.51+fibres.g*.056+pulp*.73);
      vec3 sky=mix(vec3(.127,.163,.234),vec3(.32,.353,.41),lightHeight);
      vec3 diffuse=(sky+vec3(.725,.636,.514)*key)*cavity;
      diffuse+=vec3(.65,.53,.36)*transmission+.095*max(0.,N.x)*vec3(.65,.79,1.);
      float spec=pow(max(dot(N,normalize(L+vec3(0.,0.,1.))),0.),mix(25.,6.,rough));
      vec3 c=stock*printLayer*diffuse+vec3(.058,.051,.042)*spec+skim*vec3(.108,.097,.081);
      #ifdef NEUTRAL
        c=stock*printLayer*(.31+.69*max(0.,dot(N,normalize(vec3(.54,.6,.8)))));
      #endif
      c*=1.-.32*smoothstep(.43,.93,cutFace);
      c+=vec3(.076,.069,.054)*(1.-smoothstep(0.,.005,min(rim,tail)));
      vec3 result=pow(max(c,vec3(0.)),vec3(.4545));
      if(travel<1.22){
        vec3 margin=texture2D(ink,vec2(.5+.5*paperUV.x,0.)).rgb;
        vec3 leaf=leafColour(margin,normalize(pageN),pageW,paperUV,opening,occlusion);
        result=mix(leaf*pow(printLayer,vec3(.4545)),result,smoothstep(.02,1.02,travel));
      }
      gl_FragColor=vec4(result,1.);
    #endif
  }`

export function makeRibbon(scene:THREE.Scene,compact:boolean,source:THREE.Mesh<THREE.BufferGeometry,THREE.ShaderMaterial>){
  const rows=compact?208:352,cols=10
  const row=()=>Array.from({length:cols+1},()=>new THREE.Vector3())
  const edge=row(),slope=row(),surface=row(),curve=row()
  const anchor=new THREE.Vector3(),before=new THREE.Vector3()
  const {grain,ink,opening,occlusion}=source.material.uniforms
  function attach(camera:THREE.PerspectiveCamera){
    const {position,normal}=source.geometry.attributes
    const stride=columns+1
    for(let i=0;i<=cols;i++){
      const v=pageRows*stride+8+i
      edge[i].fromBufferAttribute(position,v)
      surface[i].fromBufferAttribute(normal,v)
      before.fromBufferAttribute(position,v-stride)
      slope[i].subVectors(edge[i],before)
      curve[i].fromBufferAttribute(position,v-2*stride).addScaledVector(before,-2).add(edge[i])
    }
    source.updateWorldMatrix(true,false)
    anchor.copy(edge[5]).applyMatrix4(source.matrixWorld).project(camera)
  }
  const parchment=manuscript(compact)
  const cotton=new THREE.TextureLoader().load('/scene/cotton.webp')
  cotton.wrapS=cotton.wrapT=THREE.MirroredRepeatWrapping
  const uniforms={grain,ink,opening,occlusion,leafWorld:{value:source.matrixWorld},
    edge:{value:edge},slope:{value:slope},curve:{value:curve},surface:{value:surface},sheetScale:{value:1},
    parchment:{value:parchment},cotton:{value:cotton},fade:{value:0},extent:{value:1},finish:{value:0},
    pointer:{value:0},viewport:{value:new THREE.Vector3()},focal:{value:1},breadth:{value:1}}
  const stock=new PaperStrip(rows,cols)
  const geometry=stock.geometry
  function strip(shadow:boolean){
    const material=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:paperFragment,
      defines:shadow?{SHADE:1}:{},uniforms,transparent:true,depthWrite:!shadow,side:THREE.DoubleSide})
    material.forceSinglePass=true
    const mesh=new THREE.Mesh(geometry,material)
    mesh.frustumCulled=false
    mesh.renderOrder=shadow?9:11
    scene.add(mesh)
    return mesh
  }
  const sheet=strip(false),shadow=strip(true)
  const path=new PaperPath()
  function draw(camera:THREE.PerspectiveCamera,width:number,height:number,
    scroll:number,about:number,academics:number,course:number,time:number,px:number,py:number,wind:number,scrub:number){
    const phone=width<=800
    const amount=smooth(scrub,1.458,1.65)
    sheet.visible=shadow.visible=amount>.001 && scroll<course+height*.36
    if(!sheet.visible)return
    attach(camera)
    uniforms.sheetScale.value=edge[0].distanceTo(edge[10])/slope[5].length()
    const w=phone?Math.min(63,width*.112):Math.min(118,width*.069)
    const originX=(1+anchor.x)*width*.5,originY=(1-anchor.y)*height*.5+scroll
    path.layout(w,originX,originY,width,about,academics,course,px,py,wind,time)
    const total=path.measure()
    const chapter=path.arcLengths[4*48]
    const feed=THREE.MathUtils.lerp(scrub*height,scroll,smooth(scrub,1.64,2.06))
    const approach=clamp((feed-1.458*height)/(academics-2.068*height),0,1)
    const front=approach*(1+.16*Math.sin(Math.PI*approach))*(.42+.58*smooth(approach,0,.17))
    const last=smooth(scroll,academics-.61*height,academics-(phone?.087:.063)*height)
    const length=Math.min(total,chapter*front+(total-chapter)*last)
    uniforms.finish.value=smooth(last,.9,1)
    if(length<.7){sheet.visible=shadow.visible=false;return}
    uniforms.fade.value=smooth(amount,0,.102)
    uniforms.pointer.value=px
    uniforms.breadth.value=w
    uniforms.focal.value=Math.max(w*11,height*.94/Math.tan(camera.fov*Math.PI/360))
    uniforms.viewport.value.set(width,height,scroll)
    stock.deform(path,length,w,phone,time,wind,py,last)
    uniforms.extent.value=length/(8*w)
  }
  return {draw,preload:(renderer:THREE.WebGLRenderer)=>renderer.initTexture(parchment),dispose(){
    cotton.dispose()
    parchment.dispose()
    sheet.material.dispose()
    shadow.material.dispose()
  }}
}

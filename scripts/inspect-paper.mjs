// Isolated WebGL material study. The local modules are served only to
// this Playwright context. No debug camera or test route ships in Next.
import {chromium} from 'playwright-core'
import {readFile,mkdir} from 'node:fs/promises'
import ts from 'typescript'
import sharp from 'sharp'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const dir='qa/pass-06/study'
await mkdir(dir,{recursive:true})
try {
 const page=await browser.newPage({viewport:{width:1600,height:1400}})
 page.on('console',m=>{if(m.type()==='error') console.log(m.text().slice(0,1600))})
 await page.route('http://paper.local/**',async route=>{
   const key=new URL(route.request().url()).pathname.slice(1)
   if(!key)return route.fulfill({contentType:'text/html',body:'<style>body{margin:0}</style><script type=importmap>{"imports":{"three":"/three.module.js"}}</script>'})
   if(['three.module.js','three.core.js'].includes(key))return route.fulfill({path:'node_modules/three/build/'+key,contentType:'application/javascript'})
   if(['scene/cotton.webp','scene/goatskin.webp','brand/crest.svg'].includes(key)||/^brand\/[a-z-]+\.svg$/.test(key))return route.fulfill({path:'public/'+key})
   if(!/^[a-zA-Z]+$/.test(key))return route.abort()
   const source=await readFile('components/scene/'+key+'.ts','utf8')
   return route.fulfill({contentType:'application/javascript',body:ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText})
 })
 await page.goto('http://paper.local/')
 await page.evaluate(async()=>{
   const T=await import('three')
   const {PaperPath}=await import('/folio'),{PaperStrip}=await import('/paperStrip')
   const {paperFragment}=await import('/ribbon'),{manuscript}=await import('/manuscript')
   const {plates}=await import('/textures')
   const {grain}=await plates(['KEYSTONE'],false)
   const cotton=await new T.TextureLoader().loadAsync('/scene/cotton.webp')
   cotton.wrapS=cotton.wrapT=T.MirroredRepeatWrapping
   const camera=new T.OrthographicCamera(-800,800,700,-700,1,6000)
   camera.position.z=3000
   const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
   renderer.setSize(1600,1400)
   document.body.append(renderer.domElement)
   const scene=new T.Scene()
   const strip=new PaperStrip(352,10)
   const path=new PaperPath()
   path.layout(100,866,1560,1440,1700,2710,3210,.1,.15,.24,2)
   const total=path.measure()
   const material=new T.ShaderMaterial({side:T.DoubleSide,
     uniforms:{grain:{value:grain},cotton:{value:cotton},parchment:{value:manuscript()},
       pointer:{value:0},extent:{value:total/800},finish:{value:1}},
     vertexShader:`
     attribute vec4 station,ruling;
     varying vec2 st,paperUV;
     varying float lightHeight,cutFace;
     varying vec3 paperNormal,foldPosition,pageW,pageN;
     void main(){
       st=uv;paperUV=uv;pageN=vec3(0.,1.,0.);pageW=vec3(0.);
       lightHeight=clamp(.44+.28*station.z/100.,.02,1.);
       cutFace=ruling.w;
       vec3 pos=(station.xyz+ruling.xyz-vec3(807.,2150.,0.))*vec3(1.,-1.,1.);
       foldPosition=(modelViewMatrix*vec4(pos,1.)).xyz;
       paperNormal=normalMatrix*(normal*vec3(1.,-1.,1.));
       gl_Position=projectionMatrix*vec4(foldPosition,1.);
     }`,fragmentShader:paperFragment.replace('if(travel<1.22){','if(false){')})
   const paper=new T.Mesh(strip.geometry,material)
   paper.frustumCulled=false;scene.add(paper)
   window.study=([,angle,zoom,neutral,fraction,offset])=>{
     strip.deform(path,total*fraction,100,false,2,.24,.15,fraction===1?1:0)
     material.uniforms.extent.value=total*fraction/800
     material.defines=neutral?{NEUTRAL:1}:{}
     material.needsUpdate=true
     renderer.setClearColor(neutral?0xa5a6a8:0x0c1b30)
     camera.zoom=zoom;camera.updateProjectionMatrix()
     paper.rotation.y=angle;paper.position.y=offset
     renderer.render(scene,camera)
   }
 })
 for(const state of [['front',0,.73,true,1,230],['rear',Math.PI,.73,true,1,230],['side',1.47,.73,true,1,230],
    ['unfold',-.55,1.66,true,.34,-216],['bend',.35,1.38,false,.65,36],['print',-.16,4.2,false,1,125],['grain',.28,7,true,1,-395]]){
   await page.evaluate(s=>window.study(s),state)
   const buf=await page.screenshot({path:dir+'/'+state[0]+'.png'})
   await sharp(buf).resize(410).toFile('tmp/'+state[0]+'-6.jpg')
 }
}finally{await browser.close()}

import * as THREE from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type {materials} from './materials'

import { plinth } from './plinth'
import { pages } from './pages'

type Finish=ReturnType<typeof materials>

function box(parent:THREE.Object3D, material:THREE.Material, width:number,height:number,depth:number,radius:number,y:number,x=0){
  const geometry = new RoundedBoxGeometry(width,height,depth,4,radius)
  const mesh=new THREE.Mesh(geometry,material)
  mesh.position.set(x,y,0)
  parent.add(mesh)
  return mesh
}

// A shallow concave fore-edge, with small offsets where the folders
// meet, catches the light on the cut page edges as the book rotates.
function signature(parent:THREE.Group,material:THREE.Material,height:number,x:number,y:number){
  const layers=Math.round(height*96)
  const shape=new THREE.BoxGeometry(2.577,height,3.58,10,layers*3,1)
  const pos=shape.getAttribute('position')
  for(let i=0;i<pos.count;i++){
    const t=pos.getY(i)/height+.5
    const seam=Math.pow(Math.cos(t*layers*Math.PI),6)
    const shift=.0026*seam+.0016*Math.cos(Math.floor(t*layers)*15.8)
    const edge=Math.max(0,pos.getX(i)/1.2885)
    pos.setX(i,pos.getX(i)-edge*(.032*Math.sin(t*Math.PI)+shift))
    pos.setZ(i,pos.getZ(i)-Math.sign(pos.getZ(i))*shift)
  }
  shape.computeVertexNormals()
  const mesh=new THREE.Mesh(shape,material)
  mesh.position.set(x,y,0)
  parent.add(mesh)
  return mesh
}

function bookmark(){
  const vertices:number[]=[], faces:number[]=[]
  for(let i=0;i<=24;i++){
    for(let j=0;j<3;j++){
      const u=(i-(i===24 && j===1?2:0))/24
      const dx=(j-1)*.071
      vertices.push(.465+dx*(1+u*.12)+u*u*.118, -.014-.438*u*u-.03*u+dx*u*.15,
        1.74+.42*u+.043*Math.sin(Math.PI*u*1.65)+u*dx*.27)
      const a=i*3+j
      if(j<2 && i<24) faces.push(a,a+1,a+3,a+1,a+4,a+3)
    }
  }
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}

// Raised leather over the sewing cords, continuous around both corners.
// The foil and the dye share the same local z coordinate as the spine.
function binding(){
  const profile=new THREE.Shape()
  profile.moveTo(-.006,-.225)
  profile.bezierCurveTo(-.078,-.225,-.103,-.183,-.103,-.13)
  profile.lineTo(-.103,.13)
  profile.bezierCurveTo(-.103,.183,-.078,.225,-.006,.225)
  profile.lineTo(-.006,-.225)
  const bands=new THREE.ExtrudeGeometry(profile,{steps:1,curveSegments:8,depth:.037,
    bevelSegments:5,bevelSize:.011,bevelThickness:.016})
  bands.translate(0,0,-.0185)
  return bands
}

export function model(scene:THREE.Scene, finishes:Finish){
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(180,180),finishes.floor)
  floor.rotation.x=-Math.PI/2
  floor.renderOrder=5
  scene.add(floor)

  const dais = new THREE.Group()
  dais.rotation.y=.837
  scene.add(dais)
  dais.add(plinth(finishes.metal,[
    [0,.22],[.024,.19],[.06,.181],[.077,.125],[.088,.063],[.11,.018],
    [.144,0],[.172,.006],[.198,.024],[.212,.056],[.222,.108],[.23,.143],[.245,.15]
  ]))
  dais.add(plinth(finishes.trim,[[.229,.151],[.237,.132],[.254,.132],[.261,.154]]))
  dais.add(plinth(finishes.metal,[
    [.253,.16],[.268,.144],[.285,.11],[.318,.084],[.35,.077],[.391,.081],[.429,.098],
    [.469,.126],[.503,.174],[.519,.205],[.53,.25],[.536,.307],[.537,.36]
  ]))

  const book=new THREE.Group()
  scene.add(book)
  box(book,finishes.backing,2.72,.061,3.72,.027,-.198)
  const hinge=new THREE.Group()
  book.add(hinge)
  box(hinge,finishes.cover,2.72,.061,3.72,.027,0,1.284)
  const block=signature(book,finishes.paper,.34,.018,0)
  const firstSection=signature(hinge,finishes.paper,.092,1.302,-.074)
  const spine=box(book,finishes.spine,.204,.456,3.719,.097,0,-1.284)
  const band=binding()
  const cords=[-1.62,-1.286,1.286,1.62].map(z=>band.clone().translate(0,0,z))
  spine.add(new THREE.Mesh(mergeGeometries(cords),finishes.spine))
  band.dispose()
  cords.forEach(g=>g.dispose())
  book.add(new THREE.Mesh(bookmark(),finishes.ribbon))

  const leaves=pages(book,finishes.paper.uniforms.grain.value)
  let last=-1
  function open(progress:number,wind=0){
    const p=THREE.MathUtils.clamp(progress,0,1)
    if(p===last || (Math.abs(p-last)<.00005 && p!==1 && p!==0)) return
    last=p
    // The binding flexes over the back board. Its top corner is also the
    // hinge for the front board, so the spine stays attached throughout.
    const angle=p*(Math.PI-.043)
    const radius=.198-.127*THREE.MathUtils.smoothstep(p,.6,1)
    const dx=-radius*Math.sin(angle/2), dy=radius*Math.cos(angle/2)
    spine.position.set(-1.284+dx,-.198+dy,0)
    spine.rotation.z=angle/2
    spine.scale.y=radius/.198
    hinge.position.set(-1.284+2*dx,-.198+2*dy,0)
    hinge.rotation.z=angle

    const turning=p>.0001
    block.scale.y=turning ? .234/.34 : 1
    block.position.y=turning?-.053:0
    firstSection.visible=turning
    leaves.update(p,hinge,spine.position.x,turning,wind)
  }
  open(0)
  return {book,open,source:leaves.source,dispose:leaves.dispose,dais,floor,preload:leaves.preload}
}

import * as THREE from "three"

// Successive horizontal sections of a milled plinth. A separate bevel radius
// on the corners lets the plan stay rounded even across very thin gold seams.
export function plinth(material:THREE.Material,levels: [number,number][]) {
  const positions:number[]=[], faces:number[]=[]
  const count=12
  const perimeter=4*(count+1)
  const geometry=new THREE.BufferGeometry()
  const rings=[...levels,[levels.at(-1)![0],1.68]]
  rings.forEach(([y,inset],j)=>{
    const r=Math.max(.018,.405-inset)
    const w=1.715-inset-r, d=2.215-inset-r
    for(let c=0;c<4;c++) for(let i=0;i<=count;i++){
      const angle=(c+i/count)*Math.PI/2
      const k=positions.length/3
      positions.push((c===0 || c===3?w:-w)+r*Math.cos(angle),y,(c<2?d:-d)+r*Math.sin(angle))
      if(j>0) {
        const next=(k+1)%perimeter===0?k+1-perimeter:k+1
        faces.push(k-perimeter,k,next,next,next-perimeter,k-perimeter)
      }
    }
  })
  const last=positions.length/3-perimeter
  for(let i=1;i<perimeter-1;i++)faces.push(last,last+i+1,last+i)
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return new THREE.Mesh(geometry,material)
}

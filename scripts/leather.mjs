import sharp from 'sharp'

// Bake a seamless pebble-grain height field into tangent slopes and a
// roughness channel. This stays out of the render loop.
const N=1024
let seed=45154
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const layers=[14,45,107,231].map(n=>({n,sites:Float32Array.from({length:n*n*2},rand)}))
function cell(i,j,l){
  const {n,sites}=layers[l]
  const x=i*n/N,y=j*n/N
  const ix=Math.floor(x),iy=Math.floor(y)
  let first=4,second=4
  for(let sy=iy-1;sy<=iy+1;sy++)for(let sx=ix-1;sx<=ix+1;sx++){
    const k=((sx+n)%n+(sy+n)%n*n)*2
    const d=(sx+sites[k]-x)**2+(sy+sites[k+1]-y)**2
    if(d<first){second=first;first=d}else second=Math.min(second,d)
  }
  const ridge=Math.sqrt(second)-Math.sqrt(first)
  return (1-Math.exp(-ridge*6))*.62-.48*first
}
const height=new Float32Array(N*N)
for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const a=cell(x,y,0),b=cell(x,y,1)
  height[x+y*N]=.24*a+.57*b+.86*cell(x+a*9+b*2,y+4*b,2)+.29*cell(x,y,3)+.12*rand()
}
const pixel=(x,y)=>height[(x+N)%N+((y+N)%N)*N]
const raw=Buffer.alloc(N*N*3)
const clamp=v=>Math.max(0,Math.min(255,Math.round(v)))
for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const k=(x+y*N)*3
  raw[k]=clamp(128+175*(pixel(x-1,y)-pixel(x+1,y)))
  raw[k+1]=clamp(128+175*(pixel(x,y+1)-pixel(x,y-1)))
  raw[k+2]=clamp(181-61*pixel(x,y))
}
await sharp(raw,{raw:{width:N,height:N,channels:3}}).webp({quality:94,smartSubsample:true}).toFile('public/scene/goatskin.webp')

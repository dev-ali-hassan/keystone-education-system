import * as THREE from 'three'

// Only the coverage channel is sampled. Store it as R8, including its
// mip chain, so the three masks need a quarter of the usual GPU memory.
function coverage(ctx:CanvasRenderingContext2D,channel=0){
  const {width,height}=ctx.canvas
  const rgba=ctx.getImageData(0,0,width,height).data
  const pixels=new Uint8Array(width*height)
  for(let i=0;i<pixels.length;i++)pixels[i]=rgba[4*i+channel]
  const texture=new THREE.DataTexture(pixels,width,height,THREE.RedFormat)
  texture.flipY=true
  texture.generateMipmaps=true
  texture.minFilter=THREE.LinearMipmapLinearFilter
  texture.magFilter=THREE.LinearFilter
  texture.needsUpdate=true
  return texture
}

async function lettering(title:string,compact:boolean) {
  const canvas=document.createElement('canvas')
  canvas.width=compact?1536:3072
  canvas.height=canvas.width/6
  const ctx=canvas.getContext('2d')!
  await document.fonts.load('800 100px "Manrope Variable"')
  ctx.font='800 360px "Manrope Variable"'
  ctx.letterSpacing='-9px'
  const text=ctx.measureText(title)
  ctx.scale(canvas.width/(text.actualBoundingBoxLeft+text.actualBoundingBoxRight+8),
    canvas.height/(text.actualBoundingBoxAscent+text.actualBoundingBoxDescent+6))
  ctx.fillStyle='white'
  ctx.fillText(title,text.actualBoundingBoxLeft+4,text.actualBoundingBoxAscent+3)
  return coverage(ctx,3)
}

// Generate monochrome stamping plates once. The shader lights the metal and
// the blind deboss independently from the leather underneath.
export async function plates(titles: readonly string[], mobile: boolean) {
  const crest = new Image()
  crest.src = '/brand/crest.svg'
  const [leather]=await Promise.all([new THREE.TextureLoader().loadAsync('/scene/goatskin.webp'),crest.decode()])
  leather.wrapS=leather.wrapT=THREE.RepeatWrapping
  leather.anisotropy=4
  const plate = (spine: boolean) => {
    const canvas = document.createElement('canvas')
    const w = spine ? 224 : 1360, h = 1860
    const scale = mobile ? .65 : 1
    canvas.width = w * scale
    canvas.height = h * scale
    const ctx = canvas.getContext('2d')!
    ctx.scale(scale,scale)
    ctx.fillStyle = 'black'
    ctx.fillRect(0,0,w,h)
    ctx.strokeStyle = ctx.fillStyle = 'white'
    ctx.textAlign = 'center'
    const label = (str:string,size:number,y:number,spacing:number,width:number) => {
      ctx.font = (size>50?'':'bold ') + size+'px "Times New Roman",serif'
      ctx.letterSpacing = spacing+'px'
      ctx.fillText(str,spacing/2,y,width)
    }
    if(spine){
      for(const y of [105,135,315,1545,1725,1755]) ctx.fillRect(0,y-5,w,10)
      ctx.drawImage(crest,56,400,112,108)
      ctx.translate(w/2,h/2+60)
      ctx.rotate(Math.PI/2)
      label(titles[0],90,32,10,752)
    } else {
      const left=124, right=w-72, top=78, bottom=h-78
      ctx.lineWidth=4
      ctx.strokeRect(left,top,right-left,bottom-top)
      ctx.lineWidth=2
      ctx.strokeRect(left+16,top+16,right-left-32,bottom-top-32)
      for(const x of [left,right]) for (const y of [top,bottom]){
        ctx.save()
        ctx.translate(x,y)
        ctx.scale(x===left?1:-1,y===top?1:-1)
        ctx.lineWidth=5
        ctx.beginPath()
        ctx.moveTo(0,142);ctx.lineTo(44,142);ctx.lineTo(44,44);ctx.lineTo(142,44);ctx.lineTo(142,0)
        ctx.stroke()
        ctx.rotate(Math.PI/4)
        ctx.fillRect(105,-12,24,24)
        ctx.restore()
      }
      ctx.translate((left+right)/2,0)
      const size=510
      ctx.drawImage(crest,-size/2,482,size,size*356/376)
      label(titles[0],143,1160,9,945)
      label(titles[1],48,1253,13,786)
      ctx.fillRect(-115,1392,91,3)
      ctx.fillRect(24,1392,91,3)
      ctx.translate(0,1393)
      ctx.rotate(Math.PI/4)
      ctx.fillRect(-9,-9,18,18)
    }
    const map=coverage(ctx)
    map.anisotropy = 4
    return map
  }
  // Repeatable fine leather grain and a coarser mottled substrate.
  const size=512, data=new Uint8Array(size*size*4)
  let seed = 78731
  for(let i=0;i<data.length;i+=4) {
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    data[i]=seed>>>24; data[i+1]=seed>>>16; data[i+2]=seed>>>8; data[i+3]=255
  }
  const grain = new THREE.DataTexture(data,size,size)
  grain.wrapS=grain.wrapT=THREE.RepeatWrapping
  grain.magFilter=THREE.LinearFilter
  grain.minFilter=THREE.LinearMipmapLinearFilter
  grain.generateMipmaps=true
  grain.needsUpdate=true
  return {leather,cover:plate(false),spine:plate(true),grain,type:await lettering(titles[0],mobile)}
}

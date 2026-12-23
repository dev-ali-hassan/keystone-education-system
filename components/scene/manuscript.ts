import * as THREE from 'three'

// Eight consecutive signatures. Work in 512-unit squares then rasterise
// at the device budget. The margins keep neighbouring ink out of mipmaps.
export function manuscript(compact=false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  const size=compact?192:320
  canvas.width=canvas.height=size*8
  const ratio=size/512

  const ctx = canvas.getContext('2d', { alpha: false })!
  const ink = '#28354a', guide = '#77818b', gold = '#9c744c'
  const pi = Math.PI

  // Ink density only. The shader lights the stock independently on each
  // side and uses this print once more for transmitted light.
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.textAlign = 'center'
  function note(text: string, x: number, y: number, size = 52, angle = -.04) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.fillStyle = ink
    ctx.font = `italic ${size}px "Segoe Print", "Bradley Hand", "Times New Roman", serif`
    ctx.fillText(text, 0, 0, 390)
    ctx.restore()
  }
  function draw(path: Path2D, color = ink, width = 5) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke(path)
  }
  function line(d: string, color = ink, width = 5) {
    draw(new Path2D(d), color, width)
  }
  let column=0
  function figure(y: number, angle: number) {
    ctx.setTransform(ratio,0,0,ratio,(column+.5)*size,y*ratio)
    ctx.rotate(angle)
  }

  // A 3:4:5 right triangle and its square corner mark.
  figure(480, -.048)
  line('M-132 75 V-123 L132 75 Z')
  line('M-132 43 H-100 V75', gold, 4)
  note('a', -163, -10, 38)
  note('b', 0, 121, 38)
  note('c', 14, -45, 38)
  note('a² + b² = c²', 0, 218)

  // Wavelength marked between successive crests.
  figure(1490, .028)
  note('One full cycle', -10, -177, 36)
  ctx.setLineDash([7, 10])
  line('M-120 -108 V15 M120 -108 V15', guide, 3)
  ctx.setLineDash([])
  line('M-178 15 H178', guide, 3)
  line('M-120 -108 H-36 M-110 -118 L-120 -108 L-110 -98 M36 -108 H120 M110 -118 L120 -108 L110 -98', gold, 4)
  note('λ', 0, -95, 40)
  const wave = new Path2D()
  for (let x = -180; x <= 180; x += 2) wave.lineTo(x, 15 + 86 * Math.cos(x * pi / 120))
  draw(wave, ink, 6)
  note('v = f λ', 0, 201, 56)

  // The six quarter circles follow the squares in a 13 × 8 Fibonacci rectangle.
  figure(2510, -.045)
  ctx.save()
  ctx.translate(-169, -132)
  ctx.scale(26, 26)
  line('M0 0 H13 V8 H0 Z M8 0 V8 M8 5 H13 M10 5 V8 M8 6 H10 M9 5 V6', gold, .14)
  const spiral = new Path2D()
  spiral.arc(8, 8, 8, pi, 1.5 * pi)
  spiral.arc(8, 5, 5, 1.5 * pi, 2 * pi)
  spiral.arc(10, 5, 3, 0, .5 * pi)
  spiral.arc(10, 6, 2, .5 * pi, pi)
  spiral.arc(9, 6, 1, pi, 2 * pi)
  draw(spiral, ink, .235)
  ctx.restore()
  note('φ² = φ + 1', 0, 188)

  // Small-angle pendulum period. The dashed arc is centred at the pivot.
  figure(3555, .026)
  note('Small angles', -14, -195, 36)
  line('M-90 -136 H90', gold, 6)
  ctx.setLineDash([8, 10])
  line('M0 -136 V121 M-120 84 A250 250 0 0 0 120 84', guide, 3.5)
  ctx.setLineDash([])
  line('M0 -136 L88 98')
  line('M0 -46 A90 90 0 0 0 32 -52', gold, 4)
  note('θ', 21, 3, 36)
  note('L', 81, -39, 38)
  ctx.beginPath()
  ctx.arc(88, 98, 23, 0, 2 * pi)
  ctx.fillStyle = gold
  ctx.fill()
  ctx.strokeStyle = ink
  ctx.lineWidth = 4
  ctx.stroke()
  note('T ≈ 2π√(L/g)', 0, 232, 49)

  ctx.resetTransform()
  // Lighter working lines around the constructions, as in a sketchbook.
  figure(480,-.048)
  ctx.setLineDash([4,8])
  line('M-180 75 H173 M-132 140 V-159 M-165 -123 H-89 M132 41 V104',guide,3)
  ctx.setLineDash([])
  note('θ = 90°',66,-151,32,-.08)
  figure(2510,-.045)
  note('1  1  2  3  5  8  13',0,-189,35)
  ctx.resetTransform()
  // Orbital studies, a converging lens, then a perspective cube.
  figure(1980,.055)
  line('M-143 0 H143 M0 -96 Q-40 0 0 96 Q40 0 0 -96',guide,3)
  line('M-132 -54 H0 L130 28 M-132 54 H0 L130 -28 M-132 0 H134',ink,3)
  note('F',90,46,32)
  figure(3010,-.11)
  line('M-84 -43 L0 -84 L84 -43 V53 L0 96 L-84 53 Z M-84 -43 L0 0 L84 -43 M0 0 V96',ink,4)
  ctx.setLineDash([7,8])
  line('M0 -84 V12 L-84 53 M0 12 L84 53',guide,3)
  ctx.setLineDash([])
  ctx.resetTransform()
  for(const y of [972]){
    ctx.save()
    figure(y,0)
    ctx.strokeStyle=guide
    ctx.lineWidth=2.3
    ctx.beginPath()
    ctx.ellipse(0,0,93,32,-.44,0,2*pi)
    ctx.stroke()
    ctx.beginPath();ctx.arc(0,0,42,0,pi*2);ctx.stroke()
    ctx.fillStyle=gold;ctx.beginPath();ctx.arc(-84,39,9,0,2*pi);ctx.fill()
    line('M-175 0 H-103 M103 0 H175',gold,2.6)
    ctx.restore()
  }
  // Each plate has its own construction, caption and dimensions.
  const plate=(n:number,caption:string,equation:string)=>{
    figure(n*1024+510,0)
    note(caption,0,-246,39,0)
    note(equation,0,267,49,0)
    line('M-178 -309 H178 M-178 335 H178',gold,2)
    note('Fig. '+(4*column+n+1),0,402,30,0)
  }
  function circle(x:number,y:number,r:number,color=ink,width=4){
    ctx.beginPath();ctx.arc(x,y,r,0,2*pi);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
  }
  column=1
  plate(0,'Semicircular arch','span = 2r')
  for(let j=0;j<13;j++){
    const a=pi+j*pi/13
    ctx.beginPath();ctx.arc(0,35,172,a,a+pi/13);ctx.arc(0,35,128,a+pi/13,a,true);ctx.closePath()
    if(j===6){ctx.fillStyle=gold;ctx.fill()}
    ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.stroke()
  }
  line('M-172 35 V152 H-128 V35 M128 35 V152 H172 V35 M-200 152 H200 M-181 35 H181',ink,4)
  line('M0 35 L91 -56 M0 35 V-172 M-128 112 H128',gold,3)
  note('r',61,6,33)
  plate(1,'Circular measure','s = r θ')
  circle(0,0,158)
  line('M-176 0 H176 M0 -177 V177',guide,2)
  line('M158 0 H0 L79 -136.83 A158 158 0 0 1 158 0 M49 0 A49 49 0 0 0 24.5 -42.44',gold,6)
  note('θ',74,-28,41);note('s',155,-96,37)
  plate(2,'Similar triangles','a / b = c / d')
  line('M-155 -154 V120 H169 Z M-155 -19 H5',ink,4)
  line('M-155 94 H-129 V120 M-155 -46 H-129 V-19',gold,3)
  note('a',-181,-80,35);note('b',-66,-42,35)
  note('c',-183,80,35);note('d',13,166,35)
  plate(3,'Parabola','y = x²')
  line('M0 -166 V162 M-188 110 H188',guide,3)
  const graph=new Path2D()
  for(let x=-159;x<=159;x+=2)graph.lineTo(x,110-x*x*.01)
  draw(graph)
  line('M-100 110 V10 H100 V110',gold,3)
  note('1',102,155,36);note('1',-20,0,36)
  const names=['Equilateral triangle','Square','Pentagon','Hexagon','Heptagon','Octagon','Nonagon','Decagon']
  for(column=2;column<8;column++){
    for(let n=0;n<4;n++){
      const k=(column-2)*4+n
      const sides=3+Math.floor(k/3)
      const polygon=k%3===0
      const radial=k%3===1
      plate(n,polygon?names[sides-3]:radial?'Symmetry of order '+sides:'Standing wave',
        polygon?'Σ θ = '+((sides-2)*180)+'°':radial?'θ = 360° / '+sides:'λ = 2L / '+sides)
      if(polygon||radial){
        circle(0,0,161,guide,2)
        const points=new Path2D()
        for(let j=0;j<sides;j++){
          const t=j*2*pi/sides,x=161*Math.sin(t),y=-161*Math.cos(t)
          points.lineTo(x,y)
          if(radial){
            ctx.save();ctx.rotate(t)
            line('M0 0 Q-89 -81 0 -161 Q89 -81 0 0',ink,3)
            line('M0 0 V-161',gold,2)
            ctx.restore()
          }else line('M0 0 L'+x+' '+y,guide,2)
        }
        points.closePath();draw(points,radial?gold:ink,4)
      }else{
        line('M-175 0 H175 M-175 -125 V140 M175 -125 V140 M-175 133 H175',guide,3)
        note('L',0,180,37)
        for(const sign of [1,-1]){
          const path=new Path2D()
          for(let x=0;x<=350;x++)path.lineTo(x-175,sign*91*Math.sin(sides*pi*x/350))
          draw(path,sign>0?ink:gold,4)
        }
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.flipY = false
  texture.wrapT = THREE.ClampToEdgeWrapping
  texture.anisotropy = 4
  return texture
}

import * as THREE from 'three'
import type { plates } from './textures'

const vertexShader = /* glsl */`
  varying vec3 pos, localPos, N, localN;
  varying vec3 tangentU, tangentV;
  void main() {
    tangentU=normalize(modelMatrix[0].xyz);
    #ifdef SPINE
      tangentU=normalize(modelMatrix[1].xyz);
    #endif
    tangentV=-normalize(modelMatrix[2].xyz);
    localPos=position;
    pos=(modelMatrix*vec4(position,1.)).xyz;
    localN=normal;
    N=normalize(mat3(modelMatrix)*normal);
    gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
  }
`

// Analytic studio reflections, without an environment-map download or
// another render pass. All light colours below are display-referred.
const lighting = /* glsl */`
  varying vec3 pos, localPos, N, localN;
  varying vec3 tangentU,tangentV;
  uniform sampler2D grain, stamp, leather;
  // GGX microfacet BRDF with Smith masking and Fresnel-Schlick.
  vec3 brdf(vec3 n, vec3 v, vec3 l, vec3 base, float metallic, float roughness) {
    vec3 h=normalize(l+v);
    float nl=clamp(dot(n,l),0.,1.), nv=clamp(dot(n,v),.001,1.);
    float nh=clamp(dot(n,h),0.,1.), vh=clamp(dot(v,h),0.,1.);
    float a2=pow(roughness,4.);
    float den=nh*nh*(a2-1.)+1.;
    float D=a2/(3.14159*den*den);
    float visibility=.5/max(.001,nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2));
    vec3 F0=mix(vec3(.04),base,metallic);
    vec3 F=F0+(1.-F0)*pow(1.-vh,5.);
    return nl*((1.-metallic)*(1.-F)*base/3.14159+F*D*visibility);
  }
  uniform float spin;
  uniform vec3 viewOffset;
  float gauss(float x){return exp(-x*x);}
  float spot(vec2 p,vec2 center,vec2 width){
    vec2 q=(p-center)/width;
    return exp(-dot(q,q));
  }
  float slab(vec2 p,vec2 halfSize,float r){
    vec2 d=abs(p)-halfSize+r;
    return length(max(d,0.))+min(max(d.x,d.y),0.)-r;
  }
  vec3 studio(vec3 R) {
    float side = smoothstep(-.8,.3,-R.z);
    vec3 c=vec3(.028,.045,.09);
    c+=vec3(.12,.18,.29)*smoothstep(-.15,.7,R.y);
    c+=vec3(.26,.44,.95)*gauss((R.x+.54)*2.9)*(1.-smoothstep(-.5,.6,R.z))*gauss((R.y-.28)*2.);
    c+=vec3(.66,.84,1.)*gauss((R.y-.09)*16.)*side;
    c+=vec3(.93,1.03,1.28)*gauss((R.x+.91)*13.)*smoothstep(-.13,.17,R.y);
    c+=vec3(1.,.68,.3)*gauss((R.x-.93)*14.)*smoothstep(-.55,.2,R.z)*gauss(R.y*2.);
    c+=vec3(.4,.55,.78)*gauss((R.y+.07)*52.)*gauss((R.z-.3)*3.);
    c+=vec3(.92,.96,1.)*gauss((R.y-.75)*28.)*smoothstep(.1,.65,R.z);
    return c;
  }
  vec3 foil(vec3 normal,vec3 V,float variation) {
    vec3 R=reflect(-V,normal);
    float a=pos.x*.69+pos.z*.33+R.x*1.4+variation*.14-.41*viewOffset.x;
    float card=gauss((R.x+.23*R.z+.31-.24*viewOffset.x)*8.)*smoothstep(-.3,.65,R.y);
    float f=.3+.19*sin(5.*a)+.39*gauss((a+.03)*3.)+.45*gauss((a+.98)*6.)+.23*R.y;
    return vec3(.61,.36,.102)+vec3(.62,.66,.61)*f+studio(R)*vec3(.34,.21,.11)+vec3(.45,.47,.39)*card;
  }
`
const floorShader = /* glsl */`
  uniform vec4 frame;
  void main(){
    vec2 screen=gl_FragCoord.xy/frame.xy;
    float y=1.-screen.y;
    if(y>frame.w) discard;
    vec2 p=pos.xz;
    p+=viewOffset.xy*vec2(.39,.16);
    vec2 tile=mat2(.836,-.549,.549,.836)*p;
    vec2 st=mod(tile+vec2(2.16,2.92),vec2(7.16,4.66));
    vec2 d=min(st,vec2(7.16,4.66)-st);
    float edge=min(d.x,d.y);
    vec3 noise=texture2D(grain,p*.36).rgb-.5;
    float scatter=texture2D(grain,p*.055).g-.5;
    vec3 V=normalize(cameraPosition-pos);
    vec3 c=vec3(.021,.036,.074)+vec3(.024,.047,.085)*spot(p,vec2(0.,-.5),vec2(11.,8.));
    // A long strip of light washes the brushed slate from behind.
    float soft=spot(p,vec2(-1.45+.55*viewOffset.x,-3.6),vec2(2.1,5.8));
    c+=vec3(.068,.205,.47)*soft;
    c+=vec3(.22,.34,.5)*spot(p,vec2(-2.,-1.),vec2(1.1,4.6));
    c+=vec3(.055,.125,.275)*spot(p,vec2(3.7,-2.8),vec2(2.7,3.));
    c+=vec3(.29,.154,.057)*spot(p,vec2(2.6,2.2),vec2(1.8,2.9));
    c*=1.+.09*noise.g+.045*scatter+.033*sin(floor((tile.x+2.16)/7.16)*53.+floor((tile.y+2.92)/4.66)*6.);
    float aa=max(fwidth(tile.x),fwidth(tile.y))*.65;
    float side=(d.x<d.y?(st.x<2.975?1.:-1.):(st.y<1.975?-1.:1.));
    float bevel=gauss((edge-.021)/(.005+aa))*min(1.,.012/aa);
    c*=1.-.94*(1.-smoothstep(.013-aa,.014+aa,edge));
    c+=bevel*(side>0.?1.:.24)*(.044+c*1.04);
    vec2 foot=p;
    float baseStrength=1.-smoothstep(.10,.48,frame.z);
    float distanceToBase=slab(mat2(.67,.742,-.742,.67)*foot,vec2(1.63,2.13),.26);
    float opening=smoothstep(.3,.81,frame.z);
    vec2 q=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*(p-vec2(.09,.35));
    float shadow=slab(q+vec2(1.30*opening,0.),vec2(1.36+1.3*opening,1.86),.17);
    c*=1.-.66*(1.-smoothstep(-.72,1.23,shadow));
    c*=1.-baseStrength*.79*(1.-smoothstep(-.07,1.29,distanceToBase));
    c*=1.-.45*spot(p,vec2(0.,1.8),vec2(2.7,2.));
    c+=baseStrength*vec3(.085,.135,.21)*gauss((distanceToBase-.14)/.16)*gauss((p.x+1.64)*1.9);
    c+=baseStrength*vec3(.16,.108,.054)*gauss((distanceToBase-.19)/.29)*gauss((p.x-1.57)*1.9);
    c*=.55+.45*spot(p,vec2(0.,.25),vec2(5.,5.));
    c+=noise.x*.024;
    c+=vec3(.108,.145,.19)*spot(p,vec2(-1.77,2.14),vec2(.51,1.54));
    float ratio=frame.x/frame.y;
    float offset=mix(.268,.317,smoothstep(.56,1.21,ratio))-.038*gauss((ratio-.84)*5.);
    float typeHeight=min(.223,ratio*.151);
    float parallax=viewOffset.z;
    vec2 coord=vec2((screen.x-.5)/.892, (offset-y-parallax)/typeHeight)+.5;
    coord-=viewOffset.xy*.014;
    c*=.53+.47*smoothstep(.01,.19,y);
    c*=1.-.59*smoothstep(.66,.99,y);
    float mask=texture2D(stamp,coord).r*step(0.,min(coord.y,coord.x))*step(max(coord.x,coord.y),1.);
    vec3 ice=mix(vec3(.32,.485,.73),vec3(.944,.969,1.),smoothstep(-.25,.89,coord.y));
    ice*=1.-.58*spot(screen,vec2(.49,.57),vec2(.223,.171));
    c=mix(c,ice,mask*.96);
    gl_FragColor=vec4(mix(c,vec3(.027,.051,.098),1.-smoothstep(0.,.235,frame.w-y)),1.);

  }
`

const metalShader = /* glsl */`
  void main(){
    vec3 n=normalize(N), V=normalize(cameraPosition-pos);
    vec3 R=reflect(-V,n);
    float noise=texture2D(grain,localPos.xz*.7).r-.5;
    vec3 col=studio(R)*(.78+noise*.045);
    col+=vec3(.21,.24,.32)*gauss((R.z-.07)*4.)*smoothstep(-.6,.3,R.y);
    float facing=max(0.,dot(n,V));
    float fresnel=pow(1.-min(1.,facing),3.);
    col+=vec3(.06,.09,.15)*fresnel;
    float top=smoothstep(.962,.998,n.y);
    vec2 p=pos.xz;
    vec2 delta=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*(p-vec2(.06,.13));
    float shade=slab(delta,vec2(1.35,1.85),.14);
    vec3 stone=vec3(.04,.069,.125)+vec3(.18,.27,.42)*spot(p,vec2(-1.5,-.7),vec2(1.8,2.6));
    stone+=vec3(.09,.14,.245)*spot(p,vec2(2.,-1.),vec2(1.4,2.));
    stone+=vec3(.034,.065,.16)*gauss((p.y-1.4)*2.);
    stone*=.16+.84*smoothstep(-.47,.62,shade);
    // Finite, satin reflection of the floating book. Project the reflection
    // ray to the underside, then broaden the silhouette with separation.
    float gap=max(.25,1.405-pos.y);
    vec2 hit=p-V.xz*gap/max(.21,V.y);
    vec2 q=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*hit;
    float rim=slab(q,vec2(1.36,1.86),.093);
    float glint=gauss((rim-.14)/.24);
    stone=mix(stone,vec3(.025,.046,.108),.48*(1.-smoothstep(-.32,.32,rim)));
    stone+=glint*mix(vec3(.042,.08,.154),vec3(.151,.142,.133),smoothstep(1.53,1.9,q.y));
    stone+=vec3(.3,.18,.07)*gauss((p.x-1.8)*2.)*smoothstep(-.5,1.,p.y);
    stone+=vec3(.24,.34,.6)*gauss((p.x+2.27)*3.);
    col=mix(col,stone+noise*.034,top);
    col+=vec3(.66,.782,1.)*gauss((p.x+1.72)*1.9)*gauss((n.y-.706)*6.);
    col+=vec3(.47,.51,.58)*gauss((p.x+.69)*1.45)*gauss((n.y-.86)*9.);
    col+=vec3(.35,.48,.68)*gauss((n.y+.48)*3.4)*gauss((p.x+1.37)*1.6);
    col*=.32+.68*smoothstep(.24,.4,abs(p.x-.6));
    col*=smoothstep(-.12,.195,pos.y);
    #ifdef TRIM
      col=foil(n,V,noise)*(.38+.66*gauss((p.x+1.4)*2.4)+.51*gauss((p.x-1.9)*2.6));
    #endif
    col=mix(col,vec3(.022,.036,.071),smoothstep(.035,.365,viewOffset.z));
    gl_FragColor=vec4(col,1.);
  }
`

const bindingShader = /* glsl */`
  void main(){
    vec3 V=normalize(cameraPosition-pos),n=normalize(N);
    vec2 st=vec2(localPos.x, -localPos.z);
    vec2 uv=st/vec2(2.72,3.72)+.5;
    float top=smoothstep(.78,.975,localN.y);
    #ifdef SPINE
      st.x=localPos.y;
      uv.x=st.x/.448+.5;
      top=smoothstep(.2,.95,-localN.x);
    #endif
    vec3 micro=texture2D(grain,(st+localPos.y*.32)*.55).rgb-vec3(.5);
    float marbling=texture2D(grain,st*.077).r-.5;
    float grit=texture2D(grain,st*.275).r-.5;
    vec3 key=normalize(vec3(-.65,.68,-.6));
    vec3 rim=normalize(vec3(.82,.33,.44));
    vec3 leatherSample=texture2D(leather,st*.337).rgb;
    vec3 secondary=texture2D(leather,st*.098+micro.xy*.001).rgb;
    vec2 pores=leatherSample.xy-.5+(secondary.xy-.5)*.24;
    float roughness=clamp(leatherSample.b+grit*.063+marbling*.09,.365,.87);
    #ifdef SPINE
      float cord=min(abs(abs(st.y)-1.62),abs(abs(st.y)-1.286));
      n=normalize(n-tangentV*sign(st.y)*.31*gauss((cord-.027)*124.));
    #endif
    vec3 roughN=normalize(n+(tangentU*pores.x+tangentV*pores.y)*.84+micro*.082);
    float diffuse=max(0.,dot(roughN,key));
    vec3 R=reflect(-V,roughN);

    float grazing=1.-clamp(dot(n,V),0.,1.);
    vec3 color=vec3(.014,.035,.097)+vec3(.009,.102,.306)*diffuse;
    color+=vec3(.04,.108,.32)*(1.-smoothstep(-1.88,1.65,pos.z))*(.42+diffuse);
    color+=vec3(.054,.076,.097)*max(0.,dot(roughN,rim));
    vec3 dye=vec3(.004,.019,.12);
    vec3 keyLight=normalize(vec3(-.49+.27*viewOffset.x,.64-.13*viewOffset.y,-.82));
    vec3 leatherLight=brdf(roughN,V,keyLight,dye,0.,roughness)*vec3(.96,1.27,1.72)
                     +brdf(roughN,V,rim,dye,0.,roughness)*vec3(.53,.37,.23);
    color=sqrt(max(vec3(0.),.62*color*color+leatherLight));
    color*=1.+(leatherSample.b-.56)*.38;
    color+=studio(R)*(.038+pow(grazing,3.)*.42);
    color+=vec3(.17,.3,.48)*gauss((n.y-.71)*4.)*max(0.,-n.x);
    float panel=gauss((R.x+.36+R.z*.24-.24*viewOffset.x)*3.9)*smoothstep(.03,.89,R.y);
    color+=vec3(.064,.086,.121)*panel*(1.21-roughness);
    color+=.056*micro.r+.041*marbling+.054*grit;
    #ifdef SPINE
      color*=1.-.49*gauss((cord-.044)*111.);
      color+=vec3(.042,.069,.113)*gauss(cord*42.);
    #endif
    #ifdef COVER
      color+=vec3(.092,.144,.25)*spot(pos.xz,vec2(-1.32,-1.56),vec2(.87,1.85))*(.94+micro.r*.46)*top;
      color+=vec3(.085,.15,.28)*gauss((localPos.z+1.835)*28.);
      float rule=slab(st-vec2(.052,0.),vec2(1.181,1.647),.008);
      color*=1.-.57*gauss(rule*175.)*top;
      color+=vec3(.058,.083,.136)*gauss((rule-.009)*206.)*top;
      float seam=localPos.x+1.209;
      color*=1.-.71*gauss(seam*84.);
      color+=vec3(.082,.162,.26)*gauss((seam-.023)*148.);
    #endif
    #ifndef PLAIN
      float mark=texture2D(stamp,uv).r*top;
      // Reconstruct a bevel from the foil plate. The highlight rolls from
      // one edge of the raised crest to the other as the binding rotates.
      vec2 d=vec2(.0047)/vec2(2.72,3.72);
      #ifdef SPINE
        d.x=.009;
      #endif
      float west=texture2D(stamp,uv-d.xy*vec2(1.,0.)).r;
      float east=texture2D(stamp,uv+d.xy*vec2(1.,0.)).r;
      float south=texture2D(stamp,uv-d.xy*vec2(0.,1.)).r;
      float north=texture2D(stamp,uv+d.xy*vec2(0.,1.)).r;
      vec3 facet=normalize(n+tangentU*(west-east)*.59+tangentV*(south-north)*.59+micro*.074);
      float relief=texture2D(stamp,uv+vec2(.003,-.003)).r*top;
      if(max(mark,relief)>.001){
      vec3 metal=vec3(1.,.62,.195);
      vec3 shine=brdf(facet,V,keyLight,metal,1.,.35)*.36+brdf(facet,V,rim,metal,1.,.34)*.46;
      vec3 finish=foil(facet,V,micro.y)*(.85+.15*max(dot(facet,keyLight),0.));
      finish=sqrt(finish*finish+shine/(1.+shine)*.67);
      color*=1.-.84*relief;
      color=mix(color,finish+vec3(.13,.109,.064)*(mark-relief),mark);
      }
    #endif
    gl_FragColor=vec4(color,1.);
  }
`
const paperShader = /* glsl */`
  void main(){
    vec3 n=normalize(N);
    float y=localPos.y;
    float f=texture2D(grain,vec2(.3,y*1.44)).r-.5;
    float g=texture2D(grain,vec2(.17,y*.37)).g-.5;
    float x=localPos.x;
    float cut=x+localPos.z*.71;
    float stack=y*315.+.143*sin(cut*3.+y*17.)+.045*sin(cut*16.+y*24.);
    float line=gauss((fract(stack)-.5)*6.);
    float tooth=.11*line*(1.-smoothstep(.23,1.25,fwidth(stack)));
    float grainLine=.028*sin(y*314.+sin(x*1.5)*.61)+.15*f+.11*g-tooth;
    float gather=fract(stack/11.+.018*sin(cut*4.));
    grainLine-=.103*gauss((gather-.49)*8.);
    grainLine+=.049*gauss((gather-.33)*9.);
    grainLine+=.026*(texture2D(grain,vec2(cut*.21,y*1.07)).b-.5);
    float cavity=smoothstep(.115,.182,abs(y));
    float ao=smoothstep(-1.306,-1.16,x);
    float k=dot(n,normalize(vec3(.86,.1,.52)));
    vec3 c=mix(vec3(.52,.605,.77),vec3(.912,.846,.764),clamp(k*.7+pos.x*.18,0.,1.));
    c+=grainLine;
    c*=1.-.56*cavity-.19*gauss((x-.38)*1.6);
    c*=.35+.65*ao;
    c*=1.-.39*gauss((x-.448)*17.)*gauss((y+.069)*10.);
    c*=.975+.025*cos(y*618.);
    float thread=.5+.5*sin((localPos.y+localPos.x*.6)*262.);
    float band=gauss((x+1.231)*13.)*step(.8,abs(localN.z));
    c=mix(c,mix(vec3(.08,.12,.23),vec3(.84,.57,.245),thread),band);
    gl_FragColor=vec4(c,1.);
  }
`
const ribbonShader = /* glsl */`
  void main(){
    vec3 n=normalize(N);
    float f=.72+.28*dot(n,vec3(-.7,.3,.5));
    float thread=texture2D(grain,vec2(localPos.x*.9,.6)).g;
    float selvage=abs(localPos.x-.465-.118*pow(max(.0,-localPos.y/.482),.93));
    vec3 c=vec3(.8,.45,.12)*f+vec3(.38,.36,.23)*gauss((localPos.y+.076)*27.)+.116*thread;
    c*=1.-.27*gauss((selvage-.062)*237.);
    c+=vec3(.24,.2,.103)*gauss((localPos.y+.42)*7.);
    c*=.72+.28*smoothstep(1.8,1.87,localPos.z);
    gl_FragColor=vec4(c,1.);
  }
`

export function materials(textures:Awaited<ReturnType<typeof plates>>) {
  const spin={value:0}, viewOffset={value:new THREE.Vector3()}
  function shader(source:string, variant='',map=textures.cover){
    return new THREE.ShaderMaterial({
      vertexShader, fragmentShader:lighting+source,
      uniforms:{leather:{value:textures.leather},grain:{value:textures.grain},stamp:{value:map},spin,viewOffset},
      defines:variant?{[variant]:1}:{}
    })
  }
  const ribbon=shader(ribbonShader)
  ribbon.side=THREE.DoubleSide
  const floor=shader(floorShader,'',textures.type)
  floor.uniforms.frame={value:new THREE.Vector4()}
  return {floor, trim:shader(metalShader,'TRIM'), metal:shader(metalShader),
    cover:shader(bindingShader,'COVER'), spine:shader(bindingShader,'SPINE',textures.spine),
    backing:shader(bindingShader,'PLAIN'), paper:shader(paperShader), ribbon}
}

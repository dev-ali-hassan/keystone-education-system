import {readFile,writeFile,access} from 'node:fs/promises'
import sharp from 'sharp'
const folder='qa/pass-06/'
const load=async file=>JSON.parse(await readFile(folder+file+'.json','utf8'))
const profiles=await load('motion-profile')
const report=await load('report')
const link=(path,label)=>'<a href="'+path+'"><img loading="lazy" src="'+path+'" alt="'+label+'"><span>'+label+'</span></a>'
const paired=['1.61','2.18'].map((id,i)=>'<h3>'+(i?'About section':'Page connection')+'</h3><div class="pair">'+link('before/1440/'+id+'.jpg','Before')+link('1440/'+id+'.jpg','After')+'</div>').join('')
const study=['front','rear','side','unfold','bend','print','grain'].map((id,i)=>link('study/'+id+'.png',['Neutral · Front','Neutral · Back','Neutral · Edge','Opening','Suspended','Printed arch','Paper surface'][i])).join('')
const detail=['1440','390'].map(width=>'<div class="views">'+['1.54','1.61','1.68','1.78'].map(id=>link('details/join-'+width+'-'+id+'.png',width+' px · '+id+' screens')).join('')+'</div>').join('')
const table=profiles.map(p=>'<h3>'+p.width+' × '+p.height+' at '+p.scale+'×</h3><table><tr><th>Motion</th><th>FPS</th><th>Median</th><th>95th percentile</th></tr>'+p.metrics.map(m=>'<tr><td>'+m.name+'</td><td>'+m.rafFps+'</td><td>'+m.medianMs+' ms</td><td>'+m.p95Ms+' ms</td></tr>').join('')+'</table>').join('')
const sections=['desktop-hero','about','academics','faculty','results','academy-life','contact','contact-hover'].map(i=>link(i==='results'?'1280/r.96.jpg':i+'.png',i.replaceAll('-',' '))).join('')
const sizes=['1280','768'].map(w=>'<h3>'+w+' pixels</h3><div class="views">'+['0','1.61','2.18','a','f','r.5','r.96','l','c'].map((id,i)=>link(w+'/'+id+'.jpg',['Hero','Opening','About','Academics','Faculty','First place','All positions','Academy Life','Contact'][i])).join('')+'</div>').join('')
const html=`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Keystone · Motion review 06</title>
<style>
*{box-sizing:border-box}body{max-width:1450px;margin:auto;background:#071328;color:#f9f5eb;font:16px/1.6 system-ui;padding:4vw 6vw 10vw}
h1,h2{font:normal clamp(41px,5vw,82px)/1.07 Georgia,serif;margin:32px 0 16px;letter-spacing:-.04em}
h2{font-size:clamp(31px,3.4vw,61px);margin-top:76px}h3{font-size:18px;margin:28px 0 14px}
p{max-width:72ch;color:#bdcce4}a,small{color:#edcf9f}small{letter-spacing:.14em}
nav{display:flex;flex-wrap:wrap;gap:8px 24px;margin-bottom:25px}
video{max-width:100%;width:100%;max-height:74vh;display:block;margin:auto;background:#040b16}
.pair,.views{display:grid;gap:14px;grid-template-columns:repeat(2,minmax(0,1fr));margin-bottom:28px}
.views{grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr))}
img{display:block;width:100%;max-height:65vh;object-fit:contain;margin-bottom:6px}a span{font-size:14px;text-transform:capitalize}
table{border-collapse:collapse;width:100%;max-width:780px;font-size:clamp(12px,1.5vw,16px)}td,th{text-align:left;border-bottom:1px solid #ffffff28;padding:8px 6px}
@media(max-width:680px){.pair{grid-template-columns:1fr}}
</style>
<small>KEYSTONE EDUCATION SYSTEM &nbsp; / &nbsp; 06</small>
<h1>Motion review</h1>
<p>Local preview with demonstration content. The portraits, credentials, results and academy photographs are illustrative.</p>
<nav><a href="#faculty">Faculty</a><a href="#mobile">Mobile</a><a href="#paper">Paper study</a><a href="#screens">Screens</a><a href="#performance">Performance</a></nav>
<video controls preload="metadata" poster="desktop-hero.png" src="../pass-06-desktop.mp4"></video>
<p>From the opening book to the Contact button. Use the player to review Academics at 0:29, Faculty at 0:40, Results at 0:52, Academy Life at 1:18 and Contact at 1:33.</p>
<h2 id="faculty">Faculty</h2>
<video controls preload="metadata" poster="1440/f.jpg" src="faculty-motion.mp4"></video>
<p>This close study steps Chrome’s animation clock at 30 frames per second. The wheel turns clockwise for Next. Each portrait rises or falls along the same arc as its neighbor. The selected teacher’s information follows the rotation even if you reverse mid-drag. Swipe sideways on a touchscreen to preserve vertical page scrolling.</p>
<h2 id="mobile">Mobile</h2>
<video controls preload="none" poster="mobile-hero.png" src="../pass-06-mobile.mp4"></video>
<h2 id="paper">Paper study</h2>
<video controls preload="none" poster="desktop-open.png" src="../pass-06-connection.mp4"></video>
<p>The earlier surface repeated one printed plate and calculated lighting before the join bent into place. The revised strip starts at eleven moving page vertices. It smooths changes in direction, restores segment lengths and carries a fine crosswise curve through the turns. The lighting includes the projected join.</p>
<p>A fixed Blender animation would need separate poses for different page sizes, scroll positions and camera angles. The live mesh responds directly to all three. It approximates paper stiffness and shadowing. It does not simulate every fibre, paper collision or light bounce.</p>
${paired}<h3>Attachment at successive scroll positions</h3>${detail}
<h3>Geometry and material</h3><p>The isolated views use the same moving sheet and print material. The book and page attachment are excluded from this study so the edge is visible from both sides.</p><div class="views">${study}</div>
<h2 id="screens">Responsive layouts</h2><p>Open any image to see it at full resolution.</p><div class="views">${sections}</div>${sizes}
<h2 id="performance">Browser performance</h2>
<p>Measured in Chrome ${report.browser} without video capture. The mobile viewport is emulated on the same GPU. The mobile video predates the change to load student portraits earlier. The desktop screencast received 16 frames per second on average, the paper study 11.9 and the mobile capture 37.3. Playback uses 30 frames per second, so some frames repeat. The longest desktop rendering interval during the opening was 168 ms.</p>
<p>${profiles[0].renderer}</p>${table}
<nav><a href="motion-profile.json">Performance data</a><a href="interactions.json">Interaction checks</a><a href="report.json">Responsive and accessibility checks</a></nav>
</html>`
for(const [,path] of html.matchAll(/(?:href|poster|src)="([^"#]+)"/g))await access(folder+path)
await writeFile(folder+'index.html',html)
for(const id of ['1.61','2.18']){
 const shots=await Promise.all(['before/',''].map(prefix=>sharp(folder+prefix+'1440/'+id+'.jpg').resize(1080).toBuffer()))
 await sharp({create:{width:2168,height:675,channels:3,background:'#dac19c'}}).composite(shots.map((input,i)=>({input,top:0,left:1088*i}))).jpeg({quality:94}).toFile(folder+'comparison-'+id+'.jpg')
}

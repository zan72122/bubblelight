// Play that lasts between visits and links the three scenes. Every random
// choice here uses its own generator: the shared sequence behind the
// original scenes, and therefore their bubble paths, stays unchanged.
let keepSeed=7741
const keepRnd=()=>((keepSeed=Math.imul(1103515245,keepSeed)+12345>>>0)/4294967296)
const KR=(a,b)=>a+(b-a)*keepRnd()
// Gameplay coordinates at a depth inside art, as in place(), and back.
function artAt(x,y,z){const s=(focal-z)/focal;return V(x*s,525+(y-525)*s,z)}
function toPlay(v){const s=focal/(focal-v.z);return {x:v.x*s,y:525+(v.y-525)*s}}
function townToPlay(x,y,z){return project(town.localToWorld(V(x,y,z)))}

// ---- Bursts and trails of light, used by every new event ----
const sparkMesh=new T.InstancedMesh(new T.OctahedronGeometry(1,0),basic(0xffffff),900)
sparkMesh.frustumCulled=false;sparkMesh.setColorAt(0,C(0));sparkMesh.count=0;art.add(sparkMesh)
const sparkList=[],sparkMatrix=new T.Matrix4(),sparkTone=C(0xffffff)
// Either a radial burst at (x,y) or a stream that flies from (x,y) to (tx,ty).
function twinkleBurst(x,y,n,{tx,ty,spread=70,life=1.1,color=0xffd690,size=2.6,z=300,delay=0,arc=90}={}){
 for(let i=0;i<n;i++){
  const a=KR(0,tau),r=KR(.25,1)*spread
  sparkList.push({x,y,tx,ty,dx:r*cos(a),dy:r*sin(a)*.8,born:now+delay+(tx===undefined?0:KR(0,.35)),
   life:life*KR(.7,1.25),size:size*KR(.5,1.25),z,arc:arc*KR(.6,1.3),
   color:C(color).lerp(C(0xffffff),KR(0,.45)),spin:KR(0,tau)})
 }
 if(sparkList.length>900)sparkList.splice(0,sparkList.length-900)
}
function updateSparks(){
 let count=0
 for(let i=sparkList.length-1;i>=0;i--){
  const p=sparkList[i],a=(now-p.born)/p.life
  if(a>=1){sparkList.splice(i,1);continue}
  if(a<0)continue
  let x,y
  if(p.tx===undefined){
   const k=1-(1-a)**2.2
   x=p.x+p.dx*k;y=p.y+p.dy*k+38*a*a
  }else{
   const k=smooth(a)
   x=mix(p.x,p.tx,k)+p.dx*.45*sin(PI*k);y=mix(p.y,p.ty,k)-p.arc*sin(PI*k)+p.dy*.3*sin(PI*k)
  }
  const flicker=.55+.45*sin(p.spin*7+a*19)
  const r=p.size*(1-a*.6)*(p.tx===undefined?1:.6+.6*sin(PI*a))
  const s=(focal-p.z)/focal
  sparkMesh.setMatrixAt(count,sparkMatrix.makeRotationZ(p.spin+a*6).scale(V(r*s,r*s*1.6,r*s)).setPosition(x*s,525+(y-525)*s,p.z))
  sparkMesh.setColorAt(count++,sparkTone.copy(p.color).multiplyScalar((2.2+3.6*flicker)*(1-a*.55)))
  if(count>=900)break
 }
 sparkMesh.count=count
 if(count)sparkMesh.instanceMatrix.needsUpdate=sparkMesh.instanceColor.needsUpdate=true
}

// ---- The kingdom remembers its lights ----
// Houses lit on earlier visits answer by themselves as dusk falls,
// nearest to the quay first. All of them are back within nine seconds.
const welcomeHouses=houseState.filter(h=>memory.lit[h.id])
 .sort((a,b)=>Math.hypot(a.x-180,a.d-600)-Math.hypot(b.x-180,b.d-600))
welcomeHouses.forEach((h,i)=>{h.ignite=min(h.ignite,1.3+6.4*i/welcomeHouses.length)})
// Entering the festival directly: the remembered houses are already lit.
function settleWelcome(){
 let changed=false
 for(const h of houseState)if(memory.lit[h.id]&&!h.level){
  h.level=1;litHouses++;litData[h.id*4]=255;changed=true
 }
 if(changed){houseLights.needsUpdate=true;poolUpdate();reflectUpdate()}
}
// Windows wink in rings: a second channel of the light texture.
const ripples=[],winking=new Float32Array(homes.length)
let winkDirty=false
function winkFrom(x,d,start,strength=1,speed=520,width=.22,reach=2600){
 ripples.push({x,d,start,strength,speed,width,end:start+reach/speed+width*3})
}
function winkStreet(h,t){if(h&&h.level>0)winkFrom(h.x,h.d,t,.85,430,.2,700)}
function updateWink(){
 if(!ripples.length&&!winkDirty)return
 winking.fill(0)
 for(let i=ripples.length-1;i>=0;i--)if(now>ripples[i].end)ripples.splice(i,1)
 for(const r of ripples){
  if(now<r.start)continue
  for(const h of houseState){
   if(!h.level)continue
   const delay=Math.hypot(h.x-r.x,h.d-r.d)/r.speed
   winking[h.id]+=r.strength*gauss((now-r.start-delay)/r.width)
  }
 }
 for(const h of houseState)litData[h.id*4+1]=Math.round(255*min(1,winking[h.id]))
 houseLights.needsUpdate=true
 winkDirty=ripples.length>0
}

// ---- Gifts from the quay: buds of light that bloom on the tower ----
const flowerColors=[0xff8fb4,0xffc85a,0xc29bff,0x8fd2ff,0xff9878,0xfff0d8]
const petalGeo=new T.SphereGeometry(1,12,8)
// Shared shader text; the glow and the morning frost are uniforms.
function glowing(color,glow){
 const m=mat(color,.52,0)
 const frost={value:0},shine={value:glow}
 m.onBeforeCompile=shader=>{
  shader.uniforms.frost=frost
  shader.uniforms.shine=shine
  shader.fragmentShader='uniform float frost,shine;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight+=diffuseColor.rgb*shine*(1.-.55*frost);
   outgoingLight=mix(outgoingLight,outgoingLight*.45+vec3(.5,.62,.86)*(.55+.45*diffuseColor.b),frost*.72);
   #include <opaque_fragment>`)
 }
 m.userData.frost=frost
 return m
}
const petalMat=glowing(0xffffff,.82),heartMat=glowing(0xffd27a,1.6)
// Slots follow the vines up the tower beside the lantern, spread so that
// no two flowers touch. The first ones open nearest the flame.
const flowerSlots=[]
for(const [j,i] of [[4,12],[4,26],[0,1],[0,20],[2,8],[2,22],[1,14],[1,5],[3,17],[4,8],[2,15],[1,20],
 [4,23],[1,2],[0,12],[4,1],[3,11],[0,23],[0,17],[3,5],[4,6],[1,25],[1,17],[4,10]]){
 const x=-631+j*8+27*sin(i*.29+j),y=14*i+j*9,z=124+12*sin(i*.47+j)+9
 flowerSlots.push({p:V(x,y,z),turn:new T.Euler(.15*sin(i+j),.2*cos(i*1.7),i*.7),size:10.5+2.5*sin(i*2.3+j)})
}
const flowerBed=group(balcony)
const petals=new T.InstancedMesh(petalGeo,petalMat,flowerSlots.length*6)
const hearts=new T.InstancedMesh(beadGeo,heartMat,flowerSlots.length)
petals.setColorAt(0,C(0))
for(const o of [petals,hearts]){o.frustumCulled=false;o.count=0;flowerBed.add(o)}
const blooms=[]
function plantFlower(slot,color,born){
 blooms[slot]={born,color:C(color)}
}
for(let n=max(0,memory.flowers-flowerSlots.length);n<memory.flowers;n++)
 plantFlower(n%flowerSlots.length,flowerColors[n%flowerColors.length],-10)
const flowerMatrix=new T.Matrix4(),petalMatrix=new T.Matrix4(),flowerQuat=new T.Quaternion(),one=V(1,1,1)
const petalStep=new T.Matrix4(),petalScale=V()
function updateFlowers(){
 let count=0,hearted=0
 blooms.forEach((b,slot)=>{
  if(!b)return
  const age=now-b.born
  if(age<0)return
  const {p,turn}=flowerSlots[slot]
  const open=smooth(age/1.3),pop=1+.35*gauss((age-.75)/.28)
  const r=flowerSlots[slot].size*open*pop*(1+.04*sin(now*1.7+slot))
  flowerQuat.setFromEuler(turn)
  flowerMatrix.compose(p,flowerQuat,one)
  for(let k=0;k<6;k++){
   const a=k*tau/6+slot
   // Hinge each petal near the heart and lift it toward the viewer.
   const cup=mix(1.25,.42,open)+.05*sin(now*2+k)
   petalMatrix.makeRotationZ(a).multiply(petalStep.makeTranslation(0,r*.1,0))
    .multiply(petalStep.makeRotationX(cup)).multiply(petalStep.makeTranslation(0,r*.45,0))
    .scale(petalScale.set(r*.3,r*.55,r*.15))
   petals.setMatrixAt(count,petalMatrix.premultiply(flowerMatrix))
   petals.setColorAt(count++,b.color)
  }
  hearts.setMatrixAt(hearted++,petalMatrix.makeTranslation(0,0,r*.18).scale(petalScale.set(r*.3,r*.3,r*.24)).premultiply(flowerMatrix))
 })
 petals.count=count;hearts.count=hearted
 if(count){petals.instanceMatrix.needsUpdate=petals.instanceColor.needsUpdate=true;hearts.instanceMatrix.needsUpdate=true}
}
// A closed bud rides inside one answering film from the quay.
const budPool=[0,1].map(()=>{
 const bud=new T.Group(),core=basic(C(0xffd27a).multiplyScalar(3.2))
 const shell=glowing(0xffffff,1.35)
 for(let k=0;k<5;k++){
  const a=k*tau/5
  ell(bud,shell,.2*cos(a),.2*sin(a),0,.17,.36,.12).rotation.z=a-PI/2
 }
 ell(bud,core,0,0,0,.2)
 bud.scale.setScalar(.9)
 bud.userData.shell=shell
 return bud
})
function dressGifts(){
 for(const f of floaters){
  if(!f.gift||f.b.bud||!f.b.o.visible)continue
  const bud=budPool.find(o=>!o.parent)
  if(!bud)continue
  bud.userData.shell.color.set(flowerColors[memory.flowers%flowerColors.length])
  f.b.bud=bud;f.b.o.add(bud);f.b.r=max(f.b.r,24);f.sparkAt=now
 }
 // The bud breathes and sheds a few sparks, so small eyes find it.
 for(const f of floaters){
  // Only once the film has grown round the bud, so the sparks frame it.
  if(!f.b.bud||!f.b.o.visible||now<f.sparkAt||f.b.size<16)continue
  f.sparkAt=now+.28
  twinkleBurst(f.b.x,f.b.y,3,{spread:30,life:.9,size:3,color:f.b.bud.userData.shell.color.getHex(),z:288})
 }
 for(const bud of budPool)if(bud.parent){
  bud.rotation.set(.4*sin(now*1.3),now*.9,.3*cos(now*1.1))
  bud.scale.setScalar(.86+.1*sin(now*4.2))
 }
}
function takeGift(p){
 const f=floaters.filter(f=>f.gift&&f.b.bud&&f.b.o.visible&&Math.hypot(f.b.x-p.x,f.b.y-p.y)<max(42,f.b.size+18))
  .sort((a,b)=>Math.hypot(a.b.x-p.x,a.b.y-p.y)-Math.hypot(b.b.x-p.x,b.b.y-p.y))[0]
 if(!f)return false
 const {x,y}=f.b
 recycle(f.b);floaters.splice(floaters.indexOf(f),1)
 const n=memory.flowers++,slot=n%flowerSlots.length,color=flowerColors[n%flowerColors.length]
 remember()
 const to=toPlay(flowerSlots[slot].p)
 twinkleBurst(x,y,26,{spread:52,life:.7,color})
 twinkleBurst(x,y,34,{tx:to.x,ty:to.y,life:.95,color,arc:120,z:240})
 plantFlower(slot,color,now+.9)
 twinkleBurst(to.x,to.y,30,{spread:46,life:1,color,delay:.9,z:200})
 delightAt=now;lastDelivery={x,y}
 return true
}

// ---- Ice lanterns: frozen bubbles that slid under the bridge in winter ----
const iceLanterns=[]
{
 // A frozen film with fern frost; a candle inside fills it with warm light.
 const shellMat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{tm:clockU},
  vertexShader:`varying vec3 N,P,L;void main(){L=position;N=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);P=p.xyz;gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying vec3 N,P,L;uniform float tm;
  ${noiseGL}
  void main(){
   vec3 n=normalize(N),v=normalize(-P);
   float c=clamp(dot(n,v),0.,1.),rim=pow(1.-c,2.4);
   float fern=pow(noise(L.xy*6.+L.z*3.)*noise(L.yz*11.+1.7),1.5);
   float low=smoothstep(.6,-.4,L.y);
   vec3 col=vec3(1.85,.92,.33)*(.35+.65*c)*(.75+.25*sin(tm*4.3+L.x*7.))*(.55+.45*low);
   col+=vec3(.45,.68,1.05)*rim*.7+vec3(1.,.93,.86)*fern*.8;
   gl_FragColor=vec4(col,min(.9,.3+.4*c+rim*.5+fern*.45));
  }`})
 const flameMat=basic(C(0xffb44c).multiplyScalar(7.5)),glint=basic(C(0xd9f1ff).multiplyScalar(1.6))
 for(let i=0;i<12;i++){
  const g=group(town)
  ell(g,flameMat,0,-1.4,0,1.5,2.4,1.5)
  const shell=ell(g,shellMat,0,0,0,7,7,7,filmGeometry)
  shell.renderOrder=1
  mesh(g,new T.TorusGeometry(7.6,.3,6,32),glint,0,-5.2,0).rotation.x=PI/2
  g.visible=false
  // The first ones start mid-river, where they are easiest to see and touch.
  iceLanterns.push({g,phase:(.45+i*.37)%1+.03*sin(i*7),side:sin(i*2.13),ready:-10})
 }
}
function lanternSpot(l){
 const u=(l.phase+now*.0068)%1,d=1180-700*u
 return {u,d,x:river(d)+l.side*26,y:.4+.55*sin(now*1.3+l.phase*40)}
}
function updateLanterns(){
 const shown=min(12,memory.lanterns)
 iceLanterns.forEach((l,i)=>{
  l.g.visible=i<shown
  if(!l.g.visible)return
  const s=lanternSpot(l)
  l.g.position.set(s.x,s.y,-s.d)
  const charge=smooth((now-l.ready)/1.5)
  l.g.scale.setScalar(smooth(s.u/.06)*smooth((1-s.u)/.06)*(.82+.18*charge))
  l.g.children[0].visible=charge>.05
  l.g.rotation.y=now*.2+l.phase*9
 })
}
// A lantern lets its flame go to the nearest dark house, or to a star.
function lanternAt(p){
 const shown=min(12,memory.lanterns)
 for(let i=0;i<shown;i++){
  const l=iceLanterns[i]
  if(now<l.ready||!l.g.visible||l.g.scale.x<.5)continue
  const s=lanternSpot(l),q=townToPlay(s.x,s.y+3,-s.d)
  if(Math.hypot(q.x-p.x,q.y-p.y)<52)return {l,q}
 }
 return null
}
function sendLantern({l,q}){
 l.ready=now+22
 const star=skyMode?nextStar():null
 if(star){
  twinkleBurst(q.x,q.y,40,{tx:star.x,ty:star.y,life:1.3,color:0xffc070,arc:160,z:260})
  lightStar(star,now+1.25)
 }else{
  const h=target(q.x,q.y-40,true)
  if(h){
   twinkleBurst(q.x,q.y,40,{tx:h.sx,ty:h.sy,life:1.1,color:0xffc070,arc:110,z:300})
   lightStreet(h,now+1.1)
  }else{
   twinkleBurst(q.x,q.y,46,{spread:90,life:1.3,color:0xffc070})
   winkFrom(l.g.position.x,-l.g.position.z,now+.2,.9,430,.22,900)
  }
 }
 delightAt=now;lastDelivery={x:q.x,y:q.y}
}

// ---- Festival garlands left on the quay after each big burst ----
const festoons=[]
{
 const cord=mat(0x3b2a26,.8)
 const bulbs=new T.InstancedMesh(beadGeo,basic(0xffffff),6*13)
 bulbs.frustumCulled=false;bulbs.setColorAt(0,C(0));bulbs.count=0;town.add(bulbs)
 const tints=[0xffb347,0xff7d6b,0xffe39a,0x9fd6ff,0xffa0c8,0xfff2d0]
 const spans=[[[river(560)-64,560],[river(575)+64,575]],[[river(650)-64,645],[river(662)+64,662]],
  [[river(735)-64,730],[river(748)+64,748]],[[229,548],[287,606]],[[262,610],[305,690]],[[232,700],[300,772]]]
 spans.forEach(([[ax,ad],[bx,bd]],k)=>{
  const g=group(town)
  const pts=[]
  for(let j=0;j<=12;j++){
   const u=j/12
   pts.push([mix(ax,bx,u),27-9*4*u*(1-u),-mix(ad,bd,u)])
  }
  tube(g,cord,pts,.22,24,4)
  for(const [x,,d] of [pts[0],pts[12]])cyl(g,cord,x,13.5,d,.55,.8,27,6)
  batch(g);g.visible=false
  festoons.push({g,pts,tint:tints[k]})
 })
 festoons.bulbs=bulbs
}
const festoonMatrix=new T.Matrix4(),festoonTone=C(0xffffff)
function updateFestoons(){
 const shown=min(festoons.length,memory.climaxes)
 let count=0
 festoons.forEach((f,k)=>{
  f.g.visible=k<shown&&!winter
  if(!f.g.visible)return
  f.pts.forEach(([x,y,z],j)=>{
   if(j===0||j===12)return
   const sway=.6*sin(now*1.6+j*.7+k)
   festoonMatrix.makeScale(1.15,1.5,1.15).setPosition(x,y-1.7+sway*.3,z+sway)
   festoons.bulbs.setMatrixAt(count,festoonMatrix)
   festoonTone.set([0xffb347,0xff7d6b,0xffe39a,0x9fd6ff,0xffa0c8][(j+k)%5]).multiplyScalar(3.4+1.1*sin(now*3.1+j*1.9+k))
   festoons.bulbs.setColorAt(count++,festoonTone)
  })
 })
 festoons.bulbs.count=count
 if(count)festoons.bulbs.instanceMatrix.needsUpdate=festoons.bulbs.instanceColor.needsUpdate=true
}

// ---- Winter: the snow keeps its frozen bubbles; the bridge counts them ----
let snowRestored=false,lastThrough=0,lastResting,lastRestingCount=0
function restoreSnow(){
 if(snowRestored)return
 snowRestored=true
 const before=seed
 for(const [x,y,d,r,roof] of memory.snow){
  const b=glass(r)
  b.u.growth.value=1;b.frozen=true;b.r=r;b.start=-100
  b.site={x,y,d,r,roof:!!roof}
  crystal(b)
  ground(b)
  b.o.geometry=smallFilm;b.fern.geometry=fernShell(3)
  resting.push(b)
 }
 seed=before
 lastResting=resting.at(-1);lastRestingCount=resting.length
 contactShadows()
}
function rememberSnow(){
 if(throughBridge>lastThrough){memory.lanterns+=throughBridge-lastThrough;lastThrough=throughBridge;remember()}
 if(resting.length!==lastRestingCount||resting.at(-1)!==lastResting){
  lastResting=resting.at(-1);lastRestingCount=resting.length
  memory.snow=resting.map(b=>[b.site.x,b.site.y,b.site.d,b.site.r,b.site.roof?1:0])
  remember()
 }
}
// Flowers on the tower wear frost in the morning.
function frostFlowers(on){
 for(const m of [petalMat,heartMat,...budPool.map(b=>b.userData.shell)])m.userData.frost.value=on?1:0
}

// ---- Scene changes and the per-frame step ----
function chronicleScene(){
 const tower=!winter&&!festival
 for(const l of iceLanterns)l.g.visible=false
 flowerBed.visible=!festival
 frostFlowers(winter)
 if(festival)settleWelcome()
 showSky(tower,festival)
 sparkList.length=0
}
function chronicleUpdate(){
 if(!winter&&!festival){
  for(const h of houseState)if(h.level>0&&!memory.lit[h.id]){memory.lit[h.id]=1;remember()}
  dressGifts()
  updateWink()
  updateLanterns()
  skyUpdate()
 }
 if(winter)rememberSnow()
 updateFestoons()
 updateFlowers()
 updateSparks()
 if(festival)skyUpdate()
 flushMemory()
}
function chronicleState(){
 return {memory:{visits:memory.visits,lit:memory.lit.reduce((a,b)=>a+b,0),done:memory.done,sky:memory.sky,
  starsLit:memory.starsLit,flowers:memory.flowers,lanterns:memory.lanterns,letters:memory.letters,
  climaxes:memory.climaxes,snow:memory.snow.length},
  flowers:blooms.filter(Boolean).length,
  gifts:floaters.filter(f=>f.gift&&f.b.bud&&f.b.o.visible).map(f=>({...screen(f.b.x,f.b.y),radius:f.b.size})),
  lanterns:iceLanterns.filter(l=>l.g.visible).map(l=>{const s=lanternSpot(l),q=townToPlay(s.x,s.y+3,-s.d);return {...screen(q.x,q.y),ready:now>=l.ready&&l.g.scale.x>=.5}}),
  garlands:festoons.filter(f=>f.g.visible).length,
  ...skyState()}
}

// One evening in the tower, as a state machine. The night is never
// announced: three street corners call in turn, each delivery wakes a town,
// the three towns gather their bubbles into one giant bubble, the castle
// answers with the kingdom lit and a treasure, and the evening stays open
// for free play until the sunset bubble is touched. Every change of act is
// one function below (wake, beginGather, burstGiant, treasureSet, sunset),
// so later work can hang sounds on them. Only the scene clock `now` and the
// state of play decide when an act changes.
const EMBER=.32
const CASTLE_TOWN=4
// Five towns cut by the river and by the bridges at 812, 1320 and 2110.
const townOf=(x,d)=>d>=2110?3:d<1320?(x>river(d)?0:1):(x>river(d)?4:2)
for(const h of houseState){
 h.town=townOf(h.x,h.d);h.ember=progress.ember[h.id];h.hue=progress.hue[h.id]
 const k=h.id*4
 h.level=h.ember?EMBER:0
 litData[k]=Math.round(h.level*255);litData[k+1]=litData[k+2]=h.hue;litData[k+3]=255
}
houseLights.needsUpdate=true;poolUpdate();reflectUpdate()
const townHouses=[0,1,2,3,4].map(i=>houseState.filter(h=>h.town===i))
// Street corners that can call: existing landmarks only, all in view.
const corners=[
 {town:0,kind:'quay',x:182,y:12,d:604},
 {town:0,kind:'mill',x:391,y:81,d:1087},
 {town:0,kind:'stall',x:322,y:10,d:790},
 {town:1,kind:'bridge',x:river(812)-50,y:22,d:812,bridge:812},
 {town:1,kind:'barrels',x:river(760)-82,y:10,d:760},
 {town:2,kind:'bridge',x:river(1320)-55,y:22,d:1320,bridge:1320},
 {town:2,kind:'lane',x:river(1900)-95,y:30,d:1900},
 {town:3,kind:'bridge',x:river(2110),y:22,d:2110,bridge:2110},
 {town:3,kind:'hill',x:560,y:60,d:2200}]
scene.updateMatrixWorld()
for(const c of corners){
 const p=project(town.localToWorld(V(c.x,c.y,-c.d)))
 c.sx=p.x;c.sy=p.y
 c.house=townHouses[c.town].reduce((a,q)=>Math.hypot(q.x-c.x,q.d-c.d)<Math.hypot(a.x-c.x,a.d-c.d)?q:a)
}
const castleSpot=project(town.localToWorld(V(510,300,-1820)))
// Houses lit by one bubble grow smoothly with its size: a puff 5-7, about a
// second some 30, about two seconds nearly a whole town.
const housesFor=r=>3+85*sat((r-23)/117)**2
// How far into the valley a bubble of this size can carry: a puff reaches
// the near towns, a second the middle, two seconds the far hill.
const reachFor=r=>800+1800*sat((r-23)/117)

// ---- the plan of a night: three corners, their order, shapes, treasure ----
function shuffled(list,random){
 const a=[...list]
 for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
function planBase(n){
 const random=nightRandom(n,0)
 let towns=shuffled([0,1,2,3],random).slice(0,3)
 let picks=towns.map(t=>{const list=corners.filter(c=>c.town===t);return list[Math.floor(random()*list.length)]})
 let shapes=shuffled([0,1,2,3,4,5],random).slice(0,3)
 // The very first evening starts at the quay, beside the children.
 if(n===0){
  const rest=picks.filter(c=>c.town!==0).slice(0,2)
  while(rest.length<2)rest.push(corners.find(c=>c.town!==0&&!rest.includes(c)&&c.kind==='bridge'))
  picks=[corners[0],...rest]
 }
 return {picks,shapes,random}
}
function planNight(n){
 const plan=planBase(n)
 if(n>0){
  // Never the same order or the same shapes two nights running.
  const prev=planBase(n-1)
  if(plan.picks.every((c,i)=>c===prev.picks[i]))plan.picks=[plan.picks[1],plan.picks[2],plan.picks[0]]
  if(plan.shapes.filter((s,i)=>s===prev.shapes[i]).length>=2)plan.shapes=plan.shapes.map(s=>(s+1)%6)
 }
 return {corners:plan.picks,shapes:plan.shapes,treasure:chooseTreasure('tower',plan.random)}
}

// ---- small films: calls rising from corners, children's bubbles, the band ----
const beadCount=360
const beadMat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{tm:clockU,panorama},
 vertexShader:`varying vec3 N,P;varying vec3 info;
 void main(){
  info=instanceColor;
  N=normalMatrix*normal;
  vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
  P=p.xyz;
  gl_Position=projectionMatrix*p;
 }`,
 fragmentShader:`varying vec3 N,P;varying vec3 info;uniform float tm;uniform sampler2D panorama;
 void main(){
  vec3 n=normalize(N),v=normalize(-P),r=reflect(-v,n);
  float c=clamp(dot(n,v),0.,1.),seed=info.r,glow=info.g;
  float thick=437.+79.*sin(seed+3.*n.x+1.6*sin(4.*n.y+tm))+94.*n.y;
  vec3 phase=.5-.5*cos(6.283185*2.67*thick*sqrt(.439+.561*c*c)/vec3(626.,524.,431.));
  float rim=pow(1.-c,1.4),core=pow(c,3.);
  float glint=pow(max(0.,dot(r,normalize(vec3(-.56+.27*sin(seed),.83,.18)))),19.);
  vec3 warm=info.b>.5?vec3(1.,.62,.3):vec3(1.,.43,.1);
  vec3 col=texture2D(panorama,vec2(.62,.45)+.25*r.xy).rgb*.38;
  col+=vec3(.008,.028,.072)+phase*phase*(.22+1.1*rim)+vec3(1.,1.6,3.)*glint+warm*glow*(.5+2.4*core);
  gl_FragColor=vec4(col,min(.94,.06+rim*.58+.38*glint+glow*.4*core));
 }`})
const eveningLayer=group(art)
const beads=new T.InstancedMesh(new T.SphereGeometry(1,12,9),beadMat,beadCount)
beads.frustumCulled=false;beads.renderOrder=-1;beads.onBeforeRender=captureStreet
beads.setColorAt(0,C(0));beads.count=0
eveningLayer.add(beads)
const beadM=new T.Matrix4(),beadC=C(0)
let beadN=0
function putBead(x,y,z,r,seed,glow=0,warm=0){
 if(beadN>=beadCount||r<.2)return
 const s=(focal-z)/focal
 beads.setMatrixAt(beadN,beadM.makeScale(r*s,r*s,r*s).setPosition(x*s,525+(y-525)*s,z))
 beads.setColorAt(beadN++,beadC.setRGB(seed,glow,warm))
}

// ---- buds on the tower vine, and the flowers of earlier nights ----
// Three buds on a tendril hanging from the treasure branch, in view on any
// screen shape. Big enough to read from across a room: they are the only
// sign of how far the evening has come.
const budPlaces=[[-124,52],[-139,98],[-125,144]]
const budSlots=budPlaces.map(([x,y])=>artAt(x,y,152))
{
 const tendril=overlay(eveningLayer,150)
 const path=[[-136,12],[-122,36],[-134,76],[-142,100],[-128,128],[-125,152],[-134,172]]
 const curve=spline(path.map(([x,y])=>[x,y,0]))
 tube(tendril,vine,curve,2.2,30,5)
 for(let i=0;i<9;i++){
  const p=curve.getPoint(.06+.9*i/8)
  bead(tendril,i%3?leaf:vine,p.x+R2(-6,6),p.y,R2(-2,2),5,R2(7,11),2.2).rotation.z=R2(-2,2)
 }
 batch(tendril)
}
const flowerColors=[0xffd27a,0xff8fb4,0x8fd2ff,0x8fffb8,0xc29bff,0xfff07a,0xf2f6ff,0xffb08a]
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
 m.userData.frost=frost;m.userData.shine=shine
 return m
}
const petalMat=glowing(0xffffff,.82),heartMat=glowing(0xffd27a,1.6)
const sepalMat=glowing(0x6f9a52,.22)
// Flower slots follow the vines up the tower, clear of the three buds.
const flowerSlots=[]
for(const [j,i] of [[4,12],[4,26],[0,1],[0,20],[1,14],[1,5],[3,17],[4,8],[1,20],[4,23],[1,2],[0,12],
 [4,1],[3,11],[0,23],[0,17],[3,5],[4,6],[1,25],[1,17],[4,10],[3,1],[0,8],[3,24]]){
 const p=V(-631+j*8+27*sin(i*.29+j),14*i+j*9,124+12*sin(i*.47+j)+9)
 if(budSlots.some(b=>b.distanceTo(p)<44))continue
 flowerSlots.push({p,turn:new T.Euler(.15*sin(i+j),.2*cos(i*1.7),i*.7),size:10.5+2.5*sin(i*2.3+j)})
}
const flowerBed=group(balcony)
const petals=new T.InstancedMesh(petalGeo,petalMat,(flowerSlots.length+3)*6)
const hearts=new T.InstancedMesh(beadGeo,heartMat,flowerSlots.length+3)
const sepals=new T.InstancedMesh(petalGeo,sepalMat,15)
petals.setColorAt(0,C(0))
for(const o of [petals,hearts,sepals]){o.frustumCulled=false;o.count=0;flowerBed.add(o)}
// Shapes that come back from the corners: star, flower, heart, fish, bird, moon.
const shapeModel=k=>[()=>charmModel('tower',0),()=>charmModel('tower',1),()=>charmModel('tower',2),
 ()=>charmModel('festival',4),()=>charmModel('tower',5),()=>charmModel('tower',3)][k]()
const shapeHue=[5,1,1,5,2,6]
const buds=budSlots.map((p,i)=>({p,i,open:-1,shape:-1,model:null}))
function flowerHue(k){return flowerColors[k]??flowerColors[0]}
const flowerM=new T.Matrix4(),petalM=new T.Matrix4(),flowerQ=new T.Quaternion(),one=V(1,1,1),stepM=new T.Matrix4(),scaleV=V()
function drawFlower(p,turn,r,open,color,count,hearted,slot){
 flowerQ.setFromEuler(turn)
 flowerM.compose(p,flowerQ,one)
 for(let k=0;k<6;k++){
  const a=k*tau/6+slot
  const cup=mix(1.25,.42,open)+.05*sin(now*2+k)
  petalM.makeRotationZ(a).multiply(stepM.makeTranslation(0,r*.1,0))
   .multiply(stepM.makeRotationX(cup)).multiply(stepM.makeTranslation(0,r*.45,0))
   .scale(scaleV.set(r*.3,r*.55,r*.15))
  petals.setMatrixAt(count,petalM.premultiply(flowerM))
  petals.setColorAt(count++,beadC.set(color))
 }
 hearts.setMatrixAt(hearted,petalM.makeTranslation(0,0,r*.18).scale(scaleV.set(r*.3,r*.3,r*.24)).premultiply(flowerM))
 return count
}
const budTurn=new T.Euler(0,0,0)
function updateFlowers(){
 let count=0,hearted=0,closed=0
 flowerSlots.forEach((s,slot)=>{
  // The newest flowers are the ones of the last nights.
  const n=progress.flowers.length-ev.pendingFlowers,k=n-1-slot
  if(k<0)return
  const hue=progress.flowers[(n-1-slot+n)%n]
  count=drawFlower(s.p,s.turn,s.size*(1+.04*sin(now*1.7+slot)),1,flowerHue(hue),count,hearted++,slot)
 })
 for(const b of buds){
  if(winter||festival)continue
  const age=now-b.open
  if(b.open<0||age<0){
   // A closed bud: five sepals around a coloured tip, breathing a little.
   const r=17*(1+.05*sin(now*2.1+b.i*2))
   flowerQ.setFromEuler(budTurn.set(0,0,.3*sin(now*.7+b.i)))
   flowerM.compose(b.p,flowerQ,one)
   for(let k=0;k<5;k++){
    petalM.makeRotationZ(k*tau/5).multiply(stepM.makeRotationX(.28)).multiply(stepM.makeTranslation(0,r*.32,r*.1)).scale(scaleV.set(r*.32,r*.62,r*.28))
    sepals.setMatrixAt(closed++,petalM.premultiply(flowerM))
   }
   // A warm light waits inside each closed bud.
   hearts.setMatrixAt(hearted++,petalM.makeTranslation(0,0,r*.2).scale(scaleV.set(r*.34,r*.34,r*.3)).premultiply(flowerM))
   continue
  }
  const open=smooth(age/1.3),pop=1+.35*gauss((age-.75)/.28)
  count=drawFlower(b.p,budTurn.set(.1,0,b.i*.9),30*open*pop*(1+.04*sin(now*1.7+b.i)),open,flowerHue(shapeHue[b.shape]),count,hearted++,b.i)
  if(b.model){
   const s=11*smooth((age-.5)/.8)
   b.model.position.set(b.p.x,b.p.y,b.p.z+9)
   b.model.scale.set(s,-s,s)
   b.model.rotation.set(0,.6*sin(now*1.3+b.i),0)
  }
 }
 petals.count=count;hearts.count=hearted;sepals.count=closed
 if(count){petals.instanceMatrix.needsUpdate=petals.instanceColor.needsUpdate=true;hearts.instanceMatrix.needsUpdate=true}
 if(closed)sepals.instanceMatrix.needsUpdate=true
}
function frostFlowers(on){
 for(const m of [petalMat,heartMat,sepalMat])m.userData.frost.value=on?1:0
}

// ---- three colour dews on the leaves at the front of the balcony ----
const dewHues=[1,2,3]
const dews=dewHues.map((hue,i)=>{
 const [r,g,b]=tintRGB[hue]
 const m=new T.MeshStandardMaterial({color:new T.Color(r,g,b),emissive:new T.Color(r,g,b),emissiveIntensity:1.1,roughness:.08,metalness:.1,transparent:true,opacity:.9})
 const o=mesh(balcony,ballGeo,m)
 const shine=mesh(o,ballGeo,basic(C(0xffffff).multiplyScalar(2.4)),-.34,-.38,.62)
 shine.scale.setScalar(.2)
 return {o,hue,i,x:[-560,-462,-364][i],y:[1004,1012,1006][i],z:390,kick:-100}
})
function updateDews(){
 for(const d of dews){
  const picked=stampTreasure<0&&pickedHue===d.hue,a=now-d.kick
  const r=(17+(picked?4+1.2*sin(now*4.4):0))*(1+.18*exp(-3*a)*sin(16*a))
  const p=artAt(d.x,d.y+2*sin(now*1.3+d.i),d.z)
  d.o.position.copy(p)
  const s=(focal-d.z)/focal
  d.o.scale.set(r*s,r*s*(.9+.06*sin(now*2+d.i)),r*s)
  d.o.material.emissiveIntensity=picked?1.9+.4*sin(now*4.4):.85
 }
}
function touchDew(p){
 const d=dews.filter(d=>Math.hypot(p.x-d.x,p.y-d.y)<50).sort((a,b)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(p.x-b.x,p.y-b.y))[0]
 if(!d)return false
 d.kick=now
 if(stampTreasure<0&&pickedHue===d.hue)pickedHue=0
 else{pickedHue=d.hue;stampTreasure=-1}
 calm(()=>glitter(d.x,d.y,{sx:d.x,sy:d.y-30},12))
 delightAt=now;lastDelivery={x:d.x,y:d.y}
 return true
}
// A bubble blown after touching a treasure carries a small copy of it.
function dressBubble(b){
 if(b.charm){b.charm.removeFromParent();b.charm=null}
 b.stamp=winter||festival||b.giant?-1:stampTreasure
 if(b.stamp>=0){b.charm=treasureModel(b.stamp).clone();art.add(b.charm)}
}
function updateDressed(){
 for(const b of [held,...flying,...ruptures])if(b?.charm){
  const torn=b.burst!==undefined
  b.charm.visible=b.o.visible&&!torn
  // place() put the film at scaled coordinates; follow the same depth.
  const z=b.o.position.z,s=(focal-z)/focal
  b.charm.position.set(b.x*s,525+(b.y-525)*s,z)
  const k=b.size*.46*s
  b.charm.scale.set(k,-k,k)
  b.charm.rotation.set(.16*sin(now*1.3+b.u.seed.value),now*1.15,.12*sin(now*1.7))
 }
}

// ---- the session ----
const ev={phase:'call',t0:0,plan:null,calls:[],giant:null,giantUsed:false,gatherAt:Infinity,burstAt:Infinity,
 treasureAt:Infinity,sleepAt:-100,sky:.34,first:null,demo:false,lastFrame:0,shapesIn:[],helped:0,
 sunset:null,orbAt:Infinity,wakeTimes:[],burst:null,giantPress:-100,pendingFlowers:0,paintSaveAt:Infinity,noTreasureAt:Infinity,nextAt:Infinity,autoGiant:null}
let millBoost=0
// The night index of the evening being played (a seed planted tonight
// has grown by the next one).
function eveningNight(){return ev.night}
function beginEvening(t0){
 ev.night=progress.nights
 ev.plan=planNight(progress.nights)
 ev.t0=t0;ev.phase='call';ev.giant=null;ev.giantUsed=false
 ev.gatherAt=ev.burstAt=ev.treasureAt=ev.orbAt=ev.noTreasureAt=ev.nextAt=Infinity
 ev.autoGiant=null
 ev.first=null;ev.demo=false;ev.helped=0;ev.firstSettle=Infinity;ev.wakeTimes=[];ev.burst=null;ev.pendingFlowers=0
 ev.calls=ev.plan.corners.map((c,i)=>({c,i,town:c.town,state:i?'wait':'active',at:i?Infinity:t0,wakeAt:Infinity,level:0,lastSmall:-100,small:0,shape:ev.plan.shapes[i]}))
 nextTreasure=ev.plan.treasure
 for(const b of buds){b.open=-1;b.shape=-1;if(b.model){b.model.removeFromParent();b.model=null}}
 for(const s of ev.shapesIn)s.removeFromParent()
 ev.shapesIn=[]
 // A first delivery is already on the breeze when the evening begins.
 const c=ev.calls[0].c
 const i=blow(3450),b=flying[i]
 b.mine=false;b.wait=true;tintBubble(b,0)
 if(b.charm){b.charm.removeFromParent();b.charm=null}
 b.stamp=-1
 Object.assign(b,{start:t0-4.8,endX:c.sx+18,endY:c.sy-60,life:10.5,phase:3,sx:b.x,sy:b.y})
 ev.first=b
}
const activeCalls=()=>ev.calls.filter(c=>c.state==='active')
const awakeCount=()=>ev.calls.filter(c=>c.state==='awake').length
function activate(c){c.state='active';c.at=now;callStarted(c)}
// Act changes. Each is the one place where that moment happens.
function callStarted(c){delightAt=max(delightAt,now-.2)}
function wake(c){
 c.state='awake';c.wakeAt=now;ev.wakeTimes.push(now)
 if(ev.phase==='call')ev.phase='deliver'
 const b=buds[c.i]
 b.open=now+.9;b.shape=c.shape
 b.model=shapeModel(c.shape).clone();balcony.add(b.model)
 b.model.scale.setScalar(.001)
 // The corner sends its shape back to the tower in a ribbon of light.
 const to=toPlay(b.p)
 twinkleBurst(c.c.sx,c.c.sy-20,42,{tx:to.x,ty:to.y,life:1,color:flowerHue(shapeHue[c.shape]),arc:160,z:260})
 twinkleBurst(c.c.sx,c.c.sy-20,30,{spread:80,life:1.2,color:0xffd690,z:300})
 if(c.c.kind==='mill')millBoost=1
 // The first delivery of the evening, if still waiting, settles softly.
 if(ev.first&&flying.includes(ev.first))ev.firstSettle=now+3
 delightAt=now;lastDelivery={x:c.c.sx,y:c.c.sy}
 if(ev.calls.every(c=>c.state==='awake'))beginGather()
}
function beginGather(){ev.phase='gather';ev.gatherAt=now}
// The band needs a few seconds to reach the tower before the ring can take it.
function wantsGiant(){return !winter&&!festival&&ev.phase==='gather'&&!ev.giantUsed&&now-ev.gatherAt>=6}
// A giant bubble let go of by a scene change waits for the next press.
function cancelGiant(b){
 recycle(b)
 if(ev.giant===b){ev.giant=null;ev.giantUsed=false;ev.phase='gather';ev.gatherAt=min(ev.gatherAt,now-6)}
 for(const m of ev.shapesIn)m.removeFromParent()
 ev.shapesIn=[]
}
function makeGiant(){
 const b=calm(()=>glass(1))
 b.giant=true;b.mine=true;b.hue=pickedHue;b.stamp=-1
 b.u.tint.value.set(1,.62,.2)
 ev.giant=b;ev.giantUsed=true;ev.phase='climax';ev.giantPress=now
 // The three shapes from tonight's corners float inside it.
 ev.shapesIn=ev.calls.map(c=>{const m=shapeModel(c.shape).clone();art.add(m);return m})
 return b
}
// The giant bubble grows past the usual limit while it is held.
const giantRadius=ms=>62+158*(1-exp(-max(0,ms)/1700))
function inflateGiant(b,ms){
 const r=giantRadius(ms),k=smooth(ms/700)
 place(b,-124+k*(r*.8+10),536+r*.18*k+3*sin(now*2),170+70*k,r,.08+.3*sat((r-62)/158),k*.9)
 b.o.scale.x*=.8+.2*k
 b.o.scale.z*=.5+.5*k
}
function launchGiant(b){
 // Even a short breath grows into a proper giant as it leaves.
 b.launchAt=b.start=now;b.r0=b.size;b.r=max(b.size,124)
 b.sx=b.x;b.sy=b.y;b.endX=castleSpot.x+10;b.endY=castleSpot.y-30
 b.life=7
 flying.push(b)
 return b
}
function flowGiant(b){
 const age=now-b.start,u=smooth(age/b.life),kick=now-(b.kick??-100)
 const wob=1+.06*exp(-2.5*kick)*sin(18*kick)
 b.x=mix(b.sx,b.endX,u)+26*sin(age*.9)*(1-u)
 b.y=mix(b.sy,b.endY,u)-70*sin(PI*u)+6*sin(age*1.7)
 const grow=mix(b.r0,b.r,smooth(age/.9))
 place(b,b.x,b.y,250,grow*wob*(1+.015*sin(now*2.3)),.2+.25*u,.9)
 // Above the castle it waits a moment, then opens by itself.
 if(now-b.launchAt>=b.life+2.2)burstGiant(b)
}
function touchGiant(b){
 if(now-b.launchAt>=4.5)return burstGiant(b)
 // Too early: it wobbles and hurries on toward the castle.
 b.kick=now
 if(b.life>4.6)b.life=max(4.6,b.life-.8)
 calm(()=>glitter(b.x,b.y,{sx:b.x,sy:b.y+60},14))
 delightAt=now;lastDelivery={x:b.x,y:b.y}
 return false
}
let nightFire=null
function burstGiant(b){
 const i=flying.indexOf(b)
 if(i<0)return false
 flying.splice(i,1)
 b.burst=now;ruptures.push(b)
 popped++;lastDelivery={x:b.x,y:b.y};delightAt=now
 ev.burstAt=now;ev.phase='reward';ev.burst={x:b.x,y:b.y}
 const h=target(max(-67,b.x),b.y+35)
 calm(()=>glitter(b.x,b.y,h,150,b.size))
 nightFire??=festivalFireworks(art)
 calm(()=>nightFire.launch({x:b.x,y:b.y,r:80},420))
 // Each shape the corners sent back opens as a firework of that shape,
 // and a rain of light falls over the town.
 ev.calls.forEach((c,k)=>shapeBurst(b.x+(k-1)*170,b.y-70-30*(k%2),c.shape,{size:84,color:flowerHue(shapeHue[c.shape]),delay:.25+.45*k,n:72,life:3.4}))
 for(let k=0;k<7;k++){
  const x=b.x+(k-3)*120
  twinkleBurst(x,b.y-150,12,{tx:x+40*sin(k*2.3),ty:b.y+420,life:2.4,delay:1+.18*k,spread:50,arc:24,color:0xffe7a8,z:270})
 }
 for(const m of ev.shapesIn)m.removeFromParent()
 ev.shapesIn=[]
 // The child's own burst leaves embers in the streets under it; the
 // rest of the kingdom answers in the colours painted so far.
 const near=[...houseState].sort((p,q)=>Math.hypot(p.sx-b.x,p.sy-b.y)-Math.hypot(q.sx-b.x,q.sy-b.y)).slice(0,40)
 for(const q of near){q.ember=1;if(b.hue)paintHouse(q,now+.6+Math.hypot(q.sx-b.x,q.sy-b.y)*.004,b.hue)}
 for(const q of houseState)if(!q.on)q.ignite=min(q.ignite,now+.5+Math.hypot(q.sx-b.x,q.sy-b.y)*.0042)
 addStar(progress.nights+1,true,{x:b.x,y:b.y})
 progress.shapes=ev.calls.map(c=>c.shape)
 progress.pops++
 flushSave()
 if(ev.plan.treasure>=0)spawnGift(ev.plan.treasure,now+4,{ox:castleSpot.x,oy:castleSpot.y},{hx:170,hy:360,wait:6,onOpen:treasureSet})
 else ev.noTreasureAt=now+5
 return true
}
function treasureSet(){
 if(ev.phase!=='reward')return
 ev.phase='free';ev.treasureAt=now;ev.orbAt=now+6
 progress.nights++
 nextTreasure=-1
 // Tonight's buds become flowers of the tower; they stay buds until sunset.
 for(const c of ev.calls)progress.flowers.push(shapeHue[c.shape]%8)
 progress.flowers=progress.flowers.slice(-MAX_FLOWERS)
 ev.pendingFlowers=min(3,progress.flowers.length)
 flushSave()
 // A seed is left behind for the child to drop anywhere in the town.
 offerSeed(170,360)
}
function sunset(){
 ev.phase='sleep';ev.sleepAt=now;ev.orbAt=Infinity
 // A seed nobody placed falls by itself, so it is never lost.
 if(seedBall&&!seedBall.fall)letSeedFall()
 litHouses=0
 for(const h of houseState){
  if(h.on||h.ignite<Infinity)sleepMotes.push([now+.25+(2300-h.d)*.0011+R2(0,.35),h])
  h.on=false;h.ignite=Infinity
  h.fade=now+.25+(2300-h.d)*.0011+R2(0,.35)
 }
 sleepMotes.sort((a,b)=>b[0]-a[0])
 for(const b of [...flying])if(b.giant){flying.splice(flying.indexOf(b),1);recycle(b)}
 flushSave()
 ev.nextAt=now+3.5
}
const sleepMotes=[]

// ---- deliveries ----
function paintHouse(q,when,hue){
 q.paintAt=min(q.paintAt,when)
 q.paintHue=hue>6?1+(q.id*5+progress.pops)%6:hue
 q.paintSave=true
}
// One delivery lights one town: the nearest n windows (painted when the
// bubble carries a colour) and n more that were still dark, as a wave that
// crosses the chosen streets within about three seconds.
function lightTown(h,t,n,{hue=0,child=false}={}){
 const list=townHouses[h.town].map(q=>({q,cost:max(0,abs(q.x-h.x)+.86*abs(q.d-h.d)+12*sin(q.x*.17))})).sort((a,b)=>a.cost-b.cost)
 const chosen=[]
 let fresh=0
 for(const item of list){
  const near=chosen.length<n,unlit=!item.q.on&&item.q.ignite===Infinity
  if(!near&&fresh>=n)break
  if(!near&&!unlit)continue
  if(unlit)fresh++
  chosen.push({...item,unlit})
 }
 const far=max(1,...chosen.map(c=>c.cost)),spread=min(.017,2.6/far)
 chosen.forEach(({q,cost,unlit},i)=>{
  const when=t+spread*cost+.012*i
  if(unlit)q.ignite=when
  if(child)q.ember=1
  if(hue)paintHouse(q,when,hue)
 })
 return fresh
}
function deliver(b,h,share=1){
 // A bubble that bursts at a calling corner always answers that corner.
 const call=activeCalls().find(c=>Math.hypot(c.c.sx-b.x,c.c.sy-b.y-40)<150)
 if(call)h=call.c.house
 const n=max(5,Math.round(housesFor(b.r)*share))
 lightTown(h,now+.82,n,{hue:b.hue,child:true})
 // A colour that has finished spreading is written down once.
 if(b.hue)ev.paintSaveAt=now+4.2
 childLight(h.town)
}
function childLight(townIndex){
 progress.pops++
 if(ev.phase==='call'||ev.phase==='deliver'){
  const c=ev.calls.find(c=>c.state==='active'&&c.town===townIndex)
  if(c)wake(c)
 }
}
function lanternLight(h,t){
 lightTown(h,t,8,{child:true})
 childLight(h.town)
}
// Small lights the helpers give: never a whole town, never an awakening.
function helperLight(c,n=5){
 lightTown(c.c.house,now+.5,n,{child:false})
 twinkleBurst(c.c.sx,c.c.sy-60,16,{spread:40,life:.9,color:0xffd690,z:300})
}
// A released bubble heads for a calling corner if it can carry that far.
function aimDelivery(b,dx,dy){
 const flick=dx||dy?{x:b.x+dx,y:b.y+dy}:null
 let calls=activeCalls()
 let call=null
 if(calls.length){
  if(flick)call=calls.slice().sort((p,q)=>Math.hypot(p.c.sx-flick.x,p.c.sy-flick.y)-Math.hypot(q.c.sx-flick.x,q.c.sy-flick.y))[0]
  else call=calls.slice().sort((p,q)=>p.at-q.at)[0]
  if(flick&&Math.hypot(call.c.sx-flick.x,call.c.sy-flick.y)>300)call=null
 }
 let goal
 if(call){
  const reach=reachFor(b.r)
  if(call.c.d<=reach||call.level>=2)goal={x:call.c.sx+R2(-26,26),y:call.c.sy-40+R2(-14,14),d:call.c.d}
  else{
   // Not far enough: it lands on the nearest street it can reach.
   const h=houseState.filter(q=>q.d<=reach).reduce((a,q)=>Math.hypot(q.sx-call.c.sx,q.sy-call.c.sy)<Math.hypot(a.sx-call.c.sx,a.sy-call.c.sy)?q:a)
   goal={x:h.sx,y:h.sy-50,d:h.d}
  }
 }else if(flick){
  const h=target(min(601,max(43,flick.x)),min(928,max(418,flick.y)))
  goal={x:h.sx,y:h.sy-53,d:h.d}
 }else{
  // No corner calls: an awake town, or the quay, gets the light.
  const awake=ev.calls.filter(c=>c.state==='awake').map(c=>c.town)
  const pool=houseState.filter(q=>(awake.length?awake.includes(q.town):q.town===0)&&q.d<=reachFor(b.r))
  const dark=pool.filter(q=>!q.on&&q.ignite===Infinity)
  const list=dark.length?dark:pool.length?pool:houseState
  const h=list[Math.floor(rnd2()*list.length)]
  goal={x:h.sx,y:h.sy-53,d:h.d}
 }
 b.endX=goal.x;b.endY=goal.y
 b.life=(5+4*sat((goal.d-600)/1600))*R2(.95,1.08)
}
// A child's bubble that is never touched still lands and lights a little.
function arrive(b){
 if(b.landed===undefined){b.landed=now;return false}
 if(now-b.landed<1.4)return false
 const i=flying.indexOf(b)
 flying.splice(i,1)
 b.burst=now;ruptures.push(b)
 const h=target(max(-67,b.x),b.y+35)
 calm(()=>glitter(b.x,b.y,h,Math.round(24+b.r*.2),b.size))
 deliver(b,h,.5)
 return true
}

// ---- the sunset bubble: the one way to the next evening ----
const orb=(()=>{
 const b=calm(()=>glass(60))
 b.o.removeFromParent();eveningLayer.add(b.o)
 b.u.tint.value.set(1,.42,.12)
 const core=mesh(eveningLayer,ballGeo,basic(C(0xff7a2a).multiplyScalar(2.6)))
 core.visible=false
 return {b,core,x:612,y:262,r:0}
})()
function updateOrb(){
 const shown=ev.phase==='free'?smooth((now-ev.orbAt)/1.2):0
 orb.r=58*shown*(1+.04*sin(now*1.9))
 orb.b.o.visible=orb.core.visible=orb.r>1
 if(!orb.b.o.visible)return
 orb.y=262+10*sin(now*.8)
 place(orb.b,orb.x,orb.y,280,orb.r,.12,1)
 const s=(focal-284)/focal
 orb.core.position.set(orb.x*s,525+(orb.y-525)*s,284)
 orb.core.scale.setScalar(orb.r*.58*s*(1+.05*sin(now*3.1)))
}
function touchOrb(p){
 if(orb.r<20||Math.hypot(p.x-orb.x,p.y-orb.y)>max(64,orb.r+12))return false
 calm(()=>glitter(orb.x,orb.y,{sx:orb.x,sy:orb.y+40},30,orb.r))
 sunset()
 return true
}

// ---- season lanterns: an invitation, never a lock ----
const lanternInvite=[{o:seasonLanterns[1],from:1,pivot:58,home:seasonLanterns[1].position.clone()},{o:seasonLanterns[0],from:3,pivot:-78,home:seasonLanterns[0].position.clone()}]
function updateInvites(dt){
 for(const [i,l] of lanternInvite.entries()){
  const invited=progress.nights>=l.from&&(ev.phase==='free'||ev.phase==='sleep')&&!winter&&!festival
  // Eases in over about two seconds, whatever the frame rate.
  l.amp=mix(l.amp??0,invited?1:0,1-exp(-dt*1.2))
  const a=l.amp*(.12*sin(now*2.3+i*1.4)+.04*sin(now*5.1+i))
  l.o.rotation.z=a
  l.o.position.set(l.home.x+l.pivot*sin(a),l.home.y+l.pivot*(1-cos(a)),l.home.z)
 }
}

// ---- every frame in the tower ----
function eveningSky(){
 let target=.34+.08*smooth((now-ev.t0)/45)+.14*awakeCount()
 target=min(.8,target)
 if(now>=ev.burstAt)target=1
 if(ev.phase==='sleep')target=.34
 const dt=max(0,min(.2,now-ev.lastFrame))
 ev.sky+=(target-ev.sky)*min(1,dt*.9)
 return ev.sky
}
function updateEvening(){
 const dt=max(0,min(.2,now-ev.lastFrame))
 if(ev.phase==='sleep'){
  if(now>=ev.nextAt){ev.sky=.34;beginEvening(now)}
 }else{
  const [c0,c1,c2]=ev.calls
  if(c1.state==='wait'&&now>=ev.t0+12&&(c0.state==='awake'||now>=ev.t0+20))activate(c1)
  if(c2.state==='wait'&&c1.state!=='wait'&&now>=ev.t0+38&&activeCalls().length<2)activate(c2)
  for(const c of activeCalls()){
   const stall=now-c.at
   c.level=stall<8?0:stall<16?1:stall<24?2:3
   // At most three small lights a corner: never a whole town by itself.
   if(c.level===3&&now-c.lastSmall>=10&&c.small<3){
    c.lastSmall=now;c.small++
    const f=ev.first
    if(c.i===0&&f&&flying.includes(f))settleFirst(f,5)
    else helperLight(c)
   }
  }
  // The first evening shows once, by itself, what a bubble does.
  const f=ev.first
  if(progress.nights===0&&!ev.demo&&f&&flying.includes(f)&&now>=ev.t0+15&&ev.calls[0].state==='active'){ev.demo=true;settleFirst(f,28)}
  if(f&&flying.includes(f)&&now>=ev.firstSettle){ev.firstSettle=Infinity;settleFirst(f,5)}
  if(ev.phase==='gather'){
   const wait=now-ev.gatherAt
   if(!ev.giantUsed&&wait>=12&&!held&&!winter&&!festival)autoGiant()
  }
  if(ev.autoGiant){
   const b=ev.autoGiant,ms=(now-b.down)*1000
   inflateGiant(b,ms)
   if(ms>=3200){ev.autoGiant=null;launchGiant(b)}
  }
  if(ev.phase==='reward'&&now>=ev.noTreasureAt){ev.noTreasureAt=Infinity;treasureSet()}
  if(now>=ev.paintSaveAt){ev.paintSaveAt=Infinity;flushSave()}
 }
 millBoost=max(0,millBoost-dt*.05)
 const age=now-ev.burstAt
 cheerU.value=age>=0?smooth(age/.5)*(1-smooth((age-5)/4)):0
 drawBeads()
 updateFlowers()
 updateDews()
 updateDressed()
 updateOrb()
 updateInvites(dt)
 updateSleepMotes()
 updateSeed()
 for(const [k,m] of ev.shapesIn.entries()){
  const b=ev.giant
  if(!b||b.burst!==undefined){m.visible=false;continue}
  m.visible=b.o.visible
  const a=now*.9+k*tau/3,z=b.o.position.z,s=(focal-z)/focal,rr=b.size*.42
  const x=b.x+rr*cos(a),y=b.y+rr*.6*sin(a)
  m.position.set(x*s,525+(y-525)*s,z+10)
  const k2=b.size*.2*s
  m.scale.set(k2,-k2,k2)
  m.rotation.set(0,now*1.2+k,0)
 }
 ev.lastFrame=now
}
function settleFirst(b,n){
 const i=flying.indexOf(b)
 if(i<0)return
 flying.splice(i,1)
 b.burst=now;ruptures.push(b)
 const h=target(max(-67,b.x),b.y+35)
 calm(()=>glitter(b.x,b.y,h,40,b.size))
 lightTown(ev.calls[0].c.house,now+.82,n,{child:false})
 if(ev.first===b)ev.first=null
}
function autoGiant(){
 const b=makeGiant()
 b.down=now
 ev.autoGiant=b
 inflateGiant(b,0)
}
function updateSleepMotes(){
 // Rising lights of a closing evening join the sky.
 while(sleepMotes.length&&sleepMotes.at(-1)[0]<=now){
  const h=sleepMotes.pop()[1]
  if(dust.length<900)dust.push({x:h.sx,y:h.sy,edge:0,a:0,bead:false,dx:R2(-16,16),dy:R2(-8,8),
   ex:h.sx+R2(-70,70),ey:R2(-60,30),born:now,time:R2(1.7,2.7),size:R2(1.3,3.1)})
 }
}
function drawBeads(){
 beadN=0
 // Calls: a column of small films rising above the corner.
 for(const c of activeCalls()){
  const n=c.level>=1?26:16,big=c.level>=1?1.55:1
  for(let i=0;i<n;i++){
   const u=(now*.23+i/n+c.i*.37)%1
   const x=c.c.sx+9*sin(u*9+i*2.1)+(c.level>=2?0:0)
   const y=c.c.sy-18-280*u-(c.level>=2?12*sin(now*3+i):0)
   const r=(3.2+2.6*sin(i*1.7)**2)*big*smooth(u*8)*(1-smooth((u-.78)/.22))
   putBead(x,y,300,r,i+c.i*40,.35+.25*c.level,0)
  }
  // When a corner has waited long, small films drift from the tower to it.
  if(c.level>=1)for(let i=0;i<10;i++){
   const u=(now*.12+i/10)%1,k=smooth(u)
   const x=mix(-60,c.c.sx,k)+30*sin(u*7+i),y=mix(470,c.c.sy-70,k)-90*sin(PI*k)
   putBead(x,y,290,(3+2*sin(i))*sin(PI*u),i*3.1+c.i,.5,0)
  }
 }
 // Awake corners: their children blow small bubbles into the evening.
 for(const c of ev.calls)if(c.state==='awake'&&ev.phase!=='sleep'){
  for(let i=0;i<8;i++){
   const u=((now-c.wakeAt)*.11+i/8)%1
   const x=c.c.sx+40*sin(i*2.4)+50*u*sin(i*1.3+now*.2),y=c.c.sy-20-220*u-20*sin(u*6+i)
   putBead(x,y,310,(3+3*sin(i*1.9)**2)*smooth(u*6)*(1-smooth((u-.8)/.2)),i*7.7+c.i*3,.12,0)
  }
 }
 // The band: three streams to the tower, swallowed by the giant bubble.
 if(ev.gatherAt<=now&&now<ev.burstAt+.3){
  const g=ev.giant,absorb=g?smooth((now-ev.giantPress)/2.8):0
  for(const c of ev.calls)for(let i=0;i<34;i++){
   const id=c.i*34+i
   if(id/102<absorb)continue
   const u=sat((now-ev.gatherAt)*.32-i*.018)
   const k=smooth(u),a=now*.7+id*.61
   const hx=40+70*cos(a),hy=470+42*sin(a)
   let x=mix(c.c.sx,hx,k)+18*sin(i*1.7+now)*(1-k),y=mix(c.c.sy-30,hy,k)-120*sin(PI*k)
   if(g&&g.burst===undefined){
    const pull=smooth(absorb*3-id/34+.5)
    x=mix(x,g.x,pull*.9);y=mix(y,g.y,pull*.9)
   }
   putBead(x,y,280,(2.6+2.2*sin(id)**2)*smooth(u*5),id*.37,.7,1)
  }
 }
 // A waiting band shows the ring filling and emptying, as an example.
 if(ev.phase==='gather'&&now-ev.gatherAt>=6&&!held){
  const t=(now-ev.gatherAt-6)%2.4,r=8+26*sin(PI*min(1,t/1.6))
  putBead(-110+r*.6,540,180,r,3.3,.25,1)
 }
 beads.count=beadN
 if(beadN)beads.instanceMatrix.needsUpdate=beads.instanceColor.needsUpdate=true
}
function eveningScene(tower){
 eveningLayer.visible=tower
 flowerBed.visible=!festival
 for(const b of buds)if(b.model)b.model.visible=tower
 for(const d of dews)d.o.visible=tower
 frostFlowers(winter)
}
function touchEvening(p){
 if(winter||festival)return false
 if(touchOrb(p))return true
 if(touchDew(p))return true
 return false
}
function eveningState(){
 const towns=townHouses.map((list,i)=>({lit:list.filter(h=>h.on).length,total:list.length,embers:list.filter(h=>h.ember).length,
  awake:ev.calls.some(c=>c.town===i&&c.state==='awake'),called:ev.calls.some(c=>c.town===i&&c.state==='active')}))
 const g=ev.giant&&flying.includes(ev.giant)?ev.giant:null
 return {session:{phase:ev.phase,night:progress.nights,t:+(now-ev.t0).toFixed(2),
  calls:ev.calls.map(c=>({town:c.town,kind:c.c.kind,state:c.state,level:c.level,...screen(c.c.sx,c.c.sy),at:c.at===Infinity?null:+c.at.toFixed(2),wakeAt:c.wakeAt===Infinity?null:+c.wakeAt.toFixed(2)})),
  order:ev.calls.map(c=>c.c.kind+c.town),shapes:ev.calls.map(c=>c.shape),treasure:ev.plan.treasure,
  towns,buds:buds.map(b=>b.open>=0&&now>=b.open?b.shape:-1),
  giant:g?{...screen(g.x,g.y),radius:g.size,index:flying.indexOf(g),ready:now-g.launchAt>=4.5}:null,
  holdingGiant:!!held?.giant,burstAt:ev.burstAt===Infinity?null:+ev.burstAt.toFixed(2),
  treasureAt:ev.treasureAt===Infinity?null:+ev.treasureAt.toFixed(2),
  orb:orb.r>20?{...screen(orb.x,orb.y),radius:orb.r}:null,sky:+nightU.value.toFixed(3)},
  dews:dews.map(d=>({...screen(d.x,d.y),hue:d.hue})),flowers:progress.flowers.length,invites:lanternInvite.map(l=>+(l.amp??0).toFixed(2)),
  seed:seedBall&&!seedBall.fall&&now-seedBall.born>1?{...screen(seedBall.x,seedBall.y),radius:seedBall.r}:null,
  sprouts:sprouts.map(p=>{const q=townToPlay(p.s[0],12,-p.s[1]);return {kind:p.s[2],night:p.s[3],grown:sproutGrown(p.s),...screen(q.x,q.y)}})}
}

beginEvening(0)

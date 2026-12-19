// Things that grow from play and stay in the world: seeds that sprout by
// the next evening, constellations that complete one by one at the
// festival, and snowmen built from frozen bubbles on the winter quay.
// All of them are depth-tested solids.

// ---- seeds and sprouts ----
const sproutMats={
 bark:mat(0x6b4a33,.8),leafy:mat(0x4f8a4a,.6,0,{emissive:0x1d3a1a,emissiveIntensity:.5}),
 fruit:glowMat(0xffc65a,1.6,.3),stone:mat(0x9aa0b0,.7),water:glowMat(0x8fd2ff,1.1,.15),
 iron:mat(0x3b3440,.45,.7),gold:glowMat(0xf2c25a,.6,.35,.6),cloth:glowMat(0xff8fb4,.45,.6),
 sky:glowMat(0x8fc4ff,.5,.5),cream:mat(0xf3e6cf,.6),roofRed:mat(0xb44a3a,.7),
 cat:mat(0xe9a25a,.7),ink:mat(0x1c1820,.5),petal:[0xff8fb4,0xffd27a,0xc29bff,0x8fd2ff,0xfff0d8].map(c=>glowMat(c,.9,.5))}
// Eight things that can grow, each about the height of a house.
const sproutKit=[
 // A tree with fruit that glows.
 g=>{
  cyl(g,sproutMats.bark,0,15,0,3.4,5,30,8)
  for(const [x,y,z,r] of [[0,42,0,20],[-12,34,4,13],[13,35,-3,14],[2,52,2,13]])ell(g,sproutMats.leafy,x,y,z,r,r*.85,r)
  for(let i=0;i<9;i++){const a=i*2.4;bead(g,sproutMats.fruit,17*cos(a),30+16*((i*.37)%1),17*sin(a)+5,3.2).userData.glow=true}
 },
 // A weathercock on a pole.
 g=>{
  cyl(g,sproutMats.iron,0,30,0,1.4,2,60,6)
  const top=group(g,0,62,0);top.userData.spin=true
  box(top,sproutMats.gold,0,0,0,26,1.6,1.6)
  ell(top,sproutMats.gold,4,6,0,7,5,2.5);ell(top,sproutMats.gold,10,11,0,3,3,2)
  cyl(top,sproutMats.gold,-6,9,0,0,4,9,4).rotation.z=.6
  ell(top,sproutMats.cloth,11,14,0,1.4,2.2,1.2)
 },
 // A flower bed.
 g=>{
  box(g,sproutMats.bark,0,3,0,44,6,22)
  for(let i=0;i<14;i++){
   const x=-18+(i%7)*6,z=i<7?-5:5
   cyl(g,sproutMats.leafy,x,8,z,.6,.6,8,4)
   bead(g,sproutMats.petal[i%5],x,13+2*sin(i),z,3.4)
  }
 },
 // A swing.
 g=>{
  for(const s of [-1,1])for(const t of [-1,1])cyl(g,sproutMats.bark,s*18,22,t*7,1.6,1.6,46,6).rotation.x=t*.16
  cyl(g,sproutMats.bark,0,45,0,1.8,1.8,40,6).rotation.z=PI/2
  const seat=group(g,0,45,0);seat.userData.swing=true
  for(const s of [-1,1])cyl(seat,sproutMats.iron,s*6,-16,0,.4,.4,32,4)
  box(seat,sproutMats.cloth,0,-32,0,15,2,6)
 },
 // A small fountain.
 g=>{
  cyl(g,sproutMats.stone,0,4,0,22,24,8,18)
  cyl(g,sproutMats.water,0,8.4,0,19,19,1,18)
  cyl(g,sproutMats.stone,0,16,0,3,4,16,8)
  cyl(g,sproutMats.stone,0,25,0,10,4,4,14)
  const jets=group(g,0,27,0);jets.userData.jets=true
  for(let i=0;i<10;i++)bead(jets,sproutMats.water,0,0,0,2)
 },
 // A cat's house with its cat on the roof.
 g=>{
  box(g,sproutMats.cream,0,10,0,26,20,22)
  const roofGeo=new T.CylinderGeometry(0,19,14,4);roofGeo.rotateY(PI/4)
  mesh(g,roofGeo,sproutMats.roofRed,0,27,0)
  ell(g,sproutMats.ink,0,7,11.2,5,7,1)
  const cat=group(g,0,35,0)
  ell(cat,sproutMats.cat,0,0,0,7,5,5);ell(cat,sproutMats.cat,7,4,0,4.4)
  for(const s of [-1,1])cyl(cat,sproutMats.cat,8,8.4,s*2.2,0,1.6,3,4)
  const tail=group(cat,-7,1,0);tail.userData.tail=true
  cyl(tail,sproutMats.cat,0,5,0,1,1.3,10,5)
 },
 // A balloon held by a rope.
 g=>{
  cyl(g,sproutMats.bark,0,2,0,4,4,4,8)
  const lift=group(g,0,0,0);lift.userData.bob=true
  cyl(lift,sproutMats.cream,0,32,0,.35,.35,60,4)
  ell(lift,sproutMats.sky,0,74,0,17,20,17)
  cyl(lift,sproutMats.bark,0,52,0,5,4,6,8)
 },
 // A tower with a flag.
 g=>{
  cyl(g,sproutMats.stone,0,30,0,6,8,60,10)
  cyl(g,sproutMats.roofRed,0,66,0,0,8,12,10)
  cyl(g,sproutMats.iron,0,80,0,.6,.6,18,4)
  const flag=new T.Shape();flag.moveTo(0,0);flag.lineTo(16,-4);flag.lineTo(0,-9);flag.closePath()
  const f=mesh(g,puffy(flag,1,.4),sproutMats.cloth,0,88,0);f.userData.flag=true
 }]
const sproutLayer=group(town)
const sprouts=[]
// Grown means: the evening it was planted in is over.
function sproutGrown(s){return eveningNight()>s[3]}
function buildSprout(s){
 const [x,d,kind]=s
 const g=group(sproutLayer,x,0,-d)
 const big=group(g),small=group(g)
 sproutKit[kind](big)
 // A seedling: two leaves and a bead of light.
 cyl(small,sproutMats.leafy,0,4,0,.8,1,8,5)
 for(const side of [-1,1])ell(small,sproutMats.leafy,side*4,9,0,4.6,1.6,2.4).rotation.z=side*.5
 bead(small,sproutMats.fruit,0,10,0,1.8)
 g.rotation.y=(x*7+d)%tau
 g.scale.setScalar(1.15)
 sprouts.push({s,g,big,small,born:now})
}
function sproutsRebuild(){
 for(const p of sprouts)p.g.removeFromParent()
 sprouts.length=0
 for(const s of progress.sprouts)buildSprout(s)
}
function updateSprouts(){
 sproutLayer.visible=!winter&&!festival
 if(!sproutLayer.visible)return
 for(const [i,p] of sprouts.entries()){
  const grown=sproutGrown(p.s)
  p.big.visible=grown;p.small.visible=!grown
  const age=now-p.born
  if(!grown){p.small.scale.setScalar(smooth(age/1.2)*(1+.06*sin(now*2+i)));continue}
  p.big.traverse(o=>{
   const u=o.userData
   if(u.spin)o.rotation.y=.6*sin(now*.4+i)+now*.15
   if(u.swing)o.rotation.x=.45*sin(now*1.6+i)
   if(u.tail)o.rotation.z=.5*sin(now*2.4+i)
   if(u.bob)o.position.y=3*sin(now*.9+i)
   if(u.flag)o.rotation.y=.3*sin(now*2.1+i)
   if(u.jets)o.children.forEach((b,k)=>{
    const t=(now*.8+k/10)%1,a=k*tau/10
    b.position.set(9*t*cos(a),18*t-20*t*t,9*t*sin(a));b.scale.setScalar(2*(1-t*.6))
   })
  })
 }
}
// The seed bubble of an evening: drag it anywhere, or touch it and it falls.
const seedModel=(()=>{
 const g=new T.Group()
 ell(g,sproutMats.bark,0,0,0,.42,.56,.42)
 for(const side of [-1,1])ell(g,sproutMats.leafy,side*.28,.62,0,.34,.12,.18).rotation.z=side*.6
 bead(g,sproutMats.fruit,0,.16,.36,.12)
 return g
})()
let seedBall=null
function offerSeed(x,y){
 if(seedBall)return
 const b=calm(()=>glass(34))
 tintBubble(b,3)
 const m=seedModel.clone();art.add(m)
 seedBall={b,m,x,y,hx:-20,hy:440,born:now,drag:false,fall:null}
}
function dropSeedBall(){if(seedBall){recycle(seedBall.b);seedBall.m.removeFromParent();seedBall=null}}
function seedAt(p){
 const s=seedBall
 return !!s&&!s.fall&&now-s.born>1&&Math.hypot(p.x-s.x,p.y-s.y)<max(56,s.r+14)
}
function holdSeed(p){seedBall.drag=true;seedBall.x=p.x;seedBall.y=p.y}
// Let go: the seed falls to the street under the finger.
function letSeedFall(){
 const s=seedBall
 s.drag=false
 // Beside the house under the finger, or the nearest one with room.
 const x=min(700,max(-60,s.x)),y=max(430,s.y+60)
 const beside=h=>({x:h.x+(h.x>river(h.d)?-1:1)*(h.w*.5+9),d:h.d-h.b*.5-8})
 const free=q=>progress.sprouts.every(([sx,sd])=>Math.hypot(sx-q.x,sd-q.d)>18)
 const site=[...houseState].sort((p,q)=>Math.hypot(p.sx-x,p.sy-y)-Math.hypot(q.sx-x,q.sy-y)).slice(0,24).map(beside).find(free)
  ??beside(target(x,y))
 s.fall={at:now,sx:s.x,sy:s.y,site,end:townToPlay(site.x,4,-site.d)}
 calm(()=>glitter(s.x,s.y,{sx:s.x,sy:s.y+50},14,s.r))
 s.b.burst=now;ruptures.push(s.b)
 s.b=null
}
function updateSeed(){
 const s=seedBall
 if(!s)return
 const tower=!winter&&!festival
 s.m.visible=tower
 if(s.b)s.b.o.visible=tower
 if(!tower)return
 if(s.fall){
  const u=sat((now-s.fall.at)/1.3),k=u*u
  const x=mix(s.fall.sx,s.fall.end.x,k),y=mix(s.fall.sy,s.fall.end.y,k)
  locateCharm(s.m,x,y,250,14*(1-.6*u))
  s.m.rotation.set(0,now*3,.4*sin(now*5))
  if(u>=1){
   plantSeed(s.fall.site)
   s.m.removeFromParent();seedBall=null
  }
  return
 }
 const age=now-s.born
 s.dt=max(0,min(.2,now-(s.last??now)));s.last=now
 if(!s.drag){
  const u=smooth(age/3)
  const k=1-exp(-(s.dt??0)*(1.2+3*u))
  s.x=mix(s.x,s.hx+30*sin(age*.5),k);s.y=mix(s.y,s.hy+14*sin(age*.8),k)
 }
 s.r=34*smooth(age/1.2)*(1+.04*sin(age*2.6))
 place(s.b,s.x,s.y,280,s.r,.1,.7)
 locateCharm(s.m,s.x,s.y,280,s.r*.5)
 s.m.rotation.set(.2*sin(age),age*.9,.15*sin(age*1.3))
}
function plantSeed(site){
 const night=eveningNight()
 // A kind not yet growing comes first; after that the night decides.
 const have=new Set(progress.sprouts.map(s=>s[2]))
 const fresh=[...Array(SPROUT_KINDS).keys()].filter(k=>!have.has(k))
 const random=nightRandom(night,2)
 const list=fresh.length?fresh:[...Array(SPROUT_KINDS).keys()]
 const kind=list[Math.floor(random()*list.length)]
 const s=[+site.x.toFixed(1),+site.d.toFixed(1),kind,night]
 progress.sprouts.push(s)
 if(progress.sprouts.length>MAX_SPROUTS){
  progress.sprouts.shift()
  sproutsRebuild()
 }else buildSprout(s)
 const p=townToPlay(site.x,10,-site.d)
 twinkleBurst(p.x,p.y,24,{spread:40,life:1,color:0x9fe8a0,z:300})
 delightAt=now;lastDelivery={x:p.x,y:p.y}
 flushSave()
}
sproutsRebuild()

// ---- constellations of the festival: one each festival, then the crown ----
const skyDepth=-45000,skyScale=(focal-skyDepth)/focal
const pictures=[
 {c:[-640,58],s:.5,pts:[[-30,-80],[5,-88],[-5,-25],[45,15],[80,30],[40,70],[-20,50]],
  edges:[[0,2],[1,2],[2,3],[3,4],[3,5],[5,6],[6,2]],motion:'hop'},
 {c:[-360,42],s:.5,pts:[[-80,0],[-20,-35],[40,0],[85,-35],[85,35],[-20,35]],
  edges:[[0,1],[1,2],[2,3],[3,4],[4,2],[2,5],[5,0]],motion:'swim'},
 {c:[-556,128],s:.46,pts:[[-70,0],[-35,5],[10,10],[70,-5],[-5,-62],[35,-48]],
  edges:[[0,1],[1,2],[2,3],[1,4],[4,5],[5,2]],motion:'flap'},
 {c:[-650,188],s:.42,pts:[[-42,-82],[-2,-82],[2,-40],[40,40],[78,-5],[-20,62],[-44,-40]],
  edges:[[6,0],[0,1],[1,2],[2,6],[2,3],[3,4],[3,5],[5,6]],motion:'tail'},
 {c:[-250,92],s:.46,pts:[[-95,10],[-20,-25],[60,5],[95,-25],[100,20],[-10,35],[-40,-62]],
  edges:[[0,1],[1,2],[2,3],[3,4],[4,2],[2,5],[5,0],[1,6]],motion:'spout'},
 {c:[-372,136],s:.48,pts:[[-62,22],[62,22],[-70,-22],[-35,2],[0,-36],[35,2],[70,-22]],
  edges:[[0,1],[0,2],[2,3],[3,4],[4,5],[5,6],[6,1]],motion:'shine'},
 // The seventh festival crowns the moon.
 {c:[-465,26],s:.42,pts:[[-60,22],[-66,-24],[-32,0],[0,-40],[32,0],[66,-24],[60,22]],
  edges:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,0]],motion:'shine'}]
function rotateAbout(p,o,a){
 const dx=p[0]-o[0],dy=p[1]-o[1]
 return [o[0]+dx*cos(a)-dy*sin(a),o[1]+dx*sin(a)+dy*cos(a)]
}
// Point positions of a picture; amp=1 while it celebrates being finished.
function pose(pic,t,amp){
 let p=pic.pts.map(q=>[...q])
 let ox=0,oy=0
 const w=t+pic.c[0]*.01
 if(pic.motion==='hop'){
  oy=-18*abs(sin(w*3.2))*amp
  const wig=(.06+.16*amp)*sin(w*7)
  p[0]=rotateAbout(p[0],p[2],-wig);p[1]=rotateAbout(p[1],p[2],wig*.8)
 }else if(pic.motion==='swim'){
  ox=9*sin(w*2)*amp
  const sweep=(.08+.34*amp)*sin(w*5)
  p[3]=rotateAbout(p[3],p[2],sweep);p[4]=rotateAbout(p[4],p[2],sweep)
 }else if(pic.motion==='flap'){
  const beat=sin(w*(4+3*amp))
  p[4][1]+=(6+28*amp)*beat;p[5][1]+=(4+18*amp)*beat
 }else if(pic.motion==='tail'){
  p[4]=rotateAbout(p[4],p[3],(.1+.4*amp)*sin(w*3))
 }else if(pic.motion==='spout'){
  p[6][1]-=(5+20*amp)*abs(sin(w*4))
  const fl=(.06+.22*amp)*sin(w*3)
  p[3]=rotateAbout(p[3],p[2],fl);p[4]=rotateAbout(p[4],p[2],fl)
 }else oy=-8*sin(w*2)*amp
 const k=pic.s
 return p.map(([x,y])=>[pic.c[0]+(x+ox)*k,pic.c[1]+(y+oy)*k])
}
function starGeometry(){
 const pos=[]
 for(let k=0;k<8;k++){
  const a=k*PI/4,len=k%2?.48:1,w=k%2?.12:.19,depth=k%2?.15:.23
  const t=[len*cos(a),len*sin(a),0],l=[w*cos(a+PI/2),w*sin(a+PI/2),0],r=[-l[0],-l[1],0]
  const f=[0,0,depth],b=[0,0,-depth]
  pos.push(...l,...t,...f,...t,...r,...f,...r,...t,...b,...t,...l,...b)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.computeVertexNormals()
 return g
}
// Facets turn toward and away from the viewer as each star spins.
const facetMat=new T.ShaderMaterial({side:T.DoubleSide,
 vertexShader:`varying vec3 N,tint;void main(){tint=instanceColor;N=normalize(normalMatrix*mat3(instanceMatrix)*normal);
 gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 N,tint;void main(){
  float f=abs(normalize(N).z);
  gl_FragColor=vec4(tint*(.42+.58*f+.5*pow(f,12.)),1.);
 }`})
const lineGeo=new T.CylinderGeometry(1,1,1,6,1,true)
let skyLayer=null
const skyM=new T.Matrix4(),skyQ=new T.Quaternion(),skyE=new T.Euler(),skyTone=C(0xffffff),skyP=V(),skyS=V()
function makeSkyLayer(){
 const stars=new T.InstancedMesh(starGeometry(),facetMat,80),lines=new T.InstancedMesh(lineGeo,basic(0xffffff),90)
 for(const o of [stars,lines]){o.frustumCulled=false;o.setColorAt(0,C(0));o.count=0;festivalStage.add(o)}
 return {stars,lines,ns:0,nl:0}
}
function drawStar(x,y,size,color,spin){
 skyE.set(.35*sin(spin*.7),spin,.2*sin(spin*.4))
 skyQ.setFromEuler(skyE)
 skyM.compose(artAt(x,y,skyDepth),skyQ,skyS.setScalar(size*skyScale))
 skyLayer.stars.setMatrixAt(skyLayer.ns,skyM)
 skyLayer.stars.setColorAt(skyLayer.ns++,color)
}
function drawLine(a,b,draw,width,color){
 if(draw<=0)return
 const A=artAt(a[0],a[1],skyDepth),B=artAt(b[0],b[1],skyDepth)
 const dir=B.clone().sub(A),len=dir.length()*draw
 skyP.copy(A).addScaledVector(dir,draw*.5)
 skyE.set(0,0,Math.atan2(dir.y,dir.x)-PI/2)
 skyQ.setFromEuler(skyE)
 skyM.compose(skyP,skyQ,skyS.set(width*skyScale,len,width*skyScale))
 skyLayer.lines.setMatrixAt(skyLayer.nl,skyM)
 skyLayer.lines.setColorAt(skyLayer.nl++,color)
}
// The picture being drawn tonight: its stars light one after another and
// the lines join them by themselves. Nothing has to be aimed.
const skyPlan={drawing:-1,start:Infinity,replies:{},counted:false}
// Pictures on show: the finished ones and the one being drawn.
const skyShown=()=>min(pictures.length,progress.sky+(skyPlan.drawing>=0&&!skyPlan.counted?1:0))
function beginConstellation(){
 if(progress.sky>=pictures.length)return -1
 skyPlan.drawing=progress.sky;skyPlan.start=now+.8;skyPlan.counted=false
 return skyPlan.drawing
}
const starAt=(k,i)=>skyPlan.start+.42*i
function skyDone(){return skyPlan.drawing<0||now>=skyPlan.start+.42*pictures[skyPlan.drawing].pts.length+1.2}
function updateFestivalSky(){
 skyLayer??=makeSkyLayer()
 const shown=skyShown()
 for(let k=0;k<shown;k++){
  const pic=pictures[k],active=k===skyPlan.drawing
  const end=active?skyPlan.start+.42*pic.pts.length:-100,age=now-end
  const amp=active&&age>0&&age<5?1-smooth((age-3.5)/1.5):0
  const p=pose(pic,now,amp)
  p.forEach(([x,y],i)=>{
   const lit=!active||now>=starAt(k,i),flash=active?exp(-max(0,now-starAt(k,i))*2.4)*(lit?1:0):0
   const reply=skyPlan.replies[k+'.'+i]??-100,glow=1+2.2*exp(-(now-reply)*2.2)
   if(active&&lit&&!pic.flashed?.[i]){
    (pic.flashed??=[])[i]=true
    twinkleBurst(x,y,22,{spread:50,life:1,color:0xffe2a0,z:200})
    delightAt=now;lastDelivery={x,y}
   }
   const twinkle=.5+.5*sin(now*2.1+i*1.3+k)
   const size=(lit?9.5+6*flash:5.5*twinkle)*(pic.motion==='shine'?1+.12*sin(now*3+i):1)*(reply>0?1+.4*exp(-(now-reply)*3):1)
   drawStar(x,y,size,lit?skyTone.setRGB(3.3,2.85,1.95).multiplyScalar((.8+.2*twinkle)*glow*(1+1.6*flash)):skyTone.setRGB(.44,.6,1.22),now*.7+i+k)
  })
  for(const [a,b] of pic.edges){
   const t=active?max(starAt(k,a),starAt(k,b)):-100
   if(now<t)continue
   drawLine(p[a],p[b],smooth((now-t)/.5),1.1,skyTone.setRGB(.82,.7,.5))
  }
 }
 // Once counted and celebrated, tonight's picture rests with the others.
 if(skyPlan.drawing>=0&&skyPlan.counted&&now>=skyPlan.start+.42*pictures[skyPlan.drawing].pts.length+6){skyPlan.drawing=-1;skyPlan.counted=false}
 const L=skyLayer
 L.stars.count=L.ns;L.lines.count=L.nl
 if(L.ns)L.stars.instanceMatrix.needsUpdate=L.stars.instanceColor.needsUpdate=true
 if(L.nl)L.lines.instanceMatrix.needsUpdate=L.lines.instanceColor.needsUpdate=true
 L.ns=L.nl=0
}
// A touched star answers with a glow.
function touchSkyStar(p){
 const shown=skyShown()
 // Every star is at least a fingertip wide.
 let best=null,dist=50
 for(let k=0;k<shown;k++)pose(pictures[k],now,0).forEach(([x,y],i)=>{
  const d=Math.hypot(x-p.x,y-p.y)
  if(d<dist&&(k!==skyPlan.drawing||now>=starAt(k,i))){dist=d;best={k,i,x,y}}
 })
 if(!best)return false
 skyPlan.replies[best.k+'.'+best.i]=now
 twinkleBurst(best.x,best.y,16,{spread:36,life:.9,color:0xfff0c8,z:200})
 delightAt=now;lastDelivery={x:best.x,y:best.y}
 return true
}
function skyState(){
 const shown=skyShown(),list=[]
 for(let k=0;k<shown;k++)pose(pictures[k],now,0).forEach(([x,y],i)=>list.push({...screen(x,y),picture:k,lit:k!==skyPlan.drawing||now>=starAt(k,i)}))
 return {constellations:progress.sky,drawing:skyPlan.drawing,skyStars:list}
}

// ---- the winter snowman ----
// Three hollows in the quay snow, big, middle and small. Frozen bubbles the
// child blows settle into them by size, swapping places when they arrive in
// the wrong order; with the third the snowman stands up and the sun rises.
const snowSite={x:192,d:700}
const hollows=[{x:-26,d:0,r:11.5},{x:-1,d:4,r:9.2},{x:21,d:8,r:7.2}]
const snowman={parts:[],reserved:0,stackAt:Infinity,sunAt:Infinity,done:false,extras:[],dents:[]}
const sunriseU={value:0}
// Things of the snowman live only in the winter morning.
const snowLayer=group(art)
snowLayer.visible=false
function snowmanWants(b){return winter&&b.mine&&!snowman.done&&snowman.parts.length+snowman.reserved<3}
// The hollow a landing part takes; parts are re-sorted by size each time.
function snowmanSite(b,radius){
 const k=min(2,snowman.parts.length+snowman.reserved)
 const h=hollows[k]
 return {x:snowSite.x+h.x,y:radius*.8,d:snowSite.d+h.d,r:radius,snow:true}
}
function snowmanLand(b){
 snowman.parts.push({b,from:{...b.site},at:now})
 b.snowman=true
 // The biggest sits in the big hollow, the smallest in the small one.
 const order=[...snowman.parts].sort((p,q)=>q.b.site.r-p.b.site.r)
 order.forEach((p,i)=>{
  const h=hollows[i]
  p.from={...p.b.site};p.at=now
  p.to={x:snowSite.x+h.x,y:p.b.site.r*.8,d:snowSite.d+h.d}
  p.rank=i
 })
 addSnowExtra(snowman.parts.length-1)
 if(snowman.parts.length===3)snowman.stackAt=now+1.2
}
// Each part that settles gets something from the quay: buttons, a scarf,
// then a face and a hat.
const snowMats={coal:mat(0x1c1a22,.6),carrot:glowMat(0xff8a3a,.35,.6),scarf:glowMat(0xff5a7a,.3,.7),hat:mat(0x2a2f4a,.5,.2),twig:mat(0x5a3b26,.8)}
function addSnowExtra(k){
 const g=new T.Group()
 if(k===0){for(let i=0;i<3;i++)bead(g,snowMats.coal,0,.25-i*.3,.96,.09);for(const s of [-1,1])cyl(g,snowMats.twig,s*1.1,.35,0,.05,.07,1.1,5).rotation.z=s*1.1}
 else if(k===1)mesh(g,new T.TorusGeometry(.78,.2,8,18),snowMats.scarf,0,.62,0).rotation.x=PI/2
 else{
  cyl(g,snowMats.carrot,0,0,1.1,0,.13,.6,8).rotation.x=PI/2
  for(const s of [-1,1])bead(g,snowMats.coal,s*.3,.28,.88,.1)
  cyl(g,snowMats.hat,0,1,0,.62,.62,.08,16);cyl(g,snowMats.hat,0,1.32,0,.42,.45,.62,16)
 }
 snowLayer.add(g)
 snowman.extras.push({g,k,born:now})
 delightAt=now
}
// Small dents in the snow show where the three parts will go.
function buildDents(){
 const dentMat=mat(0x8aa4d0,.9)
 for(const h of hollows){
  const o=ell(snowLayer,dentMat,0,0,0,1,.18,1)
  snowman.dents.push({o,h})
 }
}
function partPlace(p){
 // Before stacking each part rests in its hollow; then they stand up.
 const u=smooth((now-p.at)/.8)
 let x=mix(p.from.x,p.to.x,u),y=mix(p.from.y,p.to.y,u)+6*sin(PI*u),d=mix(p.from.d,p.to.d,u)
 if(now>=snowman.stackAt){
  const k=smooth((now-snowman.stackAt)/1.4)
  const sorted=[...snowman.parts].sort((a,b)=>b.b.site.r-a.b.site.r)
  let base=0
  for(const q of sorted){
   if(q===p)break
   base+=q.b.site.r*1.7
  }
  const sx=snowSite.x+hollows[0].x,sd=snowSite.d+hollows[0].d,sy=base+p.b.site.r*.85
  x=mix(p.to.x,sx,k);y=mix(p.to.y,sy,k)+10*sin(PI*k);d=mix(p.to.d,sd,k)
 }
 Object.assign(p.b.site,{x,y,d})
 ground(p.b)
 return {x,y,d}
}
function updateSnowman(){
 snowLayer.visible=winter
 if(!winter)return
 if(!snowman.dents.length)buildDents()
 for(const [i,{o,h}] of snowman.dents.entries()){
  const filled=snowman.parts.length>i||now>=snowman.stackAt
  const p=iceProjection(snowSite.x+h.x,.6,snowSite.d+h.d),k=(focal-p.z)/focal
  o.visible=!filled&&!snowman.done
  o.position.set(p.x*k,525+(p.y-525)*k,p.z)
  o.scale.set(h.r*p.scale*k,h.r*p.scale*k*.22,h.r*p.scale*k*.6)
 }
 const places=snowman.parts.map(partPlace)
 // Extras ride on their part.
 const sorted=[...snowman.parts].sort((a,b)=>b.b.site.r-a.b.site.r)
 for(const e of snowman.extras){
  const part=snowman.parts.length?sorted[min(e.k,sorted.length-1)]:null
  if(!part){e.g.visible=false;continue}
  const s=part.b.site,p=iceProjection(s.x,s.y,s.d),k=(focal-p.z+40)/focal
  const grow=smooth((now-e.born-.5)/.6)
  e.g.visible=grow>0
  e.g.position.set(p.x*k,525+(p.y-525)*k,p.z+30)
  const size=s.r*p.scale*k*grow
  e.g.scale.set(size,-size,size)
 }
 if(snowman.parts.length===3&&now>=snowman.stackAt+1.6&&snowman.sunAt===Infinity)sunUp()
 const t=now-snowman.sunAt
 sunriseU.value=t>0?smooth(t/4):0
 // The ice bubbles catch the sun one after another, from the snowman out.
 for(const b of resting)if(b.u.gilt){
  const s=b.site,dist=Math.hypot(s.x-snowSite.x,s.d-snowSite.d)
  const a=t-1.2-dist/110,sh=now-(b.shimmer??-100)
  b.u.gilt.value=max(a>0?smooth(a/.7)*(1-.55*smooth((a-2.5)/2)):0,sh>0?.85*exp(-sh*2.6)*smooth(sh/.12):0)
 }
}
// The climax of a winter morning.
function sunUp(){
 snowman.sunAt=now;snowman.done=true
 const top=snowman.parts.map(p=>p.b).sort((a,b)=>a.site.r-b.site.r)[0]
 delightAt=now;lastDelivery={x:top.x,y:top.y}
 twinkleBurst(top.x,top.y-20,50,{spread:120,life:1.8,color:0xffd690,z:300})
 progress.snowmen.push(snowman.parts.map(p=>+p.b.site.r.toFixed(2)).sort((a,b)=>b-a))
 progress.snowmen=progress.snowmen.slice(-MAX_SNOWMEN)
 const id=chooseTreasure('winter',nightRandom(progress.mornings,1))
 const opened=()=>{progress.mornings++;snowman.opened=true;flushSave()}
 if(id>=0)spawnGift(id,now+5,{ox:top.x,oy:top.y},{hx:330,hy:330,wait:6,onOpen:opened})
 else opened()
}
// The next visit is a new morning: today's snowman joins the kept ones.
function renewSnowman(){
 if(!snowman.done||!snowman.opened)return
 for(const b of [...resting])if(b.snowman){resting.splice(resting.indexOf(b),1);b.snowman=false;recycle(b)}
 for(const e of snowman.extras)e.g.removeFromParent()
 for(const h of keptSnow)h.removeFromParent()
 keptSnow.length=0
 Object.assign(snowman,{parts:[],reserved:0,stackAt:Infinity,sunAt:Infinity,done:false,extras:[],opened:false})
 sunriseU.value=0
 standKeptSnowmen()
}
// Snowmen of earlier mornings stand along the quay.
const keptSnow=[]
function standKeptSnowmen(){
 progress.snowmen.forEach((radii,i)=>{
  const x=snowSite.x-44+i*22,d=snowSite.d+44+8*(i%2)
  let y=0
  for(const [k,r] of radii.entries()){
   const b=glass(r)
   b.r=r;b.frozen=true;b.u.growth.value=1
   crystal(b)
   b.site={x,y:y+r*.85,d,r}
   b.snowman=true
   b.o.geometry=smallFilm
   b.fern.geometry=fernShell(3)
   ground(b)
   resting.push(b)
   y+=r*1.7
  }
  const hat=new T.Group()
  cyl(hat,snowMats.hat,0,1,0,.62,.62,.08,16);cyl(hat,snowMats.hat,0,1.32,0,.42,.45,.62,16)
  cyl(hat,snowMats.carrot,0,0,1.1,0,.13,.6,8).rotation.x=PI/2
  const top=radii.at(-1),p=iceProjection(x,y-top*.85,d),k=(focal-p.z+40)/focal
  hat.position.set(p.x*k,525+(p.y-525)*k,p.z+30)
  hat.scale.set(top*p.scale*k,-top*p.scale*k,top*p.scale*k)
  snowLayer.add(hat);keptSnow.push(hat)
 })
 if(resting.length)contactShadows()
}
// A touched frozen bubble sends a crystal shimmer to its neighbours.
function touchFrost(p){
 const b=resting.filter(b=>Math.hypot(b.x-p.x,b.y-p.y)<max(50,b.size+14)).sort((a,c)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(c.x-p.x,c.y-p.y))[0]
 if(!b)return false
 const seen=new Set([b]),wave=[[b,0]]
 for(let i=0;i<wave.length&&wave.length<14;i++){
  const [q,t]=wave[i]
  for(const o of resting)if(!seen.has(o)&&Math.hypot(o.site.x-q.site.x,o.site.d-q.site.d)<46){seen.add(o);wave.push([o,t+.16])}
 }
 for(const [q,t] of wave){
  q.shimmer=now+t
  twinkleBurst(q.x,q.y,10,{spread:26,life:.8,color:0xcaf2ff,z:320,delay:t})
 }
 delightAt=now;lastDelivery={x:b.x,y:b.y}
 return true
}
function snowState(){
 const stack=[...snowman.parts].sort((a,b)=>a.rank-b.rank).map(p=>+p.b.site.r.toFixed(1))
 return {snowman:snowman.parts.length,snowmanDone:snowman.done,sunrise:+sunriseU.value.toFixed(3),stack,kept:keptSnow.length,
  shimmering:resting.filter(b=>b.shimmer!==undefined&&now>=b.shimmer&&now-b.shimmer<1.2).length,
  gilded:resting.filter(b=>b.u.gilt?.value>.3).length,
  snowmen:progress.snowmen.length,hollows:snowman.dents.filter(d=>d.o.visible).map(({h})=>{const p=iceProjection(snowSite.x+h.x,.6,snowSite.d+h.d);return screen(p.x,p.y)})}
}

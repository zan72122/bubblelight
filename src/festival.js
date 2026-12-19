let festival=false,festivalWorld
// The treasure a festival has earned; the mail carries it to the shelf.
let festivalGift=-1
// One festival is one visit: its first climax draws a constellation and
// earns a treasure. A new festival begins on the next visit after that.
const fair={given:false,done:false}
function finishFair(){
 progress.fairs++
 if(skyPlan.drawing>=0&&!skyPlan.counted){progress.sky=min(pictures.length,progress.sky+1);skyPlan.counted=true}
 fair.done=true
 flushSave()
}

// A ribbon of smaller films. Each sphere has a phase, a path through the
// valley and a separately varying film thickness. Keep them in one draw.
function procession(root){
 // Embers left in the town add films to the ribbon, up to one a house.
 const base=548,n=base+361,paths=[]
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{tm:clockU,panorama},
 vertexShader:`varying vec3 N,P;varying float seed;
 void main(){
  seed=instanceColor.r;
  N=normalMatrix*normal;
  vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
  P=p.xyz;
  gl_Position=projectionMatrix*p;
 }`,
 fragmentShader:`varying vec3 N,P; varying float seed;uniform float tm;uniform sampler2D panorama;
 void main(){
  vec3 n=normalize(N),v=normalize(-P),r=reflect(-v,n);
  float c=clamp(dot(n,v),0.,1.);
  float thick=437.+79.*sin(seed+3.*n.x+1.6*sin(4.*n.y+tm))+94.*n.y;
  vec3 phase=.5-.5*cos(6.283185*2.67*thick*sqrt(.439+.561*c*c)/vec3(626.,524.,431.));
  float rim=pow(1.-c,1.4);
  float caustic=pow(max(0.,-n.y),5.);
  float glint=pow(max(0.,dot(r,normalize(vec3(-.56+.27*sin(seed),.83,.18)))),19.);
  float arc=pow(.5+.5*cos(7.*n.x+seed+n.y*4.+.43*tm),2.);
  vec3 gold=vec3(1.,.43,.1);
  vec3 col=texture2D(panorama,vec2(.3,.39)+.29*r.xy).rgb*.41;
  col+=vec3(.008,.028,.072)+phase*phase*(.19+1.1*rim)*(.13+arc)+gold*(caustic*1.78+arc*.14)+vec3(1.,1.6,3.)*glint;
  gl_FragColor=vec4(col,min(.94,.043+rim*.56+.38*glint+.26*caustic+.044*arc));
 }`})
 const o=new T.InstancedMesh(new T.SphereGeometry(1,12,9),m,n)
 o.frustumCulled=false;o.renderOrder=-1;o.onBeforeRender=captureStreet;root.add(o)
 for(let i=0;i<base;i++){
  paths.push({t:rnd(),speed:R(.043,.108),s:R(1.6,4.7)+10*rnd()**5,side:R(-1,1),a:R(0,6.28),depth:R(-540,10)})
  o.setColorAt(i,new T.Color(R(0,40),0,0))
 }
 const more=nightRandom(11,5),M=(a,b)=>a+(b-a)*more()
 for(let i=base;i<n;i++){
  paths.push({t:more(),speed:M(.043,.108),s:M(1.6,4.7)+10*more()**5,side:M(-1,1),a:M(0,6.28),depth:M(-540,10)})
  o.setColorAt(i,new T.Color(M(0,40),0,0))
 }
 const matrix=new T.Matrix4()
 let active=base
 return {paths,setEmbers(e){active=base+min(361,e);o.count=active},update(){
  paths.forEach((b,i)=>{
   if(i>=active){b.r=0;return}
   let cycle=b.t+now*b.speed,t=cycle%1,u=smooth(t)
   const scatter=i%10===0?326:72
   b.x=-263+397*u+sin(b.a+t*13)*37+b.side*(scatter*(.67+t*.55))+sin(27*t+2*b.a)*16
   b.y=1020-1110*t+31*sin(6*t+b.a)
   b.r=b.hidden===Math.floor(cycle)?0:b.s*smooth(t*13)
   b.cycle=Math.floor(cycle)
   const z=b.depth+273*t,k=1-z/focal,r=b.r*k
   o.setMatrixAt(i,matrix.makeScale(r,r,r).setPosition(b.x*k,525+(b.y-525)*k,z))
  })
  o.instanceMatrix.needsUpdate=true
 }}
}

// Join two spherical caps around their line of centres. Parametrize the
// entire surface with a single circumference per section so there are no
// crossing sphere walls. A widening bridge smooths the join, then the
// prolate shell recoils about the new radius.
function joinedFilm(){
 const slices=100,sides=48
 const g=grid(sides,slices,(u,v)=>[u,v,0])
 const pos=g.attributes.position
 g.boundingSphere=new T.Sphere(V(),4)
 return {g,shape(a,b,r,angle,t){
  const d=sin(angle),c=cos(angle),blend=smooth((t-.14)/.76)
  const pulse=.094*sin((t-.72)*22)*smooth((t-.64)/.13)*(1-smooth((t-.78)/.22))
  const width=.055+.57*smooth(t*2)
  for(let j=0;j<=slices;j++){
   const u=-cos(PI*j/slices),x=(a+b)*u+b-a
   const left=a*a-(x+a)**2,right=b*b-(x-b)**2
   const h=max(0,1-abs(left-right)/(width*a*b))
   const cap=sqrt(max(0,max(left,right)+.25*width*a*b*h*h))
   const y=mix(cap,r*sqrt(max(0,1-u*u)),blend)*(1-pulse*.5)/r
   const z=mix(x+a,u*r,blend)*(1+pulse)/r
   for(let i=0;i<=sides;i++){
    const f=tau*i/sides,q=y*cos(f)
    pos.setXYZ(j*(sides+1)+i,z*c-q*d,z*d+q*c,y*sin(f))
   }
  }
  pos.needsUpdate=true;g.computeVertexNormals()
  const n=g.attributes.normal
  for(let j=0;j<=slices;j++){
   const k=j*(sides+1),v=V().fromBufferAttribute(n,k).add(V().fromBufferAttribute(n,k+sides)).normalize()
   n.setXYZ(k,v.x,v.y,v.z);n.setXYZ(k+sides,v.x,v.y,v.z)
  }
 }}
}
function festivalFilm(p){
 const uniforms={panorama,tm:clockU,night:nightU,tear:{value:0},seed:{value:R(0,30)},energy:{value:0},age:{value:0},radiance:{value:0},tint:{value:V(...tintRGB[0])}}
 const shader=new T.ShaderMaterial({...filmShader,uniforms,
  fragmentShader:'uniform float radiance;\n'+filmShader.fragmentShader
   .replace('vec2(.695+.084*east','vec2(.293+.084*east')
   .replace('gl_FragColor=vec4(shell',`
    float pool=exp(-3.9*length(local.xy-vec2(.03,.61)));
    float firefly=pow(noise(local.xy*28.+seed+tm*.36),15.);
    float gleam=pow(max(0.,N.y),5.)*.62+pow(max(0.,-N.y),4.);
    shell*=.56;
    shell+=radiance*amber*(pool*(.96+1.9*vein)+firefly*7.+caustic*2.9);
    shell+=rgb*rgb*(.29+.54*gleam)*(rim+band*.89)+vec3(.1,.36,.83)*gleam*max(N.y,0.);
    alpha=.72*alpha+.16*band+.09*rim+.12*gleam+.29*pool*radiance+.11*firefly;
    gl_FragColor=vec4(shell`)})
 const o=mesh(p,filmGeometry,shader)
 o.onBeforeRender=captureStreet
 return {o,u:uniforms}
}

function createFestival(){
 const root=festivalStage=group(art),scenery=festivalScenery(root),ribbon=procession(root)
 const balloons=[],reserve=[],bursts=[],junction=joinedFilm()
 const homeX=-146,homeY=222
 let previous=0,merges=0,collected=0,climaxes=0,join=null,lastPop=-100,range=0,again=0
 function make(x,y,r,kind){
  const b=reserve.pop()||festivalFilm(root)
  Object.assign(b,{x,y,r,kind,start:now,drag:false,park:0,shapes:[]})
  b.o.geometry=filmGeometry;b.u.tear.value=0;b.u.tint.value.set(...tintRGB[0])
  balloons.push(b)
  return b
 }
 function remove(b){
  balloons.splice(balloons.indexOf(b),1)
  dropShapes(b)
  b.o.visible=false;reserve.push(b)
 }
 // The shapes the corners of the tower sent back ride inside the balls.
 let shapeTurn=0
 function addShape(b,k,model){
  if(b.shapes.length>=3){model?.removeFromParent();return}
  const m=model||shapeModel(k).clone()
  root.add(m);b.shapes.push({k,m})
 }
 function giveShape(b){
  const list=progress.shapes||[]
  if(list.length)addShape(b,list[shapeTurn++%list.length])
 }
 function dropShapes(b){for(const s of b.shapes||[])s.m.removeFromParent();b.shapes=[]}
 function showShapes(b){
  const n=b.shapes.length
  b.shapes.forEach(({m},j)=>{
   m.visible=b.o.visible&&b.r>8
   const a=now*.8+j*tau/max(1,n),rr=n>1?b.r*.34:0
   locateCharm(m,b.x+rr*cos(a),b.y+rr*.55*sin(a),(b.z??332)+6,b.r*(n>1?.22:.3))
   m.rotation.set(.15*sin(now+j),now*1.1+j,.1*sin(now*1.3+j))
  })
 }
 function paint(b,r=b.r,z=332){
  b.z=z
  place(b,b.x,b.y,z,r,.17,.33+.67*sat(r/159))
  b.u.radiance.value=.018+1.2*(r/156)**2
 }
 function inflate(b,ms){
  b.r=17+132*(1-exp(-ms/1130))
  b.x=234-b.r*.82*smooth(ms/390);b.y=503-12*smooth(ms/940)
  paint(b,b.r,191)
 }
 function send(b,t){
  b.kind='collected';b.start=t
  b.fromX=b.x;b.fromY=b.y;b.fromR=b.r
  b.toR=max(51,b.r);b.speed=1.06+.37*sat(b.r/80)
 }
 function blow(ms=740){
  const b=make(0,0,0,'held')
  inflate(b,max(0,Number(ms)||0))
  send(b,now)
  return balloons.indexOf(b)
 }
 function pair(t){
  const a=make(homeX,homeY,79,'collected')
  send(a,t);giveShape(a)
  const b=make(-82,642,44,'collected')
  send(b,t)
  b.toR=89;b.speed=3.83
 }
 pair(0)
 const gifts=keepsakes(root,make,paint)
 const couriers=[]
 for(let i=0;i<24;i++){
  const b=make(0,0,0,'rising')
  Object.assign(b,{phase:rnd(),span:R(8,17),wave:R(0,tau),wide:R(-1,1),radius:R(14,38),on:true})
  couriers.push(b)
 }
 // More couriers rise from a town that keeps many embers.
 {
  const more=nightRandom(12,5),M=(a,b)=>a+(b-a)*more()
  for(let i=0;i<12;i++){
   const b=make(0,0,0,'rising')
   Object.assign(b,{phase:more(),span:M(8,17),wave:M(0,tau),wide:M(-1,1),radius:M(14,34),on:false})
   b.o.visible=false
   couriers.push(b)
  }
 }
 function arrive(){
  const embers=houseState.filter(h=>h.ember).length
  ribbon.setEmbers(embers)
  couriers.forEach((b,i)=>{b.on=i<24+Math.round(12*embers/361)})
  if(fair.done){fair.given=fair.done=false}
 }
 function rise(b,t){
  const cycle=t/b.span+b.phase,u=cycle%1
  if(b.drag)return
  if(!b.on){b.r=0;b.o.visible=false;return}
  if(b.skipped===Math.floor(cycle)){b.r=0;b.o.visible=false;return}
  b.x=-212+346*smooth(u)+b.wide*(186+79*u)+47*sin(b.wave+10*u)
  b.y=967-1070*u+28*sin(11*u+b.wave)
  b.r=b.radius*smooth(u*6.9)
  b.cycle=Math.floor(cycle)
  paint(b,b.r,130+53*sin(b.wave))
 }
 function capture(b){
  const q=make(b.x,b.y,b.r,'collected')
  send(q,now);collected++;giveShape(q)
  if(b.kind==='rising'){
   b.skipped=b.cycle;b.r=0;b.o.visible=false
  }else b.hidden=b.cycle
  paint(q)
  return q
 }
 function above(b){return b.x>-422&&b.x<149&&b.y>52&&b.y<867}
 function pop(i=0){
  const b=balloons[i]
  if(!b||b.kind!=='collected'||join?.a===b||join?.b===b)return false
  const climax=b.r>=93&&above(b)
  if(climax){
   lastPop=now;range=b.r*4.53;climaxes++
   progress.climaxes++
   fireworks.launch(b,range)
   // The first climax of a festival: a constellation and a treasure.
   if(!fair.given){
    fair.given=true
    beginConstellation()
    const id=chooseTreasure('festival',nightRandom(progress.fairs,1))
    if(id>=0)festivalGift=id
    else finishFair()
   }
  }else fireworks.launch(b,b.r*1.91)
  // Each shape inside opens as a firework of that shape.
  b.shapes.forEach(({k},j)=>shapeBurst(b.x+(j-(b.shapes.length-1)/2)*b.r*.9,b.y-20-15*(j%2),k,
   {size:climax?max(70,b.r*.75):max(36,b.r*.8),color:k<6?flowerHue(shapeHue[k]):0xffd690,delay:.15+.3*j,n:climax?70:40,life:climax?3.2:2.2,z:300}))
  dropShapes(b)
  popped++;lastDelivery={x:300-b.x,y:b.y};delightAt=now
  balloons.splice(i,1);b.burst=now;bursts.push(b)
  again=now+4.5
  return true
 }
 function step(t){
  let list=balloons.filter(b=>b.kind==='collected')
  if(join){
   if(t-join.start>=1.2){
    const {a,b,r}=join
    for(const s of b.shapes.splice(0))addShape(a,s.k,s.m)
    remove(b);a.o.geometry=filmGeometry
    a.r=r;send(a,t)
    join=null;merges++;progress.merges++;persist()
    list=list.filter(item=>item!==b)
   }
  }
  if(!list.length&&t>=again){pair(t);return}
  for(const b of list){
   if(b.drag||join?.a===b||join?.b===b||t<b.park)continue
   const u=smooth((t-b.start)/b.speed)
   b.x=mix(b.fromX,homeX+6*sin(t*.96),u)
   b.y=mix(b.fromY,homeY+9*sin(t*1.21),u)
   b.r=mix(b.fromR,b.toR,u)
  }
  if(join)return
  for(let i=0;i<list.length;i++)for(const b of list.slice(i+1)){
   let a=list[i]
   if(a.drag||b.drag||Math.hypot(a.x-b.x,a.y-b.y)>a.r+b.r)continue
   const angle=Math.atan2(b.y-a.y,b.x-a.x)
   join={a,b,start:t,angle,r:min(182,Math.hypot(max(a.r,a.toR),max(b.r,b.toR)))}
   b.o.visible=false;a.o.geometry=junction.g
   return
  }
 }
 function update(){
  // Substeps keep the collision time stable even on slow WebGL frames.
  let t=max(previous,now-15)
  while(t<now){t=min(now,t+.033);step(t)}
  previous=now
  const age=now-lastPop
  cheerU.value=smooth(age/.39)*(1-smooth((age-3.4)/4.1))
  scenery.animate()
  ribbon.update();gifts.update()
  for(const b of couriers)rise(b,now)
  for(const b of balloons)if(b.kind==='collected'&&b!==join?.b)paint(b)
  for(const b of balloons)if(b.shapes.length)showShapes(b)
  if(join){
   const {a,b,r,angle,start}=join,u=(now-start)/1.2
   junction.shape(a.r,b.r,r,angle,u)
   paint(a,r)
  }
  for(let i=bursts.length-1;i>=0;i--){
   const b=bursts[i],u=(now-b.burst)/tearDuration
   if(u<1)b.u.tear.value=u
   else{bursts.splice(i,1);b.o.visible=false;reserve.push(b)}
  }
  if(held)inflate(held,(now-held.down)*1000)
  fireworks.update()
  updateFestivalSky()
 }
 // A finger drawn through the ribbon gathers the films it passes.
 function trace(q,p){
  const ax=q.x,ay=q.y
  q.x=p.x;q.y=p.y
  if(q.count>=8)return
  const reach=b=>{
   const dx=p.x-ax,dy=p.y-ay,l=dx*dx+dy*dy,u=l?sat(((b.x-ax)*dx+(b.y-ay)*dy)/l):0
   return Math.hypot(b.x-ax-u*dx,b.y-ay-u*dy)
  }
  const near=[...ribbon.paths.filter(b=>b.r>0&&reach(b)<50),
   ...couriers.filter(b=>b.on&&b.r>2&&b.o.visible&&!b.drag&&reach(b)<max(50,b.r+12))]
   .sort((a,b)=>reach(a)-reach(b))[0]
  if(near){capture(near);q.count++}
 }
 function down(p,id){
  const distance=b=>Math.hypot(b.x-p.x,b.y-p.y)
  // Every ball is at least a fingertip wide.
  const hit=balloons.filter(b=>b.r>2&&b.o.visible&&b.kind!=='held'&&distance(b)<max(50,b.size+12))
   .sort((a,b)=>(b.kind==="gift")-(a.kind==="gift")||distance(a)-distance(b))[0]
  if(hit?.kind==='gift'){gifts.receive(hit);return null}
  if(hit===join?.a&&join)return null
  if(hit){hit.drag=true;return {...p,id,hit}}
  if(shelves.festival?.touch(p))return null
  if(touchSkyStar(p))return null
  if(p.x>180&&p.x<596&&p.y>194&&p.y<702){
   held=make(0,0,0,'held');held.down=now;inflate(held,0)
   // A treasure chosen on the mobile rides inside the new ball.
   if(stampTreasure>=0){
    held.u.tint.value.set(...tintRGB[pickedHue>6?1:pickedHue])
    addShape(held,treasureShape[stampTreasure],treasureModel(stampTreasure).clone())
   }else giveShape(held)
   return {...p,id}
  }
  const q={...p,id,trace:true,count:0}
  trace(q,p)
  return q
 }
 function move(q,p){
  if(q.trace)return trace(q,p)
  const b=q.hit
  if(!b||Math.hypot(q.x-p.x,q.y-p.y)<9&&!q.moved)return
  if(b.kind==='rising'){
   b.drag=false;q.hit=capture(b);q.hit.drag=true
  }
  q.moved=true
  const h=q.hit
  h.x=p.x;h.y=p.y;paint(h)
 }
 function end(b,moved,cancel){
  if(held){
   inflate(held,(now-held.down)*1000)
   releaseBreath=smooth((now-held.down)*3)
   releasedPressure=releaseBreath*fillCheek(now-held.down);exhaleEnd=now
   if(cancel)remove(held)
   else send(held,now)
   held=null
  }else if(b){
   b.drag=false
   if(cancel&&b.kind==='rising')return
   if(cancel||moved){b.park=now+1.9;send(b,b.park)}
   else if(b.kind==='rising')capture(b)
   else pop(balloons.indexOf(b))
  }
 }
 function state(){
  return {scene:'festival',...skyState(),festivalGift,fairGiven:fair.given,...treasureState(),fps,errorCount,airborne:balloons.length,popped,litHouses,totalHouses:homes.length,
   princess:{hairStrands},holding:held?.r||0,time:+now.toFixed(2),merges,merging:!!join,collected,climaxes,
   decorations:gifts.received(),returns:gifts.returns(),range,cheer:cheerU.value,dust:fireworks.count(),rising:ribbon.paths.filter(b=>b.r>0).length,
   bubbles:balloons.map(b=>({...screen(b.x,b.y),radius:b.r,kind:b.kind,
    ready:b.kind==='collected'&&b!==join?.a&&b!==join?.b&&b.r>=93&&above(b),visible:b.o.visible,
    shapes:b.shapes.map(s=>s.k),treasure:b.gift??-1}))}
 }
 const fireworks=festivalFireworks(root)
 return {set(on){scenery.set(on);if(on)arrive()},update,down,move,end,blow,pop,state}
}

// A shell of stars with successively cooler, delayed embers trailing
// behind each bright point. Drag slows the expansion before the fall.
function festivalFireworks(root){
 const stars=new T.InstancedMesh(dotGeo,basic(0xffffff),6144)
 root.add(stars);stars.frustumCulled=false;stars.count=0
 const bursts=[],matrix=new T.Matrix4(),tone=C(0xffffff),white=C(0xfff5d4)
 function launch(b,radius){
  const large=radius>320
  const stars=large?Math.floor(93+radius*.11):57,heads=[]
  for(let i=0;i<stars;i++){
   let a=tau*(i+R(-.37,.37))/stars,s=large?R(.48,1.12):R(.32,1.14)
   const z=R(-.84,.84),r=radius*s*sqrt(1-z*z)
   const tint=C(pick([0xffb32f,0xffd989,0xffdba0,0xff8a31,0xffeeb5,0xb6d6ff,0xff9990]))
   heads.push({vx:r*cos(a),vy:r*sin(a)*.77,vz:z*radius*.67,lag:R(0,.14),phase:R(0,6.28),duration:large?R(3.2,5.5):R(.55,1.3),tint})
  }
  bursts.push({x:b.x,y:b.y,r:b.r,start:now,heads,large})
  if(bursts.length>5)bursts.shift()
 }
 function update(){
  let count=0
  for(let k=bursts.length-1;k>=0;k--){
   const {x,y,heads,start,large,r}=bursts[k]
   if(now-start>6.8){bursts.splice(k,1);continue}
   for(let {vx,vy,vz,phase,lag,duration,tint} of heads){
    const trail=large?24:4
    for(let j=0;j<trail&&count<6144;j++){
     const q=j/trail,t=now-start-lag-q*(large?.78:.26)
     if(t<0||t>duration)continue
     const f=1-exp(-t*(large?1.45:3.7)),fall=(large?49:137)*t*t
     const drift=sin(phase*87+j*17.21)*q
     const x0=x+vx*f+drift*25+12*t*sin(phase+t*2)-r*.24*(1-f)
     const y0=y+vy*f+fall+11*q*cos(11*j+phase)+r*.17*(1-f)
     if(y0>1110||y0< -80||abs(x0)>880)continue
     const z=308+vz*f-40*t,s=1-z/focal
     const spark=.17+.83*sin(phase+j*1.857+t*6.1)**4
     const fade=1-smooth((t/duration-.67)*3.04)
     let size=(j===0?3.43:1.17+1.29*spark)*(1-.56*q)*s*fade
     const angle=Math.atan2(.77*vy*(1-f)+fall,vx*(1-f))
     stars.setMatrixAt(count,matrix.makeRotationZ(angle).scale(V(size*(1+.93*(1-f)),size,size)).setPosition(x0*s,525+(y0-525)*s,z))
     tone.copy(tint).lerp(white,j===0?.51:0).multiplyScalar((j===0?11:4.7)*(1-.71*q)*spark)
     stars.setColorAt(count++,tone)
    }
   }
  }
  stars.count=count
  if(count)stars.instanceColor.needsUpdate=stars.instanceMatrix.needsUpdate=true
 }
 return {launch,update,count:()=>stars.count}
}

// A folded letter travels from a child's hoop into a socket on the tower.
function keepsakes(root,make,paint){
 const paper=basic(C(0xffc271).multiplyScalar(2.8)),edge=mat(0x823b18)
 const seal=mat(0xb92f27,.3,.35,{emissive:0x660719})
 function letter(){
  const note=group(root)
  box(note,paper,0,0,0,37,24,3)
  for(let s of [-1,1]){
   tube(note,edge,[[s*18,-11,2],[0,3,2]],1.08,3,6)
   tube(note,edge,[[s*18,11,2],[s*6,-1,2]],.83,3,6)
  }
  ell(note,seal,0,3,3,4.73,4.73,1.96)
  return batch(note)
 }
 const mail=Array.from({length:3},(_,i)=>{
  const b=make(0,0,0,'gift')
  b.note=b.letter=letter();b.child=i;b.sent=-1e5
  return b
 })
 const charms=[]
 let received=progress.letters
 for(let n=max(0,received-12);n<received;n++){
  const x=491+(n%4-1.5)*38,y=214+Math.floor((n%12)/4)*31
  charms.push({note:letter(),x,y,sx:x,sy:y,t:-10})
 }
 function locate(note,x,y,z,k){
  const s=1-z/focal
  note.position.set(x*s,525+(y-525)*s,z);note.scale.setScalar(s*k)
 }
 function receive(b){
  b.sent=b.born;b.o.visible=b.note.visible=false
  if(b.gift!==undefined){
   // A keepsake goes to the mobile instead of the wall.
   const id=b.gift
   festivalGift=-1;b.note.removeFromParent()
   collectTreasure(id,b.x,b.y,241,b.r*.55,finishFair)
   b.note=b.letter;b.gift=undefined;b.r=0
   lastDelivery={x:360,y:b.y}
   return
  }
  b.r=0
  const n=received++
  progress.letters=received;persist()
  const note=charms.length<12?letter():charms.shift().note
  const x=491+(n%4-1.5)*38,y=214+Math.floor((n%12)/4)*31
  charms.push({note,x,y,sx:b.x,sy:b.y,t:now})
  delightAt=now;lastDelivery={x:360,y:b.y}
 }
 function update(){
  for(const b of mail){
   const start=4.5+10.5*b.child,t=now-start
   b.born=start+31.5*Math.floor(t/31.5)
   if(b.seen!==b.born){
    // Each new bubble carries a letter, or a keepsake that has been earned.
    b.seen=b.born
    if(b.gift!==undefined){b.note.visible=false;b.note=b.letter;b.gift=undefined}
    const id=festivalGift
    if(id>=0&&!mail.some(q=>q.gift!==undefined)){
     b.gift=id;b.note.visible=false
     b.note=treasureModel(id).clone();root.add(b.note)
    }
   }
   const age=now-b.born
   b.note.visible=b.o.visible=age<9.5&&b.sent!==b.born
   if(!b.o.visible){b.r=0;continue}
   const origin=project(children[b.child].localToWorld(replyRing.clone()))
   const u=smooth(age/7.6)
   b.x=mix(origin.x,153,u)+39*sin(age*1.3)*sin(PI*age/9.5)
   b.y=mix(origin.y,349,u)-71*sin(PI*age/9.5)
   b.r=(4+35*smooth(age/1.9))*(1-smooth((age-8.65)/.85))
   paint(b,b.r,241)
   if(b.gift!==undefined){
    locateCharm(b.note,b.x,b.y,241,b.r*.55)
    b.note.rotation.set(.16*sin(age*1.3),age*1.15,.12*sin(age*1.7))
    continue
   }
   locate(b.note,b.x,b.y,241,b.r/39)
   b.note.rotation.set(.18*sin(age*1.4),.42*cos(age*1.21),.18*sin(age*1.8))
  }
  for(let i=max(0,charms.length-12);i<charms.length;i++){
   const {note,x,y,t,sx,sy}=charms[i],u=smooth((now-t)/1.25)
   locate(note,mix(sx,x,u),mix(sy,y,u)-142*sin(u*PI),mix(411,61,u),1-.25*u+.36*sin(PI*u))
   note.rotation.z=.08*sin(i*5)+.39*sin(u*tau)
   note.rotation.y=.71*sin(PI*u)
  }
 }
 return {update,receive,received:()=>received,returns:()=>mail.filter(b=>b.o.visible).length}
}

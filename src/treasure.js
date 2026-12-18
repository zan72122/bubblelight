// What the kingdom remembers between visits: repeated nights, their stars
// and colours, keepsakes on a mobile, and traces left by the other seasons.
// Every element below is a depth-tested solid.
const calm=fn=>{const s=seed,out=fn();seed=s;return out}
// A layer at depth z whose children use gameplay coordinates and sizes.
function overlay(parent,z){
 const s=(focal-z)/focal,g=group(parent,0,525*(1-s),z)
 g.scale.setScalar(s)
 return g
}
function locateCharm(o,x,y,z,k){
 const s=1-z/focal
 o.position.set(x*s,525+(y-525)*s,z);o.scale.set(s*k,-s*k,s*k)
}
const sceneName=()=>festival?'festival':winter?'winter':'tower'

// Windows that were lit, and the colours each house remembers.
for(const id of progress.lit){
 const h=houseState[id]
 h.ignite=-1e6;h.level=1;h.on=true;litData[id*4]=255
}
litHouses=progress.lit.length
for(const h of houseState){
 const k=h.id*4
 h.hue=litData[k+1]=litData[k+2]=progress.hue[h.id];litData[k+3]=255
}
houseLights.needsUpdate=true
if(litHouses){poolUpdate();reflectUpdate()}

// ---- solid shapes shared by the stars and the keepsakes ----
function starShape(n,inner){
 const s=new T.Shape()
 for(let i=0;i<2*n;i++){
  const a=PI/2+i*PI/n,r=i%2?inner:1
  s[i?'lineTo':'moveTo'](r*cos(a),r*sin(a))
 }
 s.closePath()
 return s
}
function puffy(shape,depth,bevel,k=1){
 const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel*.8,bevelSegments:4,curveSegments:14})
 g.translate(0,0,-depth/2);g.scale(k,k,k)
 return g
}
const lathe=(rows,n=24)=>new T.LatheGeometry(rows.map(([x,y])=>new T.Vector2(x,y)),n)
const glowMat=(c,e=.42,rough=.45,metal=.04)=>mat(c,rough,metal,{emissive:c,emissiveIntensity:e})

// ---- the night sky: one star for each completed night, and the moon ----
const skyFar=overlay(art,-11000)
const starGeo=puffy(starShape(5,.49),.34,.2,.8)
const starMats=tintRGB.map(([r,g,b])=>new T.MeshStandardMaterial({color:new T.Color(r,g,b),emissive:new T.Color(r,g,b),emissiveIntensity:2.3,roughness:.38}))
starMats[7]=new T.MeshStandardMaterial({color:0xffffff,emissive:0xffffff,emissiveIntensity:2.6,roughness:.3})
// The first seven stars draw a crown over the castle: the base, the two
// outer points, the two dips, and the jewel at the centre last.
const crownSlots=[[305,168],[575,168],[298,84],[582,84],[368,128],[512,128],[440,50]]
const nightStars=[]
function addStar(k,fresh){
 if(k>31)return
 let x,y,size=13,hue=1+(k-1)%7
 if(k<=7)[x,y]=crownSlots[k-1]
 else{
  // Later nights scatter smaller stars over the hills.
  const u=(k*.618034)%1,v=(k*.754878)%1
  ;[x,y]=k%4===0?[606+88*u,236-70*v]:[-150+410*u,176+58*v]
  size=6.5+2.5*v
 }
 const o=mesh(skyFar,starGeo,starMats[hue],x,y,0)
 o.visible=!fresh
 nightStars.push({o,x,y,size,hue,k,born:fresh?now:-100})
}
for(let k=1;k<=nights;k++)addStar(k,false)
const crownPath=[0,2,4,6,5,3,1,0].map(i=>[...crownSlots[i],0])
const crownLine=group(skyFar),crownGlow=basic(C(0xffd27a).multiplyScalar(1.3))
for(let i=0;i<7;i++)tube(crownLine,crownGlow,[crownPath[i],crownPath[i+1]],1.4,2,5)
batch(crownLine)
crownLine.visible=false
const moonU={tm:clockU,wake:{value:0}}
const moonBall=mesh(skyFar,filmGeometry,new T.ShaderMaterial({uniforms:moonU,
 vertexShader:`varying vec3 n;void main(){n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 n;uniform float wake,tm;
 ${noiseGL}
 void main(){
  vec3 N=normalize(n);
  // Local Y runs down the screen. A thin crescent fills out when the moon wakes.
  float h=dot(N,normalize(vec3(.74,.46,-.5)))+1.5*wake;
  float maria=.66+.6*clouds(N.xy*5.+3.);
  vec3 lit=vec3(2.3,2.,1.36)*maria*(1.+.16*wake*sin(tm*5.));
  gl_FragColor=vec4(vec3(.05,.07,.14)+lit*smoothstep(-.07,.2,h),1.);
 }`}),652,72,0)
moonBall.scale.setScalar(0)
const moonSpot=[652,72]
let celebrateAt=-100,sleepAt=-100,moonWake=-100,moonSize=0,nightFire=null,fireQueue=[],sleepMotes=[]
function completeNight(){
 nightDone=true;nights++;celebrateAt=now
 if(nights<=7)pickedHue=nights
 const grand=nights===7
 fireQueue=[[.25,430,170,360],[1.1,560,230,330],[1.9,330,250,340],[2.9,470,120,420],[3.9,610,180,350],[4.8,380,190,380],
  ...(grand?[[5.8,250,150,400],[6.7,520,110,430],[7.6,400,210,440]]:[])].map(([t,...rest])=>[now+t,...rest])
 addStar(nights,true)
 delightAt=now;lastDelivery={x:430,y:200}
 flushSave()
}
function beginSleep(){
 sleepAt=now;nightDone=false;moonWake=-100
 rewindFrom=nightU.value;rewindAt=now;duskAt=now+3.5
 firstWave=false;waveAt=duskAt+15
 litHouses=0
 for(const h of houseState){
  h.on=false;h.ignite=Infinity
  h.fade=now+.25+(2300-h.d)*.0011+R2(0,.35)
 }
 sleepMotes=houseState.map(h=>[h.fade,h]).sort((a,b)=>b[0]-a[0])
 flushSave()
}
// Colour spreads street by street from the house under a tinted bubble.
function delivered(b,h){
 progress.pops++;progress.deeds.tower++
 if(b.hue){
  const bank=p=>Math.sign(p.x-river(p.d))
  const near=houseState.map(q=>{
   let cost=abs(q.x-h.x)+.86*abs(q.d-h.d)
   if(bank(q)!==bank(h))cost+=min(...[812,1320,2110].map(d=>abs(q.d-d)))*.64+63
   return {q,cost}
  }).sort((a,c)=>a.cost-c.cost).slice(0,Math.round(16+b.r*.4))
  near.forEach(({q,cost},i)=>{
   q.paintAt=now+.82+.011*cost+.02*i
   q.paintHue=b.hue>6?1+(q.id*5+progress.pops)%6:b.hue
  })
 }
 persist()
}
function updateNight(){
 const age=now-celebrateAt
 cheerU.value=smooth(age/.4)*(1-smooth((age-5.5)/4))
 while(fireQueue.length&&fireQueue[0][0]<=now){
  const [,x,y,radius]=fireQueue.shift()
  nightFire??=festivalFireworks(art)
  calm(()=>nightFire.launch({x,y,r:60},radius))
  delightAt=now
 }
 nightFire?.update()
 // Rising lights of a closing night join the sky.
 while(sleepMotes.length&&sleepMotes.at(-1)[0]<=now){
  const h=sleepMotes.pop()[1]
  if(dust.length<900)dust.push({x:h.sx,y:h.sy,edge:0,a:0,bead:false,dx:R2(-16,16),dy:R2(-8,8),
   ex:h.sx+R2(-70,70),ey:R2(-60,30),born:now,time:R2(1.7,2.7),size:R2(1.3,3.1)})
 }
 for(const s of nightStars){
  const t=now-s.born,u=smooth((t-.5)/2.3),chosen=s.hue===pickedHue&&s.k<=7
  s.o.visible=t>.5
  const x=mix(425,s.x,u),y=mix(182,s.y,u)-70*sin(PI*u)
  const r=s.size*(smooth((t-.5)/.5)+.9*gauss((t-2.9)/.42))*(chosen?1.42+.1*sin(now*4.6):1)*(1+.06*sin(now*2.1+s.k*1.9))
  s.o.position.set(x,y,0)
  s.o.scale.set(r,-r,r)
  s.o.rotation.set(0,(chosen?.34:.5)*sin(now*.83+s.k*2.4)+(chosen?.42*sin(now*2.7):0),.1*sin(now*.61+s.k)+(chosen?.2*sin(now*2.1):0))
 }
 starMats[7].emissive.setHSL((now*.11)%1,.62,.62)
 crownLine.visible=nights>=7&&(nights>7||age>3.4)
 const shown=nightDone?smooth((age-5.6)/1.4):1-smooth((now-sleepAt)/.9)
 const wake=smooth((now-moonWake)/.25)*(1-smooth((now-moonWake-3.4)/.8))
 moonU.wake.value=wake
 // A waiting moon gives two small hops now and then: an invitation without words.
 const beat=nightDone&&age>11&&now-moonWake>6?(age-11)%6.5:9
 const hop=.15*gauss((beat-.45)/.2)+.09*gauss((beat-1)/.18)
 moonSize=38*shown*(1+.24*wake+.035*sin(now*2.2)+hop)
 moonBall.scale.setScalar(max(.001,moonSize))
 moonBall.visible=moonSize>.5
 for(const b of [held,...flying])if(b?.hue===7){
  const [r,g,bl]=new T.Color().setHSL((now*.21+b.u.seed.value)%1,.9,.55).toArray()
  b.u.tint.value.set(r,g,bl)
 }
}
function touchSky(p){
 const far=(x,y)=>Math.hypot(p.x-x,p.y-y)
 if(nightDone&&moonSize>24&&far(...moonSpot)<moonSize+16){
  if(now-moonWake>.3&&now-moonWake<4.2)beginSleep()
  else if(now-moonWake>=4.2){
   moonWake=now
   calm(()=>glitter(moonSpot[0],moonSpot[1],{sx:moonSpot[0],sy:moonSpot[1]+30},16))
  }
  return true
 }
 const star=nightStars.filter(s=>s.k<=7&&now-s.born>3&&far(s.x,s.y)<30).sort((a,b)=>far(a.x,a.y)-far(b.x,b.y))[0]
 if(star){
  pickedHue=pickedHue===star.hue?0:star.hue
  if(held)tintBubble(held,pickedHue)
  calm(()=>glitter(star.x,star.y,{sx:star.x,sy:star.y+22},12))
  persist()
  return true
 }
 return false
}

// ---- keepsakes: six for each season ----
const cm={
 gold:glowMat(0xf5b23e,.5,.3,.5),rose:glowMat(0xf0527a,.42,.38),blush:glowMat(0xffa9bd,.4),cream:glowMat(0xfff0d6,.36,.5),
 leaf:glowMat(0x58b46a,.34),sky:glowMat(0x5a9cf0,.42,.4),navy:glowMat(0x2c4f9e,.3),ember:glowMat(0xf58a2a,.5),
 ink:mat(0x241a26,.5),snow:glowMat(0xf4f8ff,.38,.6),ice:glowMat(0x9fd6ff,.6,.16,.25),red:glowMat(0xe23b3b,.42,.32),
 wood:glowMat(0xb57a45,.2,.7),mint:glowMat(0x7fe0b0,.4),violet:glowMat(0xa07af0,.42),candy:glowMat(0xd91f2e,.5,.1,.15),
 lamp:mat(0xff8a3a,.5,0,{emissive:0xff6a1e,emissiveIntensity:1.5})}
const heartShape=(()=>{
 const s=new T.Shape()
 s.moveTo(0,-.92);s.bezierCurveTo(-1.55,.1,-.92,1.3,0,.48);s.bezierCurveTo(.92,1.3,1.55,.1,0,-.92)
 return s
})()
const crescent=(()=>{
 const s=new T.Shape(),a=1.948,b=1.443
 s.absarc(0,0,1,-a,a,false);s.absarc(-.4875,0,.9375,b,-b,true)
 return s
})()
const charmKit={
 tower:[
  g=>mesh(g,puffy(starShape(5,.5),.34,.22,.78),cm.gold),
  g=>{
   for(let i=0;i<5;i++){
    const a=PI/2+i*tau/5
    ell(g,cm.blush,.55*cos(a),.55*sin(a),0,.46,.34,.2).rotation.z=a
   }
   ell(g,cm.gold,0,0,.1,.3,.3,.27)
   for(let i=0;i<7;i++)bead(g,cm.ember,.17*cos(i*.9),.17*sin(i*.9),.33,.06)
  },
  g=>mesh(g,puffy(heartShape,.34,.24,.7),cm.rose,0,-.06,0),
  g=>{
   mesh(g,puffy(crescent,.3,.17,.86),cm.cream,.12,0,0).rotation.z=-.42
   mesh(g,starGeo,cm.gold,.34,.12,0).scale.setScalar(.3)
  },
  g=>{
   mesh(g,lathe([[0,.72],[.17,.71],[.3,.58],[.36,.28],[.42,-.06],[.56,-.4],[.75,-.63],[.79,-.72],[.68,-.76],[0,-.7]]),cm.gold)
   ell(g,cm.ember,0,-.84,0,.15)
   for(const s of [-1,1])ell(g,cm.red,s*.25,.76,.14,.26,.15,.12).rotation.z=s*.35
   ell(g,cm.red,0,.76,.18,.11)
  },
  g=>{
   ell(g,cm.sky,-.06,-.05,0,.64,.5,.5)
   ell(g,cm.cream,.08,-.2,0,.5,.36,.42)
   ell(g,cm.sky,.46,.34,0,.36)
   const beak=cyl(g,cm.ember,.86,.3,0,0,.11,.3,10);beak.rotation.z=-PI/2
   for(const s of [-1,1]){
    ell(g,cm.navy,-.12,.02,s*.44,.42,.27,.11).rotation.z=-.34
    bead(g,cm.ink,.62,.43,s*.25,.065)
    cyl(g,cm.ember,.06,-.62,s*.16,.035,.035,.22,6)
   }
   ell(g,cm.navy,-.78,.16,0,.38,.12,.24).rotation.z=.5
  }],
 winter:[
  g=>{
   cyl(g,cm.ice,0,0,0,.22,.22,.2,6).rotation.x=PI/2
   for(let i=0;i<6;i++){
    const a=i*PI/3
    box(g,cm.ice,.52*cos(a),.52*sin(a),0,.86,.13,.15).rotation.z=a
    for(const s of [-1,1])for(const [u,l] of [[.42,.3],[.68,.22]]){
     const turn=a+s*1.05
     box(g,cm.ice,u*cos(a)+.5*l*cos(turn),u*sin(a)+.5*l*sin(turn),0,l,.1,.13).rotation.z=turn
    }
    bead(g,cm.snow,.98*cos(a),.98*sin(a),0,.1)
   }
  },
  g=>{
   ell(g,cm.snow,0,-.42,0,.52);ell(g,cm.snow,0,.28,0,.37)
   cyl(g,cm.navy,0,.6,0,.4,.4,.06,16);cyl(g,cm.navy,0,.78,0,.25,.27,.32,16)
   cyl(g,cm.ember,0,.27,.44,0,.075,.28,8).rotation.x=PI/2
   for(const s of [-1,1])bead(g,cm.ink,s*.13,.38,.33,.05)
   for(const y of [-.24,-.46,-.68])bead(g,cm.ink,0,y,.5-.3*(y+.46)**2,.055)
   mesh(g,new T.TorusGeometry(.31,.085,8,18),cm.red,0,.02,0).rotation.x=PI/2
   box(g,cm.red,.26,-.16,.26,.14,.36,.08).rotation.z=.2
  },
  g=>{
   ell(g,cm.red,0,.12,0,.5,.62,.3)
   ell(g,cm.red,.5,.0,0,.2,.32,.19).rotation.z=-.62
   cyl(g,cm.snow,0,-.56,0,.47,.47,.3,18).scale.z=.66
   for(let i=0;i<9;i++)bead(g,cm.snow,.46*cos(i*.7),-.56,.3*sin(i*.7),.12)
   mesh(g,starGeo,cm.snow,-.03,.2,.3).scale.setScalar(.26)
  },
  g=>{
   cyl(g,cm.wood,0,-.82,0,.13,.15,.3,8)
   for(const [y,r,h] of [[-.36,.74,.62],[.06,.58,.56],[.44,.4,.5]]){
    cyl(g,cm.leaf,0,y,0,0,r,h,14)
    for(let i=0;i<7;i++)bead(g,cm.snow,r*.88*cos(i*.9+y*4),y-h*.44,r*.88*sin(i*.9+y*4),.1)
   }
   mesh(g,starGeo,cm.gold,0,.82,0).scale.setScalar(.24)
  },
  g=>{
   ell(g,cm.snow,0,-.22,0,.8,.52,.58)
   for(const s of [-1,1]){
    ell(g,cm.leaf,-.02,.36,s*.2,.4,.08,.16).rotation.set(0,s*.35,2.25,'ZYX')
    bead(g,cm.red,.56,-.05,s*.3,.08)
   }
   ell(g,cm.snow,-.8,-.2,0,.17)
   ell(g,cm.blush,.78,-.14,0,.06)
  },
  g=>{
   const top=new T.CylinderGeometry(.34,.7,.36,6),low=new T.CylinderGeometry(.7,0,.86,6)
   mesh(g,top.toNonIndexed(),cm.ice,0,.5,0).geometry.computeVertexNormals()
   mesh(g,low.toNonIndexed(),cm.ice,0,-.11,0).geometry.computeVertexNormals()
   mesh(g,starGeo,cm.snow,.2,.38,.5).scale.setScalar(.18)
  }],
 festival:[
  g=>{
   ell(g,cm.candy,0,.2,0,.62,.6,.62)
   cyl(g,cm.cream,0,-.66,0,.06,.06,.84,8)
   ell(g,cm.leaf,.16,.82,0,.2,.07,.12).rotation.z=.5
   cyl(g,cm.wood,0,.8,0,.03,.04,.14,6)
  },
  g=>{
   cyl(g,cm.wood,0,-.12,0,.045,.045,2,6)
   for(const [y,m] of [[.56,cm.blush],[.02,cm.snow],[-.52,cm.mint]])ell(g,m,0,y,0,.34,.3,.34)
  },
  g=>{
   mesh(g,lathe([[.2,-.66],[.4,-.5],[.56,-.24],[.6,0],[.56,.24],[.4,.5],[.2,.66]]),cm.lamp)
   for(const [y,r] of [[-.5,.41],[-.25,.56],[0,.61],[.25,.56],[.5,.41]])mesh(g,new T.TorusGeometry(r,.03,5,22),cm.red,0,y,0).rotation.x=PI/2
   for(const s of [-1,1])cyl(g,cm.ink,0,s*.71,0,.22,.22,.12,14)
   mesh(g,new T.TorusGeometry(.13,.03,5,12),cm.ink,0,.88,0)
   cyl(g,cm.gold,0,-.92,0,.05,.02,.3,6)
  },
  g=>{
   cyl(g,cm.wood,0,-.5,-.1,.04,.04,1.2,6)
   const tints=[cm.rose,cm.sky,cm.gold,cm.mint],sail=new T.Shape()
   sail.moveTo(0,0);sail.lineTo(.8,0);sail.lineTo(.4,.42);sail.closePath()
   // Four folded sails, each tipped a little out of the plane of the hub.
   for(let i=0;i<4;i++){
    const vane=mesh(g,puffy(sail,.09,.05),tints[i],0,.2,.03)
    vane.rotation.set(0,-.2,i*PI/2+.25,'ZYX')
   }
   ell(g,cm.cream,0,.2,.2,.12)
  },
  g=>{
   ell(g,cm.ember,.08,0,0,.6,.42,.34)
   ell(g,cm.cream,.2,-.16,0,.4,.24,.28)
   for(const s of [-1,1]){
    ell(g,cm.red,-.74,s*.22,0,.42,.2,.09).rotation.z=-s*.62
    ell(g,cm.snow,.47,.1,s*.26,.1);bead(g,cm.ink,.52,.1,s*.33,.05)
    ell(g,cm.red,.12,-.3,s*.3,.2,.1,.05).rotation.z=.6
   }
   ell(g,cm.red,.04,.42,0,.3,.15,.06)
  },
  g=>{
   cyl(g,cm.red,0,0,0,.62,.62,.66,24).rotation.x=PI/2
   for(const s of [-1,1]){
    cyl(g,cm.cream,0,0,s*.345,.58,.58,.05,24).rotation.x=PI/2
    for(let i=0;i<10;i++)bead(g,cm.gold,.63*cos(i*tau/10),.63*sin(i*tau/10),s*.24,.07)
    const stick=cyl(g,cm.wood,s*.36,.78,0,.05,.06,.9,6);stick.rotation.z=s*1.05
    ell(g,cm.cream,s*.75,1,0,.1)
   }
  }]}
const charmCache={}
function charmModel(scene,id){
 const key=scene+id
 if(charmCache[key])return charmCache[key]
 const g=new T.Group()
 charmKit[scene][id](g)
 mesh(g,new T.TorusGeometry(.13,.035,5,12),cm.gold,0,1.06,0)
 return charmCache[key]=batch(g)
}
const mobileSlots={
 tower:[-70,-10,50,110,170,230].map((x,i)=>[x,i%2?132:82]),
 winter:[-70,-10,50,110,170,230].map((x,i)=>[x,i%2?132:82]),
 festival:[28,84,140,196,252,308].map((x,i)=>[x,i%2?118:70])}
const mobiles={}
let festivalStage=null
function mobileFor(scene){
 if(mobiles[scene])return mobiles[scene]
 const parent=scene==='festival'?festivalStage:art,layer=overlay(parent,150)
 const chain=mat(0xdba95a,.36,.7,{emissive:0x7a4d17})
 const hooks=mobileSlots[scene].map(([x,y],i)=>{
  const arm=group(layer,x,-40),len=y+40
  cyl(arm,chain,0,len/2-9,0,1.05,1.05,len-18,6)
  for(let j=13;j<len-24;j+=17)bead(arm,chain,0,j,0,2.2)
  mesh(arm,new T.TorusGeometry(5.6,1.5,6,14),chain,0,len-12,0)
  batch(arm)
  const seat=group(arm,0,len+11,0)
  seat.scale.set(19,-19,19)
  return {arm,seat,x,y:y+11,i,kick:-100}
 })
 const flights=[]
 function hang(id){
  const c=charmModel(scene,id)
  hooks[id].seat.add(c)
  c.position.set(0,0,0);c.scale.setScalar(1);c.rotation.set(0,0,0);c.visible=true
  hooks[id].full=true
 }
 for(const id of progress.charms[scene])hang(id)
 layer.visible=false
 return mobiles[scene]={hooks,layer,
  arrive(id,x,y,z,k){
   const c=charmModel(scene,id)
   parent.add(c);c.visible=true
   flights.push({c,id,x,y,z,k,t:now})
  },
  update(on){
   layer.visible=on&&(progress.charms[scene].length>0)
   for(let i=flights.length-1;i>=0;i--){
    const f=flights[i],h=hooks[f.id],u=smooth((now-f.t)/1.4)
    f.c.visible=on
    if(u>=1){flights.splice(i,1);hang(f.id);h.kick=now;continue}
    locateCharm(f.c,mix(f.x,h.x,u),mix(f.y,h.y,u)-130*sin(PI*u),mix(f.z,150,u),mix(f.k,19,u)*(1+.55*sin(PI*u)))
    f.c.rotation.set(0,u*tau*2,0)
   }
   if(!layer.visible)return
   const complete=progress.charms[scene].length===charmSteps.length
   for(const h of hooks){
    const a=now-h.kick,swing=.6*exp(-1.5*a)*sin(7.2*a)
    h.arm.rotation.z=.03*sin(now*.9+h.i*1.7)+(a<6?swing*.42:0)
    h.seat.rotation.y=.45*sin(now*.62+h.i*2.1)+(a<6?5*exp(-1.1*a):0)+(complete?.6*sin(now*1.6+h.i):0)
    const s=19*(1+(a<6?.22*exp(-3*a):0))
    h.seat.scale.set(s,-s,s)
   }
  },
  touch(p){
   const h=hooks.find(h=>h.full&&Math.hypot(p.x-h.x,p.y-h.y)<27)
   if(!h||!layer.visible)return false
   h.kick=now
   calm(()=>glitter(h.x,h.y,{sx:h.x,sy:h.y+40},10))
   return true
  }}
}
// A bubble with a keepsake inside drifts up from the giver and waits.
const gifts=[]
function spawnGift(scene,id,born,from){
 const b=calm(()=>glass(44))
 tintBubble(b,5)
 const charm=charmModel(scene,id)
 art.add(charm);charm.visible=false
 gifts.push({scene,id,b,charm,born,life:18,hx:R2(150,280),hy:R2(330,400),...from})
}
function offerGift(arm,start){
 if(winter||gifts.length)return
 const id=charmDue('tower')
 if(id>=0)spawnGift('tower',id,start+1.9,{arm})
}
function winterGift(site){
 if(gifts.length)return
 const id=charmDue('winter')
 if(id<0)return
 const p=iceProjection(site.x,site.y,site.d)
 spawnGift('winter',id,now+.5,{ox:p.x,oy:p.y-12})
}
function dropGifts(){
 for(const g of gifts.splice(0)){recycle(g.b);g.charm.visible=false}
}
function updateGifts(){
 for(const g of [...gifts]){
  const age=now-g.born
  if(age<0)continue
  if(g.ox===undefined){
   const tip=project(g.arm.localToWorld(replyRing.clone()))
   g.ox=tip.x;g.oy=tip.y
  }
  if(age>=g.life){
   gifts.splice(gifts.indexOf(g),1);recycle(g.b);g.charm.visible=false
   continue
  }
  const u=smooth(age/5.4),leave=smooth((age-g.life+2.6)/2.6)
  g.x=mix(g.ox,g.hx,u)+24*sin(age*.86+g.id)*u
  g.y=mix(g.oy,g.hy,u)-64*sin(PI*u)+9*sin(age*1.55)-190*leave
  g.r=44*smooth(age/1.3)*(1-.92*leave)
  place(g.b,g.x,g.y,285,g.r,.1,.8)
  g.charm.visible=g.r>3
  locateCharm(g.charm,g.x,g.y,285,g.r*.55)
  g.charm.rotation.set(.16*sin(age*1.3),age*1.15,.12*sin(age*1.7))
 }
}
function collectCharm(scene,id,x,y,z,k){
 if(progress.charms[scene].includes(id))return
 progress.charms[scene].push(id)
 mobileFor(scene).arrive(id,x,y,z,k)
 delightAt=now
 flushSave()
}
function touchGift(p){
 const g=gifts.filter(g=>g.r>8&&Math.hypot(g.x-p.x,g.y-p.y)<max(46,g.r+13))[0]
 if(!g)return false
 gifts.splice(gifts.indexOf(g),1)
 g.b.burst=now;ruptures.push(g.b)
 calm(()=>glitter(g.x,g.y,{sx:g.x,sy:g.y+46},36,g.b.size))
 collectCharm(g.scene,g.id,g.x,g.y,285,g.r*.55)
 lastDelivery={x:g.x,y:g.y}
 return true
}
// A press on something in the sky is not a breath.
function touchTreasure(p){
 if(touchGift(p))return true
 if(!winter&&touchSky(p))return true
 return !!mobiles[sceneName()]?.touch(p)
}

// ---- traces of the other seasons ----
// Ice bubbles that slid under the bridge drift down the river as lights.
const floatMesh=new T.InstancedMesh(ballGeo,mat(0xcfeaff,.22,.1,{emissive:0x8fd0ff,emissiveIntensity:2.4}),14)
floatMesh.frustumCulled=false
town.add(floatMesh)
function updateFloats(){
 const n=floatMesh.count=min(14,progress.bridge)
 floatMesh.visible=!winter&&n>0
 if(!floatMesh.visible)return
 const m=new T.Matrix4()
 for(let i=0;i<n;i++){
  const u=(i*.618034+clockU.value*(.0085+.0021*sin(i*1.9)))%1,d=452+1650*u
  const r=(2.5+.9*sin(i*2.7)**2)*smooth(u*14)*(1-smooth((u-.9)*10))
  m.makeScale(r,r,r).setPosition(river(d)+27*sin(i*2.4)+6*sin(clockU.value*.31+i),-5.7+.74*r+.22*sin(clockU.value*1.8+i),-d)
  floatMesh.setMatrixAt(i,m)
 }
 floatMesh.instanceMatrix.needsUpdate=true
}
// One more shooting star crosses the evening for each festival shower.
const meteor=new T.InstancedMesh(dotGeo,basic(C(0xdff0ff).multiplyScalar(4.5)),7)
meteor.frustumCulled=false;meteor.count=0
skyFar.add(meteor)
let meteorAt=7,meteorPath=null
function updateMeteor(){
 meteor.count=0;meteor.visible=!!meteorPath
 if(!progress.climaxes)return
 if(!meteorPath&&now>=meteorAt&&nightU.value>.6){
  const x=R2(-60,520),y=R2(14,120)
  meteorPath={x,y,dx:R2(170,280)*(rnd2()<.5?-1:1),dy:R2(48,96),t:now}
  meteorAt=now+3+22/(1+.45*min(14,progress.climaxes))+R2(0,5)
  meteor.visible=true
 }
 if(!meteorPath)return
 const a=(now-meteorPath.t)/.95
 if(a>=1){meteorPath=null;return}
 const m=new T.Matrix4(),angle=Math.atan2(meteorPath.dy,meteorPath.dx)
 for(let i=0;i<7;i++){
  const u=a-i*.035
  if(u<0)continue
  const r=(3.3-.36*i)*sin(PI*min(1,u))**.6
  m.makeRotationZ(angle).scale(V(r*(2.6+i*.5),r,r)).setPosition(meteorPath.x+meteorPath.dx*u,meteorPath.y+meteorPath.dy*u,0)
  meteor.setMatrixAt(meteor.count++,m)
 }
 meteor.instanceMatrix.needsUpdate=true
}
// Frozen bubbles from earlier mornings are still lying in the snow.
let iceRestored=false
function restoreIce(){
 iceRestored=true
 for(const [x,y,d,r,roof] of progress.ice){
  const b=glass(r)
  b.r=r;b.frozen=true;b.u.growth.value=1
  crystal(b)
  b.site={x,y,d,r,roof:!!roof}
  b.o.geometry=smallFilm
  b.fern.geometry=fernShell(3)
  ground(b)
  resting.push(b)
 }
 gardenSlot=resting.filter(b=>!b.site.roof).length
 if(resting.length)contactShadows()
}

function updateTreasure(){
 const scene=sceneName()
 skyFar.visible=scene==='tower'
 if(scene==='tower'){updateNight();updateMeteor()}
 else if(scene==='winter')cheerU.value=0
 if(scene!=='festival')updateGifts()
 updateFloats()
 for(const s of charmSeasons){
  if(!mobiles[s]&&(s!=='festival'||festivalStage)&&(progress.charms[s].length||s===scene&&charmDue(s)>=0))mobileFor(s)
  mobiles[s]?.update(s===scene)
 }
 autosave()
}
function treasureState(){
 const count=s=>progress.charms[s].length
 return {nights,nightDone,hue:pickedHue,painted:houseState.filter(h=>h.hue).length,
  charms:{tower:count('tower'),winter:count('winter'),festival:count('festival')},deeds:{...progress.deeds},
  gifts:gifts.filter(g=>now>=g.born&&g.r>8).map(g=>({...screen(g.x,g.y),charm:g.id,radius:g.r})),
  stars:nightStars.filter(s=>s.k<=7&&now-s.born>3).map(s=>({...screen(s.x,s.y),hue:s.hue})),
  moon:nightDone&&moonSize>24?screen(...moonSpot):null,moonAwake:now-moonWake<4.2,crown:crownLine.visible,sparks:nightFire?.count()||0,
  keepsakes:(mobiles[sceneName()]?.hooks||[]).filter(h=>h.full).map(h=>({...screen(h.x,h.y),charm:h.i})),
  draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,
  floats:min(14,progress.bridge),bridge:progress.bridge,letters:progress.letters,showers:progress.climaxes,saveBroken}
}

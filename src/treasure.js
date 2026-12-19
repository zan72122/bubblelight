// What the kingdom keeps between visits: one star for each night in the
// tower sky, eighteen treasures in shaped frames on a vine branch, ice
// lanterns on the river, and traces left by the other seasons.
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
// Gameplay coordinates at a depth inside art, as in place(), and back.
function artAt(x,y,z){const s=(focal-z)/focal;return V(x*s,525+(y-525)*s,z)}
function toPlay(v){const s=focal/(focal-v.z);return {x:v.x*s,y:525+(v.y-525)*s}}
function townToPlay(x,y,z){return project(town.localToWorld(V(x,y,z)))}
const sceneName=()=>festival?'festival':winter?'winter':'tower'
// The colour a bubble carries: 0 amber, 1-6 a dew or treasure, 7 rainbow.
let pickedHue=progress.pick,stampTreasure=progress.stamp
if(stampTreasure<0&&pickedHue>3)pickedHue=0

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

// ---- sparks: bursts and trails of light used by every new event ----
const sparkMesh=new T.InstancedMesh(new T.OctahedronGeometry(1,0),basic(0xffffff),900)
sparkMesh.frustumCulled=false;sparkMesh.setColorAt(0,C(0));sparkMesh.count=0;art.add(sparkMesh)
const sparkList=[],sparkMatrix=new T.Matrix4(),sparkTone=C(0xffffff)
// Either a radial burst at (x,y) or a stream that flies from (x,y) to (tx,ty).
function twinkleBurst(x,y,n,{tx,ty,spread=70,life=1.1,color=0xffd690,size=2.6,z=300,delay=0,arc=90}={}){
 for(let i=0;i<n;i++){
  const a=R2(0,tau),r=R2(.25,1)*spread
  sparkList.push({x,y,tx,ty,dx:r*cos(a),dy:r*sin(a)*.8,born:now+delay+(tx===undefined?0:R2(0,.35)),
   life:life*R2(.7,1.25),size:size*R2(.5,1.25),z,arc:arc*R2(.6,1.3),
   color:C(color).lerp(C(0xffffff),R2(0,.45)),spin:R2(0,tau)})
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
  if(p.shape){
   // Out to the outline, a long hold in the shape, then a slow sinking.
   const go=smooth(a/.3),fall=smooth((a-.7)/.3)
   x=mix(p.x,p.tx,go)+p.dx*sin(PI*go);y=mix(p.y,p.ty,go)-p.arc*sin(PI*go)+70*fall*fall
  }else if(p.tx===undefined){
   const k=1-(1-a)**2.2
   x=p.x+p.dx*k;y=p.y+p.dy*k+38*a*a
  }else{
   const k=smooth(a)
   x=mix(p.x,p.tx,k)+p.dx*.45*sin(PI*k);y=mix(p.y,p.ty,k)-p.arc*sin(PI*k)+p.dy*.3*sin(PI*k)
  }
  const flicker=.55+.45*sin(p.spin*7+a*19)
  const r=p.shape?p.size*(.75+.35*sin(min(PI,a*10)))*(1-.65*smooth((a-.7)/.3)):p.size*(1-a*.6)*(p.tx===undefined?1:.6+.6*sin(PI*a))
  const s=(focal-p.z)/focal
  sparkMesh.setMatrixAt(count,sparkMatrix.makeRotationZ(p.spin+a*6).scale(V(r*s,r*s*1.6,r*s)).setPosition(x*s,525+(y-525)*s,p.z))
  sparkMesh.setColorAt(count++,sparkTone.copy(p.color).multiplyScalar((2.2+3.6*flicker)*(1-a*.55)))
  if(count>=900)break
 }
 sparkMesh.count=count
 if(count)sparkMesh.instanceMatrix.needsUpdate=sparkMesh.instanceColor.needsUpdate=true
}

// ---- shapes drawn in light ----
// Outlines in unit coordinates, y up: 0 star, 1 flower, 2 heart, 3 fish,
// 4 bird, 5 moon, 6 snowflake, 7 ring, 8 tree, 9 gem, 10 three balls.
function outline(kind,n){
 const pts=[],polar=f=>{for(let i=0;i<n;i++){const a=i/n*tau;const r=f(a);pts.push([r*cos(a),r*sin(a)])}}
 const along=list=>{
  // Evenly spaced points along a closed or open polyline.
  const seg=[];let total=0
  for(const line of list)for(let i=1;i<line.length;i++){const l=Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]);seg.push([line[i-1],line[i],l]);total+=l}
  for(let k=0;k<n;k++){
   let d=(k+.5)/n*total
   for(const [a,b,l] of seg){if(d<=l){pts.push([mix(a[0],b[0],d/l),mix(a[1],b[1],d/l)]);break}d-=l}
  }
 }
 if(kind===0){const c=[];for(let i=0;i<=10;i++){const a=PI/2+i*PI/5,r=i%2?.42:1;c.push([r*cos(a),r*sin(a)])}along([c])}
 else if(kind===1)polar(a=>.55+.42*abs(cos(2.5*a)))
 else if(kind===2)for(let i=0;i<n;i++){const t=i/n*tau;pts.push([16*sin(t)**3/17,(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t))/17+.1])}
 else if(kind===3){const body=[],tail=[[.62,0],[1,.38],[1,-.38],[.62,0]];for(let i=0;i<=24;i++){const a=i/24*tau;body.push([-.12+.72*cos(a),.42*sin(a)])}along([body,tail])}
 else if(kind===4){const w=[[-1,.35],[-.6,.55],[-.2,.25],[0,.05],[.2,.25],[.6,.55],[1,.35]],b=[[-.25,-.1],[0,-.35],[.25,-.1]];along([w,b])}
 else if(kind===5){const c=[];for(let i=0;i<=20;i++){const a=PI*.25+i/20*PI*1.5;c.push([cos(a),sin(a)])}for(let i=20;i>=0;i--){const a=PI*.32+i/20*PI*1.36;c.push([.35+.72*cos(a),.1+.72*sin(a)])}along([c])}
 else if(kind===6){const l=[];for(let i=0;i<6;i++){const a=i*PI/3;l.push([[0,0],[cos(a),sin(a)]]);l.push([[.55*cos(a+.5),.55*sin(a+.5)],[.6*cos(a),.6*sin(a)],[.55*cos(a-.5),.55*sin(a-.5)]])}along(l)}
 else if(kind===8)along([[[0,1],[.75,-.45],[-.75,-.45],[0,1]],[[0,-.45],[0,-.9]]])
 else if(kind===9)along([[[0,1],[.7,.25],[0,-1],[-.7,.25],[0,1]],[[-.7,.25],[.7,.25]]])
 else if(kind===10){for(let k=0;k<3;k++){const m=Math.round(n/3);for(let i=0;i<m;i++){const a=i/m*tau;pts.push([.36*cos(a),.66-k*.66+.3*sin(a)])}}}
 else polar(()=>1)
 return pts
}
// Which outline each of the eighteen treasures draws when its bubble bursts.
const treasureShape=[0,1,2,5,7,4, 6,10,2,8,2,9, 7,10,7,1,3,7]
function shapeBurst(x,y,kind,{size=90,color=0xffd690,n=56,z=250,delay=0,life=2.8}={}){
 for(const [u,v] of outline(kind,n))sparkList.push({x,y,tx:x+u*size,ty:y-v*size,dx:R2(-12,12),dy:0,
  born:now+delay+R2(0,.1),life:life*R2(.94,1.06),size:R2(2.6,3.8),z,arc:R2(12,46),
  color:C(color).lerp(C(0xffffff),R2(0,.3)),spin:R2(0,tau),shape:true})
 if(sparkList.length>900)sparkList.splice(0,sparkList.length-900)
}

// ---- the night sky of the tower: one star for each finished night ----
const skyFar=overlay(art,-11000)
const starGeo=puffy(starShape(5,.49),.34,.2,.8)
const starMats=tintRGB.map(([r,g,b])=>new T.MeshStandardMaterial({color:new T.Color(r,g,b),emissive:new T.Color(r,g,b),emissiveIntensity:2.3,roughness:.38}))
starMats[7]=new T.MeshStandardMaterial({color:0xffffff,emissive:0xffffff,emissiveIntensity:2.6,roughness:.3})
// The first seven sit in an arc above the castle; later ones scatter.
const starSlots=[[305,168],[575,168],[298,84],[582,84],[368,128],[512,128],[440,50]]
const nightStars=[]
function addStar(k,fresh,from){
 if(k>31||k<1)return
 let x,y,size=13,hue=1+(k-1)%7
 if(k<=7)[x,y]=starSlots[k-1]
 else{
  const u=(k*.618034)%1,v=(k*.754878)%1
  ;[x,y]=k%4===0?[606+88*u,236-70*v]:[330+380*u,26+66*v]
  size=6.5+2.5*v
 }
 const o=mesh(skyFar,starGeo,starMats[hue],x,y,0)
 o.visible=!fresh
 nightStars.push({o,x,y,size,hue,k,born:fresh?now:-100,from:from||{x:425,y:182}})
}
for(let k=1;k<=progress.nights;k++)addStar(k,false)
function updateStars(){
 for(const s of nightStars){
  const t=now-s.born,u=smooth((t-.5)/2.3)
  s.o.visible=t>.5
  const x=mix(s.from.x,s.x,u),y=mix(s.from.y,s.y,u)-70*sin(PI*u)
  const r=s.size*(smooth((t-.5)/.5)+.9*gauss((t-2.9)/.42))*(1+.06*sin(now*2.1+s.k*1.9))
  s.o.position.set(x,y,0)
  s.o.scale.set(r,-r,r)
  s.o.rotation.set(0,.5*sin(now*.83+s.k*2.4),.1*sin(now*.61+s.k))
 }
 starMats[7].emissive.setHSL((now*.11)%1,.62,.62)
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
// Treasure ids: 0-5 the tower set, 6-11 the winter set, 12-17 the festival set.
const treasureModel=id=>charmModel(charmSeasons[Math.floor(id/6)],id%6)
// The colour each treasure gives to the next bubble.
const treasureHue=[5,1,1,6,5,2, 2,6,1,3,6,2, 1,3,5,7,5,1]

// ---- the treasure frames: a vine branch from the tower with 18 hooks ----
const shelfLayout={
 tower:{x:-70,step:62,rows:[66,122,178],rod:20},
 winter:{x:-70,step:62,rows:[66,122,178],rod:20},
 festival:{x:20,step:62,rows:[58,112,166],rod:14}}
const ghostMat=new T.MeshStandardMaterial({color:0x2a3a66,emissive:0x8fb0ff,emissiveIntensity:.32,roughness:.4,transparent:true,opacity:.3,depthWrite:false})
const nextMat=new T.MeshStandardMaterial({color:0x7a5a22,emissive:0xffc45a,emissiveIntensity:.9,roughness:.35,transparent:true,opacity:.55,depthWrite:false})
function ghostOf(id,m){
 const g=treasureModel(id).clone()
 g.traverse(o=>{if(o.isMesh)o.material=m})
 return g
}
const shelves={}
let festivalStage=null
// The treasure that the current night will give, so its frame can glow.
let nextTreasure=-1
function shelfFor(scene){
 if(shelves[scene])return shelves[scene]
 const parent=scene==='festival'?festivalStage:art,layer=overlay(parent,150),L=shelfLayout[scene]
 const chain=mat(0xdba95a,.36,.7,{emissive:0x7a4d17})
 const right=L.x+5*L.step+40
 // A vine-wrapped branch reaching out of the tower above the frame.
 const rodPath=[[L.x-120,-70,0],[L.x-70,L.rod-6,0],[(L.x+right)/2,L.rod+4,0],[right,L.rod-2,0]]
 tube(layer,vine,rodPath,3.2,24,6)
 const rod=spline(rodPath)
 for(let i=0;i<28;i++){
  const p=rod.getPoint(.12+.86*i/27)
  bead(layer,i%3?leaf:vine,p.x+R2(-4,4),p.y+R2(-5,5),R2(-3,3),6,R2(9,13),2.6).rotation.z=R2(-2,2)
 }
 const hooks=[]
 for(let row=0;row<3;row++)for(let col=0;col<6;col++){
  const id=row*6+col,x=L.x+col*L.step,y=L.rows[row]+(col%2?10:0)
  const arm=group(layer,x,L.rod)
  const len=y-L.rod
  cyl(arm,chain,0,len/2-9,0,1.05,1.05,len-18,6)
  for(let j=13;j<len-24;j+=17)bead(arm,chain,0,j,0,2.2)
  mesh(arm,new T.TorusGeometry(5.6,1.5,6,14),chain,0,len-12,0)
  batch(arm)
  const seat=group(arm,0,len+11,0)
  seat.scale.set(19,-19,19)
  const ghost=ghostOf(id,ghostMat),glowing=ghostOf(id,nextMat)
  seat.add(ghost);seat.add(glowing);glowing.visible=false
  hooks.push({arm,seat,ghost,glowing,x,y:y+11,id,kick:-100,full:false})
 }
 batch(layer)
 const flights=[]
 function hang(id){
  const h=hooks[id],c=treasureModel(id).clone()
  h.seat.add(c)
  c.position.set(0,0,0);c.scale.setScalar(1);c.rotation.set(0,0,0);c.visible=true
  h.full=true;h.ghost.visible=h.glowing.visible=false
 }
 for(const id of progress.treasures)hang(id)
 layer.visible=false
 return shelves[scene]={hooks,layer,flights,
  arrive(id,x,y,z,k,done){
   const c=treasureModel(id).clone()
   parent.add(c);c.visible=true
   flights.push({c,id,x,y,z,k,t:now,done})
  },
  update(on){
   layer.visible=on
   for(let i=flights.length-1;i>=0;i--){
    const f=flights[i],h=hooks[f.id],u=smooth((now-f.t)/1.4)
    f.c.visible=on
    if(u>=1){
     flights.splice(i,1);f.c.removeFromParent();hang(f.id);h.kick=now
     calm(()=>twinkleBurst(h.x,h.y,30,{spread:44,life:1,color:0xffe2a0,z:150}))
     f.done?.()
     continue
    }
    locateCharm(f.c,mix(f.x,h.x,u),mix(f.y,h.y,u)-130*sin(PI*u),mix(f.z,150,u),mix(f.k,19,u)*(1+.55*sin(PI*u)))
    f.c.rotation.set(0,u*tau*2,0)
   }
   if(!on)return
   const complete=progress.treasures.length===TREASURES
   for(const h of hooks){
    const a=now-h.kick,swing=.6*exp(-1.5*a)*sin(7.2*a),picked=h.full&&stampTreasure===h.id
    h.arm.rotation.z=.03*sin(now*.9+h.id*1.7)+(a<6?swing*.42:0)
    h.seat.rotation.y=.45*sin(now*.62+h.id*2.1)+(a<6?5*exp(-1.1*a):0)+(complete||picked?.6*sin(now*1.6+h.id):0)
    const s=19*(1+(a<6?.22*exp(-3*a):0)+(picked?.18+.05*sin(now*4.4):0))
    h.seat.scale.set(s,-s,s)
    // Only the frame that the coming treasure will fill shines.
    if(!h.full){
     const next=h.id===nextTreasure
     h.glowing.visible=next;h.ghost.visible=!next
    }
   }
   nextMat.emissiveIntensity=.7+.5*sin(now*2.6)
  },
  touch(p){
   if(!layer.visible)return false
   const h=hooks.filter(h=>Math.hypot(p.x-h.x,p.y-h.y)<50).sort((a,b)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(p.x-b.x,p.y-b.y))[0]
   if(!h)return false
   h.kick=now
   calm(()=>twinkleBurst(h.x,h.y,h.full?18:8,{spread:36,life:.8,color:h.full?0xffe2a0:0x9fb8ff,z:150}))
   // A collected treasure becomes the stamp of the next bubbles.
   if(h.full&&!winter){
    if(stampTreasure===h.id){stampTreasure=-1;pickedHue=0}
    else{stampTreasure=h.id;pickedHue=treasureHue[h.id]}
    if(held&&!held.giant){tintBubble(held,pickedHue);dressBubble(held)}
    delightAt=now;lastDelivery={x:h.x,y:h.y}
   }
   return true
  }}
}
// A bubble with a treasure inside drifts up from the giver and waits.
// If nobody opens it, it opens by itself after a while.
const gifts=[]
function spawnGift(id,born,from,{hx=170,hy=360,wait=6,onOpen}={}){
 const b=calm(()=>glass(44))
 tintBubble(b,5)
 const charm=treasureModel(id).clone()
 art.add(charm);charm.visible=false
 gifts.push({id,b,charm,born,rise:5.4,wait,hx,hy,onOpen,scene:sceneName(),...from})
}
function dropGifts(){
 for(const g of gifts.splice(0)){recycle(g.b);g.charm.removeFromParent()}
}
// A treasure waits in its own scene, on that scene's clock.
function updateGifts(){
 for(const g of [...gifts]){
  if(g.scene!==sceneName()){g.b.o.visible=g.charm.visible=false;continue}
  const age=now-g.born
  g.b.o.visible=g.charm.visible=age>=0
  if(age<0)continue
  if(g.ox===undefined){
   const tip=project(g.arm.localToWorld(replyRing.clone()))
   g.ox=tip.x;g.oy=tip.y
  }
  const u=smooth(age/g.rise)
  g.x=mix(g.ox,g.hx,u)+24*sin(age*.86+g.id)*u
  g.y=mix(g.oy,g.hy,u)-64*sin(PI*u)+9*sin(age*1.55)
  g.r=44*smooth(age/1.3)*(1+.06*sin(age*3.1)*u)
  place(g.b,g.x,g.y,285,g.r,.1,.8)
  locateCharm(g.charm,g.x,g.y,285,g.r*.55)
  g.charm.rotation.set(.16*sin(age*1.3),age*1.15,.12*sin(age*1.7))
  if(age>=g.rise+g.wait)openGift(g,true)
 }
}
function openGift(g,itself=false){
 gifts.splice(gifts.indexOf(g),1)
 g.b.burst=now;ruptures.push(g.b)
 g.charm.removeFromParent()
 calm(()=>glitter(g.x,g.y,{sx:g.x,sy:g.y+46},36,g.b.size))
 collectTreasure(g.id,g.x,g.y,285,g.r*.55,g.onOpen)
 if(!itself){lastDelivery={x:g.x,y:g.y};delightAt=now}
}
function collectTreasure(id,x,y,z,k,done){
 if(!progress.treasures.includes(id))progress.treasures.push(id)
 shelfFor(sceneName()).arrive(id,x,y,z,k,()=>{delightAt=now;done?.()})
}
function touchGift(p){
 const g=gifts.filter(g=>g.scene===sceneName()&&now>=g.born&&g.r>8&&Math.hypot(g.x-p.x,g.y-p.y)<max(52,g.r+13))[0]
 if(!g)return false
 openGift(g)
 return true
}
// The next new treasure for a night. Each night of each scene gives one,
// never one already held, and its own season's set comes first.
function chooseTreasure(scene,random){
 const free=[...Array(TREASURES).keys()].filter(i=>!progress.treasures.includes(i))
 if(!free.length)return -1
 const own=free.filter(i=>charmSeasons[Math.floor(i/6)]===scene)
 const list=own.length?own:free
 return list[Math.floor(random()*list.length)]
}

// ---- traces of the other seasons ----
// Ice bubbles that slid under the bridge come back as ice lanterns on the
// evening river. A touch sends the candle flame to the nearest dark house.
const iceLanterns=[]
{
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
 const u=(l.phase+clockU.value*.0068)%1,d=1180-700*u
 return {u,d,x:river(d)+l.side*26,y:.4+.55*sin(clockU.value*1.3+l.phase*40)}
}
function updateLanterns(){
 const shown=winter?0:min(12,progress.bridge)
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
function lanternAt(p){
 const shown=min(12,progress.bridge)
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
 const h=target(q.x,q.y-40,true)||target(q.x,q.y-40)
 twinkleBurst(q.x,q.y,40,{tx:h.sx,ty:h.sy,life:1.1,color:0xffc070,arc:110,z:300})
 lanternLight(h,now+1.1)
 delightAt=now;lastDelivery={x:q.x,y:q.y}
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
// A press on something in the sky or on the river is not a breath.
function touchTreasure(p){
 if(touchGift(p))return true
 if(!winter&&!festival){
  const l=lanternAt(p)
  if(l){sendLantern(l);return true}
 }
 return !!shelves[sceneName()]?.touch(p)
}
function updateTreasure(){
 const scene=sceneName()
 skyFar.visible=scene==='tower'
 if(scene==='tower'){updateStars();updateMeteor()}
 else if(scene==='winter')cheerU.value=0
 updateGifts()
 updateLanterns()
 for(const s of charmSeasons){
  if(!shelves[s]&&(s!=='festival'||festivalStage)&&s===scene)shelfFor(s)
  shelves[s]?.update(s===scene)
 }
 updateSparks()
}
function treasureState(){
 const shelf=shelves[sceneName()]
 return {nights:progress.nights,fairs:progress.fairs,mornings:progress.mornings,hue:pickedHue,stamp:stampTreasure,
  painted:houseState.filter(h=>h.hue).length,embers:houseState.filter(h=>h.ember).length,
  treasures:[...progress.treasures],nextTreasure,
  gifts:gifts.filter(g=>g.scene===sceneName()&&now>=g.born&&g.r>8).map(g=>({...screen(g.x,g.y),treasure:g.id,radius:g.r})),
  stars:nightStars.filter(s=>now-s.born>3).map(s=>({...screen(s.x,s.y),hue:s.hue})),
  keepsakes:(shelf?.hooks||[]).filter(h=>h.full).map(h=>({...screen(h.x,h.y),treasure:h.id})),
  frames:(shelf?.hooks||[]).map(h=>({...screen(h.x,h.y),full:h.full,next:h.id===nextTreasure})),
  draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,
  lanterns:iceLanterns.filter(l=>l.g.visible).map(l=>{const s=lanternSpot(l),q=townToPlay(s.x,s.y+3,-s.d);return {...screen(q.x,q.y),ready:now>=l.ready&&l.g.scale.x>=.5}}),
  bridge:progress.bridge,letters:progress.letters,showers:progress.climaxes,saveBroken,saves,migrated:progress.migrated,sky:progress.sky}
}

// Once every house in the kingdom is lit, the town thanks the tower and the
// star layer opens: bubbles rise to faint sockets in the night sky and each
// burst lights a star. A finished picture moves for a while and stays.
// The stars are faceted solids far behind the mountains, so ridges and
// spires in front of them occlude them naturally.
const skyDepth=-45000,skyScale=(focal-skyDepth)/focal
const pictures=[
 // Each picture: home in gameplay units (y down), points around it, lines.
 {home:[5,160],c:[-708,77],pts:[[-30,-80],[5,-88],[-5,-25],[45,15],[80,30],[40,70],[-20,50]],
  edges:[[0,2],[1,2],[2,3],[3,4],[3,5],[5,6],[6,2]],motion:'hop'},
 {home:[215,68],c:[-343,44],pts:[[-80,0],[-20,-35],[40,0],[85,-35],[85,35],[-20,35]],
  edges:[[0,1],[1,2],[2,3],[3,4],[4,2],[2,5],[5,0]],motion:'swim'},
 {home:[-119,85],s:.85,c:[-582,76],pts:[[-70,0],[-35,5],[10,10],[70,-5],[-5,-62],[35,-48]],
  edges:[[0,1],[1,2],[2,3],[1,4],[4,5],[5,2]],motion:'flap'},
 {home:[648,174],s:.9,c:[-717,194],pts:[[-42,-82],[-2,-82],[2,-40],[40,40],[78,-5],[-20,62],[-44,-40]],
  edges:[[6,0],[0,1],[1,2],[2,6],[2,3],[3,4],[3,5],[5,6]],motion:'tail'},
 {home:[210,182],c:[-325,132],pts:[[-95,10],[-20,-25],[60,5],[95,-25],[100,20],[-10,35],[-40,-62]],
  edges:[[0,1],[1,2],[2,3],[3,4],[4,2],[2,5],[5,0],[1,6]],motion:'spout'},
 {home:[419,111],c:[-472,138],pts:[[-62,22],[62,22],[-70,-22],[-35,2],[0,-36],[35,2],[70,-22]],
  edges:[[0,1],[0,2],[2,3],[3,4],[4,5],[5,6],[6,1]],motion:'shine'},
]
function rotateAbout(p,o,a){
 const dx=p[0]-o[0],dy=p[1]-o[1]
 return [o[0]+dx*cos(a)-dy*sin(a),o[1]+dx*sin(a)+dy*cos(a)]
}
// Point positions of a picture at time t. amp=1 during the finale.
function pose(pic,t,amp,scale=1,home=pic.home){
 let p=pic.pts.map(q=>[...q])
 let ox=0,oy=0
 const w=t+pic.home[0]*.01
 if(pic.motion==='hop'){
  oy=-18*abs(sin(w*3.2))*amp
  const wig=(.06+.16*amp)*sin(w*7)
  p[0]=rotateAbout(p[0],p[2],-wig);p[1]=rotateAbout(p[1],p[2],wig*.8)
 }else if(pic.motion==='swim'){
  ox=9*sin(w*2)*amp
  const sweep=(.08+.34*amp)*sin(w*5)
  p[3]=rotateAbout(p[3],p[2],sweep);p[4]=rotateAbout(p[4],p[2],sweep)
  p[0][1]+=4*sin(w*2.5)*amp
 }else if(pic.motion==='flap'){
  const beat=sin(w*(4+3*amp))
  p[4][1]+=(6+28*amp)*beat;p[5][1]+=(4+18*amp)*beat
  ox=11*sin(w*1.7)*amp;oy=6*sin(w*3.5)*amp
 }else if(pic.motion==='tail'){
  p[4]=rotateAbout(p[4],p[3],(.1+.4*amp)*sin(w*3))
  const tilt=.09*sin(w*2)*amp,c=[-20,-55]
  for(const i of [0,1,2,6])p[i]=rotateAbout(p[i],c,tilt)
 }else if(pic.motion==='spout'){
  p[6][1]-=(5+20*amp)*abs(sin(w*4))
  oy=5*sin(w*2)*(.3+amp)
  const fl=(.06+.22*amp)*sin(w*3)
  p[3]=rotateAbout(p[3],p[2],fl);p[4]=rotateAbout(p[4],p[2],fl)
 }else{
  oy=-8*sin(w*2)*amp
 }
 const k=scale*(pic.s||1)
 return p.map(([x,y])=>[home[0]+(x+ox)*k,home[1]+(y+oy)*k])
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
function skyLayer(){
 const stars=new T.InstancedMesh(starGeometry(),facetMat,64),lines=new T.InstancedMesh(lineGeo,basic(0xffffff),80)
 // Colour buffers exist before the first draw, so the shaders compile once.
 for(const o of [stars,lines]){o.frustumCulled=false;o.setColorAt(0,C(0));o.count=0;art.add(o)}
 return {stars,lines,ns:0,nl:0}
}
const skyA=skyLayer(),skyC=skyLayer()
const skyM=new T.Matrix4(),skyQ=new T.Quaternion(),skyE=new T.Euler(),skyTone=C(0xffffff),skyP=V(),skyS=V()
function drawStar(layer,x,y,size,color,spin){
 skyE.set(.35*sin(spin*.7),spin,.2*sin(spin*.4))
 skyQ.setFromEuler(skyE)
 skyM.compose(artAt(x,y,skyDepth),skyQ,skyS.setScalar(size*skyScale))
 layer.stars.setMatrixAt(layer.ns,skyM)
 layer.stars.setColorAt(layer.ns++,color)
}
function drawLine(layer,a,b,draw,width,color){
 if(draw<=0)return
 const A=artAt(a[0],a[1],skyDepth),B=artAt(b[0],b[1],skyDepth)
 const dir=B.clone().sub(A),len=dir.length()*draw
 skyP.copy(A).addScaledVector(dir,draw*.5)
 skyE.set(0,0,Math.atan2(dir.y,dir.x)-PI/2)
 skyQ.setFromEuler(skyE)
 skyM.compose(skyP,skyQ,skyS.set(width*skyScale,len,width*skyScale))
 layer.lines.setMatrixAt(layer.nl,skyM)
 layer.lines.setColorAt(layer.nl++,color)
}
function finishLayer(layer){
 layer.stars.count=layer.ns;layer.lines.count=layer.nl
 if(layer.ns)layer.stars.instanceMatrix.needsUpdate=layer.stars.instanceColor.needsUpdate=true
 if(layer.nl)layer.lines.instanceMatrix.needsUpdate=layer.lines.instanceColor.needsUpdate=true
 layer.ns=layer.nl=0
}

// ---- State of the star layer ----
let skyIndex=memory.sky,skyAppear=Infinity,skyFinale=Infinity,skyFinaleIndex=-1,celebrateAt=Infinity
const finaleAt=new Array(pictures.length).fill(-100)
let skyLit=pictures[min(skyIndex,pictures.length-1)].pts.map((_,i)=>memory.starsLit>>i&1?-10:Infinity)
const comets=[]
function activePicture(){return skyIndex<pictures.length&&now>=skyAppear?pictures[skyIndex]:null}
function activePose(){
 const pic=activePicture()
 return pic?pose(pic,now,0):null
}
function nextStar(){
 const pic=activePicture()
 if(!pic||now<skyFinale+6.5&&skyFinaleIndex===skyIndex)return null
 const p=activePose()
 for(let i=0;i<p.length;i++)if(skyLit[i]===Infinity)return {x:p[i][0],y:p[i][1],i}
 return null
}
function starNear(x,y,radius){
 if(!skyMode)return null
 if(skyIndex>=pictures.length)return radius===undefined&&y<300?{x,y,shoot:true}:null
 const pic=activePicture()
 if(!pic)return null
 const p=activePose()
 let best=null,dist=Infinity
 p.forEach(([u,v],i)=>{
  if(skyLit[i]!==Infinity)return
  const d=Math.hypot(u-x,v-y)
  if(d<dist){dist=d;best={x:u,y:v,i}}
 })
 if(!best)return null
 // A burst anywhere above the hills counts; lower down it must be close.
 const reach=radius??(y<300?Infinity:170)
 return dist<=reach?best:null
}
function lightStar(star,when){
 if(star.shoot){comets.push({x:star.x,y:star.y,at:when,dir:star.x<300?1:-1});return}
 if(skyLit[star.i]<=when)return
 skyLit[star.i]=when
 memory.starsLit|=1<<star.i
 remember()
}
function aimStar(b){
 const s=nextStar()
 if(s){b.endX=s.x+10*sin(b.phase);b.endY=s.y+16}
 else{b.endX=KR(-40,640);b.endY=KR(40,200)}
}

// ---- The thank-you of the whole kingdom ----
const thanksMat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{tm:clockU,panorama},
 vertexShader:`attribute vec2 shine;varying vec3 N,P;varying vec2 glow;
 void main(){glow=shine;N=normalMatrix*normal;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);P=p.xyz;gl_Position=projectionMatrix*p;}`,
 fragmentShader:`varying vec3 N,P;varying vec2 glow;uniform float tm;uniform sampler2D panorama;
 void main(){
  vec3 n=normalize(N),v=normalize(-P),r=reflect(-v,n);
  float c=clamp(dot(n,v),0.,1.);
  float thick=430.+80.*sin(glow.x+3.*n.x+1.6*sin(4.*n.y+tm))+90.*n.y;
  vec3 phase=.5-.5*cos(6.283185*2.67*thick*sqrt(.439+.561*c*c)/vec3(626.,524.,431.));
  float rim=pow(1.-c,1.4),core=pow(c,3.);
  float glint=pow(max(0.,dot(r,normalize(vec3(-.5,.8,.3)))),19.);
  vec3 col=texture2D(panorama,vec2(.62,.45)+.25*r.xy).rgb*.35;
  col+=phase*phase*(.2+1.1*rim)+vec3(1.,1.5,2.6)*glint+vec3(2.2,1.05,.34)*glow.y*(.25+core*1.4);
  gl_FragColor=vec4(col,min(.94,.05+rim*.55+.38*glint+glow.y*.32*core));
 }`})
const thanks=new T.InstancedMesh(new T.SphereGeometry(1,14,10),thanksMat,260)
thanks.geometry.setAttribute('shine',new T.InstancedBufferAttribute(new Float32Array(520),2))
thanks.frustumCulled=false;thanks.count=0;thanks.renderOrder=1;thanks.onBeforeRender=captureStreet
art.add(thanks)
const orbCore=ell(art,basic(C(0xffc35e).multiplyScalar(5)),0,0,0,1)
orbCore.visible=false
const thankful=[]
let castleTop=null
function celebrate(){
 celebrateAt=now
 memory.done=true;memory.sky=0;memory.starsLit=0;remember()
 skyIndex=0;skyLit=pictures[0].pts.map(()=>Infinity)
 const lit=houseState.filter(h=>h.level>0&&h.sx>-40&&h.sx<730&&h.sy>250&&h.sy<1040)
 thankful.length=0
 for(let i=0;i<259&&lit.length;i++){
  const h=lit[Math.floor(KR(0,lit.length))]
  thankful.push({x:h.sx,y:h.sy-8,delay:KR(.25,4.6),life:KR(3.8,6.2),r:KR(3.5,11),wob:KR(0,tau),drift:KR(-1,1),z:KR(140,330),seed:KR(0,40)})
 }
 castleTop=townToPlay(510,445,-1820)
 winkFrom(524,1810,now+.15,1,640,.28,2600)
 winkFrom(180,600,now+1.35,.9,560,.25,2600)
 winkFrom(524,1810,now+2.7,1,700,.3,2600)
 delightAt=now+.45;lastDelivery={x:castleTop.x,y:castleTop.y}
 for(let k=0;k<5;k++){
  const h=lit[Math.floor(KR(0,lit.length))]
  if(h)twinkleBurst(h.sx,h.sy-60,40,{spread:110,life:1.5,color:pick5(k),delay:.6+k*.55,z:260})
 }
}
function pick5(k){return [0xffc35e,0xffe6a8,0xff9a6b,0xa9d8ff,0xffb0d0][k%5]}
function updateThanks(){
 const t=now-celebrateAt
 if(!(t>=0&&t<10.5)){thanks.count=0;orbCore.visible=false;return}
 const shine=thanks.geometry.attributes.shine
 let n=0
 // The orb leaves the highest spire and carries the first star up.
 const first=pose(pictures[0],now,0)[0]
 const u=(t-2)/2.6
 if(u>0&&u<1){
  const k=smooth(u)
  const x=mix(castleTop.x,first[0],k)+30*sin(PI*k),y=mix(castleTop.y,first[1],k)-60*sin(PI*k)
  const r=(10+16*sin(PI*min(1,u*1.6)))*(1-smooth((u-.86)/.14))
  thanks.setMatrixAt(n,skyM.makeScale(r*.8,r*.8,r*.8).setPosition(...artAt(x,y,300).toArray()))
  shine.setXY(n++,3,1.3)
  orbCore.visible=true
  orbCore.position.copy(artAt(x,y,300));orbCore.scale.setScalar(r*.42*.8)
 }else orbCore.visible=false
 for(const b of thankful){
  const a=(t-b.delay)/b.life
  if(a<0||a>=1)continue
  const rise=1-(1-a)**1.6
  // They drift up and away from the tower, never across her face.
  const x=max(-20,b.x+b.drift*110*a+24*sin(b.wob+a*9)+.12*(b.x+40)*rise)
  const y=b.y-(b.y+70)*rise
  const r=b.r*smooth(a*7)*(1-smooth((a-.82)/.18))
  const s=(focal-b.z)/focal
  thanks.setMatrixAt(n,skyM.makeScale(r*s,r*s,r*s).setPosition(x*s,525+(y-525)*s,b.z))
  shine.setXY(n++,b.seed,.35+.65*sin(PI*a))
 }
 thanks.count=n
 thanks.instanceMatrix.needsUpdate=true;shine.needsUpdate=true
}

// ---- Per frame ----
let skyTower=true,skyFestival=false
function showSky(tower,fest){
 skyTower=tower;skyFestival=fest
 for(const o of [skyA.stars,skyA.lines])o.visible=tower
 for(const o of [skyC.stars,skyC.lines])o.visible=fest
 thanks.visible=orbCore.visible=tower
}
function starTone(lit,flash,twinkle){
 return lit?skyTone.setRGB(3.3,2.85,1.95).multiplyScalar((.82+.18*twinkle)*(1+2.6*flash)):skyTone.setRGB(.44,.6,1.22).multiplyScalar(.66+.34*twinkle)
}
function skyUpdate(){
 if(skyFestival){drawCompleted(skyC,memory.sky,true);finishLayer(skyC);return}
 // Open the layer: the first time with the kingdom's thanks, afterwards
 // as soon as the remembered lights are all back.
 if(!skyMode&&litHouses>=homes.length){
  if(!memory.done&&celebrateAt===Infinity)celebrate()
  if(memory.done&&celebrateAt===Infinity){skyMode=true;skyAppear=now+.4}
 }
 if(celebrateAt<Infinity&&!skyMode&&now>=celebrateAt+4.6){
  skyMode=true;skyAppear=now
  const first=pose(pictures[0],now,0)[0]
  twinkleBurst(first[0],first[1],60,{spread:90,life:1.4,color:0xffe2a0,z:200})
  lightStar({x:first[0],y:first[1],i:0},now+.15)
 }
 updateThanks()
 drawCompleted(skyA,min(pictures.length,skyIndex+(skyFinaleIndex===skyIndex?1:0)),false)
 const pic=activePicture()
 if(pic&&skyMode&&skyFinaleIndex!==skyIndex){
  const p=activePose(),fade=smooth((now-skyAppear)/1.6)
  p.forEach(([x,y],i)=>{
   const at=skyLit[i],lit=now>=at,flash=lit?exp(-(now-at)*2.6):0
   pic.flashed??=[]
   if(lit&&!pic.flashed[i]){
    pic.flashed[i]=true
    if(now-at<1.5){
     twinkleBurst(x,y,34,{spread:70,life:1.1,color:0xffe2a0,z:200})
     delightAt=now;lastDelivery={x,y}
    }
   }
   const twinkle=.5+.5*sin(now*2.3+i*1.7)
   drawStar(skyA,x,y,lit?12.5+7*flash:(7.2+1.8*twinkle)*fade,starTone(lit,flash,twinkle),now*.8+i)
  })
  for(const [a,b] of pic.edges){
   const t=max(skyLit[a],skyLit[b])
   if(now<t)continue
   drawLine(skyA,p[a],p[b],smooth((now-t)/.55),1.2,skyTone.setRGB(.82,.7,.5))
  }
  if(skyLit.every(t=>now>=t)){
   skyFinale=now;skyFinaleIndex=skyIndex;finaleAt[skyIndex]=now
   memory.sky=skyIndex+1;memory.starsLit=0;remember()
   delightAt=now;lastDelivery={x:pic.home[0],y:pic.home[1]}
   for(const [a,b] of pic.edges)twinkleBurst((p[a][0]+p[b][0])/2,(p[a][1]+p[b][1])/2,16,{spread:50,life:1.6,color:0xffe9b0,z:200})
  }
 }
 // After the finale the next sockets fade in.
 if(skyFinaleIndex===skyIndex&&now>=skyFinale+6.5){
  skyIndex++;skyFinaleIndex=-1
  if(skyIndex<pictures.length){skyLit=pictures[skyIndex].pts.map(()=>Infinity);skyAppear=now+.3}
 }
 for(let i=comets.length-1;i>=0;i--){
  const c=comets[i]
  if(now<c.at)continue
  twinkleBurst(c.x,c.y,70,{tx:c.x+c.dir*KR(260,380),ty:c.y+KR(90,150),life:1.5,arc:-30,color:0xfff0c8,size:3,z:200})
  comets.splice(i,1)
 }
 finishLayer(skyA)
}
// Finished pictures: in the tower sky at full size, at the festival smaller.
function drawCompleted(layer,count,small){
 for(let k=0;k<count;k++){
  const pic=pictures[k],age=now-finaleAt[k]
  const amp=age<5.5?1-smooth((age-4)/1.5):0
  const p=small?pose(pic,now,0,.62,pic.c):pose(pic,now,amp)
  const glow=age<5.5?1+1.4*gauss((age-.4)/.8):1
  p.forEach(([x,y],i)=>{
   const twinkle=.5+.5*sin(now*2.1+i*1.3+k)
   const size=(small?7:12.5)*(pic.motion==='shine'?1+.18*sin(now*3+i):1)
   drawStar(layer,x,y,size,skyTone.setRGB(3.3,2.85,1.95).multiplyScalar((.8+.2*twinkle)*glow),now*.7+i+k)
  })
  for(const [a,b] of pic.edges)drawLine(layer,p[a],p[b],1,small?.9:1.2,skyTone.setRGB(.82,.7,.5).multiplyScalar(glow))
 }
}
function skyState(){
 const p=activePicture()&&skyMode&&skyFinaleIndex!==skyIndex?activePose():[]
 return {skyMode,celebrating:now>=celebrateAt&&now-celebrateAt<10.5,constellation:skyIndex,completed:memory.sky,
  stars:p.map(([x,y],i)=>({...screen(x,y),lit:now>=skyLit[i]}))}
}
chronicleScene()

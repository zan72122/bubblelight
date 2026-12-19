// The winter objects are created once, on the first trip to the morning.
function winterLandscape(){
 const before=seed
 seed=51240
 const snowTown=group(town), snowArt=group(art), coping=group(rail)
 const lining=group(gown), wrist=group(hand)
 const swaps=[]
 function replace(o,material){swaps.push([o,o.material,material])}
 const dawn=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{tm:clockU,sunrise:sunriseU},
 vertexShader:skyMat.vertexShader,fragmentShader:`varying vec3 dir;uniform float tm,sunrise;
 ${noiseGL}
 void main(){
  vec3 d=normalize(dir);
  // When the snowman is finished the sun climbs over the ridge.
  vec2 offset=d.xy-vec2(.153,.192+.075*sunrise);
  float r=length(offset);
  vec2 q=d.xy*vec2(14.,52.)+vec2(.014*tm,0.);
  float w=clouds(q*.47);
  float f=clouds(q+2.5*w)+.24*clouds(q*6.1);
  float veil=smoothstep(.39,.81,f);
  float glow=exp(-8.4*r);
  vec3 zenith=vec3(.072,.179,.421);
  vec3 sky=mix(vec3(.52,.484,.59),zenith,smoothstep(.14,.36,d.y));
  sky=mix(sky,vec3(.252,.327,.55)*(.75+.55*w),veil);
  sky+=vec3(1.,.42,.089)*glow*(1.75-1.03*veil);
  sky+=vec3(.64,.37,.23)*exp(-abs(f-.51)*16.)*(.04+.72*glow);
  sky+=vec3(1.,.49,.104)*(2.71*exp(-52.*r)+9.*(1.-smoothstep(.009,.011,r)));
  if(d.y<.07)sky=vec3(.28,.37,.58);
  sky*=1.+.06*sunrise;
  sky+=vec3(1.,.56,.2)*sunrise*(.16*exp(-2.4*r)+.8*glow+1.6*exp(-30.*r));
  gl_FragColor=vec4(sky,1.);
 }`})
 replace(sky,dawn)
 const dome=new T.Scene(), pm=new T.PMREMGenerator(renderer), evening=scene.environment
 mesh(dome,sky.geometry,dawn)
 const morning=pm.fromScene(dome,.018,.1,20)
 pm.dispose()
 for(const ridge of ridges){
  const m=ridge.material.clone()
  m.uniforms=townUniforms
  m.fragmentShader=m.fragmentShader.replace('gl_FragColor=vec4(mix(rock,blue,mist),1.);',`
    float snow=smoothstep(.67,.99,normalize(N).y+forest*.28);
    vec3 alpine=mix(vec3(.049,.088,.19),vec3(.39,.46,.68),snow);
    alpine+=vec3(.51,.39,.23)*outcrop;
    float gold=exp(-abs(loc.x/(-loc.z)-.157)*13.);
    vec3 vapour=vec3(.38,.45,.73)+gold*vec3(.79,.38,.16);
    gl_FragColor=vec4(mix(alpine,vapour,.08+mist*.8),1.);`)
  replace(ridge,m)
 }

 // A solid river, including its edges underneath both banks.
 const ice=new T.ShaderMaterial({uniforms:{snowShade:{value:snowShade}},vertexShader:`varying vec3 world;
 void main(){world=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 world;uniform sampler2D snowShade;
 ${noiseGL}
 float fissure(vec2 p){
  vec2 cell=floor(p),u=fract(p);
  float a=9.,b=9.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
   vec2 k=vec2(float(i),float(j));
   vec2 delta=k+.16+.68*vec2(hash(cell+k),hash(cell+k+14.25))-u;
   float l=dot(delta,delta);
   b=min(b,max(l,a));a=min(l,a);
  }
  return 1.-smoothstep(.0,.043,b-a);
 }
 void main(){
  vec2 p=world.xz;
  float d=-p.y;
  float middle=75.+58.*sin(d*.006+2.)+.048*(d-600.);
  float edge=abs(p.x-middle);
  float grain=noise(p*.95),cloud=clouds(p*.046),sheet=noise(p*vec2(.08,.32));
  float scratch=fissure(p*vec2(.021,.018)+.038*cloud);
  float fractures=fissure(p*vec2(.069,.053)+.08*sheet);
  float powder=smoothstep(37.,66.,edge+13.*(cloud-.5));
  vec3 deep=mix(vec3(.041,.126,.249),vec3(.28,.41,.62),cloud);
  vec3 col=deep*(.56+.24*sheet+.12*grain);
  float beam=exp(-abs(p.x/d-.144+.023*(sheet-.5))*44.);
  float shade=1.-.65*exp(-abs(d-788.)*.042);
  col+=vec3(1.21,.66,.246)*beam*(.17+1.09*sheet*sheet+.29*cloud);
  col+=vec3(.6,.9,1.24)*scratch*(.15+.54*cloud*cloud)+vec3(.24,.34,.55)*fractures*pow(cloud,3.);
  col=mix(col,vec3(.37,.51,.79),powder*(.4+.6*grain));
  float shadow=texture2D(snowShade,vec2(p.x+480.,d)/vec2(1536.,2400.)).r;
  gl_FragColor=vec4(col*shade*(1.-.83*shadow),1.);
 }`})
 const slab=grid(4,365,(u,v)=>{
  const d=405+4100*v,i=Math.round(4*u)
  return [river(d)+[-64,64,64,-64,-64][i],[-5,-5,-28,-28,-5][i],-d]
 })
 mesh(snowTown,slab,ice)
 const frost=mat(0xc7dcff,.84), white=mat(0xf5f8ff,.79), glassIce=mat(0xb0d6fa,.14,.28)
 frost.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 crystal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n crystal=position;')
  shader.fragmentShader='varying vec3 crystal;\n'+noiseGL+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 st=crystal.xy+.74*crystal.z;
   float sparkle=noise(st*.73);
   outgoingLight*=.67+.22*sparkle+.14*noise(st*.13);
   outgoingLight+=vec3(1.1,1.4,2.)*pow(sparkle,22.);
   #include <opaque_fragment>`)
 }
 for(let i=0;i<40;i++){
  let x=-338+i*17
  bead(coping,frost,x,-31,4,29,R(8,14),100)
  bead(coping,white,x,-26,85,19,R(8,16),18)
  for(let j=0;j<4;j++){
   let h=R(4,48)
   cyl(coping,glassIce,x+R(-9,9),-19+h*.5,94+R(-4,4),.14,R(2,4),h,6)
  }
 }
 for(let i=0;i<16;i++)bead(snowArt,frost,-600+R(-32,69),R(11,22),R(39,82),19,8,20)
 for(let i=0;i<16;i++)bead(snowArt,white,-553+R(-27,26),188+R(-1,4),R(88,123),13,5,12)
 for(const s of [-1,1]){
  tube(snowTown,frost,riverPath(s,61,1.5),t=>3.3+sin(t*122)+.65*cos(299*t),380,8,.91)
  for(let i=0;i<120;i++){
   let d=R(475,1220)
   bead(snowTown,frost,river(d)+s*R(57,68),.1,-d,R(2,7),R(1,4),R(2,8))
  }
 }
 // Low, snow-laden spruce boughs. Split the silhouette into sprays
 // so the shadow remains visible between the tiers.
 const fir=mat(0x19344a)
 for(let i=0;i<87;i++){
  const d=R(495,1650),x=river(d)+pick([-1,1])*R(76,94)
  if(abs(d-812)<29||abs(d-1320)<21||d<710&&x>river(d))continue
  const h=R(21,64)
  cyl(snowTown,fir,x,h*.54,-d,.24,h*.115,h,7)
  for(let j=0;j<27;j++){
   let t=j/27,a=2.4*j,r=h*(.14-.116*t),y=h*(.2+t*.79)
   let q=V(x+cos(a)*r*.87,y,-d+sin(a)*r*.87)
   for(let m of [fir,frost]){
    let o=ell(snowTown,m,q.x,q.y+(m===fir?0:.31*r),q.z,r*1.29,.42*r,.61*r,dotGeo)
    o.rotation.set(0,-a,-.42,'YXZ')
   }
  }
 }
 // The last row of houses climbs a drift above the valley floor.
 mesh(snowTown,grid(135,58,(u,v)=>{
  const x=-1040+3010*u,d=2180+1620*v
  const y=21+(d-2280)*.138+41*sin(.006*x+.004*d)+14*cos(.023*x+.01*d)
  return [x,y+R(-5,5),-d]
 }),masonry(0x647693))
 // Fir needles below the ledge reach out beyond the lantern bracket.
 const spruce=mat(0x233947)
 for(let i=0;i<10;i++){
  let x=-708+R(-30,18),y=R(-34,117),z=R(140,196),length=R(76,189)
  let end=[x+length,y+R(13,50),z+R(-7,31)]
  let stem=spline([[x,y,z],[x+length*.57,y+11,z+4],end])
  tube(snowArt,spruce,stem,t=>5-4.6*t,10,5)
  for(let j=0;j<72;j++){
   let t=j/75,p=stem.getPoint(t),a=2.4*j,r=R(9,36)*(1.14-.67*t)
   const tip=[p.x+r*.71,p.y+r*sin(a),p.z+r*cos(a)]
   tube(snowArt,spruce,[p.toArray(),tip],u=>1.63*(1.03-u),2,4)
   if(sin(a)<-.24&&j%3)bead(snowArt,frost,p.x+r*.36,p.y+r*.59*sin(a),p.z+r*.62*cos(a),r*.52,4,r*.34)
  }
 }
 batch(snowTown);batch(snowArt);batch(coping)
 winterDress(replace,lining,wrist)
 const weather=winterAir(snowTown,snowArt)
 const winterOnly=[snowTown,snowArt,coping,lining,wrist]
 const summerOnly=[channel,stars,market,...quayKids]
 for(const top of [rail,balcony])for(const o of top.children)if(o.material===leaf||o.material===vine||o.isGroup&&o.children.some(c=>c.material===pearl))summerOnly.push(o)
 seed=before
 return {weather,set(on){
  for(const [o,a,b] of swaps)o.material=on?b:a
  for(const o of winterOnly)o.visible=on
  for(const o of summerOnly)o.visible=!on
  scene.environment=on?morning.texture:evening
  renderer.toneMappingExposure=on?.99:1.12
  sun.color.set(on?0xffdda3:0xffb36a)
  blue.color.set(on?0xadcaff:0x769eff)
  soft.color.set(on?0xffeee3:0xffdac1)
  glow.color.set(on?0x9bd9ff:0xffa24b)
  handLight.intensity=on?0:22200
 }}
}
function winterDress(replace,lining,wrist){
 const velvet=mat(0x092464,.88,.04)
 velvet.onBeforeCompile=p=>{
  p.vertexShader='varying vec3 velvetP;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n velvetP=position;')
  p.fragmentShader='varying vec3 velvetP;\n'+noiseGL+p.fragmentShader.replace('#include <opaque_fragment>',`
   float fuzz=pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),2.4);
   float lint=noise((velvetP.xy+.42*velvetP.z)*vec2(.69,1.4));
   float fold=pow(clamp(dot(normal,normalize(vec3(.46,.83,.21))),0.,1.),5.);
   outgoingLight=outgoingLight*.54+vec3(.015,.081,.32)*(fold+.84*fuzz)+vec3(.054,.144,.36)*fuzz*fuzz;
   outgoingLight*=.63+.62*lint;
   #include <opaque_fragment>`)
 }
 for(const p of [gown,sleeve])for(const o of p.children)if([gauze,satin,silk].includes(o.material))replace(o,velvet)
 const winterHair=new Map()
 for(const o of tresses.children){
  const m=o.material
  if(!m?.userData.hair)continue
  if(!winterHair.has(m)){
   const frozen=m.clone()
   frozen.uniforms=m.uniforms
   frozen.fragmentShader=m.fragmentShader.replace('gl_FragColor=vec4(c,alpha);',`
    float ice=smoothstep(310.,606.,-p.y)*smoothstep(.21,.85,curl+.31*grain);
    c=mix(c*vec3(1.15,1.25,1.42),vec3(.65,.81,1.14),ice*(.48+.37*grain));
    c+=ice*pow(flecks,8.)*vec3(1.7,2.,2.6);
    gl_FragColor=vec4(c,alpha);`)
   winterHair.set(m,frozen)
  }
  replace(o,winterHair.get(m))
 }
 // The core and the fibre roots follow the same tube cross-sections.
 const pile=mat(0xc4cfea,.92),tips=[mat(0xfaffff,.83),mat(0xcbdafd,.86),mat(0xfff3dc,.87)]
 function fur(parent,path,r,n){
  let coat=tube(parent,pile,path,(t,a)=>r*(1+.06*sin(9*a+8*t)+.048*sin(27*a+31*t)),64,32)
  const {position,normal}=coat.geometry.attributes
  for(let i=0;i<n;i++){
   const j=Math.floor(R(0,position.count)),dir=V().fromBufferAttribute(normal,j)
   const base=V().fromBufferAttribute(position,j).addScaledVector(dir,-r*.2)
   const length=r*R(.25,.55),wind=V(R(-.85,-.04),R(.03,.67),R(-.31,.32))
   const mid=base.clone().addScaledVector(dir,length*.72).addScaledVector(wind,length*.25)
   const end=mid.clone().addScaledVector(dir,length*.32).addScaledVector(wind,length*.72)
   const size=R(.57,1.61)
   tube(parent,pick(tips),[base.toArray(),mid.toArray(),end.toArray()],t=>size*(1.02-t),2,3)
  }
 }
 fur(lining,[[-263,264,80],[-236,224,132],[-200,209,160],[-159,232,165],[-114,285,157],[-65,321,140],[-14,299,113],[5,251,50]],29,3700)
 const cuff=Array.from({length:33},(_,i)=>{
  const a=tau*i/32
  return [43+29*cos(a),396+22*cos(a),182+34*sin(a)]
 })
 fur(wrist,cuff,16,1750)
 batch(lining);batch(wrist)
}
function winterAir(snowTown,snowArt){
 const dusting=new T.InstancedMesh(dotGeo,basic(C(0xf1faff).multiplyScalar(1.8)),680)
 const flakes=Array.from({length:dusting.count},()=>[R(-1050,1050),R(0,1370),R(-1120,520),R(.63,1.45),R(.6,2.1)])
 dusting.frustumCulled=false
 snowArt.add(dusting)
 const cloudMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,
 vertexShader:`attribute float density;varying float mist;varying vec3 local;varying vec3 N;
 void main(){
  local=position;N=normalMatrix*normal;mist=density;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
 }`,fragmentShader:`varying float mist;varying vec3 local,N;
 ${noiseGL}
 void main(){
  float edge=pow(abs(normalize(N).z),2.6);
  float curl=clouds(local.xy*2.3+local.z*.82);
  gl_FragColor=vec4(vec3(1.47,1.41,1.49),edge*mist*(.09+1.53*curl));
 }`})
 function plume(p,n){
  const o=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),cloudMaterial,n)
  o.geometry.setAttribute('density',new T.InstancedBufferAttribute(new Float32Array(n),1))
  o.frustumCulled=false;o.renderOrder=-1;p.add(o)
  return o
 }
 const vents=chimneys.filter(([x,y,z],i)=>x>0&&x<-.49*z&&i%2===0)
 const smoke=plume(snowTown,vents.length*18),breathing=plume(snowArt,33),tmp=new T.Matrix4()
 function haze(o,j,x,y,z,r,a){
  o.setMatrixAt(j,tmp.makeScale(r,r*.89,r).setPosition(x,y,z))
  o.geometry.attributes.density.setX(j,a)
 }
 return breath=>{
  flakes.forEach(([x,y,z,v,r],j)=>{
   const u=now*v
   const px=(x+1050+(u*26)%2100)%2100-1050+23*sin(j+u)
   dusting.setMatrixAt(j,tmp.makeRotationZ(j+u).scale(V(r,r*1.2,r*.68)).setPosition(px,(y+u*54)%1370-160,z))
  })
  dusting.instanceMatrix.needsUpdate=true
  vents.forEach(([x,y,z],i)=>{
   for(let j=0;j<18;j++){
    const t=(now*.128+j/18+i*.31)%1
    haze(smoke,i*18+j,x+t*(11*sin(13*t-now+i)-61*t+13*sin(7*t+i)),y+t*(80+19*sin(i)),z,3+t*(24+6*sin(i+j)),.114*(1-t)**1.2)
   }
  })
  const air=breath*.87+.36*gauss(((now+1.1)%4-1.2)/.69)
  for(let i=0;i<33;i++){
   const t=(now*.81+i/33)%1
   haze(breathing,i,-197+16*breath+214*t,446+9*breath+57*t-65*t*t+sin(13*t+i*7)*t*22,149+23*t,7+t*(33+10*sin(6*i)),air*.26*(1-t)**1.4)
  }
  for(const o of [smoke,breathing])o.instanceMatrix.needsUpdate=o.geometry.attributes.density.needsUpdate=true
 }
}

let landscape,nextSnow=7,throughBridge=0
const resting=[],sliding=[],icePool=[],seasons={}
function goScene(name){
 if(!['tower','winter','festival'].includes(name))return false
 const previous=festival?'festival':winter?'winter':'tower'
 if(name===previous)return true
 if(pointer)end({pointerId:pointer.id},true)
 cheerU.value=0
 window.__akari.portrait(false);quayView=false;zoomView=null
 const save={now,seed,popped,exhaleEnd,releaseBreath,releasedPressure,lastDelivery,delightAt,
  flying:flying.splice(0),ruptures:ruptures.splice(0),floaters:floaters.splice(0),dust:dust.splice(0)}
 for(const b of [...save.flying,...save.ruptures,...save.floaters.map(f=>f.b)])b.o.visible=false
 seasons[previous]=save
 if(festival)festivalWorld.set(false)
 festival=name==='festival'
 winter=name==='winter'
 winterU.value=+winter
 if(winter)landscape??=winterLandscape()
 landscape?.set(winter)
 if(festival){festivalWorld??=createFestival();festivalWorld.set(true)}
 const cached=seasons[name]
 if(cached){
  ;({now,seed,popped,exhaleEnd,releaseBreath,releasedPressure,lastDelivery,delightAt}=cached)
  flying.push(...cached.flying);ruptures.push(...cached.ruptures);floaters.push(...cached.floaters);dust.push(...cached.dust)
  for(const b of [...flying,...ruptures])b.o.visible=true
 }else{
  if(winter&&!iceRestored){restoreIce();standKeptSnowmen()}
  now=0;seed=9081;popped=0;exhaleEnd=delightAt=-10
  releaseBreath=releasedPressure=0;lastDelivery=null
  if(winter){
  const first=blow(3600)
  Object.assign(flying[first],{sx:141,sy:536,endX:284,endY:423,phase:.1})
  flying[first].u.growth.value=.39
  for(const [x,y,r,f] of [[-46,484,22,.12],[16,407,31,.23],[91,323,25,.49],[373,535,48,.3]]){
   const b=glass(r)
   place(b,x,y,231,r,0,1)
   release(b)
   b.u.growth.value=f
   b.endX=x+R(154,268)
   b.endY=y-R(78,185)
  }
  }
 }
 for(const b of [...resting,...sliding])b.o.visible=winter
 if(winter)renewSnowman()
 captureTick=-1;last=null;sample=frames=fps=0;clockU.value=now
 return true
}

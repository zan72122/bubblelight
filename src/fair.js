// The same valley seen from the opposite side of the balcony.
function festivalScenery(root){
 const terrace=group(town,-36,148,-380), rig=group(root,164,203)
 rig.scale.set(-.56,.56,.56)
 const midnight=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{tm:clockU},
 vertexShader:skyMat.vertexShader,fragmentShader:`varying vec3 dir;uniform float tm;
 ${noiseGL}
 void main(){
  vec3 d=normalize(dir);
  vec2 p=d.xy*vec2(10.,50.)+vec2(.009*tm,0.);
  float cloud=clouds(p+clouds(.66*p)*1.9)+.24*clouds(p*4.);
  vec3 c=mix(vec3(.073,.142,.39),vec3(.003,.011,.056),smoothstep(.102,.292,d.y));
  c+=vec3(.009,.019,.046)*smoothstep(.68,.85,cloud);
  c+=vec3(.09,.16,.28)*exp(-57.*length(d.xy-vec2(-.282,.293)));
  gl_FragColor=vec4(c,1.);
 }`})
 const dome=new T.Scene(),pm=new T.PMREMGenerator(renderer),evening=scene.environment
 mesh(dome,sky.geometry,midnight)
 const env=pm.fromScene(dome,.018,.1,20)
 pm.dispose()
 const moon=new T.ShaderMaterial({vertexShader:`varying vec3 n;void main(){n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 n;
 ${noiseGL}
 void main(){
  vec3 N=normalize(n);
  float h=dot(N,normalize(vec3(-.34,.53,-.56)));
  float maria=.58+.87*clouds(N.xy*6.);
  gl_FragColor=vec4(vec3(.018,.041,.095)+vec3(2.,3.,5.)*maria*smoothstep(-.09,.19,h),1.);
 }`})
 ell(root,moon,-3880,-3360,-10900,187,187,187,filmGeometry)
 const glints=new T.InstancedMesh(dotGeo,basic(0xffffff),1600)
 for(let i=0;i<glints.count;i++){
  let s=R(1,4)+5*rnd()**11
  glints.setMatrixAt(i,new T.Matrix4().makeScale(s,s,s).setPosition(R(-6200,6200),R(-4220,-1250),-10100))
  glints.setColorAt(i,C(pick([0xffede0,0xb6d8ff,0x85aaff])).multiplyScalar(.29+2.4*rnd()**4))
 }
 root.add(glints)
 const stone=mat(0x796454,.89),brass=mat(0xf2b45f,.3,.52)
 stone.onBeforeCompile=granite.onBeforeCompile
 // Cut stone piers, moulded caps and a cloth standard with a raised braid.
 const wall=group(root,675,0,-235)
 for(let i=-2;i<18;i++){
  cyl(wall,stone,0,i*69,0,245,245,67,24)
  if(i%6===0)for(let j=0;j<3;j++)cyl(wall,stone,0,i*69-12*j,0,273-j*9,265-j*9,13,24)
 }
 for(let j=0;j<4;j++)cyl(wall,granite,-191+j*12,450,152,17,17,1290,10)
 tube(wall,iron,[[-13,-40,225],[-75,20,269],[-90,47,272]],4)
 const lantern=balcony.children.find(o=>o.position.x===-554).clone()
 add(wall,lantern,-90,160,272);lantern.scale.setScalar(1.19)
 const flag=group(wall,-187,40,192)
 const velvet=mat(0x1e336a,.71)
 for(let i=0;i<23;i++){
  let x=i*4-44,h=153-abs(x)*.51
  box(flag,velvet,x,h/2,8*sin(x*.19),6,h,9)
 }
 for(let s of [-1,1]){
  tube(flag,brass,[[s*44,0,11],[s*44,129,11],[0,154,11]],1.84)
  tube(flag,brass,[[0,42,16],[s*16,81,16],[0,111,16]],1.71)
  for(let j=0;j<4;j++)bead(flag,gold,s*(25-4*j),85+j*12,16,2,6,2).rotation.z=s*.6
 }
 cyl(flag,gold,0,158,12,3,6,13)
 for(let j=0;j<4;j++){
  let path=[]
  for(let i=0;i<35;i++){
   let y=i*17-70,x=-238+sin(i*.6+j)*15+j*5,z=135+11*j
   path.push([x,y,z])
   bead(wall,i%2?vine:leaf,x+R(-12,12),y,z+5,8,15,3).rotation.z=R(-2,2)
   if(i%6===1)flower(wall,x-9,y,z+7,8)
  }
  tube(wall,vine,path,2)
 }
 batch(flag);batch(wall)
 const parapet=group(root,228,664,81)
 parapet.rotation.set(0,-.78,.32,'YXZ')
 for(let i=0;i<4;i++)box(parapet,stone,275,i*14,0,600,14,91-11*i)
 tube(parapet,stone,[[-24,6,44],[565,6,44]],10)
 for(let i=0;i<9;i++){
  let x=i*65
  box(parapet,stone,x,63,0,43,27,44)
  tube(parapet,stone,[[x,74,0],[x,121,0],[x,208,0],[x,244,0]],u=>11+6*cos(7*u)+12*gauss((u-.65)*9),28,14)
  for(let y of [78,96,218,230])cyl(parapet,stone,x,y,0,20,20,6)
 }
 box(parapet,stone,284,355,0,620,241,92)
 for(let j=0;j<6;j++){
  let path=[]
  for(let i=0;i<35;i++){
   let y=-4+i*11,x=-21+sin(i*.43+j)*12+R(-9,10),z=12+j*9
   path.push([x,y,z])
   bead(parapet,i%2?leaf:vine,x,y,z,8,14,5).rotation.z=R(-1.9,1.9)
   if(i%5===0)flower(parapet,x,y,z+8,8)
  }
  tube(parapet,vine,path,1.7)
 }
 batch(parapet)
 // Remap the world-space light probes into the smaller mirrored rig.
 const hair=[]
 body.traverse(o=>{
  if(!o.material?.userData.hair)return
  const m=o.material,lit=m.clone()
  lit.uniforms=m.uniforms
  lit.fragmentShader=m.fragmentShader.replace('worldFiber-vec3(-309.,235.,0.)',
    'vec3((164.-worldFiber.x)/.56+309.,(worldFiber.y-322.)/.56+290.,worldFiber.z/.56)')
  lit.fragmentShader=lit.fragmentShader.replace('gl_FragColor=vec4(c,alpha);',`
   float torch=smoothstep(97.,320.,-p.x);
   c*=vec3(1.49,1.36,1.21);
   c+=vec3(1.,.434,.104)*(.62*torch+.24*top)*(.08+gloss*.32+spark*.42)*(.28+.72*openSky);
   gl_FragColor=vec4(c,alpha);`)
  hair.push([o,m,lit])
 })
 // Filigree and pearls follow the arch over the braid.
 const tiara=group(head),wire=mat(0xffc261,.31,.64,{emissive:0x502505})
 const enamel=mat(0x80dadf,.18,.27,{emissive:0x104757})
 function arc(a,h=0){
  return [-192*sin(a),-179+103*(1-cos(a))-h,148*cos(a)-21]
 }
 const band=Array.from({length:53},(_,i)=>arc(i*.044-.61))
 tube(tiara,wire,band,2.1,68,7)
 for(let j=-3;j<9;j++){
  const a=j*.186,h=10+38*gauss(a/.49)
  const tip=arc(a,h)
  for(let s of [-1,1]){
   tube(tiara,wire,[arc(a+s*.16,-4),arc(a+s*.09,h*.31),arc(a+s*.045,h*.52),tip],1.32,13,6)
   bead(tiara,pearl,...arc(a+s*.069,h*.34),2.45)
  }
  bead(tiara,pearl,...tip,3.8)
  bead(tiara,j%2?pearl:enamel,...arc(a,h*.48),4,h*.19,4)
 }
 batch(tiara)
 const square=buildSquare(terrace)
 const trim=basic(0xffffff),lights=group(town)
 for(let i=0;i<620;i++){
  const d=R(520,2010),s=i%2?1:-1
  const x=river(d)+s*R(60,75)
  bead(lights,trim,x,R(11,18),-d,R(.38,1.28))
 }
 for(let i=0;i<320;i++){
  const a=R(0,PI),x=524+248*cos(a),z=-1810+229*sin(a)
  bead(lights,trim,x,R(77,94),z,R(.64,2.39))
 }
 batch(lights)
 const saved=quayKids.map(k=>[k.position.clone(),k.scale.clone(),k.rotation.y])
 const spots=[[32,75],[54,56],[-21,76]]
 const before=[satin,silk,gauze].map(m=>m.color.clone())
 return {
  set(on){
   root.visible=lights.visible=terrace.visible=tiara.visible=on
   for(const [o,m,lit] of hair)o.material=on?lit:m
   balcony.visible=stars.visible=!on
   if(on)rig.add(body)
   else art.add(body)
   valley.scale.x=on?-1:1
   town.position.x=on?300:0
   for(const [i,k] of quayKids.entries()){
    if(on){
     const [x,z]=spots[i]
     k.position.set(x-36,148,z-380);k.scale.setScalar(.48);k.rotation.y=-.32
    }else{
     k.position.copy(saved[i][0]);k.scale.copy(saved[i][1]);k.rotation.y=saved[i][2]
    }
   }
   for(const [i,m] of [satin,silk,gauze].entries())m.color.copy(on?C([0xf3c4a7,0xe4b2a6,0xffdbc6][i]):before[i])
   sky.material=on?midnight:skyMat
   scene.environment=on?env.texture:evening
   renderer.toneMappingExposure=on?1.26:1.12
   sun.position.set(on?-5:5,3,-4)
   soft.color.set(on?0xffbb82:0xffdac1)
   soft.position.set(on?-4:4,3,4)
   blue.position.set(on?3:-3,5,1)
   hearth.position.copy(on?V(538,186,122):V(-548,260,132))
   glow.position.copy(on?V(193,453,163):V(-100,500,135))
   handLight.position.copy(on?V(-35,178,-318):V(139,31,-575))
   handLight.intensity=on?37300:22200
   festivalU.value=+on;cheerU.value=0
  },
  animate(){
   const c=cheerU.value
   trim.color.setRGB(3.29,1.14,.26).multiplyScalar(.93+.07*sin(4*now)+c*1.8)
   nightU.value=1
   sun.intensity=3.7+c;soft.intensity=1.14+.74*c;blue.intensity=.79
   hearth.intensity=104000+9100*sin(now*4)+40000*c
   glow.intensity=14000+(held?.size||0)*220+41000*c
   animateChildren()
   updateStreetAnimation()
   square(c)
  }
 }
}

function buildSquare(p){
 const beams=mat(0x5e3227),ochre=mat(0xb16738),canvas=mat(0xfdd598),wine=mat(0xb23435),bronze=mat(0xb27f44,.31,.52)
 const fire=basic(0xffffff),lanterns=[],vents=[],lots=[]
 const flags=group(p)
 // Foliage and strings of bulbs follow the outer retaining wall.
 for(let s of [-1,1]){
  for(let i=0;i<32;i++){
   const z=R(-112,95),x=s*R(109+.16*z,155),y=R(8,32)
   cyl(flags,beams,x,y*.49,z,1.2,2.2,y,7)
   for(let j=0;j<11;j++){
    const u=R(-11,11),v=R(-8,8)
    ell(flags,j%2?leaf:vine,x+u,y+R(-6,5),z+v,R(3,9),R(4,9),R(5,10),leafCluster)
    if(j%3===0)bead(flags,fire,x+u,y+7,z+v,R(.29,.73))
   }
  }
  for(let i=-2;i<2;i++)string([s*(104+i*6),43*i],[s*(110+i*6),43*(i+1)],9,9)
 }
 const stones=new T.InstancedMesh(cube,mat(0xffffff),52*46)
 for(let i=0;i<stones.count;i++){
  const x=(i%52-25.5)*5.9+(Math.floor(i/52)%2)*3,z=(Math.floor(i/52)-24)*5
  let pool=gauss((abs(x)-81)/21)*(.52+.48*cos(z*.18)**2)+gauss(Math.hypot(x,z+27)/22)
  stones.setMatrixAt(i,new T.Matrix4().makeScale(5.74,1.5,4.91).setPosition(x,R(-.87,-.75),z))
  stones.setColorAt(i,C(pick([0x705860,0x8b7077,0x867585,0x725c58])).lerp(C(0xffb469),.7*pool).multiplyScalar(R(.46,.91)))
 }
 p.add(stones)
 box(flags,beams,0,-3,0,310,4,235)
 for(let s of [-1,1]){
  for(let i=0;i<6;i++){
   let z=-91+i*34,stall=group(p,s*(88+.17*z),0,z)
   stall.rotation.y=-s*1.22
   for(let a of [-1,1])for(let b of [-1,1]){
    box(stall,beams,13*a,8,b*8,1.2,16,1.2)
    bead(stall,bronze,13*a,16,b*8,1.2)
   }
   for(let j=0;j<12;j++)box(stall,j%3?ochre:beams,j*2.25-12.4,3,6,2.18,6,4)
   box(stall,beams,0,6.2,6,30,1,7)
   box(stall,beams,0,7.5,-8,27,15,.62)
   for(let j=0;j<11;j++){
    let x=(j-5)*2.71,m=j%2?canvas:i%3?wine:ochre
    tube(stall,m,[[x,14,-10],[x,19,0],[x,16,5],[x,14,10],[x,12,11]],1.47,11,8,.43).rotation.y=0
    bead(stall,m,x,12,11,1.42,1.36,.5)
   }
   for(let j=0;j<22;j++)bead(stall,pick([wine,ochre,canvas,bronze]),R(-10,2),7.5,R(4,8),R(.6,1.4))
   cyl(stall,iron,7,8,7,2.4,1.35,3.2)
   cyl(stall,fire,7,9.65,7,1.8,1.8,.1)
   vents.push(V(7,10,7).applyEuler(stall.rotation).add(stall.position))
   for(let x of [-11,11])bead(stall,fire,x,10,8,1.14,1.85,1.14)
   batch(stall)
  }
 }
 function string(a,b,dip,n){
  const line=[]
  for(let j=0;j<=n;j++){
   const u=j/n,x=mix(a[0],b[0],u),z=mix(a[1],b[1],u),y=31-dip*4*u*(1-u)
   line.push([x,y,z])
   if(j===0||j===n)cyl(flags,beams,x,15,z,.55,.81,32,7)
   if(j===n)continue
   lanterns.push([x,y,z,R(.47,1.16)])
  }
  tube(flags,beams,line,.22,32,4)
 }
 for(let s of [-1,1]){
  for(let i=-1;i<2;i++)string([s*(74+i*8),-28+i*53],[s*(82+i*8),25+i*53],7,8)
 }
 for(let i=0;i<3;i++)string([-66+44*i,-84],[i*44-22,-84],6,7)
 const pendants=new T.InstancedMesh(beadGeo,fire,lanterns.length)
 p.add(pendants);pendants.frustumCulled=false
 const steam=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`varying vec3 N;varying float alpha;void main(){
   N=normalMatrix*normal;alpha=instanceColor.r;
   gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
  }`,
  fragmentShader:`varying vec3 N;varying float alpha;void main(){
   gl_FragColor=vec4(vec3(1.23,.84,.51),pow(abs(normalize(N).z),2.8)*alpha);
  }`}),vents.length*12)
 p.add(steam);steam.frustumCulled=false;steam.renderOrder=-2
 // Three brass basins with arcing jets, surrounded by an open walking lane.
 for(let i=0;i<3;i++){
  let y=i*7+2,r=14/(i+1)
  cyl(flags,bronze,0,y,-27,r,r*.62,4,20)
  cyl(flags,iron,0,y+2,-27,r-.3,r-.3,.4,20)
  cyl(flags,bronze,0,y+4,-27,2.1,3,5,12)
  for(let j=0;j<9;j++){
   let a=tau*j/9
   tube(flags,pearl,[[0,y+8,-27],[.48*r*cos(a),y+9,-27+.48*r*sin(a)],[.86*r*cos(a),y+2,-27+.86*r*sin(a)]],.18,8,4)
  }
 }
 bead(flags,fire,0,22,-27,1.5)
 batch(flags)
 for(let i=0;i<900&&lots.length<173;i++){
  const x=R(-72,72),z=R(-95,78)
  if(abs(x)>68+.14*z||Math.hypot(x,z+27)<17||[[32,75],[54,56],[-21,76],...lots].some(([u,v])=>Math.hypot(u-x,v-z)<7.2))continue
  lots.push([x,z])
 }
 festivalCrowd(p,lots)
 const m=new T.Matrix4()
 return c=>{
  fire.color.setRGB(5.3,1.53,.24).multiplyScalar(.92+.1*sin(now*5.7)+c*2.1)
  lanterns.forEach(([x,y,z,r],i)=>{
   const a=.31*sin(now*2.2+x*.06+z*.11)
   pendants.setMatrixAt(i,m.makeRotationZ(a).scale(V(r,r*1.49,r)).setPosition(x+sin(a)*2*r,y-1.45*r,z+.44*sin(now+i)))
  })
  pendants.instanceMatrix.needsUpdate=true
  vents.forEach((v,i)=>{
   for(let j=0;j<12;j++){
    const t=(j/12+now*.39+.22*i)%1,r=.68+3.65*t
    steam.setMatrixAt(i*12+j,m.makeScale(r,r*1.41,r).setPosition(v.x+t*(7*t+2.4*sin(now*3+j)),v.y+16*t,v.z+t*2*sin(now+j)))
    steam.setColorAt(i*12+j,new T.Color(.24*(1-t)**1.7,0,0))
   }
  })
  steam.instanceMatrix.needsUpdate=steam.instanceColor.needsUpdate=true
 }
}

// Costumes are built once per silhouette. Each instance has its own
// timing, dye and stance, with the feet anchored to the cobbles.
function festivalCrowd(p,lots){
 const shadow=new T.InstancedMesh(beadGeo,mat(0x302030),lots.length)
 lots.forEach(([x,z],i)=>shadow.setMatrixAt(i,new T.Matrix4().makeScale(3.7,.24,2.3).setPosition(x,0,z)))
 p.add(shadow)
 for(let type=0;type<4;type++){
  const model=new T.Group(),coat=mat(0xffffff),boot=mat(0x3b2525),flesh=mat(type===2?0xb37251:0xf1ad7b),hat=mat([0x522e23,0xb27636,0x271b24,0x773531][type])
  const cuff=mat(type===1?0xf1c063:0xe6c899)
  for(let s of [-1,1]){
   cyl(model,boot,s,2,.3*s,.77,.57,4,6)
   bead(model,boot,s,.51,.3*s+.41,.7,.61,1.18)
   tube(model,coat,[[s*1.51,8,0],[s*2.2,6.5,1],[s*1.69,7.5,2.37]],.72,6,6)
   bead(model,flesh,s*1.59,7.86,2.58,.61,.75,.62)
   bead(model,boot,s*.69,10.7,1.47,.17,.17,.14)
  }
  cyl(model,coat,0,type%2?3.74:4.6,0,1.36,type%2?3.1:2,type%2?5.2:3.6,10)
  cyl(model,coat,0,7.14,0,2.1,1.42,2.7,9)
  cyl(model,boot,0,6,0,1.65,1.76,.66,9)
  cyl(model,cuff,0,8.63,0,1.3,2.13,.65,10)
  bead(model,flesh,0,10.37,0,1.77,2.06,1.63)
  bead(model,flesh,0,10.21,1.61,.34,.33,.36)
  bead(model,hat,0,11.17,-.59,1.94,1.79,1.68)
  bead(model,hat,.25,11.99,.4,1.86,.94,1.35)
  if(type===3)cyl(model,hat,0,11.85,0,2.54,2.68,.45,9)
  if(type===1)bead(model,hat,0,10,-1.4,1.52,2.6,1.04)
  if(type!==1){
   tube(model,cuff,[[1.5,7.9,2.7],[.43,9.66,3.16]],.11,2,4)
   mesh(model,new T.TorusGeometry(.78,.114,4,10),cuff,.24,10.25,3.22)
  }else bead(model,cuff,0,7.26,2.57,1.06,1.53,1)
  batch(model)
  const people=lots.filter((_,i)=>i%4===type).map(([x,z])=>{
   const s=R(.62,1.15)
   return [new T.Matrix4().makeRotationY(R(-1.9,1.9)).scale(V(s,s,s)).setPosition(x,0,z),C(pick([0x285665,0x853431,0xbf613c,0xb99b74,0x926181,0x38676b,0x495387,0x64263a]))]
  })
  for(let {geometry,material} of model.children){
   material.onBeforeCompile=shader=>{
    shader.uniforms.fairTime=clockU;shader.uniforms.cheer=cheerU
    shader.vertexShader='uniform float fairTime,cheer;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     vec3 transformed=position;
     float phase=instanceMatrix[3].x*1.83+instanceMatrix[3].z;
     float reach=smoothstep(1.,2.5,position.z)*smoothstep(6.,7.,position.y);
     float wave=.5+.5*sin(phase+fairTime*1.5);
     transformed.y+=reach*(2.6*cheer-2.1*wave*wave);
     transformed.x+=.058*position.y*sin(fairTime*1.64+phase);
     transformed.y+=smoothstep(3.,7.,position.y)*(.27*sin(2.6*fairTime+phase)+cheer*abs(sin(5.*fairTime+phase)));
    `)
   }
   const instances=new T.InstancedMesh(geometry,material,people.length)
   people.forEach(([m,dye],i)=>{
    instances.setMatrixAt(i,m)
    if(material===coat)instances.setColorAt(i,dye)
   })
   p.add(instances)
  }
 }
}

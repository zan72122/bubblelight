// Reproducible bubble paths for visual regression shots.
seed=3512830373
// Soap film in nanometres. Phase reversal at the air/water interface gives
// (1 - cos(2*pi*OPD/lambda))/2 for each sampled wavelength.
const filmGeometry=new T.SphereGeometry(1,48,32),smallFilm=new T.SphereGeometry(1,18,12)
// Copy the opaque HDR view once before drawing transparent spheres. The
// reflection direction warps the actual illuminated rooftops over each film.
const panorama={value:null}
let captureTick=-1
function captureStreet(){
 if(captureTick===now)return
 captureTick=now
 let img=panorama.value
 if(!img||img.image.width!==hdr.width||img.image.height!==hdr.height){
  img?.dispose()
  img=panorama.value=new T.FramebufferTexture(hdr.width,hdr.height)
  img.type=T.HalfFloatType
  img.minFilter=img.magFilter=T.LinearFilter
 }
 renderer.copyFramebufferToTexture(new T.Vector2(0,0),img)
}
// The film is a child of art; both local and gameplay Y increase down.
const tearX=-.31,tearY=.24,tearRate=1.55,tearDuration=.235
const filmShader={
 transparent:true,depthWrite:false,side:T.FrontSide,
 vertexShader:`varying vec3 n,pos,upperLamp,lowerLamp;varying vec3 local;uniform float tm,seed;
 void main(){
 local=position;
 vec3 p=position*(1.+.008*sin(position.y*5.+tm*3.+seed)*cos(position.x*6.-tm*2.));
 vec4 v=modelViewMatrix*vec4(p,1.);
 // Finite light sources move across the sphere as it leaves the tower.
 upperLamp=(viewMatrix*vec4(-554.,267.,99.,1.)).xyz-v.xyz;
 lowerLamp=(viewMatrix*vec4(-508.,-296.,344.,1.)).xyz-v.xyz;
 pos=v.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*v;}`,
 fragmentShader:`varying vec3 n,pos,upperLamp,lowerLamp,local;uniform float tm,age,energy,seed,night,tear;uniform sampler2D panorama;uniform vec3 tint;
 ${noiseGL}
 float sq(float x){return x*x;}
 float spark(vec3 v,vec3 p,float power){return pow(clamp(dot(v,normalize(p)),0.,1.),power);}
 vec3 phase(float path,vec3 waves){return .5-.5*cos(6.2831853*path/waves);}
 void main(){
 vec3 N=normalize(n),V=normalize(-pos);
 float c=clamp(dot(N,V),0.,1.);
 vec3 r=reflect(-V,N);
 float opening=length(local.xy-vec2(${tearX},${tearY}))+.065*noise(local.xy*29.+seed)-tear*${tearRate};
 if(opening<0.)discard;
 r.xy+=.156*vec2(sin(seed),cos(seed))+.028*noise(local.xy*11.+seed+tm*.36);
 r=normalize(r);
 vec2 st=local.xy*2.1;
 float angle=.48*tm+seed+2.7*noise(st*.86+seed+tm*.16);
 st=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*st;
 float foam=clouds(st*1.3+vec2(seed,tm*.36));
 // Surface flow pulls the thinning front into irregular, curling lobes.
 float flow=sin(3.9*N.x+seed+.62*tm+3.8*foam);
 float h=N.y+.46*(foam-.5)+(.124*flow-.118*N.x*N.x+.066*N.x)*(1.-N.y*N.y);
 float drain=smoothstep(.49,1.,age)*(1.27+.73*h);
 float thick=mix(440.+165.*foam+64.*sin(st.y*4.+foam*9.)-115.*h,7.,smoothstep(.03,1.,drain));
 float path=2.*1.335*thick*sqrt(1.-(1.-c*c)/1.7822);
 vec3 rgb=.56*phase(path,vec3(635.,540.,451.))+.44*phase(path,vec3(599.,508.,419.));
 float silver=1.-smoothstep(74.,135.,thick);
 rgb=mix(rgb,vec3(.86,.93,1.),silver);
 float intact=smoothstep(9.,73.,thick);
 float rim=pow(1.-c,2.3);
 float band=exp(-sq((c-.36)*7.8));
 float azimuth=atan(N.y,N.x+.0001);
 float windowLight=.013+.987*smoothstep(-.48,.78,cos(azimuth*3.+.32*seed)+.46*sin(7.*azimuth+seed));
 float lamps=spark(r,upperLamp,246.)*clamp(440000./dot(upperLamp,upperLamp),.17,1.3)
  +spark(r,lowerLamp,178.)*clamp(265000./dot(lowerLamp,lowerLamp),.08,1.1);
 float sun=spark(r,vec3(.74,.5,.44),128.)*(1.-.93*night)*(.16+.84*windowLight)
  +lamps*(.36+.64*foam);
 // The tower obscures a different part of the sky as a bubble
 // crosses the valley. Broad window streaks break at the thin patches.
 float east=smoothstep(-.29,.38,-V.x);
 float lightPatch=.18+.82*smoothstep(.19,.8,foam+.19*flow);
 float high=spark(r,vec3(-.67+.29*east,.63,.28-.33*east),171.+126.*east);
 float far=spark(r,vec3(.62-.27*east,.65,-.5),290.-113.*east);
 float shine=lightPatch*(high*(1.-.87*east)+far*(.11+.84*east));
 float arc=exp(-sq((r.y-.61-(.29-.46*east)*r.x+.078*flow)*18.))
  *smoothstep(.12,.44,N.y)*(.15+.85*windowLight)*lightPatch;
 float edge=exp(-sq((c-.22)*26.))*(.3+.7*noise(34.*r.xy));
 // Broken reflections of the skyline and lanterns on the curved shell.
 vec2 cell=vec2(atan(r.x,r.z)*8.,r.y*17.);
 float lights=pow(hash(floor(cell)+seed),9.)*exp(-dot(fract(cell)-.5,fract(cell)-.5)*31.)*(1.-smoothstep(.0,.55,abs(r.y+.14)));
 float sparks=pow(noise(st*19.+tm*.41),27.);
 vec3 amber=tint;
 vec2 streetUV=vec2(.695+.084*east+.207*r.x,.439+.397*r.y-.067*V.y);
 vec3 city=texture2D(panorama,streetUV).rgb;
 float vein=noise(17.*r.xy+tm*.17)+.37*noise(39.*r.xy-tm*.27);
 float flare=spark(r,vec3(.61-1.07*east,.42-.68*east+.27*flow,.93),248.+87.*flow)
   *(.12+.88*lightPatch)*(.33+.67*windowLight);
 float trail=exp(-sq((c-.28-.065*sin(12.*N.y+seed))*17.));
 float caustic=pow(max(0.,-N.y),4.)*exp(-sq((c-.46)*7.));
 float dots=pow(noise(st*9.+seed+tm*.21),19.);
 vec3 env=mix(vec3(.044,.031,.066),mix(vec3(.265,.22,.32),vec3(.17,.44,1.15),night),smoothstep(.1,.74,r.y));
 float silverBand=smoothstep(16.,70.,thick)*(1.-smoothstep(82.,110.,thick));
 float goldBand=smoothstep(84.,131.,thick)*(1.-smoothstep(155.,211.,thick));
 float flicker=noise(r.xy*7.+tm*.12);
 vec3 shell=(rgb*rgb+.036)*(.038+.87*band+.46*rim)*(.12+.93*windowLight)+env*.09;
 shell+=vec3(.54,.72,.97)*silverBand*(.23+.59*vein)+amber*goldBand*(.37+.54*vein);
 shell+=mix(vec3(1.1,1.53,2.2),vec3(1.84,1.29,.91),east)*(arc*.35+shine*2.32+edge*(.12+.38*windowLight));
 shell+=amber*(sun*2.5+energy*(.043+.11*foam+(1.3*rim+band*.43)*flicker*windowLight)*(1.-silver)+lights*2.8+sparks*1.35);
 shell+=city*vec3(1.89,1.32,1.14)*(.83+.55*windowLight+.62*rim);
 shell+=amber*energy*(flare*8.+dots*1.63+trail*vein*vein*2.2*windowLight+caustic*vein*4.1+pow(flicker,5.)*rim*4.);
 shell+=vec3(1.24,.53,.15)*exp(-opening*55.)*step(.001,tear)*2.1;
 // The skyline reflection is interrupted by broad patches of dark sky.
 float horizonGap=smoothstep(-.26,.36,sin(3.*azimuth+seed+.57*flow)+.5*flicker);
 float alpha=.105+.024*(1.-c)+.49*rim*windowLight+.17*band*windowLight+.06*max(0.,N.y)+.29*arc+shine+sun+lights+sparks+.18*edge+.43*trail*windowLight+.43*flare+.2*dots;
 alpha*=.032+.968*intact;
 float filmArc=smoothstep(.19,.66,vein*.64+.25*sin(azimuth*4.-flow+seed)+.21*windowLight);
 float interrupted=(.09+.91*horizonGap)*(.26+.74*filmArc);
 float clearArc=(1.-interrupted)*(1.-smoothstep(.31,.75,c));
 alpha*=1.-clearArc*(1.-min(1.,sun+shine+flare+arc+energy*caustic));
 shell+=amber*energy*(.78*caustic+1.12*flare+1.18*trail*filmArc*windowLight*vein);
 if(tear>0.){
  float retreat=exp(-opening*16.);
  float drops=pow(noise(local.xy*58.+seed),3.);
  shell+=vec3(.28,.56,.81)*retreat*vein+vec3(1.4,2.1,3.)*drops*retreat*3.;
  alpha=max(alpha,retreat*(.36+.64*vein));
 }
 gl_FragColor=vec4(shell,min(.98,alpha));
 }`
}
const ruptures=[],flying=[],floaters=[],dust=[],pool=[]
let releaseBreath=0,held=null,popped=0,litHouses=0,now=0,lastReturn=-1,millAngle=.49,millLast=0
function glass(radius){
 let o=(winter?icePool:pool).pop()
 if(!o){
  let uniforms={panorama,tear:{value:0},tm:clockU,night:nightU,age:{value:0},energy:{value:0},seed:{value:0},tint:{value:V(...tintRGB[0])}}
  const options={...filmShader,uniforms}
  if(winter){
   uniforms.growth={value:0};uniforms.gilt={value:0}
   options.fragmentShader='uniform float growth,gilt;\n'+filmShader.fragmentShader.replace('gl_FragColor=vec4(shell',winterOptics+'gl_FragColor=vec4(shell')
   options.vertexShader='uniform float growth;\n'+filmShader.vertexShader.replace('.008*sin','(1.-growth)*.008*sin')
  }
  o=mesh(art,filmGeometry,new T.ShaderMaterial(options))
  o.onBeforeRender=captureStreet
 }else art.add(o)
 if(winter){
  o.material.uniforms.growth.value=0;o.material.uniforms.gilt.value=0
  o.rotation.set(0,0,0)
 }
 o.material.uniforms.tear.value=0
 o.visible=false
 o.geometry=radius>0&&radius<22?smallFilm:filmGeometry
 o.material.uniforms.seed.value=R(0,30)
 o.material.uniforms.tint.value.set(...tintRGB[0])
 return {o,r:radius,u:o.material.uniforms,hue:0}
}
function recycle(b){
 if(b.charm){b.charm.removeFromParent();b.charm=null}
 if(b.fern){b.fern.removeFromParent();b.fern.material.dispose()}
 b.o.removeFromParent()
 const free=b.u.growth?icePool:pool
 free.push(b.o)
}
function place(b,x,y,z,r,age,energy){
 b.o.visible=true
 b.x=x;b.y=y;b.size=r
 let scale=(focal-z)/focal
 b.o.position.set(x*scale,525+(y-525)*scale,z)
 b.o.scale.setScalar(r*scale)
 b.u.age.value=age;b.u.energy.value=energy
}
function project(v){
 let q=v.project(camera),size=focal*Math.tan(camera.fov*PI/360)
 return {x:q.x*size*camera.aspect,y:525-q.y*size}
}
function screen(x,y){
 let s=innerHeight/(2*focal*Math.tan(camera.fov*PI/360))
 return {x:innerWidth/2+x*s,y:innerHeight/2+(y-525)*s}
}
function target(x,y,unlit=false){
 let best=Infinity,home
 for(let h of houseState){
  if(unlit&&isFinite(h.ignite))continue
  let d=(h.sx-x)**2+((h.sy-y)*(h.sy<y?2.2:1))**2
  if(d<best){home=h;best=d}
 }
 return home
}
scene.updateMatrixWorld();camera.updateMatrixWorld()
for(let h of houseState){
 let p=project(town.localToWorld(V(h.x,h.base+h.h*.66,-h.d+h.b*.5)))
 h.sx=p.x;h.sy=p.y
}
const radiusFor=ms=>23+117*(1-exp(-max(0,ms)/1220))
function inflate(b,ms){
 let r=radiusFor(ms),k=smooth(ms/530)
 place(b,-124+k*(r*.83+7),536+r*.25*k+3*sin(now*2),164+80*k,r,0,k*.76)
 b.o.scale.x*=.78+.22*k
 b.o.scale.z*=.48+.52*k
}
function release(b,dx=0,dy=0){
 releaseBreath=b===held?smooth((now-b.down)*3):0
 if(b===held)b.mine=true
 b.landed=undefined
 releasedPressure=b===held?releaseBreath*fillCheek(now-b.down):0
 exhaleEnd=now
 lastDelivery=null
 delightAt=-10
 b.start=now;b.life=10.8+R(0,2.5)
 b.sx=b.x;b.sy=b.y;b.r=b.size
 if(winter)return launchIce(b,dx,dy)
 // The evening decides where a delivery goes: a calling corner if the
 // bubble is big enough to carry there, otherwise the nearest street.
 aimDelivery(b,dx,dy)
 b.phase=R2(0,tau);b.offsetX=0;b.offsetY=0
 flying.push(b)
 if(flying.length>32){
  const old=flying.findIndex(q=>!q.giant&&!q.wait)
  recycle(flying.splice(old,1)[0])
 }
 return b
}
function blow(ms=740){
 let b=glass(0)
 b.mine=true
 if(!winter){tintBubble(b,pickedHue);dressBubble(b)}
 inflate(b,max(0,Number(ms)||0))
 release(b)
 return flying.length-1
}
function drift(b,t){
 // A delivery that reaches its street waits there, bobbing, to be touched.
 const stay=(b.mine||b.wait)&&!winter
 let a=sat((t-b.start)/b.life),k=1-(1-a)**2.8
 if(stay)a=min(a,.955),k=1-(1-a)**2.8
 const bob=stay&&t-b.start>b.life*.955?t-b.start-b.life*.955:0
 let x=mix(b.sx,b.endX,k)+sin(PI*a)*29+26*sin(9*a+b.phase)*sin(PI*a)+b.offsetX+5*sin(bob*2.1)
 let y=mix(b.sy,b.endY,k)-74*sin(PI*k)+sin(a*13)*24+b.offsetY+7*sin(bob*1.6)
 place(b,x,y,245+126*sin(PI*a),b.r*(1-.32*a)*(1-.82*smooth((a-.969)/.031)),a,.48+.52*smooth(a*4))
}
// Water beads collect along the retreating lip, then fall into the
// golden shower. Keep their shape and material separate from the motes.
const spray=new T.InstancedMesh(beadGeo,mat(0x96c3ee,.16,.27,{emissive:0x93b9da}),1024)
spray.frustumCulled=false
art.add(spray)
const dustMesh=new T.InstancedMesh(dotGeo,basic(C(0xffa323).multiplyScalar(6)),1024)
dustMesh.frustumCulled=false
art.add(dustMesh)
const shards=new T.InstancedMesh(new T.OctahedronGeometry(1),mat(0x9edfff,.21,.24,{emissive:0x4d95b6}),1024)
shards.frustumCulled=false
art.add(shards)
function glitter(x,y,h,n,radius=0){
 for(let i=0;i<n;i++){
  let a=R(0,tau),r=R(15,88)
  // The rim beads inherit a portion of the radius and fall away
  // from the remaining film. The finer motes converge on the window.
  const bead=radius>0&&i%3===0
  const edge=bead?radius:0
  if(bead)r*=.34
  dust.push({x,y,edge,a,bead,dx:r*cos(a),dy:r*sin(a),ex:h.sx+R(-15,15),ey:h.sy+R(-6,19),
   born:now,time:R(.72,1.51),size:.58+3.45*rnd()**2.15})
 }
 if(dust.length>1024)dust.splice(0,dust.length-1024)
}
function pop(index=0){
 if(!Number.isInteger(index)||!flying[index])return false
 if(winter&&flying[index].frozen)return false
 if(flying[index].giant)return touchGiant(flying[index])
 let b=flying.splice(index,1)[0]
 let h=target(max(-67,b.x),b.y+35)
 b.burst=now
 ruptures.push(b)
 lastDelivery={x:b.x,y:b.y}
 delightAt=now
 popped++
 glitter(b.x,b.y,h,Math.round(45+b.r*.46),b.size)
 if(winter){
  for(let p of dust)if(p.born===now&&!p.winter){
   p.ex=b.x+R(-128,128);p.ey=b.y+R(48,181)
   p.winter=true;p.shard=b.u.growth.value>.08&&rnd()<.7
   if(p.shard){p.size*=1.83;p.bead=false;p.dx*=1.55;p.dy*=1.55}
  }
 }else{
  if(b===ev.first)ev.first=null
  // A bubble stamped with a treasure draws that treasure's shape in light.
  if(b.stamp>=0)shapeBurst(b.x,b.y,treasureShape[b.stamp],{size:34+b.r*.5,color:tintColor(b.hue),n:Math.round(36+b.r*.25)})
  deliver(b,h)
 }
 return true
}
function reply(i,start){
 const arm=children[i]
 for(let j=0;j<7;j++){
  const born=start+j*.255
  floaters.push({b:glass(R(6,13)),born,life:R(6,9),reply:true,arm})
 }
}
function animateChildren(){
 const round=Math.floor((now-4.5)/10.5),start=4.5+round*10.5
 if(!festival&&round>lastReturn){
  lastReturn=round
  reply(round%3,start)
 }
 for(let i=0;i<children.length;i++){
  const arm=children[i],head=arm.userData.face
  const t=now-start
  const blowing=i===round%3?1-smooth((t-1.65)/1.42):0
  const poised=i===(round+1)%3?smooth((t-9.26)/1.24):0
  const amount=blowing+poised
  arm.rotation.x=mix(.98+.21*sin(now*1.53+i),.014,amount)
  arm.rotation.z=mix(.24*sin(now+i),.015,amount)
  const joy=gauss((now-delightAt-.56-.19*i)/.91)
  const wave=(.5+.5*sin(now*1.7-i*2.8))**3
  const reach=head.userData.reach
  const stretch=max(joy,(i===1?.86:.55)*wave,amount*.27)
  const hips=head.userData.hips
  hips.rotation.z=[.049,-.083,.071][i]+.033*sin(now*1.32+i*3.7)-.078*amount-.071*joy
  hips.rotation.x=.048*sin(now*1.96+i)+amount*.096-joy*.078
  hips.rotation.y=.092*sin(now*1.23+i*1.83)+joy*(i-1)*.14
  reach.rotation.x=-stretch*(2.14+.19*i)
  reach.rotation.z=stretch*(.56+.28*sin(now*5+i))
  reach.userData.palm.rotation.z=.114*sin(1.47*now+i)+stretch*.26*sin(now*6.21-i)
  reach.userData.palm.rotation.y=.16*i-.13+.28*stretch*sin(4.2*now+i)
  head.userData.speak(amount,joy,now)
  const blink=gauss(((now+i*1.38)%4.27-1.76)/.109)
  for(const socket of head.userData.eyes)socket.scale.y=(1-.89*blink)*(1-.22*joy-.17*amount)
  head.position.y=head.userData.restHeight+.14*sin(now*2.6+i)+joy*.28-.24*amount
  head.rotation.z=.093*sin(now*1.27+i)*(1-amount)
  head.rotation.x=mix(-.65+.079*cos(now*1.22+i)-.059*joy,-.69,amount)
  head.rotation.y=mix(.25*sin(now*.95+i),0,amount)
 }
}
function updateTown(){
 let dirty=false
 let repaint=false
 for(let h of houseState){
  const k=h.id*4,floor=h.ember?EMBER:0
  if(h.ignite<=now&&h.level<1){
   if(!h.on){h.on=true;h.fade=undefined;litHouses++}
   h.level=max(.001,floor,smooth((now-h.ignite)/.69))
   litData[k]=Math.round(h.level*255)
   dirty=true
  }else if(h.fade<=now&&!h.on){
   // Tonight's light rises into the sky; the ember stays in the window.
   h.level=max(floor,min(h.level,1-smooth((now-h.fade)/.7)))
   if(h.level<=floor)h.fade=undefined
   litData[k]=Math.round(h.level*255)
   dirty=true
  }else if(!h.on&&h.fade===undefined&&h.level<floor){
   // A street lit by the child keeps a small ember from now on.
   h.level=floor;litData[k]=Math.round(h.level*255);dirty=true
  }
  if(h.paintAt<=now){
   if(h.paintHue!==h.hue){
    litData[k+2]=h.hue;litData[k+1]=h.hue=h.paintHue;litData[k+3]=0
    h.blendAt=h.paintAt
   }
   h.paintAt=Infinity
  }
  if(h.blendAt!==undefined){
   const a=smooth((now-h.blendAt)/.8)
   litData[k+3]=Math.round(a*255);repaint=true
   if(a>=1)h.blendAt=undefined
  }
 }
 if(dirty){poolUpdate();reflectUpdate()}
 if(dirty||repaint)houseLights.needsUpdate=true
 animateChildren()
 updateStreetAnimation()
}
function updateStreetAnimation(){
 bridgeTraffic(now)
 // The mill turns faster for a while after its corner wakes.
 millAngle+=max(0,min(.2,now-millLast))*(.34+1.9*millBoost);millLast=now
 for(let o of sails)o.rotation.z=millAngle
 let count=0,drops=0,chips=0
 for(let i=dust.length-1;i>=0;i--){
  let p=dust[i],a=(now-p.born)/p.time
  if(a>=1){dust.splice(i,1);continue}
  let v=smooth(a),d=sin(PI*sqrt(a)),x=mix(p.x,p.ex,v)+p.dx*d,y=mix(p.y,p.ey,v)+p.dy*d-37*sin(a*PI)
  let r=p.size*(1-a*.64)
  if(p.bead){
   // Move radially from the same off-centre puncture used by the film.
   // Stop the front at the sphere and release the bead along its tangent.
   const dx=cos(p.a),dy=sin(p.a),axis=tearX*dx+tearY*dy
   const stop=sqrt(1-tearX**2-tearY**2+axis*axis)-axis
   const front=(now-p.born)*tearRate/tearDuration,travel=min(front,stop)
   const free=max(0,front-stop)*tearDuration/tearRate
   const blend=smooth(free/(p.time-tearDuration*stop/tearRate))
   // Project the curved front to the same screen coordinates as the
   // film. A flat circle misses the rim on off-axis bubbles.
   const u=tearX+travel*dx,v=tearY+travel*dy
   const zoom=1/(1-p.edge*sqrt(max(0,1-u*u-v*v))/focal)
   x=mix((p.x+p.edge*u)*zoom+p.dx*free*2.3,p.ex,blend)
   y=mix(525+(p.y-525+p.edge*v)*zoom+p.dy*free*1.7+161*free*free,p.ey,blend)
   r*=.74+.29*sin(p.dx)**2
   const size=r*.82,h=1+min(.9,free*3.5)
   spray.setMatrixAt(drops++,new T.Matrix4().makeScale(size,size*h,size).setPosition(x*.75,525+(y-525)*.75,370))
   continue
  }
  const flicker=.53+.42*sin(p.dx*2+a*15)
  if(p.shard){
   const spin=new T.Euler(p.a+a*13,a*22+p.dy,a*11+p.dx)
   const size=V(r*(1.64+.7*cos(p.a)),r*.71,r*.52)
   shards.setMatrixAt(chips,new T.Matrix4().makeRotationFromEuler(spin).scale(size).setPosition(x*.784,525+(y-525)*.784,320))
   shards.setColorAt(chips++,C(0xcaf2ff).multiplyScalar(.37+.63*flicker**2))
   continue
  }
  dustMesh.setColorAt(count,C(0xffecd0).lerp(C(0x9bd4ff),flicker**4).multiplyScalar(.24+1.7*flicker))
  const stretch=1+.011*Math.hypot(p.dx,p.dy)*(1-a)
  dustMesh.setMatrixAt(count++,new T.Matrix4().makeRotationZ(Math.atan2(p.dy-18,p.dx)).scale(V(r*stretch,r,r)).setPosition(x*.784,525+(y-525)*.784,320))
 }
 shards.count=chips
 if(chips)shards.instanceMatrix.needsUpdate=shards.instanceColor.needsUpdate=true
 spray.count=drops
 if(drops)spray.instanceMatrix.needsUpdate=true
 if(count)dustMesh.instanceColor.needsUpdate=true
 dustMesh.count=count;dustMesh.instanceMatrix.needsUpdate=true
}
function updateFilm(){
 for(let i=ruptures.length-1;i>=0;i--){
  let b=ruptures[i],a=(now-b.burst)/tearDuration
  if(a>=1){recycle(b);ruptures.splice(i,1)}
  else b.u.tear.value=a
 }
 let light=0
 if(held){
  if(held.giant)inflateGiant(held,(now-held.down)*1000)
  else inflate(held,(now-held.down)*1000)
  light=held.size*337
 }
 if(winter){updateIce();glow.intensity=light*.48;return}
 for(let i=flying.length-1;i>=0;i--){
  let b=flying[i]
  if(b.giant){if(b.drag){b.drag=false}flowGiant(b);continue}
  if(!b.drag)drift(b,now)
  if(b.wait)continue
  if(b.mine&&now-b.start>=b.life*.955&&!b.drag){arrive(b);continue}
  if(now-b.start>=b.life&&!b.drag){
   // The depleted film retracts into a small fan of droplets.
   glitter(b.x,b.y,{sx:b.x,sy:b.y+52},18)
   recycle(b);flying.splice(i,1)
   continue
  }
  if(b.x<214)light=max(light,b.size*210*sat(1-b.x/245))
 }
 glow.intensity=light
 for(let i=floaters.length-1;i>=0;i--){
  let f=floaters[i]
  if(f.reply&&now>=f.born&&f.x===undefined){
   const tip=project(f.arm.localToWorld(replyRing.clone()))
   f.x=tip.x;f.y=tip.y
  }
  const {b,x,y,born,life,reply}=f,a=(now-born)/life
  b.o.visible=a>=0
  if(a<0)continue
  if(a>=1){
   recycle(b);floaters.splice(i,1);continue
  }
  place(b,reply?mix(x,-118,a)+12*sin(a*12):x+441*a+19*sin(a*11),reply?mix(y,545,a)-123*sin(PI*a):y+230*a+24*sin(8*a),
   285,b.r*min(1,10*a,8*(1-a)),a,.24+.36*sin(a*PI))
 }
 if(floaters.filter(f=>!f.reply).length<10)floaters.push({b:glass(R(5,17)),x:-104,y:535,born:now,life:R(5,9)})
}
for(let i=0;i<10;i++)floaters.push({b:glass(R(6,21)),x:-96,y:542+R(-31,31),born:-i*.57+.17*sin(i*1.74),life:7})

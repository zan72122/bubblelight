// Sweep faceted ice needles along great circles. Time is distance from
// the nucleation point, including the length travelled on the parent branch.
const frostShapes=[]
function fernShell(variant){
 if(frostShapes[variant])return frostShapes[variant]
 const saved=seed
 seed=28222+variant*799
 const positions=[],arrival=[],indices=[],facets=[]
 function branch(point,direction,length,width,time,duration,order){
  let n=Math.ceil(length*19),offset=positions.length/3
  const side=V().crossVectors(point,direction).normalize()
  const arc=t=>point.clone().multiplyScalar(cos(t*length)).addScaledVector(direction,sin(t*length))
  const shade=R(.28,1.06)
  for(let j=0;j<=n;j++){
   let t=j/n,p=arc(t),r=width*(1-.94*t**2)
   for(let k=0;k<4;k++){
    let a=k*PI/2
    positions.push(...p.clone().multiplyScalar(1.004+r*sin(a)).addScaledVector(side,r*cos(a)).toArray())
    arrival.push(time+duration*t)
    facets.push(shade*[.17,1.51,.74,.04][k])
    if(j){
     let i=offset+4*j+k,l=offset+4*j+(k+1)%4
     indices.push(i-4,l-4,i,i,l-4,l)
    }
   }
  }
  if(!order)return
  const pairs=Math.round(length*(order===2?14:17))
  for(let j=1;j<pairs;j++){
   let t=(j+R(-.24,.24))/pairs
   const p=arc(t),axis=V().crossVectors(side,p)
   const len=length*(.16+.23*sin(PI*t))*(1-.68*t)*R(.62,1.34)
   for(const sign of [-1,1]){
    let a=sign*R(.79,1.11)
    const v=axis.clone().multiplyScalar(cos(a)).addScaledVector(side,sin(a))
    branch(p,v,len*R(.79,1.2),width*.59,time+t*duration,duration*(len/length)*1.21,order-1)
   }
  }
 }
 // Alternate large feather sprays and small six-armed crystals in the gaps.
 for(let j=0;j<(variant===3?6:8);j++){
  const a=1.88+j*2.4+R(-.12,.12),z=R(.14,.39),k=sqrt(1-z*z)
  const p=V(k*cos(a),k*sin(a),z),across=V(-sin(a),cos(a),0)
  const inward=V().crossVectors(p,across)
  const lean=R(-.56,.56),len=j===0?1.57:R(.81,1.32)
  const axis=inward.multiplyScalar(cos(lean)).addScaledVector(across,sin(lean))
  branch(p,axis,len,variant===3?.041:.016,j*.069,.47,variant===3?1:2)
 }
 for(let j=0;j<(variant===3?0:11);j++){
  const a=j*2.4,r=R(.21,.91)
  const p=V(r*cos(a),r*sin(a),sqrt(1-r*r))
  const u=V(-sin(a),cos(a),0),v=V().crossVectors(p,u)
  const start=R(.31,.75),len=R(.1,.28)
  for(let k=0;k<6;k++)branch(p,u.clone().multiplyScalar(cos(k*PI/3)).addScaledVector(v,sin(k*PI/3)),len,.009,start,.19,1)
 }
 seed=saved
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('arrival',new T.Float32BufferAttribute(arrival,1))
 g.setAttribute('facet',new T.Float32BufferAttribute(facets,1))
 g.setIndex(indices)
 return frostShapes[variant]=g
}
function crystal(b){
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
  uniforms:{growth:b.u.growth,tm:clockU,tear:b.u.tear},
  vertexShader:`attribute float arrival,facet;varying float born,shine;varying vec3 q;
  void main(){q=position;born=arrival;shine=facet;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
  fragmentShader:`varying float born,shine;varying vec3 q;uniform float growth,tm,tear;
  void main(){
   float age=growth-born;
   if(age<0.||length(q.xy-vec2(-.31,.24))<tear*1.55)discard;
   float edge=exp(-age*38.);
   float glint=pow(.5+.5*sin(21.*q.x+14.*q.y+tm*2.8),13.);
   vec3 c=mix(vec3(.067,.219,.48),vec3(1.56,1.94,2.4),shine);
   c+=vec3(2.3,1.71,.94)*(edge+.7*glint)*shine;
   gl_FragColor=vec4(c,.92*smoothstep(0.,.019,age));
  }`})
 m.forceSinglePass=true
 b.fern=mesh(b.o,fernShell(Math.floor(b.u.seed.value)%3),m)
 b.fern.renderOrder=2
}
const winterOptics=`
 float snow=noise(local.xy*65.+seed);
 float frost=pow(growth,2.);
 float pearl=pow(c,2.)*.041+rim*.48+band*.36;
 float gold=pow(max(0.,dot(N,normalize(vec3(.77,.51,.28)))),24.)
  +.74*pow(max(0.,dot(N,normalize(vec3(-.58,-.74,.29)))),19.);
 float edgeFire=gold*(.26+.67*band+.52*trail)*(vein+.42);
 float skyStripe=exp(-sq((r.y-.58+.11*sin(8.*r.x+foam))*11.));
 vec3 ice=mix(vec3(.008,.029,.086),vec3(.048,.132,.31),foam);
 ice+=vec3(1.,.84,.63)*(sun*.75+shine*2.3+flare*2.4+pow(snow,16.)*frost);
 ice+=vec3(.76,.91,1.)*(edge*.85+vein*trail*.51+arc*.37);
 ice+=city*(.054+.16*rim)+rgb*rgb*(.09+pearl*.89);
 ice+=vec3(.031,.074,.17)*frost*(.7+snow);
 ice+=vec3(1.,.462,.117)*edgeFire*3.9+vec3(.31,.42,.91)*skyStripe*vein*.41;
 ice+=vec3(1.6,1.85,2.)*step(.001,tear)*exp(-opening*42.);
 // The morning sun catches each ice bubble in turn.
 ice+=vec3(1.,.64,.2)*gilt*(.55+1.9*rim+1.3*band+.8*vein);
 shell=ice;
 alpha=.39+.18*foam+pearl+edgeFire+.29*arc+shine+sun+.52*trail+.58*flare+frost*.69+gilt*(.25+.4*rim);
`

function launchIce(b,dx,dy){
 b.directed=!!(dx||dy);b.life=32;b.phase=R(0,tau)
 b.endX=min(525,max(67,dx?b.x+dx:R(111,491)))
 b.endY=min(810,max(147,dy?b.y+dy:R(248,505)))
 b.updated=now
 crystal(b)
 flying.push(b)
 if(flying.length>32)recycle(flying.shift())
 return b
}
function aimIce(b){
 b.sx=b.endX=b.x;b.sy=b.endY=b.y;b.aim=true
 if(b.frozen)beginDescent(b,now)
}
// Convert an actual position in town to the same perspective coordinates
// used by place(). The last point of a descent is on the roof or river.
function iceProjection(x,y,d){
 const c=cos(valley.rotation.x),s=sin(valley.rotation.x)
 const depth=c*d-s*(y-308),scale=focal/depth
 return {x:x*scale,y:525-((y-308)*c+s*d)*scale,z:focal-depth*5,scale}
}
function iceTarget(b){
 const radius=5.7+.04*b.r
 let best=Infinity,d
 for(let k=571;k<=1290;k+=5){
  const p=iceProjection(river(k),-5,k)
  let dist=((b.x-p.x)/p.scale)**2+((b.y-p.y)/p.scale)**2
  if(dist<best){best=dist;d=k}
 }
 // A finger chooses the channel. Idle snow globes stay in the garden.
 if((b.aim||b.directed)&&best<62**2){
  const bridge=d<847?812:1320
  d=min(d,bridge-92)
  const r=min(radius,7.42)
  return {x:river(d),y:r-5,d,r,bridge}
 }
 if(b.aim||b.directed){
  let roof
  best=Infinity
  for(const h of houseState){
   const [x,y,z]=h.ridge
   const loc=iceProjection(x,y,-z)
   let dist=Math.hypot((b.x-loc.x)/loc.scale,(b.y-loc.y)/loc.scale-14)
   if(dist<best&&dist<47&&loc.y<988){
    best=dist;roof={x,y:y+radius*.78,d:-z,r:radius,roof:true}
   }
  }
  if(roof)return roof
 }
 // The child's own bubbles build the snowman first.
 if(snowmanWants(b)){snowman.reserved++;return snowmanSite(b,radius)}
 // Reserve a hollow on the bank even if several bubbles land together.
 const n=gardenSlot++%22
 d=576+Math.floor(n/5)*22+3*sin(n*8.1)
 return {x:147+(n%5)*20+(Math.floor(n/5)%2)*8+2*cos(n),y:radius*.82,d,r:radius}
}
let gardenSlot=0
function beginDescent(b,t){
 b.fall=t;b.land=t+4.15;b.site=iceTarget(b)
 b.origin={x:b.x,y:b.y,z:b.o.position.z,r:b.size}
}
function ground(b){
 const s=b.site
 const p=iceProjection(s.x,s.y,s.d)
 place(b,p.x,p.y,p.z,s.r*p.scale,.38,1)
}
function landIce(b){
 const s=b.site
 if(s.bridge)sliding.push(b)
 else if(s.snow){
  snowman.reserved--
  resting.push(b)
  snowmanLand(b)
 }else{
  for(const o of resting){
   const {x,y,d,r}=o.site,distance=(r+s.r)*.93
   const h2=distance**2-(x-s.x)**2-(d-s.d)**2
   if(h2>0)s.y=max(s.y,y+sqrt(h2))
  }
  ground(b)
  resting.push(b)
  if(resting.length>60){
   const old=resting.findIndex(o=>!o.snowman)
   recycle(resting.splice(old,1)[0])
  }
 }
 persist()
 b.o.geometry=smallFilm
 b.fern.geometry=fernShell(3)
}
function icePosition(b,t){
 const age=t-b.start,k=smooth(age/7.4)
 return {x:mix(b.sx,b.endX,k)+17*(sin(age*1.01+b.phase)-sin(b.phase))*sin(PI*k),
  y:mix(b.sy,b.endY,k)-45*sin(PI*k)}
}
function cool(b){
 const ice=b.u.growth
 let t=b.updated
 // Midpoint integration keeps a long gap between frames from skipping
 // the freezing instant, even when the bubble rises through colder air.
 while(!b.frozen&&t<now){
  const dt=min(.12,now-t)
  const y=b.drag||b.aim?b.y:icePosition(b,t+dt*.5).y
  const span=(3.4+.058*b.r)*(.67+.65*sat(y/1050))
  const step=min(dt,(1-ice.value)*span)
  ice.value=min(1,ice.value+step/span)
  t+=step
  if(ice.value>.999999)b.frozen=true
 }
 if(!b.drag){
  const p=b.aim?b:icePosition(b,t)
  place(b,p.x,p.y,258,b.r,min(.38,(t-b.start)*.038),1)
 }
 b.updated=now
 if(b.frozen){ice.value=1;beginDescent(b,t)}
}
function updateIce(){
 // Small wind-borne bubbles continue to freeze when left alone.
 if(now>=nextSnow&&flying.length<12){
  nextSnow=now+R(5,8)
  const b=glass(R(19,47))
  place(b,-106,530,180,b.r,0,.8)
  Object.assign(b,{sx:b.x,sy:b.y,start:now})
  launchIce(b)
 }
 const moving=sliding.length,latest=resting.at(-1)
 for(const b of [...flying]){
  if(!b.frozen)cool(b)
  if(!b.frozen||b.drag)continue
  const q=sat((now-b.fall)/(b.land-b.fall)),k=smooth(q)
  const s=b.site,p=iceProjection(s.x,s.y,s.d),o=b.origin
  place(b,mix(o.x,p.x,k)+sin(q*tau)*34*sin(q*PI),mix(o.y,p.y,k)-36*sin(q*PI),
   mix(o.z,p.z,k*k),mix(o.r,p.scale*s.r,k),.38,1)
  if(q>=1){
   flying.splice(flying.indexOf(b),1)
   landIce(b)
  }
 }
 for(const b of [...sliding]){
  const s=b.site
  const t=now-b.land,distance=52*t-18*(1-exp(-2.9*t))
  s.startD??=s.d
  s.d=s.startD+distance;s.x=river(s.d)
  b.o.rotation.x=distance/s.r
  ground(b)
  if(s.d>s.bridge+30){
   throughBridge++;progress.bridge++;persist()
   sliding.splice(sliding.indexOf(b),1);recycle(b)
  }
 }
 if(moving||sliding.length||latest!==resting.at(-1))contactShadows()
}
// Small contact shadows are evaluated in town coordinates, not on screen.
function contactShadows(){
 const {data,width,height}=snowShade.image
 data.fill(0)
 for(const b of [...resting,...sliding]){
  const {x,r,d}=b.site
  let u=(x+480)/3,v=d/3
  for(let j=max(0,Math.floor(v-r));j<min(v+r,height);j++){
   for(let i=max(0,Math.floor(u-r));i<min(u+r,width);i++){
    const a=(i+.5-u)*3/r,c=(j+.5-v)*3/r
    const k=j*width+i
    const shadow=197*exp(-1.9*(a*a+c*c))+82*exp(-((a+.52)**2+(c+.93)**2*.61))
    data[k]=max(data[k],min(255,shadow))
   }
  }
 }
 snowShade.needsUpdate=true
}
function iceState(){
 const info=b=>({...screen(b.x,b.y),depth:b.site.d,bridge:b.site.bridge,roof:!!b.site.roof})
 return {settled:resting.length,sliding:sliding.length,throughBridge,
  onSnow:resting.map(info),onRiver:sliding.map(info),shards:dust.filter(p=>p.shard).length}
}

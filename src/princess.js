// Local portrait coordinates run downward. The head and wand share the breathing rig.
const body=group(art,-322,284,0)
const head=group(body)
head.rotation.set(-.126,1.03,.263,'ZYX')
const gold=mat(0xe29a44,.28,.77),pearl=mat(0xffefd1,.24,.31),gem=mat(0x38869b,.21,.63)
const skin=mat(0xe8ae91,.69), blush=mat(0xa8614c,.73),crease=mat(0x793632),dark=mat(0x281517)
const hairbase=mat(0x8b471c), brow=mat(0x76573d,.87)
const faceMat=mat(0xffffff,.63,0,{vertexColors:true})
const bodySkin=faceMat.clone(),earSkin=faceMat.clone()
earSkin.side=T.DoubleSide
const satin=mat(0x666581,.49,.1),silk=mat(0x877e96,.64,.035),lace=mat(0xffebd6,.42,.14)
const suede=mat(0x36436a)
// Pigment follows the undeformed cheek. The fine relief perturbs the
// reflection, while diffuse light wraps farther around in the red channel.
const skinBreath={value:0},hairSwing={value:0}
faceMat.defines={...faceMat.defines,REST_SKIN:1}
for(const m of [faceMat,skin,blush,bodySkin,earSkin]){
 m.onBeforeCompile=prog=>{
  prog.uniforms.dusk=nightU
  prog.uniforms.purse=skinBreath
  prog.uniforms.region={value:m===faceMat?1:m===earSkin?2:0}
  prog.vertexShader=`
   varying vec3 tissue;
   #ifdef REST_SKIN
   attribute vec3 restSkin,softNormal;
   varying vec3 softN;
   varying vec2 vermilion;
   #endif
  `+prog.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   #ifdef REST_SKIN
   tissue=restSkin;vermilion=uv;
   softN=normalMatrix*softNormal;
   #else
   tissue=position;
   #endif`)
  prog.fragmentShader=`uniform float region,dusk,purse;
   varying vec3 tissue;
   #ifdef REST_SKIN
   varying vec3 softN;
   varying vec2 vermilion;
   #endif
   ${noiseGL}
   float patchAt(vec2 p,vec2 centre,vec2 extent){
    vec2 delta=(p-centre)/extent;
    return exp(-dot(delta,delta));
   }
   // Sparse, irregular islands of pigment with a soft edge.
   float pigment(vec2 p){
    vec2 cell=floor(p);
    vec2 q=fract(p)-.5+.45*(vec2(hash(cell),hash(cell+13.))-.5);
    float size=hash(cell+47.);
    return smoothstep(.58,.99,size)*(1.-smoothstep(.026,.12+.13*hash(cell-17.),length(q)));
   }
  `+prog.fragmentShader.replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   #ifdef REST_SKIN
    vec3 detailN=normal;
    float mouth=patchAt(tissue.xy,vec2(0.,117.),vec2(38.,19.));
    normal=normalize(mix(normal,normalize(softN),.46-.32*mouth));
   #endif
  `).replace('#include <opaque_fragment>',`
   vec3 N=normalize(normal),V=normalize(vViewPosition);
   vec2 st=vec2(tissue.x-.19*tissue.z,tissue.y+.13*tissue.z);
   float pore=noise(st*.78)-.5;
   float flush=noise(st*.117)-.5;
   float depthTint=noise(st*.041+flush*.42)-.5;
   vec3 broad=N;
   #ifdef REST_SKIN
    broad=normalize(mix(softN,N,.41));
   #endif
   float key=dot(broad,normalize(vec3(.94,.36,.27)));
   vec3 wrap=clamp((key+vec3(.68,.56,.51))/vec3(1.68,1.56,1.51),0.,1.);
   vec3 scatter=vec3(.089,.082,.135)+vec3(.39,.33,.31)*wrap;
   scatter+=vec3(.021,.079,.23)*max(0.,broad.y);
   scatter*=mix(vec3(1.08,1.04,1.),vec3(.75,.87,1.14),dusk);
   outgoingLight=mix(outgoingLight,scatter*diffuseColor.rgb,.56)*.79;
   float grazing=pow(clamp(1.-abs(dot(N,V)),0.,1.),2.5);
   outgoingLight+=vec3(.58,.27,.114)*grazing*smoothstep(.38,.98,broad.x);
   outgoingLight*=1.+.034*pore+.04*flush+.045*depthTint;
   #ifdef REST_SKIN
    // The two broad sources have different visibility. Sky reaches
    // upward-facing planes, stone and fabric return light under the jaw.
    float below=smoothstep(62.,155.,tissue.y);
    float neck=clamp(-vermilion.y,0.,1.);
    float up=dot(broad,normalize(vec3(-.39,.85,.38)));
    float down=dot(broad,normalize(vec3(.12,-.83,.54)));
    float indirect=smoothstep(-.5,.96,down);
    float occlusion=1.-smoothstep(82.,140.,tissue.z);
    vec3 skyFill=vec3(.008,.017,.044)*(.51+.49*dusk)*smoothstep(-.14,.93,up);
    vec3 stone=vec3(.077,.029,.015)*(.53+.4*dusk+.23*purse);
    float throat=below*(.23+.77*occlusion)*(1.-neck*.28);
    outgoingLight+=skyFill*(.32+.68*(1.-occlusion))+
     stone*throat*(.41+.59*indirect);
   #endif
   vec3 plain=outgoingLight;
   if(region==1. && tissue.z>60.){
    vec2 p=vec2(abs(tissue.x),tissue.y);
    float cheek=patchAt(p,vec2(69.,58.-.32*(p.x-69.)),vec2(39.,30.));
    float tip=patchAt(p,vec2(5.,75.),vec2(19.,13.));
    float eye=patchAt(p,vec2(47.,29.),vec2(29.,9.));
    float jaw=patchAt(p,vec2(51.,141.),vec2(67.,38.));
    float lip=0.;
    #ifdef REST_SKIN
     lip=max(0.,vermilion.y)*smoothstep(115.,121.,p.y)*(1.-vermilion.x);
    #endif
    float blood=.68*flush+.66*depthTint+.6*(noise(st*.297)-.5);
    float freckles=pigment(st*.128)+.52*pigment(st*.218+11.);
    float fine=noise(st*.43+depthTint)-.5;
    float dent=smoothstep(.58,.93,pore+.5);
    float skinZone=smoothstep(60.,98.,tissue.z);
    vec3 tint=vec3(.048,-.128,-.149)*blood*(.47+cheek+tip+.28*jaw);
    tint+=eye*vec3(-.095,-.07,.11)+jaw*vec3(.016,.041,.051);
    // Reflected light beneath the nose and the thin, cooler skin of the orbit.
    float alar=patchAt(p,vec2(20.,83.),vec2(22.,12.));
    float nostril=patchAt(p,vec2(16.,84.+.14*(p.x-16.)+.042*(p.x-16.)*(p.x-16.)),vec2(8.2,3.18));
    float wing=patchAt(p,vec2(16.,88.),vec2(24.,11.))*(1.-nostril);
    // Reduce the sharp glancing highlight as the wing rolls away.
    outgoingLight=mix(outgoingLight,scatter*diffuseColor.rgb*.87,.47*alar);
    outgoingLight*=1.-.25*nostril;
    // Keep the nostril separate from the curved edge of the ala.
    float fold=patchAt(p,vec2(33.-.32*(p.y-74.),74.),vec2(3.2,9.3));
    outgoingLight*=1.-.23*fold;
    float orbit=patchAt(p,vec2(66.,27.),vec2(42.,19.));
    outgoingLight+=vec3(.053,.021,.009)*wing+vec3(.004,.007,.011)*orbit;
    tint-=vec3(.36,.46,.49)*freckles*(.13+.86*cheek+.38*tip);
    tint+=vec3(.042*fine-.048*dent);
    outgoingLight*=1.+skinZone*tint;
    vec2 grain=vec2(pore,noise(st*.83+18.)-.5);
    vec3 plane=N;
    #ifdef REST_SKIN
    plane=mix(detailN,N,.35);
    #endif
    vec3 reflectionN=normalize(plane+vec3(grain*(.18+.105*cheek),0.));
    float gloss=clamp(dot(reflectionN,normalize(vec3(.44,.29,1.))),0.,1.);
    float light=clamp(dot(reflectionN,normalize(vec3(-.03,.62,1.))),0.,1.);
    // Soft bounce from the neck and the changing light in the hoop.
    float bounce=patchAt(p,vec2(33.,152.),vec2(70.,42.));
    outgoingLight+=vec3(.028,.011,.005)*bounce*(.62+purse*.54)*skinZone;
    // Wide skylight along the cheekbone falls off before the hollow
    // beside the mouth. Warm light returns from the wand from below.
    float ridge=patchAt(p,vec2(76.,55.-.27*(p.x-76.)),vec2(39.,20.));
    float underEye=patchAt(p,vec2(55.,39.+.19*(p.x-55.)),vec2(27.,10.));
    outgoingLight*=1.-underEye*vec3(.064,.11,.124)*purse;
    float hollow=patchAt(p,vec2(88.,87.-.55*(p.x-93.)),vec2(35.,25.));
    float temple=patchAt(p,vec2(98.,-23.),vec2(36.,39.));
    float forehead=patchAt(p,vec2(19.,-47.),vec2(47.,29.));
    float oil=.061+ridge*.27+tip*.38+eye*.14+forehead*.39;
    float socket=patchAt(p,vec2(47.,34.+.23*(p.x-47.)),vec2(23.,8.));
    outgoingLight*=1.-socket*vec3(.122,.094,.046);
    outgoingLight*=1.-.16*temple-.075*hollow+.028*ridge+.093*depthTint;
    outgoingLight+=vec3(.004,.011,.022)*ridge*skinZone*(.78+dusk*.37)*(.5+.5*max(0.,plane.y));
    outgoingLight+=vec3(.021,.008,.004)*jaw*skinZone*(.36+.82*purse)*max(0.,-N.y);
    // The small hollow above the corner deepens between the inflated
    // cheek and the rim of the lips. Keep the warm bounce on the pad.
    float corner=patchAt(p,vec2(40.+.37*(p.y-106.),106.),vec2(8.,13.));
    float pad=patchAt(p,vec2(61.,97.-.36*(p.x-61.)),vec2(24.,20.));
    outgoingLight*=1.-corner*(.084+.155*purse);
    outgoingLight+=vec3(.022,.008,.004)*pad*purse*(.28+.72*max(0.,N.y));
    outgoingLight*=1.+cheek*vec3(.039,-.069,-.082)+purse*cheek*vec3(.026,-.034,-.051);
    outgoingLight+=skinZone*oil*(vec3(.091,.078,.076)*pow(gloss,23.)+
      vec3(.047,.072,.114)*pow(light,14.))*(.86+1.17*fine-.39*dent)*(1.-underEye*.58);
    float furrow=noise(vec2(tissue.x*.51*(1.+(p.y-118.)*.016),p.y*.098));
    furrow=.69*furrow+.31*noise(st*1.27);
    float moist=clamp(dot(reflectionN,normalize(vec3(.71,.46,.97))),0.,1.);
    outgoingLight+=vec3(1.,.72,.54)*lip*pow(moist,6.)*smoothstep(.48,.79,furrow)*.24;
    outgoingLight*=1.+lip*(furrow-.5)*.38;
    #ifdef REST_SKIN
     float wetEdge=patchAt(p,vec2(7.,123.+purse*2.),vec2(12.,1.67))*lip;
     outgoingLight+=vec3(.16,.081,.056)*wetEdge*smoothstep(.44,.76,furrow);
     vec3 cavity=vec3(.055,.011,.01)+vec3(.097,.022,.021)*smoothstep(115.,119.,p.y);
     float enamel=patchAt(p,vec2(2.,112.9),vec2(16.,1.65));
     cavity+=vec3(.22,.144,.109)*enamel*(1.-.55*purse);
     outgoingLight=mix(outgoingLight,cavity,vermilion.x);
    #endif
   }
   // Warm reflected light in the hollow between the jaw and the throat.
   if(region==1.)outgoingLight+=vec3(.024,.009,.004)
     *smoothstep(88.,142.,tissue.y)*(1.-smoothstep(45.,119.,tissue.z));
   #ifdef REST_SKIN
    outgoingLight=mix(outgoingLight,plain,max(0.,-vermilion.y));
   #endif
   if(region==1.){
    float underJaw=patchAt(vec2(abs(tissue.x),tissue.y),vec2(92.,122.),vec2(49.,46.));
    outgoingLight*=1.-.19*underJaw*(1.-smoothstep(44.,103.,tissue.z));
   }
   if(region==2.)outgoingLight+=vec3(.086,.02,.009)*(.21+.66*grazing+.24*max(0.,N.y));
   #include <opaque_fragment>`)
 }
}
const faceSections=[
 [-173,1,-15,2],[-155,74,-14,85],[-124,119,-12,128],[-90,143,-10,149],
 [-48,146,-7,157],[-10,143,-4,154],[18,141,0,146],[43,140,4,142],
 [68,131,7,136],[93,120,11,130],[116,109,18,122],[137,91,32,105],
 [155,71,52,88],[169,54,74,64],[177,36,89,43],[182,18,101,22],[184,0,110,0]]
function interp(rows,y,k){
 let i=0;while(i<rows.length-2&&rows[i+1][0]<y)i++
 let a=rows[max(0,i-1)][k],b=rows[i][k],c=rows[i+1][k],d=rows[min(i+2,rows.length-1)][k]
 let t=sat((y-rows[i][0])/(rows[i+1][0]-rows[i][0]))
 const span=rows[i+1][0]-rows[i][0]
 const m=(c-a)*span/(rows[i+1][0]-rows[max(i-1,0)][0]),n=(d-b)*span/(rows[min(i+2,rows.length-1)][0]-rows[i][0])
 return mix(b,c,smooth(t))+t*(1-t)*((1-t)*m-t*n)
}
// The centre rows travel from the upper vermilion over the wet margin,
// into the mouth, and back out over the lower lip. Keep these coordinates
// on the same tissue in all expressions, even as the aperture narrows.
function mouthSection(x,y){
 const a=abs(x),u=a/44,k=max(0,1-u*u)
 const d=y-115,h=abs(d),upper=d<0
 const inside=smooth((4.3-h)/3.05)*smooth((39-a)/18)
 const lip=smooth((1-(h-4)/(upper?11+4*gauss((a-10)/7):18))/.52)*smooth(k*1.76)
 const roll=gauss((h-(upper?7.2:9.7))/(upper?5.1:7.7))
 const reach=smooth((25-h)/14)*smooth(2.4*k)
 const line=-2.46*u*u+.52*gauss(a/6)-.54*gauss((a-11)/7)
 const edge=min(1,h/4.2)
 const arch=smooth((34-a)/23)
 const aperture=5.47*arch*(.67+.33*k)
 const seal=(4-aperture)*edge
 const fy=y+reach*(line-Math.sign(d)*seal)
 const fz=(upper?6.9:8.1)*roll*k**1.2-(4.9*inside+1.36*gauss(h/3.5))*k
 return {fy,fz,inside,lip,upper}
}
function anatomy(x,y){
 const a=abs(x)
 const g=(cx,cy,w,h)=>gauss((a-cx)/w)*gauss((y-cy)/h)
 const sulcus=gauss((a-29-.51*(y-83))/8)*gauss((y-96)/20)
 // A diagonal zygomatic arch, falling away gradually towards the mouth.
 const arch=g(80,46-.27*(a-76),44,34)
 const tear=g(39,39+.39*(a-39),24,11)
 const pad=g(56,38-.14*(a-53),29,10)
 return 4.8*g(55,-19,48,19)-14.9*g(53,11,47,25)+9.4*arch-.8*tear+.84*pad
  +7.1*g(54,17,33,19)+6.39*g(53,66,37,44)-2.05*g(90,85,31,34)
  -.62*g(42,34,24,10)+2.4*g(0,-13,22,19)+1.9*g(83,109,23,28)
  // The masseter follows the back of the jaw. The lower cheek
  // curves in front of it and the lower lip sits above the chin pad.
  +2.6*g(98,88+.81*(a-98),14,32)+1.8*g(67,111-.54*(a-67),24,32)
  -1.36*g(76,99-.51*(a-76),19,17)-1.67*g(61,144-.36*(a-61),17,13)
  // Bridge, paired domes and the soft return under the tip. Carry
  // the columella farther down than the wings into the philtrum.
  +(4.9+18.9*smooth((y+8)/74))*g(0,43,19,54)
  +10.3*g(0,66,17,17)+7.7*(g(6,73,11,14)+g(-6,73,11,14))*.76
  +13.49*g(23,74,12.3,12.1)+3.8*g(26,78,8,8.5)
  -1.51*g(16,84+.033*(a-16)**2,7.6,5.1)
  +7.4*g(0,83,9.1,10.9)-2.35*g(34,77,7.3,13)-1.09*sulcus
  +1.26*g(6+.21*(y-94),97,5,11)+11.4*g(0,114,47,30)
  -2.75*g(0,138,23,9)+7.27*g(0,154,33,18)
  -3.35*g(43,111,10,10)-1.7*g(46,137,12,23)+2.6*g(59,120,20,23)
}
function surface(x,y){
 let w=interp(faceSections,y,1)
 return interp(faceSections,y,2)+interp(faceSections,y,3)*sqrt(max(0,1-(x/w)**2))+anatomy(x,y)
}
const browLine=q=>-11.2-8.6*sin(3.16*q)+2.8*q
function complexion(x,y,z){
 let c=C(0xf8bfa1),a=abs(x)
 if(z>65){
  const g=(cx,cy,w,h)=>gauss((a-cx)/w)*gauss((y-cy)/h)
  c.lerp(C(0xe67d68),.26*g(68,65-.22*(a-68),41,38)+.33*g(4,78,26,17)+.18*g(47,103,18,12))
  c.lerp(C(0xa05d3e),.51*g(76,-66+.0037*a*a,67,17)+.32*g(119,2,22,37))
  c.lerp(C(0x744335),.55*g(55,7,44,20)+.24*g(26,9,15,31))
  c.lerp(C(0x663831),.39*g(79,22,17,12)+.16*g(54,32,34,9))
  c.lerp(C(0xa35441),.27*g(14,86,23,7)+.19*g(31,79,6,11))
  c.lerp(C(0x692f25),.69*g(16,84+.14*(a-16)+.042*(a-16)**2,8.2,3.18))
  c.lerp(C(0xc58884),.48*g(48,29,26,9)+.27*g(105,-12,20,28))
  const q=sat((a-21)/76)
  c.lerp(C(0x664532),.79*gauss((y-browLine(q))/(7.1-4.3*q))*smooth((a-17)/12)*smooth((101-a)/18))
  c.multiplyScalar(1-.18*g(0,137,25,10)-.11*g(0,92,22,7)-.24*g(42,111,9,6)-.16*g(57,9,39,14))
  if(a<44&&y>90&&y<140){
   const {lip,inside,upper}=mouthSection(x,y)
   c.lerp(C(upper?0x9d433f:0xd7615b),lip*.93)
   c.lerp(C(0x431728),inside)
   c.multiplyScalar(1-.13*gauss((abs(y-115)-3.5)/1.55)*lip)
  }
 }
 let shade=.425+.575*smooth((z+12)/161)
 shade*=1-.49*smooth((-y-32)/72)-.29*gauss((a-115)/32)*gauss((y+19)/63)
 // The ear and nape interrupt the light returning from the balcony.
 const beneathEar=gauss((a-116)/41)*gauss((y-80)/48)*gauss((z-32)/49)
 return c.multiplyScalar(shade*(1-.27*beneathEar))
}
// Higher sampling at the centre of the face and across the moving mouth.
const latitudes=[[0,-173],[.23,-14],[.48,68],[.58,99],[.68,111],[.78,119],[.88,137],[1,184]]
// Open the bottom of the skull along an oblique loop. The front
// reaches the underside of the chin, the back stops at the nape.
const jawLoop=[[0,182.6],[.32,181],[.64,170],[1.03,144],[1.32,122],[1.68,101],[2.25,88],[PI,83]]
const faceAngle=u=>(u-.5)*tau-.63*sin((u-.5)*tau)
const face=grid(360,266,(u,t)=>{
 let y=interp(latitudes,t,1)
 const a=faceAngle(u),edge=interp(jawLoop,abs(a),1)
 const start=min(edge-22,137)
 if(y>start)y=start+(y-start)*(edge-start)/(184-start)
 const w=interp(faceSections,y,1),x=w*sin(a)
 let z=interp(faceSections,y,2)+interp(faceSections,y,3)*cos(a)
 if(cos(a)>0)z+=anatomy(x,y)*smooth((184-y)/7)*smooth(cos(a)*4)
 return [x,y,z]
},complexion)
const expression=[]
{
 const {position:pos,uv}=face.attributes
 const ids=[],blow=[],grin=[],inflateCheek=[]
 for(let i=0;i<pos.count;i++){
  let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
  uv.setXY(i,0,0)
  if(y<37)continue
  const a=abs(x),side=Math.sign(x),front=smooth((z-51)/56)
  const cheek=gauss((a-70)/35)*gauss((y-63)/26)*front*smooth((y-39)/19)
  const corner=gauss((a-41)/23)*gauss((y-112)/18)*front
  // Rotate around the hinge in front of the ear. Reduce its influence
  // towards the upper lip and across the cheekbone.
  const jaw=.044*smooth((y-108+17*smooth(a/109))/33)*smooth((z+54)/91)
  // The side of the nose broadens with pressure. Keep the bridge
  // still and let the soft part of the cheek rise into the lower lid.
  const wing=gauss((a-21)/13)*gauss((y-80)/12)*front
  const puff=gauss((a-68-.23*(99-y))/26)*gauss((y-90)/24)*front
  const tuck=gauss((a-40-.36*(y-108))/10)*gauss((y-108)/14)*front
  const lift=gauss((a-56)/28)*gauss((y-54)/15)*smooth((y-37)/18)*front
  inflateCheek.push(side*(1.8*cheek+3.2*puff),-3.6*cheek-1.69*lift-.6*puff,
   2.8*cheek+5.1*puff+.57*lift-1.29*tuck)
  let dx=side*(1.7*wing-2.1*corner)
  let dy=jaw*(z-13)-.92*wing
  let dz=-jaw*(y-43)+.95*wing+3.5*corner
  let smileZ=cheek*6.19+lift*1.41-2.37*corner
  const area=gauss(x/40)*gauss((y-117)/22)*front*smooth((y-82)/12)
  dz+=6.81*area
  dx-=x*.113*gauss(x/65)*gauss((y-115)/22)*front
  dy+=.74*corner+.29*area
  if(a<44&&y>90&&y<140&&z>100){
   const {fy,fz,inside,lip}=mouthSection(x,y)
   const row=y-115,amount=smooth((24-abs(row))/14)*smooth((44-a)/16)
   const rounded=smooth((20-a)/18)**.68
   const resting=smooth((34-a)/23)*(1-.33*(a/44)**2)
   dy+=amount*(Math.sign(row)*min(1,abs(row)/4.2)*(7.78*rounded-5.47*resting)+.9-.8*gauss(x/7))
   dz+=lip*(1.95*gauss(x/21)-.4)-inside*1.4
   uv.setXY(i,inside,lip)
   y=fy;z+=fz
  }
  // A flatter mandibular angle gives way to the underside of the chin.
  y-=4.2*gauss((a-94)/36)*gauss((y-138)/39)*smooth((111-z)/81)
  // The angle below the ear sits behind the softer lower cheek.
  const angle=gauss((z-28)/41)*gauss((y-105)/33)
  x+=side*(1.4*angle-2.6*gauss((z-73)/29)*gauss((y-97)/30))
  z+=1.1*gauss((a-89)/27)*gauss((y-110)/25)*front
  y-=8.5*smooth((y-129)/52)+12*smooth((y-66)/64)*smooth((121-z)/86)
  pos.setXYZ(i,x,y,z)
  ids.push(3*i)
  blow.push(dx,dy,dz)
  grin.push(side*corner*5,-(7.1*corner+4.4*cheek),smileZ)
 }
 face.computeVertexNormals()
 const base=pos.array.slice(),restN=face.attributes.normal.array.slice()
 let broad
 expression.push((b,smile,pressure)=>{
  skinBreath.value=pressure
  for(let i=0;i<ids.length;i++){
   const k=ids[i]
   for(let j=0;j<3;j++)pos.array[k+j]=base[k+j]+blow[i*3+j]*b+grin[i*3+j]*smile+inflateCheek[i*3+j]*pressure
  }
  pos.needsUpdate=true
  face.computeVertexNormals()
  // Carry the low-frequency lighting with the turn of the cheek.
  // Preserve the filtered rest pose and the shared jaw boundary.
  const {softNormal,normal}=face.attributes
  broad??=softNormal.array.slice()
  for(const k of ids){
   const turn=(.83-.51*gauss((base[k+1]-52)/14))*smooth((base[k+2]-70)/44)*smooth((abs(base[k])-24)/24)
   for(let j=k;j<k+3;j++)softNormal.array[j]=broad[j]+turn*(normal.array[j]-restN[j])
  }
  softNormal.needsUpdate=true
 })
}
face.setAttribute('restSkin',face.attributes.position.clone())
// Average normals in two passes over the resting grid. The broad
// component represents light entering a neighbourhood of each vertex.
// Leave the finer surface normal free to follow lips and cheek motion.
{
 const n=face.attributes.normal,cols=361,rows=n.count/cols
 const weights=Array.from({length:13},(_,i)=>gauss((i-6)/3.9))
 function filter(src,stride,count){
  const out=new Float32Array(src.length)
  for(let i=0;i<n.count;i++){
   const u=Math.floor(i/stride)%count
   for(let k=-6;k<=6;k++){
    const j=3*(i+min(count-1-u,max(-u,k))*stride)
    for(let c=0;c<3;c++)out[3*i+c]+=src[j+c]*weights[k+6]
   }
  }
  return out
 }
 const soft=new T.BufferAttribute(filter(filter(n.array,1,cols),cols,rows),3)
 const v=V()
 for(let i=0;i<n.count;i++)v.fromBufferAttribute(soft,i).normalize().toArray(soft.array,i*3)
 face.setAttribute('softNormal',soft)
}
mesh(head,face,faceMat)
// Subpixel lashes absorb a fraction of the light. Avoid stamping a
// full-strength depth shadow on the lid behind each filament.
const upperLash=mat(0x321b14,.78,0,{transparent:true,opacity:.74,depthWrite:false})
const lowerLash=mat(0x704437,.81,0,{transparent:true,opacity:.59,depthWrite:false})
// Taper opacity before a lash becomes narrower than the raster sample.
for(const m of [upperLash,lowerLash]){
 m.onBeforeCompile=prog=>{
  prog.vertexShader='varying float lengthAlong;\n'+prog.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlengthAlong=uv.y;')
  prog.fragmentShader='varying float lengthAlong;\n'+prog.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a*=1.-smoothstep(.32,.97,lengthAlong);\n#include <opaque_fragment>')
 }
}
// Bind each point on the lower lid to the cheek grid beneath it. The
// inner edge follows the eye, the outer edge inherits the moving skin
// position, normal and broad light. Cache the grid lookup at rest.
function bindLid(g,side){
 const {position,normal,uv}=g.attributes
 const skin=face.attributes,rest=skin.restSkin
 const refs=[],softNormal=normal.clone()
 g.setAttribute('restSkin',position.clone())
 g.setAttribute('softNormal',softNormal)
 for(let i=0;i<position.count;i++){
  const x=side*position.getX(i),y=position.getY(i)
  let row=0
  while(rest.getY(row+361)<y)row+=361
  const f=(y-rest.getY(row))/(rest.getY(row+361)-rest.getY(row))
  const ref=[]
  for(let j=0;j<2;j++){
   let k=row+361*j+68
   while(rest.getX(k+1)<x)k++
   const u=(x-rest.getX(k))/(rest.getX(k+1)-rest.getX(k))
   const w=j?f:1-f
   ref.push(k,w*(1-u),k+1,w*u)
  }
  refs.push(ref)
 }
 const a=V(),b=V(),n=V()
 const sample=(attr,ref)=>{
  a.set(0,0,0)
  for(let j=0;j<8;j+=2)a.addScaledVector(b.fromBufferAttribute(attr,ref[j]),ref[j+1])
  a.x*=side
  return a
 }
 return ()=>{
  for(let i=0;i<position.count;i++){
   const ref=refs[i],v=uv.getY(i),w=smooth((v-.03)/.73)
   const p=sample(skin.position,ref)
   p.z+=.78*sin(PI*v)-.16*smooth((v-.74)/.26)
   n.fromBufferAttribute(position,i).lerp(p,w).toArray(position.array,3*i)
   n.fromBufferAttribute(normal,i).lerp(sample(skin.normal,ref),w).normalize().toArray(normal.array,3*i)
   n.lerp(sample(skin.softNormal,ref),w).normalize().toArray(softNormal.array,3*i)
  }
  softNormal.needsUpdate=true
 }
}
const eyeRigs=[]
for(let s of [-1,1]){
 // The helix rolls around a concha recessed into a single continuous pinna.
 const pinna=grid(72,48,(u,v)=>{
  const a=tau*u,t=PI*v,r=sin(t),y=-cos(t),z=sin(a)*r
  const edge=Math.hypot(y,z)
  const ridge=gauss((edge-.83)/.14)*smooth((.85-y)*2)
  const fold=gauss((Math.hypot(z-.16,y+.05)-.51)/.14)*smooth((.49-z)*2)
  const hollow=gauss((z-.13)/.42)*gauss((y-.03)/.45)
  const tragus=gauss((z-.59)/.23)*gauss((y-.19)/.21)
  const crus=gauss((y+.27-.29*z)/.136)*gauss((z-.23)/.4)
  const offset=(6*ridge+5.4*fold-6.2*hollow+7*tragus+4*crus)*smooth(cos(a)*3)
  return [s*(135+12*r*cos(a)+offset-8*y-6*z),46+33*y,12+21*z*(1-.21*y)+8*y]
 },(x,y,z)=>C(0xe09a78).lerp(C(0x8b3929),gauss((z-13)/11)*gauss((y-49)/13)*.81)
    .multiplyScalar(.63+.22*smooth((y-21)/42)))
 mesh(head,pinna,earSkin)
 const ear=group(head,s*137,73,15)
 bead(ear,gold,0,0,0,5);bead(ear,pearl,s*3,0,2,3)
 tube(ear,gold,[[0,1,0],[s*6,18,1],[0,36,0],[-s*6,18,1],[0,1,0]],1)
 ell(ear,gem,0,22,0,4,8,4)
 for(let i=0;i<7;i++)bead(ear,i===6?pearl:gold,0,36+i*4,0,i===6?3:1.2,i===6?6:2)
 const coords=(x,y,d=1)=>[s*x,y,surface(x,y)+d]
 seed=s===-1?303:4151535927
 const eyebrows=group(head)
 for(let i=0;i<146;i++){
  const q=i/154,x=21+76*q+R(-2.1,1.4),y=browLine(q)+R(-3.6,5.4)*(1-q*.61)+.77*cos(i*5.17)
  const dx=R(7,14)*(.58+.58*q),dy=-R(3,6)*(1-q)+q*2.4
  tube(eyebrows,i%4?brow:hairbase,[coords(x,y,.15),coords(x+dx*.5,y+dy*.65,.45),coords(x+dx,y+dy,.16)],t=>.257*sin(PI*t)**.46*(1-.68*q)*smooth((q+.065)/.17),4,4)
 }
 batch(eyebrows)
 const eye=group(head);eye.scale.x=s
 // Visible spherical segment, lids and wet margins share their boundary.
 const eyeStart=25,eyeWidth=60.5
 const squeeze=u=>sin(PI*u)**.72*(.72+.62*u)
 // Round the margin through the tear duct and turn just the last
 // few millimetres of the upper lid up at the lateral corner.
 const point=(u,v,blink=0,lift=0)=>{
  const x=eyeStart+eyeWidth*u,k=sin(PI*u)
  const axis=18.7+2.36*u+2.35*k-.62*sin(PI*u*2)
  const bottom=axis+10.41*k**.74*(.99+.17*u)
  const top=axis-8.42*k**.86*(1.18-.31*u)-.61*k*sin(PI*2*u)+.64*k*k
  const edge=mix(v,1,blink),push=squeeze(u)*lift*edge
  const y=mix(top,bottom,edge)-2.85*push
  // Sag of the globe relative to the chord through the two corners.
  // Interpolate the moving edges exactly as on the lid rig.
  const chord=eyeWidth*(u-.5),r=43
  const dome=sqrt(r*r-chord*chord)-sqrt(r*r-(eyeWidth*.5)**2)
  const depth=h=>surface(x,h)+.21+dome*(.44-.00049*(h-11)**2)
  return [x,y,mix(depth(top),depth(bottom),edge)+
   1.12*push+1.48*k*edge*(1-edge)]
 }
 const eg=grid(64,20,point)
 const iris=mat(0xffffff,.22,0,{side:T.DoubleSide})
 const gaze={value:new T.Vector2(51,30)}
 iris.onBeforeCompile=prog=>{
  prog.uniforms.gaze=gaze
  prog.vertexShader='varying vec2 eyeXY,vEye;\n'+prog.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n eyeXY=position.xy;vEye=uv;')
  prog.fragmentShader='varying vec2 eyeXY,vEye;uniform vec2 gaze;\n'+noiseGL+prog.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 q=(eyeXY-gaze)*vec2(1.01,1.05);
   float d=length(q),radial=noise(vec2(atan(q.y,q.x)*21.,d*.21));
   vec3 stroma=mix(vec3(.058,.044,.034),vec3(.234,.129,.064),radial);
   stroma*=.25+.75*(1.-smoothstep(9.,12.5,d));
   vec3 color=mix(vec3(.004,.002,.003),stroma,smoothstep(6.58,7.8,d));
   float edge=abs(2.*vEye.x-1.);
   vec3 sclera=mix(vec3(.164,.136,.122),vec3(.105,.054,.044),edge*edge);
   color=mix(color,sclera,smoothstep(14.1,16.6,d));
   float duct=1.-smoothstep(.01,.14,vEye.x);
   color=mix(color,vec3(.205,.071,.056),duct);
   float sky=pow(clamp(dot(normal,normalize(vec3(.37,.57,1.))),0.,1.),25.);
   float shade=(.18+.47*smoothstep(.13,.92,vEye.y))*(1.-.37*smoothstep(.56,.93,vEye.x));
   outgoingLight=color*shade+.024*vec3(.6,.77,1.)*sky
     +vec3(.018,.026,.042)*exp(-pow(abs(q.y+2.)*.38,2.))*(1.-smoothstep(8.,14.,d));
   vec3 canthus=mix(vec3(.128,.044,.032),vec3(.103,.044,.038),vEye.x);
   outgoingLight=mix(outgoingLight,canthus,smoothstep(.65,1.,edge)*.93);
   // The tear meniscus catches a narrow, broken reflection.
   float water=smoothstep(.83,.99,vEye.y)*(1.-edge*edge);
   outgoingLight+=vec3(.072,.05,.036)*water*(.17+.83*noise(eyeXY*.37));
   #include <opaque_fragment>`)
 }
 mesh(eye,eg,iris)
 const glint=bead(eye,basic(C(0xffe2cb).multiplyScalar(.75)),...point(.43,.64),.98)
 const glimmer=bead(eye,basic(0x6f8aab),...point(.52,.63),.48)
 const mobile=group(eye), lowerLid=group(eye)
 let followCheek
 for(const lower of [0,1]){
  const layer=lower?lowerLid:mobile
  const g=grid(64,18,(u,v)=>{
   let [x,y,z]=point(u,lower),k=sin(PI*u)
   const corner=smooth(k/.42)
   const h=y+(lower?1:-1)*v*(6+(lower?16:17)*k)
   // A curved lip at the margin, flat tarsal plate and recessed fold.
   const roll=(lower?.41:1.03)*gauss((v-.078)/.092)
   const fold=lower?0:1.21*gauss((v-.65-.06*u)/.103)
   const delta=mix(z-surface(x,y),-.21,smooth(v))+
    corner*((lower?.02:1.26)*sin(PI*v)+roll-fold)-.29*(1-corner)*v
   return [x,h,surface(x,h)+delta]
  },(x,y,z,u,v)=>{
   const c=complexion(s*x,y,z),taper=sin(PI*u)**.72
   const fold=gauss((v-.66-.07*u)/.092)
   return c.lerp(C(lower?0xbc7764:0xbe8061),taper*(lower?.13:.21)*(1-v)**2)
    .multiplyScalar(1-taper*(lower?.22*gauss(v/.12):.77*gauss(v/.132)+.24*fold))
  })
  // Blend back into the underlying cheek normal over the outer lid.
  const {position,normal,uv}=g.attributes
  // The upper rows run towards the brow. Reverse their winding so
  // both lids use the same scattering shader and outward normals.
  if(!lower){
   const ix=g.index.array
   for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]]
  }
  for(let i=0;i<position.count;i++){
   const x=position.getX(i),y=position.getY(i)
   const n=V(surface(x-1,y)-surface(x+1,y),surface(x,y-1)-surface(x,y+1),2).normalize()
   const raw=V().fromBufferAttribute(normal,i).multiplyScalar(lower?1:-1)
   const strength=sin(PI*uv.getX(i))**.61*(1-smooth((uv.getY(i)-.42)/.53))
   raw.lerp(n,1-strength*(lower?.32:.56)).normalize().toArray(normal.array,3*i)
  }
  if(lower)followCheek=bindLid(g,s)
  else{
   g.setAttribute('restSkin',position.clone())
   g.setAttribute('softNormal',normal.clone())
  }
  mesh(layer,g,faceMat)
  let rim=Array.from({length:33},(_,i)=>{
   let [x,y,z]=point(i/32,lower);return [x,y,z+(lower?.17:.53)]
  })
  tube(layer,lower?blush:crease,rim,t=>.015+(lower?.126:.289)*sin(PI*t)**.86,48,6)
  // Alternate roots along the depth of the margin. Neighbouring tips
  // converge into small, irregular fans, with a clear tear duct.
  const count=lower?27:76
  seed=lower?21906+s:3121+s
  for(let i=0;i<count;i++){
   const row=lower?0:i%2
   const fraction=(i+rnd())/count
   const u=.084+.851*fraction+.005*sin(fraction*42)+.003*sin(fraction*74+s)
   const [x,y,z]=point(u,lower),cluster=Math.floor(17*u+sin(26*u))
   const k=R(.61,1.2)*(.94+.15*sin(3.8*cluster+s))*(1-.28*row)
   const fan=(lower?1.22:3.03)*(u-.28)+.25*sin(cluster*1.91)+R(-.2,.2)
   const length=(lower?6.1:20.1)*k*(.13+.92*sin(2.98*u))*(.72+.68*u)
   const lash=tube(layer,lower?lowerLash:upperLash,[[x,y-row*.73,z+.79+row*.61],
    [x+fan*.29*length,y+(lower?1.2:3.3)*k-row*.49,z+length*.53],
    [x+fan*length,y+(lower?4.2:11.74-7.4*u+R(-4.97,4.94))*k,z+length*(.84-.53*u)]],
    t=>(lower?.212:.57)*k*(1-t**2.6),7,4)
   // Remember the root along the lid so the tips rotate with it.
   const uv=lash.geometry.attributes.uv
   for(let j=0;j<uv.count;j++)uv.setX(j,u)
  }
 }
 batch(mobile);batch(lowerLid)
 // Precompute the shut pose. Keep the upper orbital rim fixed, stretch the
 // skin over the globe and attach lashes to the moving edge by their roots.
 const closing=[...mobile.children,...lowerLid.children].map(({geometry,material,parent})=>{
  const {position,normal,uv,color}=geometry.attributes
  const open=position.array.slice(),closed=open.slice(),skin=material===faceMat
  const openC=skin&&color.array.slice(),closedC=skin&&openC.slice()
  const openN=normal.array.slice(),closedN=openN.slice()
  const lower=parent===lowerLid,travel=new Float32Array(open.length)
  for(let i=0;i<position.count;i++){
   const x=position.getX(i),y=position.getY(i)
   const u=material===crease||material===blush?uv.getY(i):uv.getX(i),v=uv.getY(i)
   const [,y0,z0]=point(u,0),[,y1,z1]=point(u,1)
   const [,y2,z2]=point(u,1,0,1)
   const amount=skin?1-smooth(v):1
   travel[3*i+1]=(y2-y1)*amount
   travel[3*i+2]=(z2-z1)*amount
   if(lower)continue
   if(skin){
    const h=y+(y1-y0)*(1-v)
    const height=mix(z1-surface(x,y1),-.21,smooth(v))+sin(PI*u)*(1.87*sin(PI*v)+.54*gauss(v/.081))
    closed[3*i+1]=h
    closed[3*i+2]=surface(x,h)+height
    complexion(s*x,h,closed[3*i+2]).multiplyScalar(1-.38*gauss(v/.084)*sin(PI*u))
     .lerp(new T.Color().fromBufferAttribute(color,i),.26).toArray(closedC,3*i)
    V(surface(x-1,h)-surface(x+1,h),surface(x,h-1)-surface(x,h+1),2)
     .normalize().toArray(closedN,3*i)
   }else{
    closed[3*i+1]+=y1-y0+(material===upperLash?5.2*v:0)
    closed[3*i+2]+=z1-z0
   }
  }
  return (b,lift)=>{
   const pressure=lower?lift:b*lift
   for(let i=0;i<open.length;i++){
    position.array[i]=mix(open[i],closed[i],b)+pressure*travel[i]
    if(skin){
     normal.array[i]=mix(openN[i],closedN[i],b)
     color.array[i]=mix(openC[i],closedC[i],b)
    }
   }
   position.needsUpdate=true
   if(skin){
    normal.needsUpdate=color.needsUpdate=true
    if(!lower){
     geometry.attributes.softNormal.copyArray(normal.array)
     geometry.attributes.softNormal.needsUpdate=true
    }
   }
  }
 })
 // UVs above describe the eyelid rig. The skin shader reserves the
 // same attribute for the mouth cavity and wet margin.
 for(const layer of [mobile,lowerLid]){
  const eyelid=layer.children.find(o=>o.material===faceMat).geometry
  const blank=new Float32Array(2*eyelid.attributes.position.count)
  eyelid.setAttribute('uv',new T.BufferAttribute(blank,2))
  const tissue=eyelid.attributes.restSkin
  for(let i=0;i<tissue.count;i++)tissue.setX(i,s*tissue.getX(i))
 }
 let previousLift=-1
 eyeRigs.push((b,t,look,angle,lift)=>{
  const gx=56.4+s*(look*4.2-2.35+.61*sin(t*.94)),gy=25.04+angle*1.06+.51*sin(t*1.21)-1.42*lift
  gaze.value.set(gx,gy)
  for(const dot of [glint,glimmer]){
   const u=(gx-eyeStart+(dot===glint?-2:4))/eyeWidth
   dot.position.set(...point(u,dot===glint?.63:.71,b,lift))
   dot.position.z+=.7
   dot.scale.setScalar((dot===glint?.81:.38)*(1-smooth((b-.28)/.41)))
   dot.visible=b<.69
  }
  if(abs(b-lastBlink)<.001&&abs(lift-previousLift)<.002)return
  previousLift=lift
  for(const close of closing)close(b,lift)
  followCheek()
  const pos=eg.attributes.position
  for(let j=0;j<=20;j++)for(let i=0;i<=64;i++)pos.setXYZ(j*65+i,...point(i/64,j/20,b,lift))
  pos.needsUpdate=true
  eg.computeVertexNormals()
 })
}
// Longitudinal highlights are driven by the tangent of the swept cross-section.
// Encode phase and wind amplitude per lock in the integer part of the u coordinate.
// Fine strands keep a sub-pixel optical weight on a wider tubular mesh.
// They are depth tested against the opaque locks and drawn before the soap.
function hairMaterial(color,loose,roots=false){
 return new T.ShaderMaterial({
  defines:roots?{ROOT_FLOW:1}:{},
  transparent:loose,depthWrite:!loose,userData:{hair:true},
  uniforms:{swing:hairSwing,purse:skinBreath,windTime:clockU,dusk:nightU,tint:{value:C(color)},loose:{value:loose}},
  vertexShader:`
   attribute vec3 fiberTangent;
   attribute vec2 lightPath;
   uniform float windTime,purse,swing;
   varying vec3 worldFiber,viewN,viewPos,viewT;
   varying vec2 fiberUV,transmission;
   void main(){
    float key=floor(uv.x*.5),phase=mod(key,64.)*.09817;
    float mass=floor(key/64.),t=uv.y;
    float lag=t*(3.8+.067*mass+.91*sin(phase));
    float wave=sin(1.63*windTime+phase-lag)+.34*sin(2.91*windTime+.7*phase-2.14*lag);
    vec3 p=position;
    // The free length continues to swing after the head draws back.
    float looseEnd=smoothstep(2.,7.,mass)*smoothstep(145.,520.,position.y);
    float settle=sin(3.4*windTime-7.*t+phase);
    float trail=sin(phase+2.7*t+mass*.14);
    p.x+=mass*wave*t*t+looseEnd*(purse*7.+mass*(.31*settle+swing*(.98+.57*trail)));
    p.y+=looseEnd*mass*.31*cos(windTime*1.63+phase-lag);
    p.z+=mass*.47*sin(windTime*1.69+phase-lag)*t*t+looseEnd*mass*swing*.58*trail;
    transmission=lightPath;
    worldFiber=(modelMatrix*vec4(p,1.)).xyz;
    fiberUV=vec2(uv.x-key*2.,t);
    viewN=normalMatrix*normal;
    viewT=normalMatrix*fiberTangent;
    vec4 q=modelViewMatrix*vec4(p,1.);
    viewPos=q.xyz;
    gl_Position=projectionMatrix*q;
   }`,
  fragmentShader:`
   varying vec3 worldFiber,viewN,viewPos,viewT;
   varying vec2 fiberUV,transmission;
   uniform vec3 tint;
   uniform float dusk;
   uniform bool loose;
   ${noiseGL}
   void main(){
    vec3 T=normalize(viewT);
    vec3 N=normalize(viewN);
    vec3 V=normalize(-viewPos);
    vec3 p=worldFiber-vec3(-309.,235.,0.);
    float u=104.*fiberUV.x+2.7*sin(7.*fiberUV.y+fiberUV.x*12.);
    #ifdef ROOT_FLOW
     u=655.*fiberUV.x+6.4*sin(10.*fiberUV.y+fiberUV.x*25.)+2.9*sin(17.*fiberUV.y+fiberUV.x*68.);
    #endif
    float grain=noise(vec2(u,fiberUV.y*4.))-.5;
    float shade=noise(vec2(.16*u,fiberUV.y*3.))-.5;
    #ifdef ROOT_FLOW
     shade=.64*shade+.36*(noise(vec2(.47*u,fiberUV.y*6.))-.5);
    #endif
    float top=smoothstep(12.,209.,p.y);
    float right=smoothstep(68.,209.,p.x);
    float outer=smoothstep(149.,209.,length(p.xy*vec2(1.05,.92)))*smoothstep(-78.,118.,p.y);
    float back=max(smoothstep(163.,238.,p.x),outer*.62)+.32*smoothstep(176.,234.,p.y);
    float left=smoothstep(156.,334.,-p.x)*exp(-abs(p.y+116.)*.004);
    float lit=clamp(.49+.13*N.x+.09*N.y,0.,1.);
    float h=.155*shade+.096*grain+dot(T,normalize(V+vec3(.19,.96,-.21)))+.042*N.x;
    float cool=exp(-10.*h*h)*(.48+.42*N.y+.14*lit);
    float gloss=exp(-7.*pow(abs(dot(T,normalize(vec3(.81,.36,.25)))),2.));
    float spark=pow(clamp(1.-abs(dot(N,V)),0.,1.),2.6);
    float through=transmission.x,openSky=transmission.y;
    float sunlit=(.27*top+.72*right+.55*left)*(.31+.96*through);
    vec3 c=mix(tint,vec3(.44,.18,.052),.44)*(.074+.126*lit+.14*sunlit);
    c+=vec3(.054,.073,.122)*cool*(.35+top+.53*left)*(.23+.82*openSky)*(.71+.29*dusk);
    c+=vec3(1.,.454,.113)*(sunlit*(.063*gloss+.089*lit+.026*spark)+left*.037);
    c+=vec3(1.,.518,.211)*back*back*(.078+.21*gloss+.115*spark);
    float crownLight=smoothstep(120.,190.,p.y)*smoothstep(-34.,134.,p.x);
    c+=vec3(1.,.526,.201)*crownLight*(.048+.17*gloss)*(.31+.71*spark);
    // A fine filament has one hue across its section. UV noise on a
    // radius smaller than a pixel would turn it into a dotted line.
    float flecks=noise(vec2(fiberUV.y*11.,tint.g*35.+T.x*2.));
    c*=loose ? .72+.45*flecks : .94+.36*grain+.31*shade;
    float nape=1.-smoothstep(-180.,-42.,p.y);
    float halo=smoothstep(104.,226.,p.x)*nape;
    // Light through separated ends, with soft shadows where locks overlap.
    float ends=smoothstep(113.,205.,p.x)*nape;
    float curl=noise(p.xy*vec2(.031,.023)+p.z*.014);
    float breathLight=.25+.75*smoothstep(.14,.76,curl+.19*T.x);
    float scatter=smoothstep(.34,.87,abs(T.x)+.25*flecks);
    c*=1.-.08*nape+.23*(curl-.5);
    c+=vec3(1.,.473,.145)*ends*ends*(.034+.47*curl*curl)*(.28+.61*gloss+.39*scatter);
    c+=vec3(1.,.57,.26)*outer*outer*.112*(.54+flecks*flecks);
    c+=vec3(1.,.432,.118)*halo*(.041+.14*gloss+.035*spark)*(.96+.23*grain)*breathLight;
    c+=vec3(.94,.415,.135)*left*(.057+.14*gloss)*(.64+.76*grain);
    #ifdef ROOT_FLOW
     c*=(.79+.62*grain+.38*shade)*(.72+.28*smoothstep(.01,.18,fiberUV.y));
    #endif
    // At night the top catches the cool sky. Only the thin outer
    // hairs retain the saturated low light from the lamps below.
    float evening=smoothstep(.32,1.,dusk);
    c*=mix(vec3(1.),vec3(.39,.52,.81),evening*top);
    c*=1.-top*.34-.41*nape*ends*(1.-breathLight);
    c*=.46+.27*openSky+.34*through;
    c+=vec3(.059,.026,.009)*(.38+.62*lit)*(.57+.43*through);
    c+=vec3(.084,.032,.009)*nape*smoothstep(44.,142.,p.x)*(.21+.52*openSky)*(.54+gloss);
    // Amber transmission through gaps, a cool glancing reflection along
    // the upward-facing fibres and deeper colour in the packed interior.
    float ridge=exp(-20.*h*h)*(.35+.65*flecks);
    float scattered=through*(.42+.58*openSky);
    c+=vec3(.035,.047,.079)*ridge*openSky*(.04+.96*top)*(.33+.67*through);
    c+=vec3(.97,.44,.112)*scattered*scattered*(.014+.089*gloss+.064*ridge)*(.17+right+left);
    c*=loose?1.:.92+.38*grain+.18*shade;
    // Only the exposed curls receive the full rim light.
    c*=1.-.46*nape*ends*(1.-through);
    c+=vec3(.046,.058,.084)*top*openSky*cool*(1.-right);
    c+=vec3(.19,.082,.021)*through*through*ends*scatter;
    // Let the cooler shoulder light break across successive bends,
    // leaving deep warm pockets where the outer curls turn underneath.
    float shoulder=left*smoothstep(-414.,-130.,p.y);
    c*=1.-.34*shoulder*(1.-cool);
    c+=vec3(.093,.094,.135)*shoulder*cool*(.3+.7*openSky);
    float alpha=1.;
    if(loose){
     float exposure=clamp(.16+back+.48*left+.21*sunlit,0.,1.)*(.45+.66*through);
     float flash=.24+.69*smoothstep(.26,.8,flecks+.27*cool);
     c+=vec3(.39,.179,.073)*smoothstep(.62,1.,openSky)*flash*flash*(.23+left+back);
     c=c*1.09+vec3(.46,.278,.131)*exposure*exposure*flash*(1.-evening*top*.54);
     c+=vec3(.245,.103,.031)*halo*flash*breathLight;
     c*=1.-.32*nape*(1.-flash);
     alpha=(.146+.211*exposure)*(.63+.56*flecks)*(1.-.24*nape)*smoothstep(.0,.15,fiberUV.y)*(1.-smoothstep(.62,.99,fiberUV.y));
     alpha*=1.-.41*top-.26*ends*(1.-top);
     c*=1.-.24*top;
    }
    // In the dense crown a single fibre sees mostly neighbouring
    // hairs. Leave the strongest transmission to the backlit contour.
    float canopy=smoothstep(12.,107.,p.y)*(1.-smoothstep(147.,244.,-p.x));
    float edgeLight=through*smoothstep(.36,.86,outer+.22*right);
    if(loose){
     alpha*=1.-canopy*(.38-.32*edgeLight);
     c=mix(c,c*vec3(.62,.57,.51),canopy*(1.-edgeLight));
    }else{
     vec3 honey=vec3(.124,.053,.019)*(.58+.64*lit+.58*through);
     c=mix(c,honey,canopy*.27*(1.-edgeLight));
     c*=1.+canopy*(.14*grain+.12*shade);
    }
    gl_FragColor=vec4(c,alpha);
   }`
 })
}
// Keep the groom independent of the number of lashes.
seed=2279678527
const hairMats=[0x985831,0xad693b,0xc38549,0xd69a5a,0xefbd7b,0x875130].map(c=>hairMaterial(c,false))
const filaments=[0xa96b41,0xd49b5d,0xf5cb88].map(c=>hairMaterial(c,true))
const deposits=[],draped=[]
let hairStrands=0
const crown=group(head),tresses=group(body)
function lock(p,path,r,n,fibers,full=true){
 const long=p!==crown,shoulder=long&&path.at(-1)[0]<-170,fall=p===tresses&&path.at(-1)[0]>0&&path.at(-1)[1]>540
 // Keep the mass of hair behind the jaw as the head dips forward.
 if(long)path=path.map(([x,y,z])=>{
  const forward=smooth((-x-179)/124)*smooth((y-52)/124)
  const wallClearance=mix(z,151+z*.39,forward)
  const roll=shoulder?forward*gauss((y-256)/224):0
  const turn=y*.032+z*.026+x*.013
  // The roots over the far shoulder must pass behind the cheek,
  // even at the inward end of their sway.
  const behind=smooth((x-2)/40)*smooth((-z+8)/50)*gauss((y-131)/74)
  return [x+53*forward+21*roll*sin(turn)-49*behind,y-14*roll*cos(turn),
   wallClearance+24*roll*cos(turn)-59*smooth((x+66)/81)*gauss((y-174)/83)]
 })
 const curve=spline(path),phase=R(0,tau)
 n=Math.ceil(n*(fall?1.09:.81))
 const taper=t=>.012+(fall?1-.59*smooth((t-.37)/.55):1)*(long?1:smooth(t/.139))*pow(sin(PI*(.08+.92*t)),.51)*(1.16-.46*t)
 // Transport one frame along the guide. Individual fibres can move between
 // neighbouring clumps without suddenly flipping on steep bends.
 const frames=curve.computeFrenetFrames(n,false)
 const samples=frames.tangents.map((_,i)=>curve.getPointAt(i/n))
 // Round tight bends before sweeping the cross sections. The offsets of
 // very fine hairs should not inherit sharp turns of the normal frame.
 function relax(points){
  return points.map((v,i)=>i<2||i>n-2?v:v.clone().multiplyScalar(.38)
   .addScaledVector(points[i-1],.23).addScaledVector(points[i+1],.23)
   .addScaledVector(points[i-2],.08).addScaledVector(points[i+2],.08))
 }
 function sweep(material,path,width,sides,flat,drift,windPhase){
  if(fall||shoulder)path=relax(relax(path))
  const loc={getPoint:t=>path[Math.round(t*n)],getTangent:t=>{
   const i=Math.round(t*n)
   return fall||shoulder?path[min(n,i+1)].clone().sub(path[max(0,i-1)]).normalize():frames.tangents[i]
  }}
  const attr=tube(p,material,loc,width,n,sides,flat).geometry.attributes.uv
  const key=2*(Math.floor((windPhase+tau)%tau*10)+64*drift)
  for(let i=0;i<attr.count;i++)attr.setX(i,attr.getX(i)+key)
 }
 const drift=long?Math.round(5+7*sin(phase)**2):0
 if(full)deposits.push({samples,r,taper,part:p})
 if(full&&long&&r>6&&path.at(-1)[1]>465)draped.push({curve,phase,r,p,fall})
 if(full)sweep(hairMats[pick([0,0,1,2])],samples,(t,a)=>r*taper(t)*((fall?.46:shoulder?.53:.61)+.075*sin(4*a+phase+t*6)+.071*cos(7*a+phase-t*5)+.085*cos(t*14+phase)),16,.81,drift,phase)
 const clumps=full?4:0
 for(let i=0;i<clumps+fibers*1.36;i++){
  const fly=i>=clumps&&i<clumps+3,sub=i<clumps
  const a=sub?tau*i/clumps+phase:R(0,tau),b=R(0,tau)
  const radius=sub?R(.38,.81):R(.57,1.16)+(fly?(long?.44:.19):0)
  const w=(sub?r*R(.096,.226):fly?R(.44,.68):R(.58,.81))*(long?1:sub?.57:.75)
  const spread=fly?R(5,long?14:9):sub?3.3:4.8
  const end=long?R(.79,1):1
  const points=samples.map((pt,j)=>{
   let t=j/n,angle=a+.82*sin(t*5+b)+.56*sin(t*9+phase)+.48*t
   let mag=r*taper(t)*radius+sin(t*15+b)*spread*sin(t*PI)
   if(long)mag+=t*t*(fly?22:9)
   if(shoulder){
    const load=smooth((t-.1)/.21)
    const press=load*(1-smooth((t-.42)/.24))
    angle+=.81*press*sin(8*t+a)
    mag+=load*(fly?23:sub?8:13)*sin(t*13+b)
    return pt.clone().add(V(cos(angle)*mag*(1+.62*press),cos(angle)*mag*.62+press*7*sin(a),sin(angle)*mag*(.96-.63*press)))
   }
   if(fall){
    const drop=smooth((t-.26)/.42)
    const rim=smooth((pt.x-126)/63)*gauss((pt.y-436)/107)
    const twist=(t-.49)*(14+8*sin(b))+.78*sin(16*t+a)
    const curl=rim*(sub?9:fly?21:14)*sin(twist+b)
    angle+=rim*.74*sin(twist+a)
    angle+=drop*(1.14*sin(t*12+b)+1.59*t)
    mag+=drop*(fly?22:sub?10:15)*sin(t*(14+3*cos(a))+b)
    return pt.clone().add(V(cos(angle)*mag+curl,sin(angle)*mag*.26+rim*11*cos(b+twist),sin(angle)*mag*.84-.61*curl))
   }
   return pt.clone().addScaledVector(frames.normals[j],cos(angle)*mag)
    .addScaledVector(frames.binormals[j],sin(angle)*mag*.86)
  })
  let matIndex=sub?pick([0,0,1,1,2,2,5]):fly?pick([2,3,4]):pick([0,1,2,2,3,3,4,5])
  sweep(sub?hairMats[matIndex]:filaments[fly?2:matIndex%3],points,
   t=>w*(sub?taper(t)*(1-smooth((t-end+.17)/.17)):1-smooth((t-end+.08)/.16))
    *(fall?.74+.23*sin(10*t+b)+.16*cos(18*t+phase):1),sub?8:4,1,
   drift+(fly?(long?17:3):sub?0:long?3:1),phase+(fly?b:.21*sin(b)))
  if(!sub)hairStrands++
 }
}

// Each guide emerges tangent to a rounded part. Ease the height and width
// separately so consecutive roots don't form a row of flat cut ends.
ell(crown,mat(0x492716,.91),0,-58,-51,159,138,155)
const rootsMat=hairMaterial(0xa76a37,false,true)
function partLine(a,t,s,offset=0){
 const b=t*1.68,flow=sin(PI*t)
 const wave=exp(-Math.max(0,a-.49)*3.4)
 const c=a+.39*t*t+.095*flow+.105*sin(PI*t*2)*wave
 const root=smooth(t/.18)
 const tuck=(1-smooth(t/.158))*gauss((a-.422)/.126)
 const radius=178-13*tuck+12*root+offset*smooth(t/.39)+4*sin(a*6+s+flow*4)
 const part=-6-12*sin(a*2.8)+s*(.8+1.6*cos(a*8))
 return [s*167*sin(b)+part*cos(b),
  -17-radius*sin(c)*cos(b)-17*flow+t*t*36+flow*wave*10*sin(t*8+s),
  -11+radius*cos(c)*cos(b)-67*t*t+15*flow]
}
for(let s of [-1,1]){
 // A continuous roll of hair under the individual locks, swept along
 // the same guides. Its tangents turn with the part on both sides.
 const rootPoint=(u,v)=>{
  const a=.454+2.27*(s===1?u:1-u)
  const fade=smooth(v/.09)*smooth((1-v)/.37)
  const lift=fade*(14+1.6*sin(17*a+v*8)+.81*cos(37*a-v*9))
  // Overlap the two halves beneath the wisps. Flatten the cleft
  // near the part, then tuck the front edge below the hairline.
  const t=v*.69
  const [x,y,z]=partLine(a,t,s)
  const h=1-smooth(v/.24)
  const rise=lift+h*(7+2*sin(39*a+s))-27*(1-smooth((a-.454)/.107))
  return [x-6*s*h,y-rise*sin(a),z+rise*cos(a)]
 }
 const roll=grid(176,48,rootPoint)
 const tangent=new Float32Array(roll.attributes.position.count*3)
 const {position,uv}=roll.attributes
 for(let j=0;j<=48;j++)for(let i=0;i<=176;i++){
  const k=j*177+i
  V().fromBufferAttribute(position,min(j+1,48)*177+i)
   .sub(V().fromBufferAttribute(position,max(0,j-1)*177+i)).normalize().toArray(tangent,k*3)
  uv.setX(k,i/176*.999)
 }
 roll.setAttribute('fiberTangent',new T.BufferAttribute(tangent,3))
 mesh(crown,roll,rootsMat)
 for(let j=0;j<84;j++){
  const path=Array.from({length:14},(_,k)=>{
   const q=k/13,h=sin(PI*q)
   const a=.025+j*.0058+.007*sin(j*4+q*7)
   const v=.014+(.33+.24*(.5+.5*cos(j)))*q
   const [x,y,z]=rootPoint(s===1?a:1-a,v)
   const offset=.004+h*(.012+.008*sin(j*2.32))
   return [x,y*(1+offset),z*(1+offset)]
  })
  tube(crown,filaments[j%3],path,t=>.51*sin(PI*t)**.42,18,4)
  hairStrands++
 }
 for(let j=0;j<22;j++){
  const a=.46+j*.105+R(-.05,.05)
  const h=R(-6,5)
  const path=Array.from({length:21},(_,i)=>partLine(a+.049*sin(i*.45+a*14)*sin(PI*i/20),i/20,s,h+2.61*sin(i*.47+j)))
  lock(crown,path,R(8.5,18.5),44,7)
 }
 // Offset the short part hairs so they bridge the shallow cleft at
 // different angles. The outer arcs break up the backlit silhouette.
 for(let j=0;j<48;j++){
  const a=R(.422,1.94),h=R(1,16),d=R(-.09,.09)
  const path=Array.from({length:13},(_,i)=>{
   const t=i/12
   let [x,y,z]=partLine(a+d*sin(PI*t),t*.61,s,h*sin(PI*t))
   return [x-s*5*(1-t),y,z]
  })
  lock(crown,path,R(.7,3.6),28,2,false)
 }
 for(let i=0;i<6;i++){
  const h=i*4
  lock(crown,[[-14+s*7,-84-h,125],[-14+s*24,-99-h,152+h*.45],[s*64,-111-h,153],
   [s*113,-53-h*1.2,121],[s*146,-20-h*.58,68],[s*157,-7-h*.71,7],[s*142,8+h*.41,-115],[s*60,52,-182]],R(5,13),49,7)
 }
 // Fine, shallow angles over the forehead and the temple.
 for(let j=0;j<22;j++){
  const x=R(24,87),h=R(-7,7)
  const start=-86+.0034*x*x+h
  const path=[[s*x,start,surface(x,start)-3],[s*(x+14),start+3,surface(x+14,start+3)+5],
   [s*(x+31),start+14,surface(x+31,start+14)+10],[s*130,-38+h,93],[s*147,-23,56]]
  tube(crown,filaments[j%3],path,t=>.21+.54*sin(PI*t),23,4)
  hairStrands++
 }
 for(let i=0;i<2;i++)lock(crown,[[s*145,-30,62],[s*141,7,55],[s*134,51+i*4,72],[s*140,89,97],[s*130,121+i*8,102],[s*146,162+i*6,68]],1,36,2,false)
}
const braidMats=[mat(0xad6926,.59,0,{emissive:0x361d0c}),mat(0xde9a4f,.62,0,{emissive:0x603a16}),mat(0xe7b775,.66,0,{emissive:0x734a20})]
// A strand follows a figure eight in the cross section. At the
// centre it alternates over and under the next strand. Use the local
// scalp normal so the flat side of the plait follows the skull.
function braid(p,path,r,turns){
 const curve=spline(path),woven=p===crown,n=turns*(woven?32:20)
 for(let i=0;i<3;i++){
  const width=t=>woven?r*(.64+.38*sin(PI*t)+.093*sin(29*t+i)+.064*cos(47*t-2*i)):r
  const coords=[]
  for(let j=0;j<=n;j++){
   const t=j/n,q=curve.getPointAt(t),d=curve.getTangentAt(t)
   const front=woven?V(q.x,(q.y+30)*.52,q.z+12).normalize():V(0,0,1)
   const axis=V().crossVectors(d,front).normalize()
   const relief=V().crossVectors(axis,d)
   const slip=woven?.63*sin(8*t)+.32*sin(16*t)+.093*sin(i+t*29):0
   const a=t*turns*tau+i*tau/3+slip
   const w=width(t)
   coords.push(q.addScaledVector(axis,w*.653*sin(a)).addScaledVector(relief,w*.39*sin(2*a)).toArray())
  }
  tube(p,woven?hairMats[i]:braidMats[i],coords,(t,a)=>width(t)*(.43+.023*cos(5*a+19*t+i)),n,10,woven?.84:1)
  if(!woven)continue
  const strand=spline(coords)
  const frames=strand.computeFrenetFrames(n,false)
  for(let f=0;f<18;f++){
   const line=frames.normals.map((normal,j)=>{
    const t=j/n,a=2.4*f+1.1*t+.51*sin(13*t+i+f)
    const w=width(t)*(.46+.077*sin(28*t+f*4))+(f%5?0:4.7*sin(t*12+f)**4)
    return strand.getPointAt(t).addScaledVector(normal,w*sin(a)).addScaledVector(frames.binormals[j],w*cos(a)).toArray()
   })
   tube(p,filaments[f%3],line,t=>.43*sin(PI*t)**.38,n,4)
   hairStrands++
  }
 }
}
braid(crown,[[-86,-101,126],[-114,-85,124],[-145,-72,92],[-166,-56,57],[-176,-39,9],[-166,-24,-54],[-137,-19,-94],[-101,-4,-137]],11.3,5)
function flower(p,x,y,z,r){
 const f=group(p,x,y,z)
 for(let i=0;i<5;i++){let a=i*tau/5;bead(f,pearl,r*.56*sin(a),r*.56*cos(a),1,r*.31,r*.54,r*.24).rotation.z=-a}
 bead(f,gold,0,0,3,r*.37)
 batch(f);return f
}
for(let i=0;i<5;i++)flower(crown,-169,-35+i*4,-36+i*13,R(5,10)).rotation.y=-1.4
for(let i=0;i<3;i++){
 let k=R(-6,6)
 lock(crown,[[-22,-109,158],[-80,-87+k,146],[-96,-52,129+k],[-121,-20+k,103],[-142,7+k,74],[-138,47+k,65]],1,27,1,false)
 lock(crown,[[30,-116,153],[69,-65,166+k],[86,-15,154],[109,32+k,166],[116+k,78,187],[91,134,166]],R(1,4),39,4,i<2)
}
// Sweep locks over the gap from the crown into the nape.
for(let j=0;j<7;j++){
 const d=j*10
 lock(crown,[[-118,-87,-74],[-152,-27,-50-d],[-141,15,-33-d],[-133,62,-68-d*.27],[-124,134,-108-d*.19]],16,26,5)
}
for(let j=0;j<16;j++){
 lock(crown,[[-17,-78,119],[-23-j*.65,-91-j*.92,146],[-51,-90-j*1.7,161+j*.46],
  [-84,-64-j*2.6,147],[-123,-33-j*2.4,118],[-156,-12-j*1.55,63],[-168,-21,1]],
  R(1.6,4.8),36,3,j%3===0)
}
// Rounded bedding for the part and shorter, lifted wisps crossing it.
// Taper the forehead end inside the skull.
tube(crown,hairbase,Array.from({length:52},(_,i)=>{
 const a=.365+i*.046,r=139+23*smooth(i/4)
 return [-6-12*sin(a*2.8),-17-r*sin(a),-11+r*cos(a)]
}),t=>.4+9*smooth(t/.12),70,14)
for(let s of [-1,1]){
 for(let j=0;j<38;j++){
  const a=.444+j*.033+.024*sin(j*11+s)
  const path=Array.from({length:10},(_,i)=>{
   const t=i/9,angle=a+.12*t+(.038+.026*sin(5*j))*sin(t*PI+s*.26)
   const r=176-20*(1-smooth(t/.32))*gauss((a-.43)/.147)+18*smooth(t*3.47)+5*sin(t*PI+j)
   return [-6-12*sin(a*2.8)+s*(t*86-8+6.1*sin(j*4)),-17-r*sin(angle)*(1-.1*t*t),-11+r*cos(angle)*(1-.1*t*t)]
  })
  tube(crown,hairMats[j%3],path,t=>.05+(1.01+.52*sin(j*2))*sin(PI*t)**.81,26,8)
 }
 for(let j=0;j<12;j++){
  const q=j/11,k=6*sin(13*q+s)
  const path=[[-16+s*j,-68-j,116],[-15+s*(6+j),-77-j*1.8,137+j*.6],
   [-15+s*(19+j),-91-j*2,157+j*.86],[s*56,-94+k-2*j,159+j*.55],
   [s*105,-55+k-2.7*j,129],[s*141,-18-2.1*j,75],[s*151,-21+5*sin(j),23]]
  lock(crown,path,3.6+1.4*sin(j*4),44,3)
 }
}
// Narrow fibres lean across the part in small groups. Keep their
// jitter local so changes here do not alter the shoulder and skirt.
for(let i=0;i<164;i++){
 const s=i%2?-1:1,a=.415+.008*i+.016*sin(i*11)
 const path=Array.from({length:12},(_,j)=>{
  const t=j/11,b=a+.1*t+.021*sin(PI*t+i*.29)
  const r=179-17*(1-smooth(t/.27))*gauss((a-.44)/.126)+20*smooth(t*4.3)+5*cos(1.72*i+4*t)-14*t*t
  return [-6-12*sin(a*2.8)+s*(t*87-5-3*sin(i)), -17-r*sin(b),-11+r*cos(b)]
 })
 tube(crown,filaments[i%3],path,t=>.47*sin(PI*t)**.46,23,4)
 hairStrands++
}
// Break the contour with a few longer arcs lifted off the crown.
for(let j=0;j<56;j++){
 const a=.49+1.75*(j*.618%1),s=j%4?-1:1
 const path=Array.from({length:18},(_,i)=>{
  const t=i/17,h=sin(PI*t)
  const b=a+.092*h*cos(j*2.31+t*6)+.043*t
  return partLine(b,.06+t*.74,s,-2+(15+12*(.5+.5*sin(j*1.59)))*h+4*sin(j+t*15))
 })
 tube(crown,filaments[j%3],path,t=>.31+.36*sin(PI*t),34,4)
 hairStrands++
}
for(let j=0;j<22;j++){
 const a=sin(j*5.79),b=sin(j*1.77)
 const path=[[-49,-91,145],[-71,-73+a*7,148],[-90,-43+b*7,139],
  [-109,-23+b*5,115],[-128,3+a*7,95],[-134,37+b*14,85],
  [-125+b*9,58+a*12,104],[-129+a*11,106+b*26,95]]
 tube(crown,filaments[j%3],path,t=>.46*sin(PI*t)**.62,36,4)
 hairStrands++
}
// Small streams cross the larger flows and pick up light over the temple.
for(let j=0;j<226;j++){
 const s=j%6?-1:1,a=.47+(j*.618%1)*1.81,phase=j*1.07
 const path=Array.from({length:17},(_,i)=>{
  const t=i/16,k=sin(t*PI)
  const drift=.096*sin(5*t+phase)+.033*sin(11*t+phase*.43)
  return partLine(a+drift*k,.015+.82*t,s,6+k*(14+5.2*cos(phase+t*9)+3.7*sin(19*t+phase)))
 })
 tube(crown,filaments[j%3],path,t=>.44*sin(PI*t)**.48,30,4)
 hairStrands++
}
// Bridge the braid into the swept hair. Let loose hairs describe
// longer arcs at the crown, and let shorter ones curl across the temple.
const beforeBraid=seed
for(let j=0;j<9;j++){
 const k=j*2.84
 lock(crown,[[-34,-105,146],[-87,-81-k,145],[-126,-50-k,113],
  [-155,-21-k,62],[-164,-10-k,4],[-147,-11-k,-92],[-69,21,-169]],6+3*sin(j*2),44,5)
}
for(let j=0;j<56;j++){
 const h=sin(j*13.71),k=cos(j*7.3)
 const path=[[-22,-92,144],[-60,-89+h*8,157],[-96,-61+k*15,142],[-123,-25+h*10,117],
  [-132,-10+h*12,97],[-130,9+k*12,93],[-129,29+h*18,88],[-134,58+h*27,82]]
 tube(crown,filaments[j%3],path,t=>.71*sin(PI*t)**.48,34,4)
 hairStrands++
}
for(let j=0;j<76;j++){
 const a=.42+1.79*(j*.617%1),s=j%3?-1:1
 const path=Array.from({length:20},(_,i)=>{
  const t=i/19,k=sin(t*PI)
  return partLine(a+.12*k*sin(9*t+j)+.14*t,.02+.98*t,s,k*(16+15*sin(t*5+j)+8*cos(t*22+j*.36)))
 })
 tube(crown,filaments[j%3],path,t=>.46*sin(PI*t)**.48,36,4)
 hairStrands++
}
// Small crossing waves emerge in staggered groups on both sides
// of the part. Keep these wisps above the base of the larger locks.
for(let j=0;j<178;j++){
 const s=j%3?-1:1,a=.451+1.48*(j*.618%1)
 const path=Array.from({length:15},(_,i)=>{
  const q=i/14,wave=sin(PI*q)
  const k=a+.036*q+wave*(.046*sin(a*12+q*5)+.015*sin(j*.77+q*5))
  const t=q*(.42+.13*cos(j*7))
  const [x,y,z]=partLine(k,t,s)
  const lift=wave*(11+4*sin(j*2.31+q*8))+6*(1-q)
  return [x-s*(8+6*sin(j))*(1-q),y-lift*sin(k),z+lift*cos(k)]
 })
 tube(crown,filaments[j%3],path,t=>.58*sin(PI*t)**.51,23,4)
 hairStrands++
}
// Start the fine hairs of the widow's peak just inside the forehead.
// They turn away from the skin before joining the two swept sections.
for(let j=0;j<60;j++){
 const s=j%3?1:-1,f=(j+.5)/60
 const x=-15+s*(1+f*7)+2.4*sin(5.7*j)
 const y=-76-12*f+2.1*cos(11*j)
 const a=sin(3.1*j)
 const line=[[x,y,surface(x,y)-2],[x+s*1.4,y-4,surface(x,y-4)+2.5],
  [x+s*(6+2*a),y-10,149+4*a],[x+s*(22+4*a),y-17,158+5*f],
  [x+s*48,y-14+7*a,157],[x+s*76,y-3,130]]
 if(j%5===0)tube(crown,hairMats[j%3],line,t=>1.8*sin(PI*t)**.68,23,6)
 tube(crown,filaments[j%3],line,t=>.69*sin(PI*t)**.47,22,4)
 hairStrands++
}
// Sections swept into the braid close the strip of visible scalp.
// Separate the guides near the temple and reunite them behind the ear.
for(let j=0;j<8;j++){
 const q=j/7,h=4*sin(j*3.48)
 lock(crown,[[-29,-99,143],[-65,-102-q*14,151+h*.41],[-96,-84-q*20,136+h*.44],
  [-119,-71-23*q,115+h*.33],[-143,-55-23*q,85+h],[-162,-38-22*q,43],[-161,-30,-20]],9+3*q,39,5)
}
// Continue the hair bed under the braid and the far temple.
for(const side of [-1,1])for(let j=0;j<5;j++){
 const q=j/4
 const line=[[side*36,-109,128],[side*69,-94-27*q,131],
  [side*99,-81-22*q,115],[side*124,-65-20*q,93],
  [side*145,-45-25*q,64],[side*154,-32-28*q,19],[side*150,-31,-50]]
 tube(crown,hairMats[j%2],line,t=>12*sin(PI*t)**.57,38,11)
}
// Lift a few fine loops past the silhouette. Their free lengths
// respond to the breeze with different phases.
for(let j=0;j<82;j++){
 const a=.56+1.81*((j*.618)%1),side=j%4?-1:1
 const path=Array.from({length:23},(_,i)=>{
  const t=i/22,k=sin(t*PI)
  return partLine(a+.081*k*sin(7*t+1.72*j)+.21*t,.015+.89*t,side,
   k*(23+13*sin(6*t+j*2.7)+9*cos(t*13+.43*j)))
 })
 const attr=tube(crown,filaments[j%3],path,t=>.41*sin(PI*t)**.4,36,4).geometry.attributes.uv
 for(let k=0;k<attr.count;k++)attr.setX(k,attr.getX(k)+2*(j%61+64*(4+j%6)))
 hairStrands++
}
// Tuck shorter locks beneath the far side of the part.
for(let j=0;j<5;j++){
 const y=j*4
 tube(crown,hairMats[j%3],[[9,-110,133],[34,-114-y,152],[61,-103-y,134],
  [86,-94-y,117],[107,-67-y,86],[133,-49,33]],t=>9*sin(PI*t)**.52,32,10)
}
// Fine hair crosses the temples in front of the larger waves.
for(let j=0;j<86;j++){
 const q=(j*.618)%1,phase=j*1.77,side=j%4?-1:1
 const wave=6*sin(phase)+2*cos(phase*3)
 const line=[[side*22,-94,131],[side*48,-107-14*q,163+wave],
  [side*78,-92-28*q,158+wave*.56],[side*111,-56-42*q+wave,134+5*q],
  [side*140,-32-42*q,105+wave],[side*165,-17-42*q+wave,57],
  [side*175,-25-27*q,-2+wave],[side*159,-11-31*q,-62]]
 tube(crown,filaments[j%3],line,t=>(.51+.12*sin(phase))*sin(t*PI)**.58,40,4)
 hairStrands++
}
// The folded edge in front of the braid starts in the part, bends
// around the temple and vanishes behind the ear.
for(let i=0;i<9;i++){
 const f=i/8,h=sin(i*2.41)
 lock(crown,[[-23,-89,136],[-40,-91-10*f,157],[-65,-70-18*f,151+4*h],
  [-86,-44-21*f,139+5*h],[-114,-21-18*f,110+3*h],[-139,-6-15*f,75+2*h],
  [-153,6-22*f,39],[-158,-4-21*f,-2],[-144,-6-19*f,-69]],3.8+2.1*f,46,6)
}
// Sweep the hair behind the earlobe over the back of the skull.
for(let i=0;i<12;i++){
 const k=i*7.6
 lock(crown,[[-142,-51,-18-k*.31],[-150,-9,-16-k*.34],[-146,31,-25-k*.42],
  [-143+.07*k,75,-28-k*.51],[-138+.21*k,128,-46-k*.57],
  [-141+.21*k,161,-81-k*.57],[-121+.26*k,196,-139-k*.62]],11+2*sin(i),32,5)
}
// The hairline turns down at the temple before it sweeps behind the ear.
// Splay the short strands over the brow, independently of the long locks.
for(let i=0;i<56;i++){
 const f=i/55,k=sin(5.2*i),s=cos(8.3*i)
 const path=[[-28-7*f,-84-8*f,137],[-53,-84-8*f,149+4*k],
  [-66-4*k,-66-13*f,148+6*s],[-81-12*f,-36-9*f+3*k,139+6*s],
  [-99-11*f,-13+5*s,117+5*k],[-118-8*f,-2+9*k,94+5*s],
  [-135,14+11*k,70+4*s]]
 tube(crown,filaments[i%3],path,t=>(.44+.18*k)*sin(t*PI)**.58,28,4)
 hairStrands++
}
for(let i=0;i<14;i++){
 const k=sin(i*4.1),h=cos(i*5.4)
 const path=[[-34,-91,146],[-55,-70,154+4*k],[-69,-44+6*k,149+2*h],
  [-87,-16+5*k,132+3*h],[-104,8+4*h,114+2*k],
  [-126,27+9*h,90+3*k],[-140,38+4*h,46+3*k]]
 tube(crown,filaments[i%3],path,t=>(.45+.19*k)*sin(t*PI)**.52,35,4)
 hairStrands++
}
// Tuck the back of the part into the gathered lengths. Follow the
// longitudes of the hair base down past the occipital curve.
for(let j=0;j<16;j++){
 const a=.16+.087*j
 const line=Array.from({length:12},(_,i)=>{
  const t=i/11,h=-.84+1.69*t,theta=a+.18*t+.056*sin(7*t+j)
  return [-166*sin(theta)*cos(h),-58+149*sin(h),-51-161*cos(theta)*cos(h)]
 })
 line.push([line[11][0]-6,100,-120-45*cos(a)],[-106,148,-136])
 lock(crown,line,14+2*sin(3.72*j),34,4)
}
// Root hairs cross the centre of the part at different depths.
for(let i=0;i<32;i++){
 const s=i%2?1:-1,h=sin(i*1.81),w=cos(i*3.12)
 const line=[[-16+3*w,-80-6*h,135],[-15+4*w,-87-6*h,149],
  [-15+s*(8+2*h),-94-7*h,152+2*w],[-16+s*21,-96-9*h,157+4*w],
  [-15+s*41,-92-9*h,158+4*w]]
 tube(crown,i%3?hairMats[i%2]:filaments[i%3],line,t=>(1.1+.41*w)*sin(t*PI)**.54,18,6)
 hairStrands++
}
seed=beforeBraid
batch(crown)
// Recess the cut ends under the parted hair. Carry both the opaque
// volume and the thin filaments around the same rounded hairline.
for(const o of crown.children){
 if(!o.material?.userData.hair)continue
 const {position,fiberTangent,normal}=o.geometry.attributes
 const offset=(x,y,z,out)=>{
  const peak=gauss((x+15)/14)*smooth((y+115)/45)*smooth(-y/36)*smooth((z-103)/37)
  const arc=gauss((abs(x)-74)/33)*gauss((y+63)/42)*smooth((z-60)/61)*smooth(-y/34)*smooth((y+151)/35)
  return out.set(0,-10*peak+5*arc,-16*peak+3*arc)
 }
 // Transform the highlight direction with the same local bend as
 // the hair. The inverse transpose transports the surface normal.
 const p=V(),d=V(),dx=V(),dy=V(),dz=V(),v=V(),bend=new T.Matrix3()
 for(let j=0;j<position.count;j++){
  const {x,y,z}=p.fromBufferAttribute(position,j)
  if(z<60||y>0||y< -151)continue
  offset(x,y,z,d)
  if(d.lengthSq()<1e-7)continue
  offset(x+.1,y,z,dx).sub(d).multiplyScalar(10)
  offset(x,y+.1,z,dy).sub(d).multiplyScalar(10)
  offset(x,y,z+.1,dz).sub(d).multiplyScalar(10)
  bend.set(1,0,0,dx.y,1+dy.y,dz.y,dx.z,dy.z,1+dz.z)
  v.fromBufferAttribute(fiberTangent,j).applyMatrix3(bend).normalize().toArray(fiberTangent.array,j*3)
  v.fromBufferAttribute(normal,j).applyMatrix3(bend.invert().transpose()).normalize().toArray(normal.array,j*3)
  p.add(d).toArray(position.array,j*3)
 }
}
for(let i=0;i<29;i++){
 let left=i<21,x=left?R(-465,-145):R(22,114),z=left?R(-115,101):R(-140,6)
 let points=[[left?-116:12,-30,-109],[left?-161:46,56,-91]]
 let phase=R(0,tau),a=R(14,35),length=R(539,982),rate=R(10,22)
 for(let j=0;j<18;j++){
  let t=j/17,b=t*rate+phase+.75*sin(8*t+phase)
  points.push([mix(left?-185:62,x,smooth(t*3.2))+a*sin(b)-(left?63:0)*sin(PI*t),120+t*length,mix(-92,z+a*cos(b),smooth(t*6+.21))])
 }
 lock(tresses,points,R(10,23),48,7)
}
for(let i=0;i<9;i++){
 let p=i*12
 lock(tresses,[[-122,-70,-34],[-148,-3,-18],[-160-p*.42,62,9],[-139-p,137,35],[-168-p,203,27],[-204-p,326,87]],18,27,5)
}
// Loose sections spreading over the shoulder and the stone coping.
for(let i=0;i<17;i++){
 const k=R(0,111)
 lock(tresses,[[-132,-71,-31],[-167,3,26],[-217,70+k*.2,54],[-235-k*.46,116+13*sin(i),87],[-312-k*.45,138+k*.65,105+17*cos(i)],[-362-R(0,91),231+k,115+21*sin(i)],[-309-k,373+k,112],[-346-k,498+k,147],[-417,633,120]],R(8,23),48,7)
}
// The heavy locks cross behind the hand, then peel apart at the parapet.
const cascades=[
 [[32,97,-81],[71,176,-16],[61,283,12],[89,372,52],[56,458,59],[49,521,76],[110,619,108],[91,705,135],[27,772,163],[63,899,171]],
 [[39,95,-66],[89,196,-13],[109,309,24],[82,417,47],[125,502,68],[139,558,93],[77,637,153],[90,707,168],[134,770,180],[102,837,197]],
 [[52,101,-75],[125,206,-6],[133,305,24],[143,385,55],[175,453,68],[151,531,105],[168,565,121],[196,616,156],[134,704,167],[152,792,189]],
 [[41,108,-90],[54,214,34],[36,299,87],[69,391,96],[54,501,122],[24,562,129],[46,624,158],[66,702,191],[27,784,207],[8,818,218]]
]
for(const [part,guide] of cascades.entries())for(let i=-2;i<=2;i++){
 const path=[[18,4,-116],...guide.map(([x,y,z],j)=>{
  const swing=smooth((j-2)/4),bias=i*1.82+part
  return [x+8*i+R(-8,8)+swing*24*sin(j*1.4+bias),
   y+R(-9,9)+i*3*j+swing*14*cos(j+bias),z+R(-9,9)+18*swing*cos(j*1.36+bias)]
 })]
 lock(tresses,path,i===0?19:R(4,13),79,7)
}
// The loose nape is distinct from the braid. It fills the hollow behind
// the ear, then spreads onto the shoulder instead of hanging in a bundle.
for(let i=0;i<12;i++){
 let k=R(0,105)
 lock(tresses,[[-110,-64,-2],[-124,10,23],[-129-k*.6,76,46],[-171-k,119,67],[-216-k,151+k*.4,93],[-276-k,256+k*.45,112]],R(7,18),31,6)
}
// Separate loose curls can cross the silhouette and show sky between turns.
for(let i=0;i<8;i++){
 const k=R(-34,14),q=R(-68,47),depth=R(-47,8)
 const path=[[25,21,-109],[55,156,-65],[108,235,18],[147+k+15*cos(i),336,50],[148+k+17*sin(1.88*i),397+q*.55,82],
  [172+k+21*cos(1.1*i),474+q*.7,127],[170+k,548+q,135],[193+k,603+q,153],[179+k,656+q,163],
  [107+k,726+q,154],[133+k,799+q,171],[130+k,890+q,158]]
 for(let j=5;j<path.length;j++){
  path[j][0]+=26*sin(1.61*j+2*i)+12*cos(.81*j+i)
  path[j][2]+=depth
  if(j<8){
   path[j][0]-=(i%3===0?22:9)*gauss((j-5)/1.82)
   path[j][1]+=23*sin(1.92*i+.99*j)
  }
 }
 lock(tresses,path,R(1.4,4.3),88,6,i<4)
}
// A few strands fall in front of the collarbone, under the jaw.
for(let i=0;i<5;i++){
 const x=i*3.1
 lock(tresses,[[-127,2,41],[-141,69,76],[-128+x,116,102],[-101+x,167,108],[-92+x,210,124],
  [-66+x,248,137],[-64+x,288,152],[-82+x,330,159],[-67+x,396,165]],
  i===2?8:2.6,53,6,i>0&&i<4)
}
for(let i=0;i<6;i++){
 let q=i*6
 lock(tresses,[[30,108,-114],[20,171,-73],[15+q,213,3],[7+q,241,53],[35+q,297,72],[34+q,392,50]],11,28,4)
}
// A few wind-lifted strands separate from the heavy waves.
for(let i=0;i<9;i++){
 let q=R(-46,31)
 lock(tresses,[[-127,13,29],[-196,77,109],[-303,113+q,127],[-382,107+q,143],[-450,159+q,138],[-476,236+q,165]],1.8,30,2,false)
}
// Fill the backlit edge behind the shoulder.
for(let i=0;i<8;i++){
 const k=i*6
 lock(tresses,[[-97,-44,-83],[-175,58,-71],[-232,110,-40],[-299-k,117,11],[-374-k,178,31],
  [-359-k,260,102],[-423-k,367,108],[-363,512,135]],18,52,6)
}
// A few independent strands curve away from the windswept outside edge.
for(let j=0;j<15;j++){
 const x=R(-38,38),y=R(-47,42)
 lock(tresses,[[-125,-19,-32],[-178,76,36],[-240,112+y*.51,84],
  [-332+x,111+y,136],[-411+x,166+y,149],[-433+x,258+y,141],[-467+x,341+y,125]],1.6,43,3,false)
}
// Shorter locks tucked between the skull and the shoulder. They stay
// behind the ear and don't follow the loose tips across the cheek.
for(let j=0;j<6;j++){
 const x=j*8
 lock(tresses,[[-106,8,-21],[-119+x*.61,62,-17],[-109+x,119,-24],
  [-137+x,174,1],[-172+x,194,43],[-198+x,253,62]],12,32,5)
}
// The nape opens as the chin comes down. A fan of shorter hairs links
// the ear to the back of the shoulder without swinging across the jaw.
for(let j=0;j<8;j++){
 const q=j*5
 lock(tresses,[[-120,3,5],[-126+q,76,-9],[-123+q,130,14],
  [-151+q,167,29],[-224+q,221,69]],11,29,4)
}
const beforeNeck=seed
for(let j=0;j<7;j++){
 const k=j*5.4
 lock(tresses,[[53,59,-124],[94+k,127,-92],[103+k,178,-67],[117+k,229,-5],
  [99+k,275,29],[84+k,338,54],[102+k,395,61]],9,36,6)
}
seed=beforeNeck
const gown=group(body)
// One continuous neck/shoulder silhouette, with a folded neckline.
const torso=[[35,-8,60,61],[110,-29,61,66],[165,-80,72,72],[197,-116,97,89],[222,-143,128,106],[263,-150,143,124],[324,-159,149,127],[367,-158,150,124]]
// Each meridian starts exactly on the last row of the face. Its
// first tangent turns with the head and the other follows the sternum.
const collarRows=48,bridgeRows=22,cols=361,rim=266*cols
const throat=group(gown)
const neckMesh=grid(cols-1,bridgeRows+collarRows,(u,v)=>{
 const a=faceAngle(u),t=max(0,(v*(bridgeRows+collarRows)-bridgeRows)/collarRows)
 const y=mix(154+20*cos(a),367,t)
 const side=sin(a+1.061),exposed=smooth(cos(a+1.061)*2)
 const chin=gauss((y-142)/43)*smooth((side+.24)/1.24)
 const sternum=gauss((side+.45-.0069*(y-108))/.24)*gauss((y-163)/71)
 const hollow=gauss((side-.38)/.28)*gauss((y-197)/29)
 return [interp(torso,y,1)+side*interp(torso,y,2)+34*chin,y,
  cos(a+1.061)*interp(torso,y,3)+exposed*(4.8*gauss((y-217-side*23)/12)+8*sternum-5*hollow+12*chin)]
},(x,y,z,u,v)=>{
 const c=C(0xf1b798).multiplyScalar((.54+.36*smooth((x+110)/142))*(.47+.53*smooth((y-102)/131)))
 const t=min(1,v*(bridgeRows+collarRows)/bridgeRows)
 return new T.Color().fromBufferAttribute(face.attributes.color,rim+Math.round(u*360))
  .lerp(c,smooth(t)).multiplyScalar(1-.12*sin(PI*t)**2)
})
// Carry the face material across the seam. Each row has a very different
// physical width here, so fade the reflected light by distance along skin.
neckMesh.setAttribute('softNormal',neckMesh.attributes.normal.clone())
neckMesh.setAttribute('restSkin',neckMesh.attributes.position.clone())
mesh(throat,neckMesh,faceMat)
const joinThroat=(()=>{
 const {position:pos,normal,softNormal,restSkin,uv}=neckMesh.attributes,rest=pos.array.slice()
 let bind=true
 const diffuse=V(),baseN=V(),endN=V()
 const a=V(),b=V(),c=V(),d=V(),p=V(),relative=new T.Matrix4()
 const end=bridgeRows*cols
 return (breath,smile)=>{
  head.updateMatrix();gown.updateMatrix()
  relative.copy(gown.matrix).invert().multiply(head.matrix)
  for(let i=end;i<pos.count;i++){
   const x=rest[i*3],y=rest[i*3+1],z=rest[i*3+2]
   if(y>216)continue
   const follow=(breath*10+smile*4)*smooth((211-y)/106)
   const swallow=(breath*3.3-smile*1.8)*gauss((y-162)/28)*smooth((x+85)/67)
   pos.setXYZ(i,x+follow+swallow,y+follow*.35-swallow,z+swallow*.63)
  }
  for(let i=0;i<cols;i++){
   a.fromBufferAttribute(face.attributes.position,rim+i).applyMatrix4(relative)
   d.fromBufferAttribute(pos,end+i)
   const span=a.distanceTo(d),reach=min(33,.33*span)
   b.fromBufferAttribute(face.attributes.position,rim+i-cols).applyMatrix4(relative)
    .sub(a).setLength(-reach).add(a)
   c.fromBufferAttribute(pos,end+i+cols).sub(d).setLength(-min(18,.225*span)).add(d)
   const m=gauss((faceAngle(i/360)+.89)/.64)
   // Leave room for the tendon that runs below the ear.
   c.z+=6*m;c.y-=15*m
   b.z-=3*m;b.y-=1.5*m
   for(let j=0;j<bridgeRows;j++){
    const t=j/bridgeRows,k=1-t
    p.copy(a).multiplyScalar(k*k*k).addScaledVector(b,3*k*k*t)
     .addScaledVector(c,3*k*t*t).addScaledVector(d,t*t*t).toArray(pos.array,3*(j*cols+i))
   }
  }
  pos.needsUpdate=true
  neckMesh.computeVertexNormals()
  if(bind){
   const inverse=relative.clone().invert()
   for(let i=0;i<cols;i++){
    let distance=0
    a.fromBufferAttribute(face.attributes.restSkin,rim+i)
    for(let j=0;j<=bridgeRows+collarRows;j++){
     const k=j*cols+i
     if(j){
      b.fromBufferAttribute(pos,k).applyMatrix4(inverse)
      distance+=a.distanceTo(b)
      a.copy(b)
     }
     a.toArray(restSkin.array,k*3)
     uv.setXY(k,0,-smooth(distance/48))
    }
   }
   bind=false
  }
  softNormal.array.set(normal.array)
  for(let i=0;i<cols;i++){
   baseN.fromBufferAttribute(face.attributes.normal,rim+i).transformDirection(relative)
   a.fromBufferAttribute(face.attributes.softNormal,rim+i).transformDirection(relative)
   endN.fromBufferAttribute(normal,end+cols+i)
   // Distribute the sharp change of light direction under the mandible
   // over the skin stretched between the two attachment points.
   for(let j=0;j<=bridgeRows;j++){
    const t=j/bridgeRows,k=j*cols+i
    diffuse.copy(baseN).lerp(endN,smooth(t)).normalize()
    p.fromBufferAttribute(normal,k).lerp(diffuse,1-.43*sin(PI*t)).normalize().toArray(normal.array,k*3)
    p.lerp(a,1-smooth(t*1.8)).normalize().toArray(softNormal.array,k*3)
   }
  }
  softNormal.needsUpdate=true
 }
})()
for(let j=0;j<5;j++){
 let p=[[-196,234,124],[-146,263+j*7,155],[-111,302+j*8,151],[-86,326+j*7,143],[-56,335+j*7,134],[-14,306+j*6,108],[6,249,44]]
 tube(gown,[gold,lace,satin,gold,silk][j],p,[1.7,4,6,2,7][j],32)
 if(!j){
  let q=spline(p)
  for(let i=0;i<32;i++)bead(gown,pearl,...q.getPoint(i/32).toArray(),2.6)
 }
}
tube(gown,gold,[[-173,168,42],[-141,202,106],[-118,216,120],[-76,245,116],[-47,252,102],[-19,227,71],[-4,189,30]],1.15)
ell(gown,gold,-47,263,104,7,11,3)
ell(gown,gem,-47,263,107,5,8,3)
ell(gown,satin,-182,485,0,203,272,161).rotation.z=.31
// The skin runs inside the sheer oversleeve. Ease out of the shoulder
// into a long upper arm, round the bent elbow and narrow to the cuff.
const sleeve=group(body)
const sleevePath=[[-185,198,121],[-191,271,132],[-185,347,141],[-171,435,146],
 [-164,518,159],[-144,553,173],[-105,548,184],[-49,507,192],[7,447,188],[52,386,181]]
// Distribute the first rings over an elliptical deltoid. The axial
// derivative is zero at the top, so the pleats emerge from a round cap.
const cap=.116
const sleeveAxis=spline(sleevePath)
const along=t=>t>=cap?t:t*t*(2-t/cap)/cap
const armCurve={getPoint:t=>sleeveAxis.getPoint(along(t)),getTangent:t=>sleeveAxis.getTangent(along(t))}
const armWidths=[[cap,55],[.162,55],[.26,49],[.38,43],[.54,41],[.69,41],[.84,31],[1,21]]
const width=t=>t<cap?.1+62.9*sin(.5*PI*t/cap):
 interp([[cap,63],[.17,64],[.25,62],[.39,62],[.52,82],[.64,83],[.8,61],[.954,30],[1,32]],t,1)
const gauze=mat(0x968aa1,.71,.013,{transparent:true})
gauze.onBeforeCompile=prog=>{
 prog.vertexShader='varying vec3 weave;\n'+prog.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n weave=position;')
 prog.fragmentShader='varying vec3 weave;\n'+noiseGL+prog.fragmentShader.replace('#include <opaque_fragment>',`
  vec2 st=weave.xy+.29*weave.z;
  float fiber=noise(st*vec2(.62,1.35))-.5;
  float edge=pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),2.);
  float folds=noise(vec2(weave.x*.14,weave.y*.026));
  float thread=noise(weave.xy*vec2(1.2,.31))-.5;
  float diffuse=clamp(dot(normal,normalize(vec3(-.27,.76,.65))),0.,1.);
  float gather=smoothstep(400.,560.,weave.y);
  float cap=1.-smoothstep(255.,392.,weave.y);
  float shadow=1.-.32*cap*smoothstep(152.,251.,-weave.x);
  outgoingLight*=.50+.18*fiber+.27*folds+.096*thread;
  outgoingLight+=vec3(.021,.037,.074)*diffuse*diffuse*(.78+.29*folds);
  outgoingLight+=vec3(.036,.017,.009)*smoothstep(105.,204.,weave.z)*(1.-gather);
  outgoingLight+=vec3(.109,.081,.079)*edge+vec3(.028,.013,.006)*gather;
  outgoingLight*=1.-.43*smoothstep(561.,619.,weave.y);
  outgoingLight*=shadow;
  diffuseColor.a=clamp(.4-.054*cap+.43*edge+.12*folds+.3*gather+.11*thread,.21,.94);
  #include <opaque_fragment>`)
}
const cloth=tube(sleeve,gauze,armCurve,(t,a)=>{
 const pinch=gauss((t-.53)/.185)
 const gather=gauss((t-.94)/.088)
 const rib=8*a+1.6*sin(4*a)+4*t+2*sin(12*t+a)
 const tuck=49*t-2*a+2.1*sin(3*a+11*t)+.65*cos(6*a-7*t)
 const creases=.057*sin(rib)+.024*cos(17*a-10*t+1.72*sin(19*t+a))
  +.019*cos(29*a-19*t)+(.017+.091*pinch)*sin(tuck)+.043*gather*cos(14*a-8*t)
 // At the shoulder, shallow flutes leave the seam, sweep across the
 // upper arm and gather in two diagonal folds above the elbow.
 const across=a+1.6*(t-.12)+.31*sin(9*t+a)+.23*cos(3*a)
 const hang=.049*sin(9*across)+.031*sin(15*a+2*sin(5*a)-7*t)+.016*cos(22*a+12*t)
 const pull=t-.311+.097*cos(a-.61)
 const bend=.102*gauss(pull/.026)-.051*gauss((pull-.039)/.023)
  +.078*gauss((pull+.094-.027*sin(3*a))/.024)
 const fold=mix(smooth((t-.014)/.089)*(hang+bend*smooth((sin(a)+.27)/.92)),
   creases,smooth((t-.309)/.13))
 // Pull in the cloth on the inside of the bend. Let a bag of fabric
 // hang outside the elbow, where it spreads over the coping.
 return width(t)*(1+fold+pinch*(.093-.36*cos(a)))
},100,88)
cloth.renderOrder=-3
const underArm=mat(0xd89879,.76)
underArm.onBeforeCompile=skin.onBeforeCompile
tube(sleeve,underArm,armCurve,(t,a)=>{
 const r=t<cap?.1+54.9*sin(.5*PI*t/cap):interp(armWidths,t,1)
 return r*(1+.045*cos(a+.41)*gauss((t-.198)/.079))
},100,44,.93)
const shell=cloth.geometry,folds=shell.attributes.position
// Follow the shoulder cap with threads stitched into the volume.
for(let j of [0,1]){
 const line=[]
 for(let i=0;i<=88;i++){
  const t=j+5.8+10.4*(1+sin(tau*i/88+.08))
  const a=Math.floor(t)*89+i
  const pt=V().fromBufferAttribute(folds,a)
   .lerp(V().fromBufferAttribute(folds,a+89),t-Math.floor(t))
  line.push(pt.toArray())
  if(j===1&&i%2===0)bead(sleeve,pearl,pt.x,pt.y,pt.z,i%6?1.19:1.84)
 }
 tube(sleeve,j===0?lace:gold,line,j===0?.84:.92,96,6)
}
// Drape folds spilling over the parapet
for(let i=0;i<7;i++)tube(gown,i%2?satin:silk,[[-347,564,129],[-226,648,180+i*6],[-91-i*12,679,163+i*7],[-47-i*12,732,182+i*7],[-66-i*14,889,225]],(t,a)=>18+4*sin(7*a+12*t),36,18)
const hand=group(body), ring=group(body,211,253,157)
ring.rotation.set(.13,-.58,-.19)
// Close the end of the fluted volume and sew the edging onto the last pleats.
const tip=V(...sleevePath.at(-1))
for(let j of [97,99,100]){
 const path=[]
 for(let i=0;i<=88;i++)path.push(V().fromBufferAttribute(folds,j*89+i).toArray())
 tube(sleeve,j===99?gold:lace,path,1.14,96,6)
}
mesh(sleeve,grid(88,1,(u,v)=>V().fromBufferAttribute(folds,8900+Math.round(u*88)).lerp(tip,v).toArray()),silk)
// Smoothly union tapered segments before extracting one closed hand surface.
// The ellipsoidal cross section flattens the palm and rounds out at each joint.
const digits=[
 [[97,292,175,18],[125,243,180,12],[157,218,171,10],[181,207,165,8.1],[202,209,157.7,7.2]],
 [[103,301,185,18],[130,262,191,12],[164,237,194,10.4],[186,238,190,8.2],[205,249,182,7.3]],
 [[108,309,189,17],[133,281,198,11],[164,260,203,9.7],[185,265,199,7.9],[198,281,191,6.9]],
 [[110,314,185,14],[134,300,195,9.8],[159,284,199,8.6],[173,287,194,7.6],[182,299,185,6.1]],
 [[96,304,163,19],[129,277,152,15],[153,245,137,11.2],[172,233,129,9.4]]]
function handSurface(){
 // This spacing keeps the narrow creases between fingers manifold.
 const step=1.83,nx=149,ny=150,nz=78,size=nx*ny*nz
 const field=new Float32Array(size).fill(60),cell=new Int32Array(size)
 const origin=[-42,179,103],stride=[1,nx,nx*ny]
 function bone(a,b,flat,blend){
  const [x,y,z,r]=a,dx=b[0]-x,dy=b[1]-y,dz=(b[2]-z)/flat
  const inv=1/(dx*dx+dy*dy+dz*dz),margin=max(r,b[3])+blend+4
  const lo=origin.map((o,i)=>max(0,Math.floor((min(a[i],b[i])-o-margin)/step)))
  const hi=origin.map((o,i)=>min([nx,ny,nz][i],Math.ceil((max(a[i],b[i])-o+margin)/step)))
  for(let k=lo[2];k<hi[2];k++)for(let j=lo[1];j<hi[1];j++)for(let i=lo[0];i<hi[0];i++){
   const slot=i+j*nx+k*nx*ny
   const X=origin[0]+i*step-x,Y=origin[1]+j*step-y,Z=(origin[2]+k*step-z)/flat
   const t=sat((X*dx+Y*dy+Z*dz)*inv)
   let d=sqrt((X-dx*t)**2+(Y-dy*t)**2+(Z-dz*t)**2)-mix(r,b[3],t)
   const prev=field[slot],weight=max(0,1-abs(d-prev)/blend)
   field[slot]=min(prev,d)-blend*.25*weight*weight
  }
 }
 bone([29,410,182,24],[79,350,182,25],.81,8)
 bone([76,355,182,24],[105,305,182,31],.71,11)
 bone([98,311,180,27],[119,275,181,29],.69,13)
 for(let path of digits)for(let j=1;j<path.length;j++){
  bone(path[j-1],path[j],j===1?.84:.96,j===1?11:j===2?5:2.6)
 }
 const pos=[],colors=[],idx=[]
 const offsets=[0,1,nx,nx+1,nx*ny,nx*ny+1,nx*ny+nx,nx*ny+nx+1]
 // One vertex per sign-changing cell, at the mean of its edge crossings.
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){
  const m=i+j*nx+k*nx*ny
  if(abs(field[m])>5)continue
  let p=[0,0,0],n=0
  for(let c=0;c<8;c++)for(let axis=0;axis<3;axis++){
   if(c&(1<<axis))continue
   let a=field[m+offsets[c]],b=field[m+offsets[c]+stride[axis]]
   if((a<0)===(b<0))continue
   p[0]+=c&1;p[1]+=(c>>1)&1;p[2]+=c>>2;p[axis]+=a/(a-b);n++
  }
  if(!n)continue
  cell[m]=pos.length/3
  const x=origin[0]+(i+p[0]/n)*step,y=origin[1]+(j+p[1]/n)*step,z=origin[2]+(k+p[2]/n)*step
  // Tendons fan from the wrist and flatten into the knuckles.
  let tendon=0
  for(let j=0;j<4;j++){
   const q=digits[j][1],t=(355-y)/(355-q[1])
   const mid=mix(75,q[0],t)
   tendon+=gauss((x-mid)/4.1)*smooth(t/.29)*smooth((1.14-t)/.26)
  }
  let knuckle=0,crease=0
  for(let j=0;j<4;j++)for(let k=2;k<=3;k++){
   const [u,v,w]=digits[j][k]
   if(abs(x-u)>16||abs(y-v)>16||z<w)continue
   const offset=x-u+.38*(y-v)
   const envelope=gauss((y-v)/8)*smooth((z-w)/5)
   knuckle+=gauss(offset/6.4)*envelope
   crease+=(gauss((offset-1)/.97)+.67*gauss((offset+2)/.89))*envelope
  }
  // Flatten the index pad against the upper braid. Deform the existing
  // closed mesh to preserve the fine gaps between the other fingers.
  const pressure=gauss((x-202)/8)*gauss((y-209)/7)*smooth((158-z)/7)
  // Let the pad meet the recessed crossing, with a shallower centre
  // than the uncompressed flesh around it.
  const pinch=gauss((x-201)/11)*gauss((y-209)/8)*smooth((163-z)/11)
  let relief=0,weight=0
  for(let j=0;j<4;j++)for(let k=1;k<4;k++){
   const [u,v,w]=digits[j][k],[a,b,c]=digits[j][k+1]
   const dx=a-u,dy=b-v,dz=c-w
   const t=sat(((x-u)*dx+(y-v)*dy+(z-w)*dz)/(dx*dx+dy*dy+dz*dz))
   const dist=(x-u-t*dx)**2+(y-v-t*dy)**2+(z-w-t*dz)**2
   const influence=gauss(dist/148)*smooth((z-w-t*dz)/6)
   relief-=influence*sin(PI*t)**2*(k===1?1.26:.79)
   weight+=influence
  }
  const along=(x-78)*.59-(y-350)*.807,across=(x-78)*.807+(y-350)*.59
  const wrist=gauss(across/15)*gauss(along/23)
  const hollow=gauss((across+13)/9)*gauss((along-9)/18)
  const taper=gauss(along/18)*gauss(across/35)*across*.131
  const edge=gauss((x-87)/11)*gauss((y-362)/12)
  pos.push(x+.56*pressure+2.6*edge-.807*taper,y+1.8*edge-.59*taper,z+1.18*pressure-2.12*pinch+.78*wrist+2.1*edge-2.3*hollow+1.78*tendon*smooth((z-190)/12)
   +1.29*knuckle-.47*crease+relief/max(1,weight))
  let flush=0
  for(const path of digits)for(const q of path.slice(1)){
   flush=max(flush,exp(-((x-q[0])**2+(y-q[1])**2)/157))
  }
  colors.push(...C(0xf7bf9e).lerp(C(0xda735d),flush*.47+.13*knuckle).multiplyScalar(.77+.27*smooth((x-68)/102)-.22*crease-.22*pressure-.18*pinch+.066*tendon).toArray())
  for(let a=0;a<3;a++){
   if((field[m]<0)===(field[m+stride[a]]<0))continue
   let u=stride[(a+1)%3],v=stride[(a+2)%3]
   if(field[m]>0)[u,v]=[v,u]
   idx.push(cell[m],cell[m-u],cell[m-u-v],cell[m],cell[m-u-v],cell[m-v])
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(idx);geo.computeVertexNormals()
 return geo
}
const palm=handSurface(),nails=[]
mesh(hand,palm,bodySkin)
const nail=mat(0xf6bfb1,.26),ivory=mat(0xf9d6bc,.38)
for(let j=0;j<4;j++){
 const path=digits[j],q=path.at(-1),v=V(...q).sub(V(...path.at(-2))).normalize()
 const seat=group(hand,q[0]-2*v.x,q[1]-2*v.y,q[2]+q[3]*.87)
 nails.push(seat)
 seat.rotation.set(.06,-Math.asin(v.z),Math.atan2(v.y,v.x),'ZYX')
 ell(seat,nail,0,-1,0,7.78,4.47,1.77)
 ell(seat,ivory,5.96,-1,.8,1.38,3.27,.72)
}
for(let i=0;i<30;i++){
 let a=i*tau/30
 bead(hand,i%2?gold:pearl,61+25*sin(a),375+18*sin(a),184+23*cos(a),i%5?2.6:4.2)
}
// The thumb and index hold the hoop. Bend the other three fingers by
// different amounts, including the nail beds, about their middle joints.
const curlFingers=(()=>{
 const {position}=palm.attributes,rest=position.array.slice()
 const joints=digits.map(d=>V(...d[2])),bones=[]
 const delta=V(),line=V(),p=V()
 for(let i=0;i<rest.length;i+=3){
  if(rest[i]<134||rest[i+2]<161)continue
  p.fromArray(rest,i)
  let best=Infinity,which=0
  for(let j=0;j<4;j++)for(let k=1;k<4;k++){
   const a=digits[j][k],b=digits[j][k+1]
   delta.set(p.x-a[0],p.y-a[1],p.z-a[2])
   line.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
   const u=sat(delta.dot(line)/line.lengthSq())
   const distance=delta.addScaledVector(line,-u).length()-mix(a[3],b[3],u)
   if(distance<best){best=distance;which=j}
  }
  if(!which)continue
  const weight=smooth((p.x-joints[which].x+13)/23)
  if(weight>0)bones.push({i,which,weight})
 }
 const basis=nails.map(n=>({q:n.quaternion.clone(),p:n.position.clone()}))
 const rotations=joints.map(()=>new T.Quaternion()),euler=new T.Euler()
 let previous=-1
 return grip=>{
  if(abs(grip-previous)<.002)return
  previous=grip
  for(let j=1;j<4;j++){
   const bend=[0,.064,.118,.224][j]*grip
   const r=rotations[j].setFromEuler(euler.set(0,bend*.63,bend))
   nails[j].position.copy(basis[j].p).sub(joints[j]).applyQuaternion(r).add(joints[j])
   nails[j].quaternion.copy(r).multiply(basis[j].q)
  }
  for(const {i,which,weight} of bones){
   p.fromArray(rest,i)
   delta.copy(p).sub(joints[which]).applyQuaternion(rotations[which]).add(joints[which])
   p.lerp(delta,weight).toArray(position.array,i)
  }
  position.needsUpdate=true
  palm.computeVertexNormals()
 }
})()
const hoopRadius=44
function loopPoint(t){return [hoopRadius*cos(t*tau),hoopRadius*sin(t*tau),0]}
braid(ring,Array.from({length:37},(_,i)=>loopPoint(i/36)),6,14)
for(let i=0;i<16;i++)bead(ring,gold,...loopPoint(i/16),1.8)
braid(body,[[66,41,-100],[120,151,-83],[141,263,-67],[169,358,7],[207,351,93],[186,290,144]],5.5,14)
for(let i=0;i<7;i++)lock(gown,[[-144,13,0],[-166,88,29],[-221,144,63],[-338+i*8,187+i*4,116],[-302-i*8,324+i*6,142],[-387+i*10,490-i*6,179],[-342,632+i*8,166]],R(12,23),42,7)
for(let i=0;i<6;i++)lock(gown,[[35,10,-116],[35,131,-116],[24+i*7,211,-54],[16+i*3,276+i*6,91],[22+i*5,344+i*8,115],[14+i*4,457+i*8,137]],R(9,16),32,6)
// Beaded embroidery follows the actual fluted surface.

for(let k=0;k<4;k++){
 let points=[]
 for(let j=6;j<=97;j++){
  const angle=54+k*8+4.5*sin(j*.112+k*.92)+1.4*cos(j*.23-k)+6*gauss((j-29)/9)
  const seam=6.8+10.4*(1+sin(tau*angle/88+.08))
  const u=Math.floor(angle)
  if(j<seam)continue
  if(!points.length){
   const row=Math.floor(seam)
   const sample=r=>V().fromBufferAttribute(folds,r*89+u)
    .lerp(V().fromBufferAttribute(folds,r*89+u+1),angle-u)
   points.push(sample(row).lerp(sample(row+1),seam-row).toArray())
  }
  let q=V().fromBufferAttribute(folds,j*89+u)
   .lerp(V().fromBufferAttribute(folds,j*89+u+1),angle-u)
  points.push(q.toArray())
  if((j+k)%5===0){
   bead(sleeve,k%2?gold:pearl,q.x,q.y,q.z+1,1.26)
   let a=V().fromBufferAttribute(folds,j*89+(u+2)%88)
   bead(sleeve,gold,a.x,a.y,a.z+1,1.3,3.3,1).rotation.z=.83*sin(j*.41)
  }
 }
 tube(sleeve,k%2?gold:lace,points,.63,83,4)
}
for(let i=0;i<5;i++)lock(gown,[[-132,-31,-40],[-165,43,2],[-185,80,59],[-212,100+i*9,96],[-251-i*7,150,99],[-267,209+i*4,112],[-294-i*4,301,123]],9,31,6)
// Draw finer groups between neighbouring guides, with their blend
// changing over the length. This lets hair share a bend over the shoulder
// and leave it in different directions. Stay within one moving rig.
for(const guide of draped){
 const {curve,phase,fall,p}=guide
 const anchor=curve.getPointAt(.49)
 let other,nearest=Infinity
 for(const candidate of draped){
  if(guide===candidate||p!==candidate.p||fall!==candidate.fall)continue
  const distance=anchor.distanceTo(candidate.curve.getPointAt(.49))
  if(distance>17&&distance<nearest){other=candidate.curve;nearest=distance}
 }
 if(!other||nearest>96)continue
 const start=fall?.28:.14,spread=fall?19:25
 const samples=Array.from({length:37},(_,j)=>{
  const t=mix(start,.94,j/36),f=.51+.42*sin(9*t+phase)
  return curve.getPointAt(t).lerp(other.getPointAt(t),f)
 })
 for(let j=0;j<6;j++){
  const offset=phase+.29*j
  const path=samples.map((point,i)=>{
   const t=i/36,k=sin(PI*t)
   const u=offset+14*t+.67*sin(t*11+phase)
   return point.clone().add(V((spread*cos(u)+j-3)*k,k*(fall?5:19)*sin(u),k*(16+spread*.78*sin(u+phase)))).toArray()
  })
  const attr=tube(p,filaments[j%3],path,t=>(.52+.17*cos(j))*sin(PI*t)**.48,41,4).geometry.attributes.uv
  const key=2*(Math.floor(phase*10)+64*(8+j))
  for(let i=0;i<attr.count;i++)attr.setX(i,attr.getX(i)+key)
  hairStrands++
 }
}
batch(tresses);batch(hand);batch(ring);batch(sleeve);batch(gown)
// Sample both light directions in a volume in body coordinates. The
// trilinear splats represent the cross sections, not the number of vertices.
// Bake the two transmission factors onto the resting meshes just once.
function shadeHair(){
 const nx=140,ny=189,nz=94,plane=nx*ny,step=6
 const density=new Float32Array(plane*nz)
 const back=new Float32Array(density.length),skyLight=new Float32Array(density.length)
 const point=V(),offset=V(525,273,264)
 head.position.set(13,7,0)
 head.rotation.set(-.071,1.207,.297,'ZYX')
 head.updateMatrix()
 function cell(p,part){
  point.copy(p)
  if(part===crown)point.applyMatrix4(head.matrix)
  point.add(offset).multiplyScalar(1/step)
 }
 for(const {samples,r,taper,part} of deposits){
  const n=samples.length-1
  for(let i=1;i<=n;i++){
   const length=samples[i].distanceTo(samples[i-1])
   const count=Math.ceil(length/4)
   for(let j=0;j<count;j++){
    const f=(j+.5)/count
    cell(point.lerpVectors(samples[i-1],samples[i],f),part)
    const {x,y,z}=point,w=max(.72,r*taper((i-1+f)/n)/step*.71)
    const amount=.22*(length/count)/step*(1-.44/w)
    const rad=w*1.59
    for(let k=max(0,Math.ceil(z-rad));k<=min(nz-1,z+rad);k++)
     for(let b=max(0,Math.ceil(y-rad));b<=min(ny-1,y+rad);b++)
      for(let a=max(0,Math.ceil(x-rad));a<=min(nx-1,x+rad);a++){
       const q=((a-x)**2+(b-y)**2+(k-z)**2)/(rad*rad)
       if(q<1)density[a+b*nx+k*plane]+=amount*(1-q)**2
      }
   }
  }
 }
 deposits.length=0
 // Light from the upper right, behind the head, and a broader source
 // from above and in front. Bilinear transport spreads the shadow with distance.
 for(let y=1;y<ny;y++)for(let x=nx-2;x>0;x--)for(let z=1;z<nz-1;z++){
  const i=x+nx*y+plane*z,j=i+1,k=i-nx
  const a=mix(back[j],back[j-nx],.51),b=mix(back[j-plane],back[j-plane-nx],.51)
  back[i]=min(6,mix(a,b,.62)+density[i])
  skyLight[i]=min(6,.92*mix(mix(skyLight[k],skyLight[k-1],.2),mix(skyLight[k+plane],skyLight[k+plane-1],.2),.62)+density[i])
 }
 function transmission(field,i,u,v,w){
  const a=mix(mix(field[i],field[i+1],u),mix(field[i+nx],field[i+nx+1],u),v)
  i+=plane
  const b=mix(mix(field[i],field[i+1],u),mix(field[i+nx],field[i+nx+1],u),v)
  return Math.round(255*exp(-mix(a,b,w)))
 }
 for(const part of [crown,tresses,gown])for(const o of part.children){
  if(!o.material?.userData.hair)continue
  const p=o.geometry.attributes.position,light=new Uint8Array(p.count*2).fill(255)
  for(let j=0;j<p.count;j++){
   cell(point.fromBufferAttribute(p,j),part)
   const {x,y,z}=point
   if(x<0||x>=nx-1||y<0||y>=ny-1||z<0||z>=nz-1)continue
   const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z),i=a+b*nx+c*plane
   light[2*j]=transmission(back,i,x-a,y-b,z-c)
   light[2*j+1]=transmission(skyLight,i,x-a,y-b,z-c)
  }
  o.geometry.setAttribute('lightPath',new T.BufferAttribute(light,2,true))
 }
}
shadeHair()
body.traverse(o=>{if(filaments.includes(o.material)||o.material===upperLash||o.material===lowerLash)o.renderOrder=-2})
const fillCheek=duration=>smooth((duration-.055)/.39)
let releasedPressure=0
let lastBlink=0,lastBreath=0,lastPressure=0,lastSmile=0,exhaleEnd=-10,delightAt=-10,lastDelivery=null
// The elbow stays on the stone while the shoulder rolls over it. Weight
// the embroidery, the gauze and the arm in the same body coordinates.
const moveArm=(()=>{
 const ca=cos(.38),sa=sin(.38),slope=Math.tan(.07)
 const railHeight=(x,z)=>924-284-27/cos(.07)-slope*(ca*(x+188)-sa*(z-170))
 const surfaces=sleeve.children.map(o=>{
  const {position}=o.geometry.attributes
  const rest=position.array.slice(),weights=new Float32Array(rest.length)
  for(let i=0;i<rest.length;i+=3){
   const x=rest[i],y=rest[i+1],z=rest[i+2]
   const wrist=smooth((x+141)/161)*smooth((570-y)/122)
   const shoulder=smooth((541-y)/244)*(1-wrist)
   weights[i]=shoulder
   weights[i+1]=wrist
   weights[i+2]=gauss((x+117)/88)*gauss((y-481)/76)*sin(.099*y+.037*x+.057*z)
  }
  const fabric=o===cloth
  return (lean,roll,drop,dy,m)=>{
   const p=position.array
   for(let i=0;i<rest.length;i+=3){
    const x=rest[i],y=rest[i+1],z=rest[i+2]
    const shoulder=weights[i],wrist=weights[i+1],pleat=weights[i+2]*lean
    const X=x+shoulder*roll+wrist*((m[0]-1)*x+m[4]*y+m[12])+3*pleat
    const Y=y+shoulder*drop+wrist*(m[1]*x+(m[5]-1)*y+m[13])-(1-shoulder-wrist)*dy+3.8*pleat
    const Z=z+9*lean*shoulder+4.2*pleat
    // Top plane of the coping after the rail's Y and Z rotations.
    const gap=railHeight(X,Z)-dy-Y
    const squash=gap>=16?0:gap<=-16?-gap:(16-gap)**2/64
    p[i]=X-.22*squash
    p[i+2]=Z+.14*squash
    p[i+1]=railHeight(p[i],p[i+2])-dy-(gap+squash)
   }
   position.needsUpdate=true
   if(fabric)o.geometry.computeVertexNormals()
  }
 })
 return (lean,follow,t)=>{
  // Rotate about the index pad so the pinch remains on the braid.
  const a=.061*lean-.027*follow+.009*sin(t*1.98-.3)
  hand.rotation.z=a
  hand.position.set(202*(1-cos(a))+209*sin(a),209*(1-cos(a))-202*sin(a),0)
  hand.updateMatrix()
  const roll=27*lean+5*follow+2*sin(t*1.98)
  const drop=17*lean-3*follow+2.5*sin(t*1.98)
  for(const deform of surfaces)deform(lean,roll,drop,body.position.y-284,hand.matrix.elements)
 }
})()
function animatePrincess(t,breath){
 // Keep watching the last delivery through the flash, even if another
 // bubble is still airborne. Ease off on the last stretch of the flight.
 const age=t-delightAt
 const elapsed=t-exhaleEnd
 // Let the lips lead as the cheeks fill, then release the pressure
 // while the mouth is still rounded. No frame-rate dependent easing.
 const pressure=held?breath*fillCheek(t-held.down):releasedPressure*(1-smooth(elapsed/.28))
 hairSwing.value=releaseBreath*exp(-2.6*elapsed)*sin(7.6*elapsed)*(1-breath)
 const delivery=age<1.4?lastDelivery:flying.at(-1)
 // Once a distant bubble has the wind, glance back at the wand
 // before following the next departure. Keep direct drags in focus.
 const attend=delivery&&!delivery.drag?1-smooth((t-delivery.start-3.2)/1.34)*
  (1-smooth((t-delivery.start-5.28)/.71)):1
 const focus=delivery===lastDelivery?1-smooth((age-.57)/.83):
  delivery?attend*smooth((t-delivery.start)/.84)*(delivery.drag?1:smooth((delivery.life-t+delivery.start)/1.26)):0
 const look=delivery?focus*smooth((delivery.x+145)/440)*(1-breath):0
 const angle=delivery?look*max(-6,min(2,(delivery.y-785)*.012)):0
 const delight=gauss((t-delightAt-.45)/.69)*(1-breath)
 const smile=.83*delight+.24*look
 const follow=max(look,gauss((t-exhaleEnd-.68)/.77)*smooth((t-exhaleEnd)/.43)*(1-breath),delight)
 const lean=.37*breath+.63*pressure
 body.position.y=284+3.6*sin(t*1.98)+1.7*breath
 head.position.set(13+10*lean+6*follow,7+5.3*lean-5*follow,0)
 head.rotation.y=1.207+.009*breath+.038*follow+.009*sin(t*1.38)
 // Turn the chest about the waist, carrying the collar and throat.
 const bend=.068*lean+.009*follow+.005*sin(t*1.98)
 gown.rotation.z=bend
 gown.position.set(-169*(1-cos(bend))+545*sin(bend),545*(1-cos(bend))+169*sin(bend)+12*lean,0)
 if(abs(lastBreath-breath)>.002||abs(lastSmile-smile)>.006||abs(pressure-lastPressure)>.003){
  for(const fn of expression)fn(breath,smile,pressure)
  lastPressure=pressure
  lastSmile=smile
  lastBreath=breath
 }
 head.rotation.x=-.071-.012*breath+.009*sin(t*1.98)
 head.rotation.z=.286+.016*breath+.011*cos(t*1.98)-.049*follow+.008*angle
 joinThroat(breath,smile)
 let blink=max(.158+.073*breath+.065*smile+.021*angle,gauss(((t+.6)%4.81-2.72)/.11),gauss((t%7.3-5.17)/.093))
 for(let fn of eyeRigs)fn(blink,t,look,angle,.79*pressure+.93*smile)
 lastBlink=blink
 tresses.rotation.z=.019*sin(t*1.7)+.009*sin(t*3.35)
 tresses.rotation.x=.022*cos(t*1.37)
 moveArm(lean,follow,t)
 curlFingers(.23+.74*lean-.18*follow+.036*sin(t*2.4))
 // Pivot about the crossing under the index pad instead of the
 // centre of the hoop, so the sway does not open a gap in the grip.
 ring.rotation.y=-.58+.046*sin(t*1.4)
 ring.position.x=211+12*(cos(ring.rotation.y)-cos(-.58))
 ring.position.z=157-12*(sin(ring.rotation.y)-sin(-.58))
}

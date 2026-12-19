// Keep the architecture seed independent of changes to the figure.
seed=2596045303
const valley=group(scene,0,0,focal)
valley.rotation.x=.168
const town=group(valley,0,-308*5,0)
town.scale.setScalar(5)
const river=d=>75+58*sin(d*.006+2)+.048*(d-600)
function unpackLight(data){
 const bytes=atob(data),out=new Uint8Array(bytes.length)
 for(let i=0;i<out.length;i++)out[i]=bytes.charCodeAt(i)
 return out
}
const bakeTex=new T.DataTexture(unpackLight(lightBytes),448,2400,T.RGFormat)
bakeTex.magFilter=bakeTex.minFilter=T.LinearFilter
bakeTex.needsUpdate=true
const litData=new Uint8Array(512*4),houseLights=new T.DataTexture(litData,512,1)
houseLights.needsUpdate=true
// Irradiance in the streets, and lamp images mirrored through the water plane.
function lightField(w,h){
 let map=new T.DataTexture(new Uint8Array(w*h),w,h,T.RedFormat)
 map.minFilter=map.magFilter=T.LinearFilter
 return map
}
const spill=lightField(176,300),specularRiver=lightField(192,768)
const snowShade=lightField(512,800)
const festivalU={value:0},cheerU={value:0}
const townUniforms={festival:festivalU,cheer:cheerU,winter:winterU,snowShade:{value:snowShade},streetLight:{value:spill},reflections:{value:specularRiver},tm:clockU,night:nightU,lumen:{value:houseLights},bake:{value:bakeTex}}
const haze=`uniform float winter,festival,cheer;
vec3 mist(vec3 c,float d){
 if(winter>.5){
  float mist=.033+.45*smoothstep(650.,2460.,d)+.51*smoothstep(1840.,3530.,d);
  return mix(c,vec3(.24,.301,.508),mist);
 }
 float f=.12*smoothstep(870.,2190.,d)+.88*smoothstep(840.,5700.,d);
 return mix(c,mix(vec3(.053,.091,.18),vec3(.023,.057,.14),night),f*.94);}`
function masonry(tint,stone=1){
 return new T.ShaderMaterial({uniforms:{...townUniforms,tint:{value:C(tint)},stone:{value:stone}},
 vertexShader:`varying vec3 p,n;void main(){p=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec3 p,n;uniform sampler2D bake,streetLight,snowShade;uniform float night,stone;uniform vec3 tint;
 ${haze}
 ${noiseGL}
 vec2 irradiance(vec2 q,float level){return texture2D(bake,vec2(q.x,(q.y+level)*.25)).rg;}
 void main(){
 vec3 normal=normalize(n);
 vec2 q=(p.xz+normal.xz*5.)*vec2(1.,-1.)+vec2(640.,0.);
 q/=vec2(1792.,2400.);
 float level=clamp((p.y-2.)*.04,0.,2.99);
 vec2 gi=mix(irradiance(q,floor(level)),irradiance(q,ceil(level)),fract(level));
 if(q.y>.96||q.x>.89||q.x<.11)gi=vec2(.85,.09);
 vec3 light=mix(vec3(.083,.137,.286),vec3(.059,.098,.23),night)*(.26+.74*gi.r)*(.73+.27*normal.y)
 +vec3(.14,.068,.034)*gi.g +max(0.,dot(normal,vec3(.84,.41,-.35)))*mix(vec3(.115,.097,.159),vec3(.066,.095,.18),night);
 float warmth=texture2D(streetLight,vec2((p.x+480.)/1408.,-p.z/2400.)).r;
 if(-p.z<2370.)light+=vec3(1.84,.724,.224)*warmth*exp(-max(p.y-14.,0.)*.028);
 if(-p.z>1540.&&-p.z<2020.&&abs(p.x-524.)<225.){
  float torch=pow(.5+.5*cos(p.x*.113+p.z*.027),2.)*exp(-abs(p.y-129.)*.015);
  light+=vec3(1.53,.61,.184)*torch;
 }
 vec2 st=vec2(p.x+p.z*.92,p.y+p.z*.54);
 if(p.y<24. && normal.y>.84 && stone<1.5){
  st=p.xz*.54;
  float d=-p.z;
  float riverX=75.+58.*sin(d*.006+2.)+.048*(d-600.);
  float lane=p.x-217.-.26*(d-580.)-9.*sin(d*.041);
  float wet=pow(noise(p.xz*vec2(.26,.64)),3.);
  light+=vec3(.24,.124,.059)*exp(-lane*lane*.0017)*(1.-smoothstep(700.,813.,d))*(.33+wet);
  light+=vec3(.15,.078,.046)*exp(-abs(abs(p.x-riverX)-68.)*.118)*wet;
  light+=vec3(1.52,.62,.17)*exp(-length(p.xz-vec2(143.,-597.))*.042);
  for(int j=0;j<3;j++){
   vec2 delta=p.xz-(j==0?vec2(158.,-591.):j==1?vec2(186.,-583.):vec2(205.,-638.));
   light*=1.-.65*exp(-dot(delta,delta)*.012);
   // Cast the tighter shadow from each boot at the splayed feet.
   vec2 foot=j==0?vec2(5.57,.53):j==1?vec2(1.04,4.85):vec2(4.57,1.51);
   vec2 sole=delta-sign(dot(delta,foot))*foot;
   light*=1.-.95*exp(-dot(sole,sole)*.094);
  }
 }
 float detail=noise(st*.69)*.24+noise(st*.115)*.33+.62;
 if(stone>1.5){
  // Overlapping slate courses. The face toward the sky catches blue light.
  vec2 course=vec2((p.x*.23+p.z*.16)+.5*floor(p.y*.52),p.y*.52);
  float seam=min(fract(course.x),fract(course.y));
  detail*=.51+.61*hash(floor(course))+.41*smoothstep(.03,.21,seam);
  light+=vec3(.019,.042,.084)*max(0.,normal.y);
 }else if(stone>.5){
 vec2 tile=vec2(st.x*.19+floor(st.y*.41)*.5,st.y*.41);
 detail*=.42+.36*hash(floor(tile))+.32*smoothstep(.01,.16,min(fract(tile.x),fract(tile.y)));}
 if(winter>.5){
  float dust=noise(p.xz*.24+p.y*.14);
  float cap=smoothstep(.17,.57,normal.y+.36*(dust-.5)+.13*(detail-.96));
  float east=max(0.,dot(normal,normalize(vec3(.57,.24,-.78))));
  float bounce=gi.r*(.59+.41*gi.r);
  vec3 shade=vec3(.24,.336,.57)*(.35+.65*bounce)+vec3(.22,.159,.096)*gi.g;
  vec3 glint=vec3(.99,.65,.38)*east*(.17+.83*bounce);
  vec3 wall=tint*detail*(shade*1.32+glint*.81)+vec3(.017,.028,.058);
  vec3 drift=(shade+glint)*(.74+.23*dust+.14*detail);
  vec3 white=mix(wall,drift,cap);
  float shadow=texture2D(snowShade,(p.xz*vec2(1.,-1.)+vec2(480.,0.))/vec2(1536.,2400.)).r;
  white*=1.-vec3(.78,.69,.55)*shadow*cap;
  white+=vec3(.93,.44,.12)*warmth*.53;
  white+=vec3(1.,.87,.66)*pow(dust,24.)*cap;
  gl_FragColor=vec4(mist(white,-p.z),1.);
  return;
 }
 if(festival>.5)light+=vec3(.28,.095,.027)*(.21+cheer)*(.32+warmth+gi.g);
 gl_FragColor=vec4(mist(light*tint*detail,-p.z),1.);
 }`})
}
const walls=[0x847771,0xad947f,0x8a6757,0x797989].map(c=>masonry(c))
const roof=masonry(0x435577,2),tile=masonry(0x744953,2),wood=masonry(0x482e2b,0),stone=masonry(0x777285),tree=masonry(0x385943,0)
const patina=masonry(0x486272,2),slate=masonry(0x393c60,2),awning=masonry(0x914938,0)
const street=group(town), panes=[], chimneys=[], ridges=[]
const sage=masonry(0x648260,0),linen=masonry(0xd1a67a,0),clay=masonry(0xb75d3e,0)
const houseState=homes.map(([x,d,w,b,h,r,angle,base],id)=>({x,d,w,b,h,r,base,yaw:angle*PI/180,id,level:0,ignite:Infinity,on:false,hue:0,paintAt:Infinity}))
function pane(x,y,z,w,h,b,id,lum=1){panes.push([x,y,z,w,h,b,id,lum])}
function lamp(x,y,z,r=1){
 const wick=.54+.46*sin(x*.581+z*.116)**2
 cyl(street,wood,x,y+6*r,z,.56*r,.84*r,12*r,6)
 cyl(street,wood,x,y+16*r,z,0,2.5*r,2.4*r,6)
 pane(x,y+13*r,z,2.24*r,3.42*r,2.24*r,510,1.81*wick)
 if(-z<1000){
  cyl(street,wood,x,y+11*r,z,1.76*r,1.04*r,1.36*r,6)
  for(let side of [-1,1])box(street,wood,x+side*1.2*r,y+13*r,z+1.14*r,.28*r,3.76*r,.32*r)
 }

}
function cottage({x,d,w,b,h,r,id,base,yaw}){
 let start=street.children.length,begin=panes.length
 let z=-d,front=z+b/2,wall=pick(walls),roofMat=rnd()<.78?roof:tile
 box(street,wall,x,(h-base)*.5,z,w,h+base,b)
 const style=(id*7+Math.floor(x*.34)+Math.floor(d*.03)+10000)%9
 roofMat=[roof,roof,patina,slate,tile,roof,slate,patina,roof][style]
 if(style<4){
  // Hipped and mansard roofs with a ridge running along the street.
  let cut=style===0?.91:style%2?.61:.24
  houseState[id].ridge=plot(x,h+r*(style===0?.65:1)+.8,z)
  const profile=style===0?[[0,1],[.38,.93],[.53,.77],[.65,.02]]:style<2?[[0,1],[.61,.78],[1,.02]]:[[0,1],[1,.02]]
  const roofShape=grid(4,profile.length-1,(u,v)=>{
   const [level,scale]=profile[Math.round(v*(profile.length-1))]
   const sx=[-1,1,1,-1,-1][Math.round(u*4)]
   const sz=[1,1,-1,-1,1][Math.round(u*4)]
   return [sx*(w*.5+2.6)*(cut+scale*(1-cut)),r*level,sz*(b*.5+2.7)*scale]
  })
  const top=roofShape.toNonIndexed()
  top.computeVertexNormals()
  mesh(street,top,roofMat,x,h,z)
  box(street,stone,x,h+r*(style===0?.65:1),z,w*cut+4,1.6,2.6)
  if(d<1630)for(let k of (w>33?[-1,1]:[0])){
   let a=x+k*w*.226
   // Vary the dormer silhouette from broad, single-slope roofs
   // to a pair of steep gables at different heights.
   const shed=style===0||(id+3*k)%5===0
   const depth=front-b*(shed?.082:.11)
   const high=shed?9:11+2.55*sin(id+2.7*k),span=shed?11.5:8.68
   box(street,wall,a,h+high*.5,depth,span,high,9)
   pane(a,h+high*.54,depth+4.61,span*.58,high*.63,1,id,.13+rnd()*.77)
   if(shed){
    box(street,roofMat,a,h+high+1.6,depth,span+2.1,1.54,13).rotation.x=.31
    box(street,wood,a,h+high*.53,depth+5.32,.74,high*.73,.8)
   }else{
    const pitch=.59+.21*sin(id*3.1)
    for(let side of [-1,1])box(street,roofMat,a+side*2.65,h+high+.86,depth,7.65,1.6,11).rotation.z=-side*pitch
   }
  }
 }else{
  // The roof ridge can move off centre, or end in a bell-shaped parapet.
  const peak=style===5?w*.142:style===8?-w*.106:style===4?.063*w*sin(id*1.27):0
  houseState[id].ridge=plot(x+peak,h+r+1.8,z)
  const gable=new T.Shape()
  gable.moveTo(-w/2,0);gable.lineTo(w/2,0);gable.lineTo(peak,r)
  mesh(street,new T.ExtrudeGeometry(gable,{depth:b,bevelEnabled:false}),wall,x,h,z-b/2)
  for(let sign of [-1,1]){
   const run=w*.5-sign*peak,slope=Math.atan2(r,run),span=Math.hypot(r,run)+5
   const o=box(street,roofMat,x+peak+sign*(run*.5+1),h+r*.5+.9,z,span,3.3,b+7)
   o.rotation.z=-sign*slope
   if(d<1400){
    box(street,wood,x+sign*w*.49,h*.5,front,1.8,h,2)
    box(street,wood,o.position.x,o.position.y,front+3.6,span,2,1.1).rotation.z=o.rotation.z
    if(style===6&&id!==26)for(let j=0;j<4;j++){
     box(street,wall,x+sign*w*(.0625+j*.125),h+r*(1-j*.25),front+4,w*.135,r*.37,4)
     box(street,stone,x+sign*w*(.0625+j*.125),h+r*(1.18-j*.25),front+4,w*.147,1.4,5)
    }
   }
  }
  if(style===7&&d<1550){
   const face=new T.Shape()
   face.moveTo(-w*.51,0)
   face.bezierCurveTo(-w*.49,r*.67,-w*.2,r*.36,-w*.19,r*.93)
   face.lineTo(w*.19,r*.93)
   face.bezierCurveTo(w*.2,r*.36,w*.49,r*.67,w*.51,0)
   mesh(street,new T.ExtrudeGeometry(face,{depth:4,bevelEnabled:false}),wall,x,h,front+2)
   box(street,stone,x,h+r*.95,front+4,w*.46,1.6,6)
   for(let side of [-1,1]){
    const edge=[[.51,0],[.43,.3],[.26,.52],[.19,.93]]
    tube(street,stone,edge.map(([u,v])=>[x+w*side*u,h+r*v,front+6]),.96,14,5)
   }
  }
  const atticDepth=front+(style===7&&d<1550?6.2:style===6&&d<1400&&id!==26?6.2:.5)
  pane(x+peak*.39,h+r*.39,atticDepth,style===4?6:3.8,style===4?3:6,1,id,R(.085,.81))
 }
 box(street,wood,x,h-.6,z,w+2,2.6,b+2)
 for(let j=0;j<(style===2?2:1);j++){
  const cx=x+w*(j?.26:-.27),cz=z+(j?7:-6)
  const cap=h+r*(.68+.097*(id%6))+j*7
  box(street,style%2?wall:stone,cx,(cap+h)*.5,cz,5.8,cap-h,6)
  box(street,stone,cx,cap,cz,7.3,2.4,7.3)
  if(style%3===1)cyl(street,wood,cx,cap+3,cz,2.3,2.5,5,7)
 }
 // The stepped house on the west quay has a projecting hoist.
 if(id===11){
  box(street,wood,x,h+r*.91,front+10,2,2,17)
  box(street,wood,x,h+r*.82,front+9,1.3,1.3,10).rotation.x=-.76
  cyl(street,wood,x,h+r*.68,front+17,.34,.34,r*.45,5)
  box(street,wood,x,h+r*.4,front+17,8,7,7)
  for(const k of [-1,1])box(street,linen,x+2.7*k,h+r*.4,front+17,.72,7.4,7.5)
 }
 const count=h>49?3:h<32?1:2
 for(let i=0;i<count;i++){
  const alley=d>1060
  const spacing=sin(id*13.74+i*.67)
  let y=(i+.51+(alley?.086*spacing:0))*h/count
  if(i&&d<1460)box(street,wood,x,i*h/count,z,w+1,1.55,b+1)
  for(let k of [-1,0,1]){
   if(i===0&&k===0){box(street,wood,x,7,front,8,14,2);continue}
   const paired=i>0&&(style===0||style===5||w<27)
   let u=x+w*((paired?.234:.302)*k+(alley?.053*spacing:0))
   const wide=style===3||paired
   const glassW=R(2.9,4.9)*(wide?1.45:.94)
   const glassH=R(5.2,8.2)*(style===7?1.36:style===1?.73:1)
   const lumen=(.036+1.27*rnd()**2.4)*(.49+.74*sin(id*9.4+i*.71)**2)
   if(!k&&paired)continue
   if(i>0&&d<982&&(id+i*3+k*5)%4===0){
    // Flower boxes and trailing leaves below individual open casements.
    const sill=y-glassH*.5-1.88
    box(street,clay,u,sill,front+3,glassW+3.3,2.3,3)
    for(let j=0;j<7;j++){
     const dx=(j-3)*1.13
     bead(street,j%2?sage:tree,u+dx,sill+1.39+.84*sin(j+id),front+4,1.34,1.17,1.55)
     if(j%2)bead(street,j===1?linen:awning,u+dx,sill+2.38+.84*sin(j+id),front+4.52,.84)
    }
   }
   if(d<1460)box(street,wood,u,y,front,glassW+1.95,glassH+2.31,2)
   // Deep streets have a mixture of shuttered rooms, tall casements
   // and pairs of lights under a single stone lintel.
   const room=(id*13+i*7+k*19+25)%11
   if(!alley&&room===8&&i>0&&!paired){
    // A narrow sash clips one half of a recessed double window.
    for(const sign of [-1,1])pane(u+sign*glassW*.31,y,front+1.24,glassW*.46,glassH,1,id,lumen*(sign>0?1:.39))
    box(street,wood,u,y+glassH*.19,front+1.9,glassW*1.22,.53,.57)
   }else if(alley&&room<3){
    for(let sign of [-1,1])pane(u+sign*glassW*.38,y,front+1.21,glassW*.54,glassH*.88,1,id,lumen*(sign>0?.73:1))
    box(street,stone,u,y+glassH*.55,front+1,glassW*1.69,1.21,2.4)
   }else if(alley&&room===5){
    box(street,wood,u,y,front+1.08,glassW+.95,glassH+.86,1)
   }else pane(u,y,front+1.14,glassW,glassH*(alley&&room===4?1.32:1),1,id,lumen)
   if(d<1170){
    if(wide||style%2)box(street,wood,u,y,front+1.8,.53,glassH+.77,.52)
    box(street,stone,u,y-glassH*.5-.88,front+1.42,glassW+2.42,1.1,2.8)
    if(style%3===1)for(let side of [-1,1])box(street,wood,u+side*(glassW*.5+1.3),y,front+1.4,2.25,glassH+1,.93).rotation.y=side*.41
    if(style===7)for(let j=0;j<7;j++){
     const a=(j+.5)*PI/7
     box(street,stone,u+(glassW*.5+.5)*cos(a),y+glassH*.46+2.27*sin(a),front+1.2,1.6,1.1,1.6).rotation.z=a-PI*.5
    }
   }
  }
  for(let k of [-1,1]){
   const side=Math.sin(yaw+x/d)>0?-1:1
   const intensity=.045+1.04*rnd()**2.3
   if(id===6)continue
   const bay=(id+i*3+k*5+6)%7
   if(alley&&bay===3)continue
   pane(x+side*w*.5,y,z+k*b*(alley?.23+.061*spacing:.23),1.2,alley?5.8+2*sin(id+k):7,alley&&bay===4?7:4,id,intensity)
   if(d<1130){
    box(street,wood,x+side*w*.5,y,z+k*b*.23,1,9,6)
    box(street,stone,x+side*w*.5,y-4.55,z+k*b*.23,3,1,7)
   }
  }
 }
 if(d<1400&&style>=4){
  // Shutter lintels, diagonal braces, and dormers with their own pitched roofs.
  for(let k of [-1,1]){
   box(street,wood,x+k*w*.175,h+r*.19,front+.7,1.35,r*.53,1.4).rotation.z=k*.63
   if(id%3===0)box(street,wood,x+k*w*.34,h*.51,front+1,1.5,h,1.1)
   if((k<0&&id%2)||(k>0&&id%5===0)){
    const a=x+k*w*.31
    box(street,wall,a,h+r*.43,z+6,9,13,10)
    pane(a+k*4.5,h+r*.46,z+6,1,5,4,id,.16+rnd()*.65)
    for(let l of [-1,1])box(street,roofMat,a,h+r*.43+8,z+6+l*3,12,1.8,9).rotation.x=l*.66
   }
  }
  if(id%3===1){
   box(street,wood,x,h*.34,front+3,w*.87,1.5,7)
   box(street,wood,x,h*.34+6,front+6,w*.87,1,1)
   for(let k=-4;k<=4;k++)box(street,wood,x+w*k*.1,h*.34+3,front+6,.74,6,.8)
  }
 }
 if(d<1300&&style<4){
  // Arcaded shopfront and overhanging timber sign.
  const edge=front+7
  box(street,style%2?awning:roof,x,15,front+4,w*.94,1.4,10).rotation.x=.34
  for(let k of [-1,1])box(street,wood,x+k*w*.43,6.9,edge,1,14,1)
  box(street,wood,x-w*.32,22,edge,1,1,13)
  box(street,wood,x-w*.32,18,edge+3,1.3,6,7)
  if(id%2)for(let k of [-1,1])pane(x+k*w*.26,8,front+1.9,6,6.7,1,510,R(.12,.57))
 }
 if(id%4!==1)lamp(x+w*.41,0,front+5,R(.7,1.1))
 if(id%3===1||id%5===0){
  pane(x,11,front+1.1,4.5,4.8,1,510,R(.21,.78))
  box(street,roofMat,x,16,front+2,15,1.5,8).rotation.x=.23
 }
 // Staggered side wings, bay windows and clustered chimney pots.
 if(d<1670){
  const side=id%2?1:-1,offset=side*w*.38
  const stackX=x-w*.27
  const cap=h+r*(.68+.097*(id%6))
  if(style%3!==1)for(let j=0;j<1+id%2;j++){
   const u=stackX+(j-id%2*.5)*3.3
   if(!j&&cap>h+r*.88)chimneys.push(plot(u,cap+6.6,z-6))
   cyl(street,wood,u,cap+3.3,z-6,1.33,1.61,5.1,6)
   cyl(street,stone,u,cap+6.1,z-6,1.89,1.59,1.14,6)
  }
  if(id%4===2&&h>32){
   const y=h*.65
   cyl(street,wall,x+offset,y,front,6.3,5.7,14,8)
   cyl(street,roofMat,x+offset,y+11,front,.34,8.3,9,8)
   cyl(street,wood,x+offset,y-8,front,6.8,3.7,3,8)
   for(const k of [-1,0,1]){
    const a=k*.78
    pane(x+offset+6*sin(a),y,front+6*cos(a),2.8,7,1.6,id,.19+.37*cos(id+k)**2)
   }
  }else if(style%3===0&&abs(x-river(d))>112){
   const tall=h*.64,wx=x+offset,wz=front-3
   box(street,wall,wx,tall*.5,wz,17,tall,16)
   for(let sign of [-1,1]){
    box(street,roofMat,wx+sign*4.6,tall+5,wz,16,1.6,20).rotation.z=-sign*.94
    box(street,wood,wx+sign*7.7,tall*.5,wz+8,1.3,tall,1.3)
   }
   box(street,wood,wx,tall+1,wz,12,5,16)
   pane(wx,tall*.64,wz+8.2,5,7,1,id,.16+.63*sin(id*8)**2)
   box(street,wood,wx,tall*.64,wz+8.9,.68,8,.46)
  }
  if(style>=4){
   for(let j=0;j<3;j++)box(street,wood,x+(j-1)*w*.16,h+r*.16,front+.6,1.1,r*.31,1.4)
   box(street,wood,x,h+2,front+.7,w,1.45,1.3)
  }
 }
 // Gallery of the riverside inn. This wall faces the quay side-on.
 if(id===6){
  const edge=x-w*.5
  box(street,wood,edge-3,22,z,8,2,b+5)
  box(street,patina,edge-4,45,z,12,1.8,b+6).rotation.z=.39
  for(const k of [-1,0,1]){
   const cz=z+k*10.3
   box(street,wood,edge,12,cz,2,19,9)
   pane(edge-1,12,cz,1,15,7,id,.15+.23*(k+1))
   box(street,wood,edge-1.63,16,cz,.71,.82,8)
   for(const side of [-1,1]){
    box(street,wood,edge,34,cz+side*2,1.6,12,4.3)
    pane(edge-1,34,cz+side*2,1,10,3.2,id,.1+.41*sin(k*2+side)**2)
   }
   for(let j=0;j<7;j++){
    const a=(j+.5)*PI/7
    box(street,stone,edge-1.32,39+3.6*sin(a),cz+4*cos(a),2,1.4,2).rotation.x=a
   }
  }
  for(let j=0;j<4;j++){
   const cz=z+(j-1.5)*10.3
   box(street,wood,edge-6,22,cz,1.36,44,1.46)
   box(street,stone,edge-6,2,cz,2.4,4,2.4)
   if(j%2===0){
    cyl(street,wood,edge-7,16,cz,.33,.33,11,5)
    cyl(street,clay,edge-7,11,cz,3.1,1.95,3,8)
    for(let a=0;a<6;a++)bead(street,a%2?sage:tree,edge-7+2*cos(a),12.6,cz+2*sin(a),2,2.1,2)
   }
  }
  for(let j=-8;j<=8;j++)box(street,wood,edge-6.2,26,z+j*2,.67,7,.64)
  box(street,wood,edge-6.2,29.5,z,1,1,b+2)
 }
 if(id===7||id===25){
  // Cloth canopy with a scalloped valance and a street counter.
  for(let j=-4;j<=4;j++){
   const cx=x+j*w*.098,m=j%2?linen:id===7?awning:sage
   box(street,m,cx,18,front+6,w*.102,1.35,12).rotation.x=.33
   bead(street,m,cx,15.94,front+11.6,w*.053,1.5,.55)
  }
  box(street,wood,x,3.1,front+9,w*.8,6,5)
  for(let j=-5;j<=5;j++)bead(street,j%2?clay:linen,x+j*2.1,6.64,front+9,1.26,.91,1.14)
 }
 function plot(a,y,c){
  return [x+(a-x)*cos(yaw)+(c-z)*sin(yaw),y+base,z+(c-z)*cos(yaw)-(a-x)*sin(yaw)]
 }
 for(let i=start;i<street.children.length;i++){
  const o=street.children[i]
  o.position.set(...plot(...o.position.toArray()))
  o.rotateOnWorldAxis(V(0,1,0),yaw)
 }
 for(let i=begin;i<panes.length;i++){
  let a=panes[i]
  panes[i]=[...plot(...a),...a.slice(3),yaw]
 }
}
houseState.forEach(cottage)
const leafCluster=new T.IcosahedronGeometry(1,1)
const leaves=[tree,masonry(0x4a5936,0),masonry(0x294446,0)]
function oak(x,d,r){
 cyl(street,wood,x,r,-d,1.1,1.64,r*2,6)
 const k=R(1.65,2.59)
 for(let i=0;i<9;i++){
  let a=i*2.4,f=r*R(.24,.88)
  let u=x+f*cos(a),v=r*(k+R(-.59,.76)),z=-d+f*sin(a)
  const size=r*R(.31,.61)
  if(d<1130){
   tube(street,wood,[[x,r,-d],[u,v,z]],t=>1.12-t*.73,2,4)
   for(let j=0;j<7;j++){
    const rad=size*R(.24,.56)
    ell(street,pick(leaves),u+cos(2.4*j)*size*.78,v+R(-.85,.89)*size,z+sin(2.4*j)*size*.73,rad,rad*1.35,rad,d<860?leafCluster:dotGeo)
   }
  }
  ell(street,pick(leaves),u,v,z,size,size*R(1,1.39),size,d<860?leafCluster:dotGeo).rotation.y=a
 }
}
for(let i=0;i<148;i++){
 let d=R(500,2330),s=pick([-1,1])
 oak(river(d)+s*R(72,88),d,R(4.1,12.5))
}
const riverPath=(side,off,y)=>Array.from({length:100},(_,i)=>{let d=410+i*26;return [river(d)+side*off,y,-d]})
for(let side of [-1,1]){
 for(let i=0;i<3;i++)tube(street,i===1?wood:stone,riverPath(side,60+i*5,-2),i===0?5:3,128,6)
 for(let j=0;j<33;j++){
  const d=536+j*56+side*12+17*sin(2.43*j+side)
  if([812,1320,2110].some(b=>abs(d-b)<22))continue
  lamp(river(d)+side*(65+2*sin(j)),0,-d,.76+.37*cos(j*4.41+side)**2)
 }
}
// Two banks and a channel with its own undulating surface.
for(let s of [-1,1]){
 let g=grid(112,146,(u,v)=>{let d=420+v*4300;let dx=59+(s===1?u:1-u)*2350
 return [river(d)+s*dx,-1+min(104,max(0,dx-125)*(.14+.08*sin(d*.009)))+min(60,max(0,d-1620)*.083),-d]})
 mesh(town,g,masonry(0x79707b))
}
const water=new T.ShaderMaterial({uniforms:townUniforms,
 vertexShader:`varying vec2 w; uniform float tm; void main(){vec3 p=position;
 p.y+=.35*sin(.61*p.z+tm*2.)+.24*cos(.46*p.x+tm);w=vec2(uv.x,p.z);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec2 w; uniform float tm,night,cheer;uniform sampler2D reflections;
 ${noiseGL}
 void main(){
 float a=noise(vec2(w.x*36.,w.y*1.9+tm*1.8)),b=noise(vec2(w.x*11.+tm*.62,w.y*.49-tm));
 float ripple=noise(vec2(w.x*64.,w.y*3.8-tm*2.2));
 float swirl=clouds(vec2(w.x*4.+tm*.17,w.y*.061+tm*.39))-.5;
 float current=clouds(vec2(8.*w.x+.7*b,w.y*.027+tm*.29));
 float q=abs(w.x-.5)+.071*(a-.5)+.23*(current-.5);
 vec2 uv=vec2(w.x+(a+b-1.)*.096+swirl*.129,(-w.y-394.+(b-.5)*74.+(ripple-.5)*34.+swirl*65.)/2100.);
 float streak=texture2D(reflections,uv).r;
 vec3 sky=mix(vec3(.044,.081,.19),vec3(.013,.038,.101),night);
 vec3 c=sky*(.47+.43*a+.46*b)*(.38+1.12*current)*(1.-.83*smoothstep(.02,.48,q));
 float wake=texture2D(reflections,uv+vec2(.079*swirl,.008)).r;
 float broken=smoothstep(.21,.84,ripple+.48*swirl+.67*(current-.5));
 c+=vec3(2.84,.92,.204)*(1.+2.7*cheer)*(streak*(.046+broken*broken*2.05)+wake*.23*broken);
 c+=vec3(.05,.086,.154)*pow(b,6.)*(1.-smoothstep(.12,.47,q));
 gl_FragColor=vec4(c,1.);}`})
const channel=mesh(town,grid(24,420,(u,v)=>{let d=405+v*4100;return [river(d)+(u-.5)*124,-6,-d]}),water)
for(let d of [812,1320,2110]){
 let x=river(d)
 box(street,stone,x,16,-d,143,5,22)
 for(let s of [-1,1]){
  box(street,stone,x,21,-d+s*11,143,3.5,2)
  for(let j=-3;j<=3;j++)box(street,stone,x+j*21,18,-d+s*11,2.2,6,2.2)
  for(let k of [-54,-18,18,54])lamp(x+k,22,-d+s*10,.85)
 }
 for(let i=-1;i<=1;i++){
  let u=x+i*42
  for(let j=0;j<11;j++){
   let a=PI*(j+.5)/11
   box(street,stone,u+20*cos(a),19*sin(a)-5,-d,7,6,21).rotation.z=a-PI/2
  }
  box(street,stone,u+21,1,-d,5,27,22)
 }
}
// High keep, turrets, battlements and a rising ridge.
ell(street,stone,525,0,-1810,288,93,265,new T.IcosahedronGeometry(1,2))
box(street,walls[0],524,128,-1810,249,134,143)
function turret(x,d,r,h){
 cyl(street,walls[1],x,h/2,-d,r*.85,r,h,14)
 for(let y of [h-37,h-24,h-3])cyl(street,stone,x,y,-d,r*1.09,r*1.04,6,14)
 cyl(street,roof,x,h+r*1.44,-d,1,r*1.11,3*r,14)
 cyl(street,wood,x,h+r*3.2,-d,.7,1.3,28,6)
 bead(street,gold,x,h+r*3.05,-d,3)
 for(let i=0;i<12;i++){
  let a=tau*i/12,tx=x+r*sin(a),tz=-d+r*cos(a)
  box(street,stone,tx,h+3,tz,5,9,6).rotation.y=a
  if(i%3===0){
   cyl(street,walls[0],tx,h+6,tz,4,6,37,7)
   cyl(street,roof,tx,h+36,tz,.3,7,27,7)
  }
  if(i%2===0)cyl(street,stone,tx,(h-32)/2,tz,2.1,3,h-32,6)
 }
 for(let y=h-18;y>89;y-=29)for(let i=-2;i<=2;i++){
  let a=i*.61
  pane(x+r*.94*sin(a),y,-d+r*.94*cos(a),4,12,4,rnd()<.53?510:511,.02+rnd()**3*.68)
 }
}
for(let [x,d,r,h] of [[510,1820,35,313],[461,1814,22,241],[595,1830,34,251],[560,1792,18,278],[412,1740,32,205],[639,1739,29,203],[532,1695,32,194],[371,1640,24,151],[680,1671,23,151],[465,1650,20,170],[595,1630,24,155]])turret(x,d,r,h)
// The hills rise out of valley fog. Secondary ridges follow different
// slopes so the tree line and exposed rock catch different amounts of sky.
for(let j=0;j<3;j++){
 const hill=grid(480,49,(u,v)=>{
  let x=(u-.5)*7900,d=3090+j*1130+v*1160
  const ridge=287+j*28+58*sin(.0022*x+j*4)+24*cos(.007*x+j)+7*sin(.022*x)-112*gauss((x-d*.29)/593)
  const folds=21*sin(.012*x+.009*d)+6*sin(.048*x-.017*d)+16*cos(.018*x-.012*d+j)
  const y=(ridge+folds+R(-5,5))*pow(sin(PI*v),1.14)
  return [x,y,-d]
 })
 ridges.push(mesh(town,hill,new T.ShaderMaterial({uniforms:townUniforms,
  vertexShader:`varying vec3 loc,N;void main(){loc=position;N=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 loc,N;uniform float night;
  ${noiseGL}
  void main(){
   float depth=smoothstep(3300.,6280.,-loc.z);
   float fog=clouds(loc.xy*vec2(.003,.018)+loc.z*.0021);
   float mist=clamp(.33+.52*depth+.51*(1.-smoothstep(118.,366.,loc.y+fog*108.)),0.,.92);
   float outcrop=max(dot(normalize(N),normalize(vec3(.82,.45,-.26))),0.);
   float forest=clouds(loc.xy*vec2(.041,.012));
   vec3 blue=mix(vec3(.063,.104,.193),vec3(.024,.069,.17),night);
   vec3 rock=vec3(.004,.012,.032)+vec3(.045,.057,.093)*(outcrop+forest*.35)*(.23+fog);
   blue+=vec3(.078,.05,.034)*fog*(1.-night);
   blue+=mix(vec3(.087,.053,.048),vec3(.006,.017,.031),night)
     *smoothstep(191.,370.,loc.y)*(.6+.4*fog);
   gl_FragColor=vec4(mix(rock,blue,mist),1.);
  }`})))
}
// Smaller hillside houses and groves continue behind the nearer streets.
for(let i=0;i<1370;i++){
 let x=R(-920,1840),d=R(2280,3620),w=R(9,29)
 let h=47+(d-2280)*.138+R(-19,32)+41*sin(.006*x+.004*d)+14*cos(.023*x+.01*d)
 if(i%3===0){
  ell(street,tree,x,h*.55,-d,w*1.7,h*.49,w*1.42,dotGeo)
  continue
 }
 box(street,pick(walls),x,h*.5,-d,w,h,w)
 cyl(street,roof,x,h+w*.31,-d,.8,w*.89,w*.85,4).rotation.y=R(0,1)
 if(sin(x*.029+d*.012) > -.45)for(let j=0;j<3;j++)
  pane(x+R(-.36,.36)*w,h-R(6,27),-d+w*.52,3.1,4.2,2,510,R(.15,1.17))
}
const sails=[]
function mill(x,d,k){
 cyl(street,walls[1],x,51*k,-d,19*k,33*k,106*k)
 cyl(street,tile,x,117*k,-d,1,26*k,31*k)
 const fan=group(town,x,88*k,-d+27*k);fan.scale.setScalar(k)
 for(let i=0;i<4;i++){
  let v=group(fan);v.rotation.z=PI*i/2
  box(v,suede,0,32,0,3,64,3)
  box(v,lace,6,41,0,11,44,1.4).rotation.y=.39
  for(let j=0;j<6;j++)box(v,suede,6,20+j*8,1,13,1.3,1.7).rotation.y=.39
  batch(v)
 }
 ell(fan,gold,0,0,4,6);sails.push(fan)
 pane(x,41*k,-d+29*k,6,12,3,510)
}
mill(391,1112,.92)
// A crooked passage opens into the quay. Stairs rise toward the upper shop.
lamp(143,0,-597,1.57)
for(let [x,d,k] of [[228,589,1.17],[226,651,.8],[253,677,1.16],[287,714,.9],[235,770,1.1],[222,542,.76],[276,607,.77]])lamp(x,0,-d,k)
for(let i=0;i<6;i++)box(street,stone,251,1+i*.61,-593-i*3.7,21,2+i*.53,4)
for(let [x,d,k] of [[253,579,10],[284,646,7],[310,682,9],[278,720,11],[244,563,6],[227,612,5],[193,688,7]])oak(x,d,k)
for(const [x,d] of [[255,559],[230,676],[322,790]]){
 const stall=group(street,x,0,-d)
 box(stall,wood,0,4,0,21,8,9)
 for(const s of [-1,1])cyl(stall,wood,9*s,10,0,.6,.84,20,6)
 for(let j=-3;j<=3;j++)box(stall,j%2?awning:walls[1],j*3.4,19,0,3.42,1.22,15).rotation.x=.24
 for(let j=-2;j<=2;j++)bead(stall,awning,j*3.6,8,.6,2.4,2.9,2)
 pane(x-7,14,-d+3,2,3.4,2,510,.87)
 // Bake stall coordinates in the same town frame as all the masonry.
 for(const o of [...stall.children]){street.add(o);o.position.add(stall.position)}
 street.remove(stall)
}
batch(street)
const windowsMat=new T.ShaderMaterial({uniforms:townUniforms,
 vertexShader:`attribute vec2 home;varying vec2 key; varying float depth; varying vec3 paneCoord;
 void main(){paneCoord=position;key=home;vec4 p=instanceMatrix*vec4(position,1.);depth=-p.z;gl_Position=projectionMatrix*modelViewMatrix*p;}`,
 fragmentShader:`uniform sampler2D lumen;varying vec3 paneCoord;uniform float tm,night;varying vec2 key;varying float depth;
 ${haze}
 vec3 paneTint(float h,float wick){
  if(h<.5)return mix(vec3(3.25,.59,.072),vec3(4.37,2.38,.96),wick);
  if(h<1.5)return mix(vec3(3.3,.3,.95),vec3(4.4,1.7,2.55),wick);
  if(h<2.5)return mix(vec3(.27,1.02,3.6),vec3(1.45,2.75,4.5),wick);
  if(h<3.5)return mix(vec3(.2,2.5,.82),vec3(1.55,4.1,2.15),wick);
  if(h<4.5)return mix(vec3(1.5,.47,3.7),vec3(3.05,1.85,4.5),wick);
  if(h<5.5)return mix(vec3(3.,2.15,.08),vec3(4.3,3.85,1.05),wick);
  return mix(vec3(2.,2.55,3.3),vec3(3.9,4.2,4.5),wick);
 }
 void main(){
 vec4 house=key.x>509.5?vec4(0.):texture2D(lumen,vec2((key.x+.5)/512.,.5));
 float lit=key.x>509.5?(key.x<510.5?1.:.11+.89*night):house.r;
 if(festival>.5)lit=(key.x>509.5?lit:max(lit,.105+.36*step(.52,fract(key.x*.732))))*(1.+2.5*cheer)+cheer*.85;
 else lit*=1.+1.25*cheer;
 if(winter>.5&&key.x<509.5)lit=max(step(.63,fract(key.x*.789+key.y*.43))*.91,.84*house.r);
 float energy=(1.+.089*sin(key.y*86.+tm*4.+key.x))*lit*key.y;
 float wick=fract(key.y*73.2+key.x*14.039);
 energy*=mix(1.,.46,smoothstep(620.,2900.,depth));
 if(key.x<509.5){
  float x=abs(paneCoord.x)>.499?paneCoord.z:paneCoord.x;
  float y=paneCoord.y;
  float flame=exp(-9.*((x+.2-.44*wick)*(x+.2-.44*wick)+(y+.17)*(y+.17)));
  float design=fract(key.x*.3727);
  float mullion=smoothstep(.021,.065,abs(y-.06-.23*design));
  // Glazed upper lights, split casements and heavy half shutters.
  if(design<.28)mullion*=smoothstep(.016,.07,abs(y+.21));
  float drape=smoothstep(.02,.27,.53-abs(x+wick*.22-.11));
  float upright=smoothstep(.019,.086,abs(x+.04));
  float crown=smoothstep(-.06,.04,.52-y-.69*x*x);
  float room=(.24+2.15*flame)*(.19+.81*mullion)*(.39+.61*drape)*(.37+.63*upright)*(.21+.79*crown);
  float curtains=smoothstep(.01,.21,abs(x-.31*sin(13.*wick)));
  room*=mix(.34+.97*curtains,1.,smoothstep(.28,.69,wick));
  float shutter=fract(key.y*95.1+key.x*.713);
  float distant=.17+.89*smoothstep(.08,.55,shutter);
  float edge=abs(x+.06*sin(key.x));
  if(design>.68)room*=.14+.86*smoothstep(-.035,.038,.47-y-1.34*edge*edge);
  if(design<.31&&shutter>.36)room*=.22+.78*smoothstep(-.23,-.16,y);
  if(shutter<.24)room*=.14+.86*smoothstep(-.04,.04,x*sign(wick-.5)+.15);
  energy*=mix(room,distant,smoothstep(844.,1740.,depth));
 }
 if(winter>.5)energy*=key.x>509.5?.54:1.94;
 vec3 pane=mix(paneTint(house.b*255.,wick),paneTint(house.g*255.,wick),house.a);
 gl_FragColor=vec4(mist(vec3(.002,.004,.009)+pane*energy,depth),1.);}`})
const windows=new T.InstancedMesh(cube.clone(),windowsMat,panes.length),keys=[]
panes.forEach(([x,y,z,w,h,b,id,e,yaw=0],i)=>{
 windows.setMatrixAt(i,new T.Matrix4().makeRotationY(yaw).scale(V(w,h,b)).setPosition(x,y,z));keys.push(id,e)
})
windows.geometry.setAttribute('home',new T.InstancedBufferAttribute(new Float32Array(keys),2))
town.add(windows)
// Scattering kernels are built once per light. Only the weights vary at run time.
function accumulateLights(map,points){
 const {data,width:w,height:h}=map.image,links=[]
 for(let [x,y,rx,ry,id,energy] of points){
  for(let i=max(0,Math.floor(x-rx*2));i<min(w,x+rx*2);i++)
   for(let j=max(0,Math.floor(y-ry*2));j<min(h,y+ry*2);j++){
    const f=energy*gauss((i-x)/rx)*gauss((j-y)/ry)
    if(f>.003)links.push(i+w*j,id,f)
   }
 }
 const lut=new Float32Array(links)
 return ()=>{
  data.fill(0)
  for(let i=0;i<lut.length;i+=3){
   let key=lut[i],id=lut[i+1],k=id>=510?1:houseState[id].level
   data[key]=min(255,data[key]+Math.round(lut[i+2]*k*255))
  }
  map.needsUpdate=true
 }
}
const pools=[],mirror=[]
for(let [x,y,z,w,h,b,id,e] of panes){
 if(-z>2360)continue
 if(y<22||id<510&&y<houseState[id].base+25)pools.push([(480+x)/8,-z/8,1.86,2.54,id,e*.71])
 const ratio=314/(y+320),depth=-z*ratio,u=.5+(x*ratio-river(depth))/124
 if(u>-.05&&u<1.05)mirror.push([u*192,(depth-394)*768/2100,1.05+1.2*cos(z)**2,2.9+3.7*sin(x)**2,id,e*.52])
}
const poolUpdate=accumulateLights(spill,pools),reflectUpdate=accumulateLights(specularRiver,mirror)
poolUpdate();reflectUpdate()
// Tower masonry, metalwork, vine and blossoms around the foreground.
const balcony=group(art),granite=mat(0x505976,.86),iron=mat(0x372938,.45,.77),vine=mat(0x315044),leaf=mat(0x607844)
granite.onBeforeCompile=program=>{
 program.vertexShader='varying vec3 rock;\n'+program.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n rock=position;')
 program.fragmentShader='varying vec3 rock;\n'+noiseGL+program.fragmentShader.replace('#include <opaque_fragment>',`
  vec2 q=vec2(rock.x+rock.z*.72,rock.y);
  outgoingLight*=.32+.44*noise(q*.53)+.48*noise(q*.097)+.36*noise(q*.98);
  #include <opaque_fragment>`)
}
const flame=basic(C(0xff8c28).multiplyScalar(3.2)),hot=basic(C(0xffda7c).multiplyScalar(4.8))
const rail=group(balcony,-510,924,170);rail.rotation.y=.38;rail.rotation.z=-.07
for(let j=0;j<4;j++)for(let i=0;i<4;i++)box(rail,granite,-227+i*145-(j%2)*41,70+j*90,0,143,88,154)
for(let i=0;i<2;i++)box(rail,granite,0,i*29-14,0,678+i*12,26,183-i*12)
tube(rail,granite,[[-340,-24,79],[340,-24,79]],16,3,12)
for(let i=0;i<9;i++){
 let a=-285+i*60
 tube(rail,vine,[[a,-28,75],[a+23,-4,106],[a-19,54,99],[a+15,151,89]],2.2)
 for(let j=0;j<16;j++){
  let y=R(-42,115),x=a+sin(y*.043)*21+R(-15,15)
  bead(rail,i%2?leaf:vine,x,y,105,7,13,3).rotation.z=R(-2,2)
  if(j%7===0)flower(rail,x-6,y,109,R(6,11))
 }
}
batch(rail)
for(let i=0;i<13;i++){
 cyl(balcony,granite,-724,i*85,39,141,141,83,16)
 cyl(balcony,granite,-724,i*85+39,39,146,146,8,16)
}
function lantern(x,y,z,k){
 const f=group(balcony,x,y,z);f.scale.setScalar(k)
 for(let s of [-1,1]){
  cyl(f,iron,0,s*53,0,s<0?22:49,s<0?49:22,25,8)
  cyl(f,gold,0,s*42,0,48,48,4,8)
  cyl(f,gold,0,s*66,0,21,21,5,8)
 }
 for(let i=0;i<8;i++){
  let a=i*PI/4
  cyl(f,iron,sin(a)*40,0,cos(a)*40,2.6,2.6,91,6)
  bead(f,gold,sin(a)*40,30,cos(a)*40,3.8)
 }
 for(let i=0;i<8;i++){
  const arc=[]
  for(let j=0;j<=8;j++){
   let a=(i+j/8)*PI/4
   arc.push([sin(a)*41,-19-20*sin(j*PI/8),cos(a)*41])
  }
  tube(f,gold,arc,1.13,12,5)
  tube(f,iron,arc.map(([x,y,z])=>[x,-y,z]),1.56,12,5)
 }
 cyl(f,iron,0,-72,0,8,21,15,8)
 mesh(f,new T.TorusGeometry(11,2,6,16),iron,0,-87,0)
 cyl(f,gold,0,30,0,13,16,22)
 tube(f,flame,[[2,-23,0],[-2,-7,0],[0,6,0],[0,19,0]],t=>9*sin(t*PI)**.7,21,12)
 ell(f,hot,0,11,6,7,13,6)
 batch(f)
 return f
}
// The winter lantern hangs above, the festival lantern stands below.
const seasonLanterns=[lantern(-554,258,99,.88),
// Project the lamp bracket beyond the moving elbow and its loose folds.
lantern(-508,821,344,.82)]
cyl(balcony,iron,-508,881,344,28,22,8,12)
for(let side of [-1,1]){
 const x=-508+side*12
 tube(balcony,iron,[[x,952,225],[x,940,285],[x,896,337],[x,881,344]],4,14,7)
}
tube(balcony,iron,[[-694,106,99],[-602,97,99],[-554,134,99],[-554,202,99]],5)
// Projecting carved stone waterspout. The muzzle overhangs the cornice.
const guardian=group(balcony,-598,68,44)
guardian.rotation.y=-.13
box(guardian,granite,-17,1,0,81,61,78)
tube(guardian,granite,[[-23,29,0],[16,6,0],[41,-9,0],[70,-3,0],[82,1,0]],t=>34-15*t+6*sin(t*PI),30,15)
for(let s of [-1,1]){
 tube(guardian,granite,[[22,-6,s*18],[17,-35,s*22],[4,-55,s*32]],t=>14*(1-t),18,7)
 ell(guardian,iron,48,-11,s*24,8,6,3)
 tube(guardian,granite,[[21,-13,s*24],[39,-21,s*25],[64,-9,s*19]],t=>3+5*sin(t*PI),12)
 ell(guardian,granite,68,2,s*13,20,12,9)
 ell(guardian,iron,80,-2,s*18,4,3,2)
 cyl(guardian,granite,75,17,s*12,4,.2,13,6)
}
ell(guardian,iron,62,16,0,19,6,14)
ell(guardian,granite,56,25,0,23,9,17).rotation.z=.17
batch(guardian)
for(let j=0;j<5;j++){
 const x=-631+j*8
 let branch=[]
 for(let i=0;i<32;i++){
  const y=14*i+j*9,u=x+27*sin(i*.29+j)+R(-7,7),z=124+12*sin(i*.47+j)
  branch.push([u,y,z])
  bead(balcony,i%2?leaf:vine,u+R(-11,11),y,z,6,R(8,14),2).rotation.z=R(-1.7,1.7)
  if(i%7===2)flower(balcony,u,y,z+6,R(4,8))
 }
 tube(balcony,vine,branch,1.45,50,5)
}
batch(balcony)
// Children by the quay. Each return bubble starts at the tip of a raised wand.
const children=[],eyeLight=basic(0xc8b096),replyRing=V(2.95,8.86,8.4)
const handLight=add(town,new T.PointLight(0xff963c,22200,590),139,31,-575)
const shoeLeather=mat(0x673e32,.53),sole=mat(0x302332,.76),hose=mat(0xae9282,.86)
const quayKids=[]
const places=[[158,591,-.58,1.5],[186,583,-.76,1.24],[205,638,-.51,1.43]]
for(let i=0;i<3;i++){
 const [x,d,yaw,k]=places[i],feet=group(town,x,0,-d)
 quayKids.push(feet)
 feet.rotation.y=yaw;feet.scale.setScalar(k)
 const hips=group(feet,0,16,0),kid=group(hips,0,-13,0)
 kid.scale.set(.93,1,.94)
 const kidHands=mat([0xebb18f,0xd39a76,0xedb894][i],.72)
 kidHands.onBeforeCompile=skin.onBeforeCompile
 const childMat=[mat(0x974737),mat(0x436784),mat(0x877493)][i],cap=[mat(0x693821),brow,mat(0xa5682f)][i]
 for(let s of [-1,1]){
  const step=[-1.74,2.26,-.64][i]*s
  const ankle=group(feet,s*3.3,0,step)
  ankle.rotation.y=.14*s
  // Separate the knee, calf and ankle with a change of cross-section.
  tube(feet,i===1?suede:hose,[[2.15*s,19,0],[2.42*s,14,step*.58+.5],
   [s*2.92,10,step+.81],[s*3.17,7,step-.18],[s*3.3,3,step]],
   t=>interp([[0,1.84],[.43,1.51],[.53,1.48],[.72,1.57],[1,1.06]],t,1),20,12,.93)
  const boot=grid(24,16,(u,v)=>{
   const a=tau*u,y=.25+4.39*v
   const w=interp([[0,1.69],[.24,1.8],[.57,1.41],[.83,1.38],[1,1.55]],v,1)
   const toe=1-smooth((v-.14)/.46)
   return [w*sin(a)*(1+.09*toe*cos(a)),y,1.29*toe+(1.52+1.42*toe)*cos(a)]
  })
  mesh(ankle,boot,shoeLeather)
  cyl(ankle,sole,0,.27,1.31,1.84,1.77,.48,22).scale.z=1.67
  cyl(ankle,shoeLeather,0,4.47,0,1.65,1.62,.54,20)
  for(let j=0;j<3;j++){
   const y=2.48+j*.54,z=j?1.49:1.79
   if(i===1)tube(ankle,lace,[[-.68,y,z-.16],[.13,y+.13,z+.08],[.68,y+.33,z-.06]],.073,5,4)
   else bead(ankle,gold,.69*s,y,z-.09,.165)
  }
  batch(ankle)
 }
 // Leave room for the forward knee even while the hips rock sideways.
 const waist=i===1?4.56:5.25
 const cut=[[9,i===1?6.83:8.23],[14,i===1?6.08:6.91],[18,waist],[21,waist+.4],[23.7,5.63],[25,4.75],[26,2.44]]
 const dress=grid(72,38,(u,v)=>{
  const y=9+17*v,a=u*tau
  const fold=.48*sin(a*9+.08*y+.73*sin(4*a+i))+.17*cos(15*a-.37*y)+.19*cos(a*6+.89*y)
  const r=interp(cut,y,1)+fold*smooth(abs(y-18)/5)
  const drape=smooth((18-y)/7)
  const pleat=gauss((y-19.5)/3.2)*(.106*sin(3.2*y+3*a+1.2*sin(6*a))+.098*sin(7*a-2*y))
  const wave=.32*cos(5*a+i)+.24*sin(9*a+.5*y+i)
  return [sin(a)*(r+pleat),y+wave*drape,cos(a)*(r+pleat)*(.79+.19*drape)]
 })
 mesh(kid,dress,childMat)
 for(const row of [0,2]){
  const seam=Array.from({length:73},(_,j)=>V().fromBufferAttribute(dress.attributes.position,73*row+j).toArray())
  tube(kid,row?gold:childMat,seam,row?.063:.17,84,5)
 }
 cyl(kid,i===1?iron:suede,0,18,0,waist+.23,waist+.32,1.18,32).scale.z=.81
 bead(kid,gold,0,18,(waist+.27)*.81,.88,.64,.31)
 // Sweep the throat down into the shoulder, keeping the back of
 // the neck inside the cranium when the face tips toward the tower.
 const throat=grid(32,14,(u,v)=>{
  const a=tau*u,tendon=cos(2*a+.65*v)
  const w=1.76+.78*(1-smooth(v/.37))+.41*smooth((v-.5)/.35)
  return [sin(a)*(w+.072*tendon),25+7.59*v,.38*v+cos(a)*(w*.96+.14*tendon)]
 })
 mesh(kid,throat,kidHands)
 // A continuous scalloped collar covers the join at the shoulder.
 const collar=grid(64,9,(u,t)=>{
  const a=-u*tau,r=mix(1.83,5.94,t)+.19*t*cos(8*a)
  const lift=smooth((abs(sin(a))-.52)/.38)
  return [sin(a)*r*(1-.29*t*lift),26.85-(2.15-1.81*lift)*t+.095*t*cos(8*a)+.53*sin(PI*t),cos(a)*r*.86]
 })
 mesh(kid,collar,lace)
 const edge=Array.from({length:65},(_,k)=>V().fromBufferAttribute(collar.attributes.position,9*65+k).toArray())
 tube(kid,lace,edge,.19,64,5)
 for(let j=0;j<3;j++){
  const y=19.45+1.97*j
  bead(kid,gold,0,y,interp(cut,y,1)*.79+.16,.4)
 }
 const childHead=group(kid,0,32,.31)
 const size=[.814,.887,.786][i]
 childHead.scale.set(size,size+.032,size)
 childHead.userData.restHeight=[31.66,31.89,31.57][i]
 childHead.userData.hips=hips
 const eyes=[]
 childHead.userData.eyes=eyes
 const visage=grid(148,128,(u,v)=>{
  const angle=(u-.5)*tau
  const a=angle-.72*sin(angle),h=PI*(v-.068*sin((v-.66)*tau)*sin(v*PI)),r=sin(h)*(1-.36*smooth((h/PI-.48)*2))
  const x=-[4.69,4.81,4.51][i]*r*sin(a),y=[5.64,5.48,5.81][i]*cos(h)-.24
  const mask=smooth(cos(a)*2)
  const cheek=gauss((abs(x)-2.4)/1.61)*gauss((y+1.47)/1.14)
  const bridge=gauss(x/.79)*gauss((y+.94)/1.4)
  const chin=gauss(x/1.61)*gauss((y+4.51)/.84)
  const orbit=gauss((abs(x)-1.83)/1.12)*gauss((y+.29)/.81)
  const nostril=gauss((abs(x)-.53)/.29)*gauss((y+1.64)/.27)
  const z=4.99*r*cos(a)+smooth((h/PI-.55)*2)*2.46+mask*(.33*cheek+.81*bridge
   +.71*gauss(x/.69)*gauss((y+1.29)/.54)+.37*gauss(x/1.7)*gauss((y+2.93)/.94)
   +.4*chin-.23*orbit+.31*nostril
   -.12*gauss((abs(x)-.39)/.21)*gauss((y+1.78)/.13)
   +.16*gauss((abs(x)-1.91)/1.36)*gauss((y-.57)/.44)
   -.15*gauss((abs(x)-2.45)/.69)*gauss((y+3.16)/1.06))
  return [x,y,z]
 },(x,y,z)=>C([0xf3b790,0xd59874,0xf2bd99][i])
  .lerp(C(0xe3755b),.4*gauss((abs(x)-2.4)/1.6)*gauss((y+1)/1.22))
  .lerp(C(0x813c2b),.53*gauss((abs(x)-.41)/.22)*gauss((y+1.8)/.108))
  .lerp(C(0xa95343),.27*gauss((abs(x)-1.95)/1.39)*gauss((y+.31)/.95)))
 // The returning bubble casts warm light across the cheeks. Retain
 // the dark occlusion inside the lips as the head tilts toward the tower.
 const kidSkin=bodySkin.clone(),replyGlow={value:0}
 kidSkin.onBeforeCompile=shader=>{
  bodySkin.onBeforeCompile(shader)
  shader.uniforms.replyGlow=replyGlow
  shader.fragmentShader='uniform float replyGlow;\n'+shader.fragmentShader.replace('#include <opaque_fragment>', `
   float facing=smoothstep(2.5,4.6,tissue.z);
   float rosy=patchAt(vec2(abs(tissue.x),tissue.y),vec2(2.24,-1.67),vec2(1.32,1.2));
   float shade=patchAt(vec2(abs(tissue.x),tissue.y),vec2(1.92,-.32),vec2(1.44,.85));
   outgoingLight+=diffuseColor.rgb*facing*(vec3(.108,.096,.089)+vec3(.22,.102,.038)*replyGlow*max(.04,N.z));
   outgoingLight*=1.+facing*(rosy*vec3(.071,-.071,-.05)-shade*.32);
   #include <opaque_fragment>`)
 }
 mesh(childHead,visage,kidSkin)
 // Shape the opening and cheeks directly in the face. The corners lift
 // during a wave and draw together as the child blows through the hoop.
 const {position:pos,color:col}=visage.attributes
 const rest=pos.array.slice(),colour=col.array.slice(),active=[]
 for(let j=0;j<pos.count;j++)if(pos.getZ(j)>2&&pos.getY(j)<-.72)active.push(j)
 const inner=C(0x491f25),rose=C(0xd97765),lip=C(0xb45748),teeth=C(0xffe0c4)
 childHead.userData.speak=(amount,joy,t)=>{
  replyGlow.value=.43*amount+.85*joy
  const grin=joy*(1-amount)
  const width=1.04+(.32-.04*i)*grin-.5*amount
  const height=.173+.29*grin+.26*amount+.046*sin(t*2.7+i)
  const c=C()
  for(const j of active){
   const x=rest[3*j],y=rest[3*j+1],z=rest[3*j+2]
   const a=x/width,u=abs(a)
   const arch=(.17+.235*grin-.16*amount)*min(1,a*a)
   const dy=y+3.18-arch-.036*a*grin
   const upper=dy>0
   // Smile with a flatter upper edge. As the lips purse, the corners
   // draw together and the lower margin rolls out under the opening.
   const h=dy/(height*(upper?.79+.19*amount:1.09))
   const dist=Math.hypot(a,h)
   const puff=gauss((abs(x)-2.27)/1.18)*gauss((y+2.14)/.94)
   const rim=gauss((dist-1.19)/(upper?.48:.58))
   const pad=gauss((u-1.21)/.34)*gauss(dy/.29)
   const cavity=smooth((1.06-dist)/.29)
   const round=gauss(x/.97)*gauss((y+3.13)/.73)
   const relief=(upper?.129:.184)*rim-.195*cavity-.12*pad
   pos.setXYZ(j,x,y+.22*joy*puff-.13*round*amount,
    z+.28*amount*puff+relief+.56*amount*round)
   c.fromArray(colour,3*j).lerp(upper?lip:rose,.76*rim).lerp(inner,.93*cavity)
    .lerp(rose,.74*gauss(a/.68)*gauss((h+.57)/.34))
    .lerp(teeth,grin*.88*gauss(a/.83)*gauss((h-.41)/.44))
    .multiplyScalar(1-.23*pad).toArray(col.array,3*j)
  }
  pos.needsUpdate=col.needsUpdate=true
  visage.computeVertexNormals()
 }
 ell(childHead,cap,0,2.22,-1.24,5.38,4.36,5.68)
 for(let j=-3;j<=3;j++){
  const side=i===1?-1:1,x=side*j
  tube(childHead,cap,[[x*.65,5.7,1],[x+.35*side,4.05,3.19-.13*x*x],
   [x+.96*side,2.33+.39*sin(j*2.1+i),4.38-.18*(x+side)**2]],
   t=>.13+1.02*(1-t*t),12,7)
 }
 if(i===2){
  const bonnet=mat(0x572f58)
  ell(childHead,bonnet,0,3.83,-1.92,5.86,3.39,5.77)
  tube(childHead,lace,[[-5,1,1],[-4,3,2.9],[0,4.7,3.8],[4,3,2.9],[5,1,1]],.38,17,6)
 }
 for(let s of [-1,1]){
  bead(childHead,kidHands,4.7*s,-.6,0,1,1.3,.82)
  const socket=group(childHead,s*1.9,-.27,4.39)
  socket.rotation.y=s*.39
  socket.scale.x=.92
  ell(socket,pearl,0,0,0,1.03,.59,.46)
  ell(socket,i===2?suede:brow,-.12,.064,.23,.52,.54,.34)
  ell(socket,dark,-.12,.11,.47,.29,.35,.15)
  bead(socket,eyeLight,-.27,.31,.65,.149)
  tube(socket,brow,[[-1.1,0,0],[-.17,.58,.35],[.54,.5,.25],[1.07,0,0]],t=>.06+.098*sin(PI*t),11,5)
  tube(socket,blush,[[-1,0,0],[-.41,-.38,.29],[.33,-.39,.31],[1,0,0]],t=>.042+.047*sin(PI*t),10,5)
  batch(socket)
  eyes.push(socket)
  tube(childHead,brow,[[s*.88,.79,4.97],[s*1.99,1.12+i*.09,4.68],[s*2.86,.88,3.86]],t=>.022+.091*sin(.42+2.7*t),10,5)
  tube(childHead,cap,[[s*.32,5.26,2.4],[s*2.35,3.53,3.39],[s*3.77,1.74,2.79]],t=>.29+1.14*(1-t),10,6)
  if(i===0){
   ell(childHead,cap,s*4.63,1.4,-2.51,1.93,2.19,2.03)
   tube(childHead,childMat,[[s*4.5,2.8,-2.17],[s*5.8,1.1,-2],[s*4.88,-2,-2.1]],.5,10,5)
  }
  for(let j=0;j<4;j++){
   tube(childHead,cap,[[s*(1+j*.81),4.81,.8],[s*(3+j*.47),2,3-j],[s*(4.71+.24*sin(j+i)),-1,1-j],[s*(4.18+.47*cos(j+i)),-(i===1?2:5+j*.68),-2.41-j]],t=>1.45*(1-.8*t),10,6)
  }
 }

 for(let side of [-1,1]){
  if(i!==1)tube(kid,gold,[[side*1.2,17.4,4.18],[side*2.49,14,5.22],[side*3.7,9.3,5.67]],.14,8,4)
 }

 for(let s of [-1,1])ell(kid,childMat,s*4.21,23.77,0,2.17,2.27,2.43)
 const reach=group(kid,4,24,0)
 tube(reach,childMat,[[0,0,0],[2.1,-3.8,.6],[3,-6,1.3],[3.4,-10,4+i]],(t,a)=>2.06-.97*t+.18*sin(4*PI*t)+.13*cos(5*a+6*t)+.16*gauss((t-.55)/.25)*sin(47*t+a*3),32,16)
 tube(reach,lace,[[3.32,-9.6,3.8+i],[3.43,-10.23,4.14+i]],(t,a)=>1.18+.09*cos(7*a)+.21*t,5,18)
 tube(reach,kidHands,[[3.33,-9.8,4+i],[3.4,-11.4,4.7+i]],t=>.84+.16*t,7,12)
 const palm=group(reach,3.4,-10.69,4.5+i)
 palm.rotation.x=-.49
 palm.scale.setScalar(.91)
 // Taper the base of the palm to the wrist, arch the knuckle row
 // and leave a hollow between the heel of the thumb and little finger.
 const handProfile=[[0,.68,.58],[.29,.84,.61],[.56,1.12,.57],[.8,1.14,.49],[.92,1.02,.36],[1,.03,.03]]
 const handPad=grid(24,16,(u,v)=>{
  const angle=tau*u,x=-sin(angle)*interp(handProfile,v,1)
  const thumb=gauss((x+.57)/.46)*gauss((v-.48)/.26)
  const hollow=gauss(x/.58)*gauss((v-.65)/.23)
  return [x-.14*thumb,.64-2.37*v+.16*x*x*v,
   cos(angle)*interp(handProfile,v,2)+.21*thumb-.13*hollow+.14*x*x]
 })
 mesh(palm,handPad,kidHands)
 for(let k=0;k<4;k++){
  const dx=(k-1.5)*.549,l=[1.84,2.07,1.91,1.46][k]
  const y=-1.41+.19*dx*dx
  const bend=.22+.09*k+.126*sin(i*3+k)
  const tip=[dx*(1.62+.15*sin(i+k)),y-l+.32*bend,.16+bend*1.24]
  tube(palm,kidHands,[[dx,y+.44,.12*dx*dx],[dx*1.11,y-.15,.03],
   [dx*1.36,y-.45*l,.04+bend*.27],[dx*1.52,y-.72*l,.13+bend*.64],tip],
   t=>.302-.124*t+.046*gauss((t-.53)/.13)+.023*gauss((t-.88)/.14),14,8)
  bead(palm,kidHands,...tip,.178,.201,.17)
 }
 tube(palm,kidHands,[[-.49,-.35,.19],[-1.08,-.48,.38],[-1.59,-.74,.56],[-1.84,-1.4,.74]],t=>.51-.261*t,9,7)
 bead(palm,kidHands,-1.84,-1.4,.74,.25)
 reach.userData.palm=palm
 batch(palm)
 batch(reach)
 childHead.userData.reach=reach
 const arm=group(kid,-4,24,0)
 tube(arm,childMat,[[0,0,0],[-2,-.8,5],[-.6,3.7,8]],(t,a)=>2.13-.87*t+.14*sin(5*a+5*t)+.15*sin(29*t+2*a),24,16)
 tube(arm,lace,[[-.95,3,7.7],[-.53,3.8,8]],(t,a)=>1.34+.09*cos(6*a)+.13*t,6,16)
 ell(arm,kidHands,-.39,4.28,8,1.23,1.43,.94)
 for(let k=0;k<4;k++){
  const x=-1.26+k*.59,y=4.61+k*.34
  tube(arm,kidHands,[[x-.12,y-.49,8.42],[x+.28,y+.13,9.08],[x+.59,y+.25,9.08],[x+.9,y+.13,8.61]],t=>.32+.052*sin(t*PI)-.069*t,10,7)
 }
 tube(arm,kidHands,[[.28,4,8],[.94,4.68,8.24],[.84,5.32,8.61]],.46,7)
 tube(arm,gold,[[-.3,4.4,8],[1.28,6.45,8],[2.14,7.3,8.35]],.236,6)
 mesh(arm,new T.TorusGeometry(1.84,.297,8,24),gold,...replyRing.toArray())
 arm.userData.face=childHead
 batch(arm);batch(kid);batch(childHead);children.push(arm)
}
// Little pools of activity around the quay and bridge.
const market=group(town)
const oakWood=mat(0x895535,.87,0,{emissive:0x210e06})
for(let [offset,d] of [[99,584],[111,585],[105,597],[-81,754],[-83,768]]){
 const x=river(d)+offset
 cyl(market,oakWood,x,5,-d,4.6,5.2,12,10)
 for(let y of [1,9])cyl(market,iron,x,y,-d,5.31,5.31,.92,10)
}
const walkers=[]
const coats=[mat(0x3a3e5e),mat(0x70473c),mat(0x66556b)]
for(let [offset,d,y] of [[-37,812,19],[-26,815,19],[31,809,19],[78,795,0],[86,789,0],[-85,719,0],[76,963,0],[86,678,0]]){
 const x=river(d)+offset
 const traveler=group(town,x,y,-d)
 traveler.rotation.y=R(-1.67,1.56)
 traveler.scale.setScalar(.77)
 const legs=[]
 for(let side of [-1,1]){
  const leg=group(traveler,side*1.84,10,0)
  cyl(leg,iron,0,-5,0,1.67,1.14,10,6)
  bead(leg,iron,0,-9.4,.92,1.24,.87,1.96)
  batch(leg)
  legs.push(leg)
 }
 if(y>0)walkers.push({traveler,legs,x,y})
 cyl(traveler,pick(coats),0,14,0,3.9,5.28,15,9)
 for(let sign of [-1,1])tube(traveler,coats[d%3],[[3*sign,20,0],[sign*5,15,1],[sign*5,13,4]],1.31,5,5)
 bead(traveler,skin,0,24,0,3,3.87,3)
 bead(traveler,brow,0,26,-.8,3.6,2.69,3.5)
 batch(traveler)
}
function bridgeTraffic(t){
 for(let [i,{traveler,legs,x,y}] of walkers.entries()){
  const phase=t*(.29+.032*i)+i*1.27
  const step=sin(6.1*phase)*cos(phase)
  traveler.position.set(x+19*sin(phase),y+.44*step*step,traveler.position.z)
  traveler.rotation.y=1.56*Math.tanh(5*cos(phase))
  legs[0].rotation.x=.42*step
  legs[1].rotation.x=-.42*step
 }
}
batch(market)
const stars=group(scene),starMat=basic(0xffffff)
for(let i=0;i<375;i++)ell(stars,starMat,R(-9300,9300),R(2820,6100),-12400,R(2,11),R(2,9),5,dotGeo)
batch(stars)

const T=THREE, {sin,cos,sqrt,abs,pow,PI,exp,max,min}=Math, tau=2*PI
let seed=303
const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const R=(a,b)=>a+(b-a)*rnd(), pick=a=>a[Math.floor(rnd()*a.length)]
const V=(...p)=>new T.Vector3(...p), C=c=>new T.Color(c), sat=x=>min(1,max(0,x)), mix=(a,b,t)=>a+(b-a)*t
const smooth=x=>sat(x)**2*(3-2*sat(x)), gauss=x=>exp(-x*x)
const renderer=new T.WebGLRenderer({alpha:false,antialias:false,powerPreference:'high-performance'})
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.12
renderer.debug.onShaderError=(gl,p,v,f)=>{errorCount++; console.error(gl.getProgramInfoLog(p),gl.getShaderInfoLog(v),gl.getShaderInfoLog(f))}
const canvas=renderer.domElement
document.body.appendChild(canvas)
const scene=new T.Scene(), focal=1480, camera=new T.PerspectiveCamera(2*Math.atan(525/focal)*180/PI,4/3,10,95000)
camera.position.z=focal
function add(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
const group=(p,...a)=>add(p,new T.Group(),...a)
const art=group(scene,0,525);art.scale.y=-1
const mat=(color,roughness=.65,metalness=0,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra})
const basic=c=>new T.MeshBasicMaterial({color:c})
const mesh=(p,g,m,...a)=>add(p,new T.Mesh(g,m),...a)
const ballGeo=new T.SphereGeometry(1,20,14), beadGeo=new T.SphereGeometry(1,8,6), cube=new T.BoxGeometry(), dotGeo=new T.IcosahedronGeometry(1,0)
function ell(p,m,x,y,z,w,h=w,b=w,g=ballGeo){let o=mesh(p,g,m,x,y,z);o.scale.set(w,h,b);return o}
const box=(p,m,...a)=>ell(p,m,...a,cube)
const bead=(p,m,x,y,z,w,h=w,b=w)=>ell(p,m,x,y,z,w,h,b,beadGeo)
const cyl=(p,m,x,y,z,a,b,h,n=12)=>mesh(p,new T.CylinderGeometry(a,b,h,n),m,x,y,z)
const spline=a=>new T.CatmullRomCurve3(a.map(p=>V(...p)))
function grid(n,m,fn,color){
 let pos=[],col=[],ix=[],uv=[]
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
  let u=i/n,v=j/m,k=j*(n+1)+i,p=fn(u,v)
  pos.push(...p);uv.push(u,v)
  if(color)col.push(...color(...p,u,v).toArray())
  if(i<n&&j<m)ix.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1)
 }
 let g=new T.BufferGeometry()
 const attr=(name,a,s=3)=>g.setAttribute(name,new T.Float32BufferAttribute(a,s))
 attr('position',pos);attr('uv',uv,2);if(color)attr('color',col)
 g.setIndex(ix);g.computeVertexNormals()
 return g
}
function tube(p,m,path,r,n=24,s=7,flat=1){
 const curve=Array.isArray(path)?spline(path):path
 let prev,side,up,center
 let g=grid(s,n,(u,t)=>{
  if(!u){
   center=curve.getPoint(t)
   const tangent=curve.getTangent(t)
   prev=prev|| (abs(tangent.z)<.93?V(0,0,1):V(0,1,0))
   side=V().crossVectors(tangent,prev).normalize()
   up=prev=V().crossVectors(side,tangent).normalize()
  }
  let a=-tau*u,d=typeof r==='function'?r(t,a):r
  return center.clone().addScaledVector(side,d*cos(a)).addScaledVector(up,d*sin(a)*flat).toArray()
 })
 if(m.userData.hair){
  // Interpolate centreline tangents. Derivatives of each triangle alone
  // produced steps across the broad reflection at the crown.
  const tangent=new Float32Array(g.attributes.position.count*3)
  for(let j=0;j<=n;j++){
   const axis=curve.getTangent(j/n)
   for(let i=0;i<=s;i++)axis.toArray(tangent,(j*(s+1)+i)*3)
  }
  g.setAttribute('fiberTangent',new T.BufferAttribute(tangent,3))
 }
 return mesh(p,g,m)
}
// Collapse immobile components in their parent's local frame.
function batch(p){
 let sets=new Map()
 for(let o of [...p.children])if(o.isMesh&&!o.isInstancedMesh){
  let m=o.material
  if(!sets.has(m))sets.set(m,[])
  sets.get(m).push(o)
 }
 for(let [m,objs] of sets){
  if(objs.length<2)continue
  let nv=0,ni=0
  for(let {geometry:g} of objs){nv+=g.attributes.position.count;ni+=g.index?.count||g.attributes.position.count}
  let geo=new T.BufferGeometry(),pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),uv=new Float32Array(nv*2),ix=new (nv>65535?Uint32Array:Uint16Array)(ni)
  const tangent=m.userData.hair?new Float32Array(nv*3):null
  let k=0,l=0,tmp=V(),nm=new T.Matrix3()
  for(let o of objs){
   o.updateMatrix();nm.getNormalMatrix(o.matrix)
   let {index,attributes:a}=o.geometry,count=a.position.count
   for(let i=0;i<count;i++){
    tmp.fromBufferAttribute(a.position,i).applyMatrix4(o.matrix).toArray(pos,3*(k+i))
    if(tangent)tmp.fromBufferAttribute(a.fiberTangent,i).transformDirection(o.matrix).toArray(tangent,3*(k+i))
    tmp.fromBufferAttribute(a.normal,i).applyMatrix3(nm).normalize().toArray(nor,3*(k+i))
   }
   if(a.uv)uv.set(a.uv.array,k*2)
   if(index)for(let i of index.array)ix[l++]=k+i
   else for(let i=0;i<count;i++)ix[l++]=k+i
   k+=count;p.remove(o)
  }
  for(let [name,a,d] of [['position',pos,3],['normal',nor,3],['uv',uv,2]])geo.setAttribute(name,new T.BufferAttribute(a,d))
  if(tangent)geo.setAttribute('fiberTangent',new T.BufferAttribute(tangent,3))
  geo.setIndex(new T.BufferAttribute(ix,1));mesh(p,geo,m)
 }
 return p
}
let winter=false
const winterU={value:0}
const clockU={value:0},nightU={value:.78}
const noiseGL=`
float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float clouds(vec2 p){return noise(p)*.5+.26*noise(p*2.1)+.14*noise(p*4.5)+.07*noise(p*9.3)+.03*noise(p*20.);}
`
const skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{tm:clockU,night:nightU},
vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
fragmentShader:`varying vec3 dir; uniform float tm,night;
${noiseGL}
void main(){
 vec3 d=normalize(dir);float h=max(0.,d.y-.196);
 float sun=exp(-abs(d.x-.31)*6.-h*24.);
 vec3 a=mix(vec3(.009,.028,.099),vec3(.14,.155,.28),exp(-h*17.))+vec3(.58,.19,.061)*sun;
 vec3 b=mix(vec3(.004,.017,.061),vec3(.06,.108,.22),exp(-h*16.));
 vec3 col=mix(a,b,night);
 vec2 p=vec2(d.x*12.+tm*.005,d.y*64.);
 float c=clouds(p+clouds(p*.51)*1.6)+.11*(clouds(p*4.7)-.5);
 col=mix(col,mix(vec3(.03,.042,.107),vec3(.009,.022,.067),night),smoothstep(.39,.71,c)*.65);
 col+=vec3(1.,.38,.15)*(1.-night)*exp(-abs(c-.47)*28.)*(.016+sun*.25);
 if(d.y<.12)col=vec3(.08,.055,.06);
 gl_FragColor=vec4(col,1.);
}`})
const skyScene=new T.Scene()
const sky=mesh(skyScene,new T.SphereGeometry(5,36,24),skyMat)
const pmrem=new T.PMREMGenerator(renderer)
scene.environment=pmrem.fromScene(skyScene,.02,.1,20).texture
pmrem.dispose()
sky.scale.setScalar(16000);scene.add(sky);sky.renderOrder=-1
const sun=add(scene,new T.DirectionalLight(0xffb36a,3.6),5,3,-4)
const soft=add(scene,new T.DirectionalLight(0xffdac1,1.12),4,3,4)
const blue=add(scene,new T.DirectionalLight(0x769eff,.82),-3,5,1)
const hearth=add(art,new T.PointLight(0xff8f36,24000,700),-548,260,132)
const glow=add(art,new T.PointLight(0xffa24b,0,570),-100,500,135)
// Screen-space filtering only. All scene imagery comes from depth-tested solids.
let targets=[]
function rt(){let t=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:!targets.length});targets.push(t);return t}
const hdr=rt(),small=rt(),blur=rt(),wide=rt(),halo=rt()
hdr.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
const triangle=new T.BufferGeometry()
triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
const flatCam=new T.Camera()
function pass(src,dst,fs,other={}){
 const uniforms={img:{value:src.texture},px:{value:new T.Vector2()},...other}
 const o=new T.Mesh(triangle,new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
 vertexShader:'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position,1.);}',
 fragmentShader:'varying vec2 v;uniform highp sampler2D img; uniform vec2 px;\n'+fs}))
 o.frustumCulled=false
 return ()=>{uniforms.px.value.set(1/src.width,1/src.height);renderer.setRenderTarget(dst);renderer.render(o,flatCam)}
}
const blurFS=(x,y)=>`void main(){
 vec2 d=px*vec2(${x}.,${y}.);
 vec3 c=texture2D(img,v).rgb*.227;
 c+=.316*(texture2D(img,v+d*1.385).rgb+texture2D(img,v-d*1.385).rgb);
 c+=.0705*(texture2D(img,v+d*3.23).rgb+texture2D(img,v-d*3.23).rgb);
 gl_FragColor=vec4(c,1.);}`
const filters=[
 pass(hdr,small,`void main(){vec3 c=vec3(0.);
 for(int i=0;i<4;i++){vec2 d=vec2(mod(float(i),2.),float(i/2))*2.-1.;
 // A single non-finite sample can contaminate the entire blur footprint.
   vec3 a=texture2D(img,v+d*px).rgb;
   if(all(lessThan(abs(a),vec3(65504.))))c+=min(a,vec3(128.))*smoothstep(.76,2.05,max(a.r,max(a.g,a.b)));}
 gl_FragColor=vec4(c*.25,1.);}`),
 pass(small,blur,blurFS(1,0)),pass(blur,small,blurFS(0,1)),
 pass(small,wide,blurFS(3,0)),pass(wide,halo,blurFS(0,1)),
 pass(hdr,null,`uniform highp sampler2D tight,farGlow,depthMap;
 float viewDepth(vec2 uv){return 10./(1.000105-texture2D(depthMap,uv).r);}
 // Compare opposing horizons. On a sloping plane their contributions cancel.
 float horizon(float d,vec2 offset,float r){
  float dz=d-viewDepth(v+offset*px);
  return dz*inversesqrt(dz*dz+r*r)*(1.-smoothstep(38.,141.,abs(dz)));
 }
 float contact(float d){
  float acc=0.;
  for(int i=0;i<9;i++){
   float a=2.39996*float(i)+.5*fract(dot(gl_FragCoord.xy,vec2(.75488,.56984)));
   float radius=1.84+.261*float(i*i);
   vec2 ray=round(radius*vec2(cos(a),sin(a)));
   float r=radius*d*.00076;
   acc+=max(0.,horizon(d,ray,r)+horizon(d,-ray,r)-.054);
  }
  return clamp(acc/9.,0.,1.);
 }
 void main(){
 vec3 c=texture2D(img,v).rgb;
 vec3 nearSum=texture2D(img,v+px*vec2(.86,.31)).rgb+texture2D(img,v-px*vec2(.86,.31)).rgb
 +texture2D(img,v+px*vec2(-.31,.86)).rgb+texture2D(img,v-px*vec2(-.31,.86)).rgb;
 c=c*.33+nearSum*.1675;
 if(!all(lessThan(abs(c),vec3(65504.)))){
   vec3 sum=vec3(0.);
   float count=0.;
   for(int j=0;j<4;j++){
    vec2 offset=vec2(mod(float(j),2.),float(j/2))*4.-2.;
    vec3 q=texture2D(img,v+offset*px).rgb;
    if(all(lessThan(abs(q),vec3(65504.)))){sum+=q;count++;}
   }
   c=sum/max(1.,count);
 }
 float dist=viewDepth(v);
 if(dist<2090.)c*=exp(-vec3(.69,.82,.93)*contact(dist));
 float coc=smoothstep(2200.,9100.,dist);
 if(coc>.001){
   vec3 sum=c;
   for(int i=0;i<12;i++){
    float a=float(i)*2.39996;
    vec2 off=vec2(cos(a),sin(a))*sqrt(float(i)+.6)*(.17+.32*coc);
    sum+=texture2D(img,v+off*px).rgb;
   }
   c=mix(c,sum/13.,min(1.,coc*2.4));
 }
 c+=texture2D(tight,v).rgb*.35+texture2D(farGlow,v).rgb*.49;
 c*=1.07-.75*dot(v-.5,v-.5);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))))-.5)*.009;
 }`,{depthMap:{value:hdr.depthTexture},tight:{value:small.texture},farGlow:{value:halo.texture}})]
function resize(){
 const w=innerWidth,h=innerHeight,d=min(devicePixelRatio,1.55,1680/w)
 renderer.setSize(Math.round(w*d),Math.round(h*d),false)
 camera.aspect=w/h;camera.fov=2*Math.atan(525/focal*max(1,1.29/camera.aspect))*180/PI
 camera.updateProjectionMatrix()
 targets.forEach((r,i)=>{let s=[1,4,4,12,12][i];if(i===0)s=Math.min(1,w*d/1510);r.setSize(max(1,Math.round(w*d/s)),max(1,Math.round(h*d/s)))})
}
resize();addEventListener('resize',resize)
function render(){renderer.setRenderTarget(hdr);renderer.render(scene,camera);for(let f of filters)f()}

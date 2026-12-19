let inspectFront=false
let quayView=false,zoomView=null
let pointer=null,frames=0,fps=0,last=null,sample=0
function finger(e){
 const units=2*focal*Math.tan(camera.fov*PI/360)/innerHeight
 return {x:(e.clientX-innerWidth/2)*units,y:525+(e.clientY-innerHeight/2)*units}
}
canvas.addEventListener('pointerdown',e=>{
 if(pointer||e.button>0)return
 e.preventDefault()
 const p=finger(e)
 if(festival){
  if(Math.hypot(p.x-600,p.y-151)<79){goScene('tower');return}
  pointer=festivalWorld.down(p,e.pointerId)
  if(pointer&&e.isTrusted)canvas.setPointerCapture(e.pointerId)
  return
 }
 if(!winter&&Math.hypot(p.x+662,p.y-910)<65){goScene('festival');return}
 if(Math.hypot(p.x+594,p.y-239)<62){
  goScene(winter?'tower':'winter')
  return
 }
 // Leave the wand clear for a rapid series of short puffs.
 let atWand=Math.hypot(p.x+124,p.y-536)<63
 // Every target is at least a fingertip wide (about 15 mm on a tablet).
 let hit=flying.filter(b=>(!atWand||now-b.start>.72)&&Math.hypot(b.x-p.x,b.y-p.y)<max(50,b.size+12))
  .sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0]
 // Gifts, lanterns, keepsakes, dews and the sunset bubble answer a touch
 // before the wand does.
 // The seed of the evening is carried by the finger and falls where it is let go.
 if(!hit&&!winter&&seedAt(p)){
  pointer={...p,id:e.pointerId,dx:0,dy:0,seed:true};holdSeed(p)
  if(canvas.hasPointerCapture(e.pointerId)||e.isTrusted)canvas.setPointerCapture(e.pointerId)
  return
 }
 if(!hit&&(touchTreasure(p)||touchEvening(p)||winter&&touchFrost(p)))return
 pointer={...p,id:e.pointerId,dx:0,dy:0,hit}
 if(hit)hit.drag=true
 else if(wantsGiant()){
  // After the three towns have answered, one long breath makes the giant.
  held=makeGiant();held.down=now
  inflateGiant(held,0)
 }else{
  held=glass(1);held.down=now
  if(!winter){tintBubble(held,pickedHue);dressBubble(held)}
  inflate(held,0)
 }
 if(canvas.hasPointerCapture(e.pointerId)||e.isTrusted)canvas.setPointerCapture(e.pointerId)
})
function move(e){
 if(!pointer||e.pointerId!==pointer.id)return
 if(festival)return festivalWorld.move(pointer,finger(e))
 if(pointer.seed)return holdSeed(finger(e))
 let p=finger(e),{hit}=pointer
 pointer.dx=p.x-pointer.x;pointer.dy=p.y-pointer.y
 if(hit&&!hit.giant&&Math.hypot(pointer.dx,pointer.dy)>10){
  pointer.moved=true
  place(hit,p.x,p.y,320,hit.size,hit.u.age.value,1)
 }
}
canvas.addEventListener('pointermove',move)
function end(e,cancel=false){
 if(!pointer||pointer.id!==e.pointerId)return
 if(!cancel)move(e)
 let {hit,dx,dy,moved,seed}=pointer
 pointer=null
 if(festival)return festivalWorld.end(hit,moved,cancel)
 if(seed){if(seedBall&&!seedBall.fall)letSeedFall();return}
 if(hit){
  hit.drag=false
  // The giant bubble only answers a touch; it can not be dragged.
  if(hit.giant){if(!cancel)pop(flying.indexOf(hit))}
  else if(!cancel&&!moved)pop(flying.indexOf(hit))
  else if(moved&&winter)aimIce(hit)
  else if(moved){
   let x=hit.x,y=hit.y
   drift(hit,now)
   hit.offsetX+=x-hit.x;hit.offsetY+=y-hit.y
   drift(hit,now)
  }
 }else if(held){
  if(cancel)held.giant?cancelGiant(held):recycle(held)
  else if(held.giant){
   inflateGiant(held,max(0,(now-held.down)*1000))
   releaseBreath=smooth((now-held.down)*3);exhaleEnd=now
   launchGiant(held)
  }else{
   inflate(held,max(0,(now-held.down)*1000))
   release(held,abs(dx)>25?dx:0,abs(dy)>25?dy:0)
  }
  held=null
 }
}
canvas.addEventListener('pointerup',e=>end(e))
for(let name of ['pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>end(e,true))
document.addEventListener('visibilitychange',()=>{
 last=null
 if(document.hidden&&pointer)end({pointerId:pointer.id},true)
})
function frame(ms){
 let dt=last===null?0:max(0,(ms-last)/1000)
 last=ms;now+=dt;sample+=dt;frames++
 if(sample>=.8){fps=+(frames/sample).toFixed(1);sample=frames=0}
 clockU.value=now
 renderer.info.reset()
 if(festival)festivalWorld.update()
 else if(winter){
  nightU.value=.16
  // The finished snowman brings the sun over the ridge.
  const rise=sunriseU.value
  sun.intensity=3.21+1.3*rise;blue.intensity=1.14;soft.intensity=.86+.3*rise;hearth.intensity=12500
  updateStreetAnimation()
  updateSnowman()
 }else{
  let night=nightU.value=eveningSky()
  starMat.color.setRGB(.04+night*.46,.054+night*.51,.082+night*.61)
  stars.visible=night>=.32
  sun.intensity=2.28-.92*night;soft.intensity=.63-.32*night
  blue.intensity=.55+night*.17
  hearth.intensity=24200+3100*sin(now*4.3)+900*cos(now*7.6)
  updateTown()
 }
 if(!festival)updateFilm()
 eveningScene(!winter&&!festival)
 updateSprouts()
 if(!winter&&!festival)updateEvening()
 updateTreasure()
 bgmTick()
 const breath=held?smooth((now-held.down)*3):releaseBreath*(1-smooth((now-exhaleEnd)/.36))
 animatePrincess(now,breath)
 if(winter)landscape.weather(breath)
 // Restrict the viewing frustum only during rendering. The wand and
 // delivery coordinates must keep using the complete gameplay view.
 if(quayView)camera.setViewOffset(4.55*innerWidth,4.55*innerHeight,3.03*innerWidth,3.5*innerHeight,innerWidth,innerHeight)
 if(zoomView){
  const {x,y}=screen(zoomView.x,zoomView.y),k=zoomView.k
  camera.setViewOffset(k*innerWidth,k*innerHeight,k*x-innerWidth/2,k*y-innerHeight/2,innerWidth,innerHeight)
 }
 if(inspectFront)for(const b of flying)b.o.visible=false
 render()
 if(inspectFront)for(const b of flying)b.o.visible=true
 if(quayView||zoomView)camera.clearViewOffset()
 requestAnimationFrame(frame)
}
window.__akari={
 goScene,
 state:()=>festival?festivalWorld.state():({scene:winter?"winter":"tower",...treasureState(),...(winter?{...iceState(),...snowState()}:eveningState()),fps,errorCount,airborne:flying.length,popped,litHouses:winter?0:litHouses,totalHouses:homes.length,
 princess:{hairStrands},holding:held?.size||0,time:+now.toFixed(2),
 bubbles:flying.map(b=>({...screen(b.x,b.y),radius:b.size,age:b.u.age.value,...(winter?{freeze:b.u.growth.value,frozen:!!b.frozen}:{})})),
 returns:floaters.filter(f=>f.reply&&now>=f.born).length,
 dust:dust.length}),
 // Re-render the same moving meshes from a closer, more frontal viewpoint.
 quay(on){quayView=on;captureTick=-1},
 // Magnify the gameplay frame k times around a point, for inspection shots.
 zoom(x,y,k){zoomView=k?{x,y,k}:null;captureTick=-1},
 // Inspect the resting geometry in the head's own frame. Keep the same
 // expression, lighting and skin deformation as the gameplay frame.
 studyFace(yaw){
  this.portrait(false)
  if(yaw===null){
   camera.setViewOffset(2.25*innerWidth,2.25*innerHeight,2.25*365-innerWidth/2,2.25*232-innerHeight/2,innerWidth,innerHeight)
  }else{
   head.updateWorldMatrix(true,false)
   camera.position.set(-1560*sin(yaw),0,1560*cos(yaw)).applyMatrix4(head.matrixWorld)
   camera.up.set(0,-1,0).transformDirection(head.matrixWorld)
   camera.lookAt(head.getWorldPosition(V()))
   inspectFront=yaw===0
   camera.zoom=2.19
   camera.updateProjectionMatrix()
  }
 },
 portrait(on){
  inspectFront=false
  captureTick=-1
  camera.clearViewOffset()
  camera.up.set(0,1,0)
  camera.position.set(0,0,focal)
  camera.rotation.set(0,0,0)
  if(on){
   camera.position.set(281,215,841)
   camera.lookAt(-276,189,40)
   camera.zoom=1.28
  }else camera.zoom=1
  camera.updateProjectionMatrix()
 },
 blow:ms=>festival?festivalWorld.blow(ms):blow(ms),pop:i=>festival?festivalWorld.pop(i):pop(i),
 // Write the progress now and return the stored text.
 save:()=>flushSave(),
 progress:()=>treasureState()
}
window.goScene=goScene
// Count the draw calls of a whole frame, including the filter passes.
renderer.info.autoReset=false
if(location.hash)goScene(location.hash.slice(1))
requestAnimationFrame(frame)
// BGM (Lyria 4): files live next to index.html under audio/. Missing files stay silent.
const bgm={tower:new Audio('audio/bgm_tower.mp3'),festival:new Audio('audio/bgm_festival.mp3')};
for(const a of Object.values(bgm)){a.loop=true;a.volume=0;a.preload='none';a.addEventListener('error',()=>{})}
let bgmArmed=false;
addEventListener('pointerdown',()=>{bgmArmed=true});
function bgmTick(){
 const want=festival?'festival':'tower';
 for(const k of Object.keys(bgm)){
  const a=bgm[k],goal=(bgmArmed&&k===want)?.5:0;
  a.volume+=(goal-a.volume)*.03;
  if(bgmArmed&&k===want&&a.paused)a.play().catch(()=>{});
  if(k!==want&&a.volume<.01&&!a.paused)a.pause();
 }
}

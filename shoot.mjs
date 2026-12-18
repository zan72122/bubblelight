import {createRequire} from 'node:module'
import {homedir,tmpdir} from 'node:os'
import {mkdir,writeFile,mkdtemp,rm} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
// Prefer the original workstation's copy; fall back to a globally installed Playwright.
let chromium
try{({chromium}=require(homedir()+'/workspace/wp-tools/node_modules/playwright'))}catch{({chromium}=require('playwright'))}
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const env={...process.env}
let dir
if(process.platform==='linux' && execFileSync('python3',['-c',`import socket
a,b=socket.socketpair()
try: a.shutdown(socket.SHUT_WR)
except PermissionError: print('unsupported')`],{stdio:['ignore','pipe','inherit']}).toString().trim()){
 dir=await mkdtemp(tmpdir()+'/akari-')
 execFileSync('gcc',['-shared','-fPIC','src/headless.c','-ldl','-o',dir+'/local.so'],{stdio:'inherit'})
 env.LD_PRELOAD=dir+'/local.so'
}
const browser=await chromium.launch({env,args:['--single-process','--no-zygote','--disable-dev-shm-usage','--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const fest=process.argv[2]?.startsWith('--festival')
const idle=process.argv[2]==='--idle'
const page=await browser.newPage({viewport:idle||process.argv[2]==='--festival-idle'||process.argv[2]==='--winter-idle'?{width:1112,height:834}:{width:1194,height:834},hasTouch:true,isMobile:true,offline:true})
let errors=[],states={}
page.on('pageerror',e=>{console.error(e);errors.push(String(e))})
page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());console.log(msg.text().slice(0,1300))})
await mkdir('shots',{recursive:true})
try{
 // Advance the browser frame clock deterministically on slow software WebGL.
 // Each capture is the actual displayed canvas just after its animation callback.
 await page.addInitScript(()=>{
  let queue=[]
  window.requestAnimationFrame=fn=>queue.push(fn)
  window.drawAt=(seconds,image)=>{
   const pending=queue;queue=[]
   for(let cb of pending)cb(seconds*1000)
   const canvas=document.querySelector('canvas')
   if(image){
    // Overflows in the HDR blur can leave solid black patches without a GL error.
    const probe=document.createElement('canvas')
    probe.width=96;probe.height=68
    const ctx=probe.getContext('2d')
    ctx.drawImage(canvas,0,0,96,68)
    const pixels=ctx.getImageData(0,0,96,68).data
    for(let y=0;y<=probe.height-4;y++)for(let x=0;x<=probe.width-4;x++){
     const i=4*(x+y*probe.width)
     let black=0
     for(let j=0;j<16;j++){
      const k=i+4*(j%4+probe.width*Math.floor(j/4))
      // Include the one-code-value dither applied after tone mapping.
      if(Math.max(pixels[k],pixels[k+1],pixels[k+2])<=1)black++
     }
     if(black===16)throw Error('Black patch at time '+seconds+' at probe '+x+','+y)
    }
   }
   return {state:window.__akari.state(),data:image?canvas.toDataURL().split(',')[1]:null}
  }
 })
 const trialName=process.argv[2]||''
 const everyHouse=Array.from({length:361},(_,i)=>i),sixCharms=[0,1,2,3,4,5]
 const stored={
  // Every window is lit but the night has not been closed yet.
  '--night':{v:1,lit:everyHouse,nights:0,done:false},
  // Six nights are complete; the seventh closes the crown.
  '--crown':{v:1,lit:everyHouse,hue:everyHouse.map(i=>(i*5)%7).join(''),nights:6,done:false,pick:3,
   charms:{tower:sixCharms,winter:[0,1,2],festival:[0,1,2,3]},deeds:{tower:31,winter:8,festival:14},
   ice:[[147,5,576,6,0],[167,5.4,598,7,0],[187,5,577,5.5,0],[207,5,596,6.4,0]],bridge:5,letters:14,climaxes:4,merges:9,pops:31}
 }[trialName]
 if(stored)await page.addInitScript(([key,text])=>{
  if(sessionStorage.getItem('akari-seeded'))return
  sessionStorage.setItem('akari-seeded','1');localStorage.setItem(key,text)
 },['akari-save-v1',JSON.stringify(stored)])
 await page.goto(new URL('dist/index.html',import.meta.url).href,{timeout:90000})
 const shot=async (sec,name)=>{
  const {state,data}=await page.evaluate(([s,n])=>drawAt(s,n),[sec,!!name])
  assert.equal(state.errorCount,0)
  if(name){
   await writeFile('shots/'+name+'.png',Buffer.from(data,'base64'))
   console.log(name,state)
   states[name]=state
  }
  return state
 }
 // Synthetic touch pointer input goes through the same canvas handlers,
 // including hit testing, as native input. No game state is overwritten.
 const input=async(type,x,y)=>page.evaluate(([type,x,y])=>{
  document.querySelector('canvas').dispatchEvent(new PointerEvent('pointer'+type,{
   pointerId:7,pointerType:'touch',clientX:x,clientY:y,bubbles:true,isPrimary:true
  }))
 },[type,x,y])
 if(fest||process.argv[2]?.startsWith('festival-'))assert(await page.evaluate(()=>goScene('festival')))
 const snow=process.argv[2]?.startsWith('--winter')||process.argv[2]?.startsWith('winter-')
 if(snow)assert(await page.evaluate(()=>goScene('winter')))
 const delivery=process.argv[2]==='--delivery'
 const acting=process.argv[2]==='--acting'
 const quay=process.argv[2]==='--quay'
 const face=process.argv[2]==='--face'
 const restore=face&&process.argv.includes("--restore")
 const grown=['--keep','--night','--crown'].includes(trialName)
 let initial=await shot(0,fest?process.argv[2].slice(2)+'-start':snow?(process.argv[2]==='--winter'?'winter-start':process.argv[2].replace(/^--/,'')):restore?"study-restore":delivery||acting||quay||face?null:idle?'idle-start':grown?trialName.slice(2)+'-start':process.argv[2]||'01-initial')
 if(fest){
  const state=()=>page.evaluate(()=>__akari.state())
  const tap=async({x,y})=>{await input('down',x,y);await input('up',x,y)}
  const drag=async(b,x,y)=>{
   await input('down',b.x,b.y);await input('move',x,y);await input('up',x,y)
  }
  const trial=process.argv[2]
  assert.equal(initial.scene,'festival')
  assert.equal(initial.princess.hairStrands,4841)
  if(['--festival','--festival-idle','--festival-fire'].includes(trial)){
   if(trial!=='--festival-fire'){
    const touching=await shot(2.25,'festival-touch')
    const mid=await shot(2.85,'festival-merge')
    assert(!touching.merging&&mid.merging)
   }
   const full=await shot(5,trial==='--festival-idle'?'festival-idle-full':'festival-full')
   assert(full.merges===1&&full.rising>=500&&full.popped===0)
   const b=full.bubbles.find(q=>q.ready)
   assert(b&&b.radius>initial.bubbles[0].radius*1.4)
   if(trial!=='--festival-idle'){
    await tap(b)
    assert.equal((await state()).climaxes,1)
    const fire=await shot(5.68,'festival-fire')
    assert(fire.dust>400&&fire.cheer>.9)
    const rain=await shot(7.64,'festival-rain')
    assert(rain.climaxes===1&&rain.dust>120&&rain.cheer>.9)
    const after=await shot(13.3,'festival-after')
    assert.equal(after.cheer,0)
   }
  }
  if(trial==='--festival-switch'){
   assert.equal(await page.evaluate(()=>goScene('other')),false)
   await input('down',1075,117)
   const tower=await shot(1,'festival-return')
   assert.equal(tower.scene,'tower')
   assert(await page.evaluate(()=>__akari.pop(0)))
   const lit=await shot(10,'festival-tower-lit')
   assert(lit.litHouses>0)
   await input('down',70,722)
   const again=await shot(11,'festival-lit')
   assert.equal(again.scene,'festival')
   assert.equal(again.litHouses,lit.litHouses)
   assert.equal(again.time,0)
   assert(await page.evaluate(()=>goScene('tower')))
   const back=await shot(12,'festival-back')
   assert.equal(back.litHouses,lit.litHouses)
   assert.equal(back.time,lit.time)
  }
  if(trial==='--festival-winter'){
   await tap(initial.bubbles.find(b=>b.kind==='gift'&&b.visible))
   assert(await page.evaluate(()=>__akari.goScene('winter')))
   const snow=await shot(12,'festival-winter')
   assert.equal(snow.scene,'winter')
   assert(await page.evaluate(()=>goScene('festival')))
   const returned=await shot(13,'festival-resumed')
   assert.equal(returned.decorations,1)
   assert.equal(returned.litHouses,initial.litHouses)
  }
  if(trial==='--festival-play'){
   const gift=initial.bubbles.find(b=>b.kind==='gift'&&b.visible)
   assert(gift)
   await tap(gift)
   assert.equal((await state()).decorations,1)
   const b=initial.bubbles.find(q=>q.kind==='rising'&&q.x<510&&q.y>330&&q.y<620)
   await tap(b)
   assert.equal((await state()).collected,1)
   await input('down',873,318)
   const hold=await shot(1.94,'festival-hold')
   assert(hold.holding>105)
   await input('up',873,318)
   const flight=await shot(2.31,'festival-flight')
   const q=flight.bubbles.at(-1)
   assert.equal(q.kind,'collected')
   await drag(q,530,470)
   const dragged=await state()
   assert(Math.hypot(dragged.bubbles.at(-1).x-530,dragged.bubbles.at(-1).y-470)<1)
   await tap(dragged.bubbles.at(-1))
   const burst=await shot(2.95,'festival-play-fire')
   assert.equal(burst.climaxes,1)
   const next=await page.evaluate(()=>{
    const i=__akari.blow(3900)
    return __akari.state().bubbles[i]
   })
   await drag(next,357,434)
   assert(await page.evaluate(()=>__akari.pop(__akari.state().bubbles.length-1)))
   const wide=await shot(4.23,'festival-wide')
   assert(wide.climaxes===2&&wide.range>burst.range)
   assert(!(await page.evaluate(()=>__akari.pop(-1))))
  }
  if(trial==='--festival-keep'){
   assert(initial.charms.festival===0&&initial.decorations===0&&initial.showers===0)
   await tap(initial.bubbles.find(b=>b.kind==='gift'&&b.visible))
   assert.equal((await state()).decorations,1)
   // One shower over the square earns the first festival keepsake.
   const big=await shot(5)
   await tap(big.bubbles.find(q=>q.ready))
   const fire=await shot(5.7)
   assert(fire.climaxes===1&&fire.showers===1&&fire.deeds.festival===1)
   const offered=await shot(21.5,'festival-keep-gift')
   const gift=offered.bubbles.find(b=>b.kind==='gift'&&b.visible)
   assert(gift)
   await tap(gift)
   const taken=await shot(22.2,'festival-keep-flight')
   assert(taken.charms.festival===1&&taken.decorations===1)
   const hung=await shot(25,'festival-keep-mobile')
   assert.equal(hung.keepsakes.length,1)
   const before=hung.airborne
   await tap(hung.keepsakes[0])
   assert.equal((await state()).airborne,before)
   assert(await page.evaluate(()=>__akari.save()))
   await page.reload()
   const tower=await shot(0)
   assert(tower.scene==='tower'&&tower.charms.festival===1&&tower.letters===1&&tower.showers===1)
   assert(await page.evaluate(()=>goScene('festival')))
   const back=await shot(1,'festival-keep-return')
   assert(back.decorations===1&&back.keepsakes.length===1&&back.climaxes===0)
  }
  assert.deepEqual(errors,[])
  await writeFile('shots/'+trial.slice(2)+'.json',JSON.stringify(states,null,2))
 }
 if(snow){
  assert.equal(initial.scene,'winter')
  assert.equal(initial.princess.hairStrands,4841)
  assert.deepEqual(errors,[])
 }
 if(process.argv[2]==='--winter-switch'){
  assert(await page.evaluate(()=>__akari.goScene('tower')))
  const a=await shot(1,'winter-return')
  assert.equal(a.scene,'tower')
  assert.equal(a.princess.hairStrands,4841)
  await input('down',122,190)
  const b=await shot(2,'winter-again')
  assert.equal(b.scene,'winter')
  assert.equal(b.airborne,initial.airborne)
  assert.deepEqual(errors,[])
  await writeFile('shots/winter-switch.json',JSON.stringify(states,null,2))
 }
 if(process.argv[2]==='--winter-idle'){
  const settled=await shot(12,'winter-idle-settled')
  assert(settled.settled>=5&&settled.popped===0)
  assert(await page.evaluate(()=>goScene('tower')))
  assert.equal((await page.evaluate(()=>__akari.state())).scene,'tower')
  await input('down',84,190)
  const again=await shot(13,'winter-idle-return')
  assert(again.scene==='winter'&&again.settled===settled.settled)
  for(const [ms,x,y] of [[1000,540,140],[1000,800,680],[3000,930,140]]){
   const b=await page.evaluate(ms=>{const i=__akari.blow(ms);return __akari.state().bubbles[i]},ms)
   await input('down',b.x,b.y)
   await input('move',x,y)
   await input('up',x,y)
  }
  const rates=await shot(15,'winter-rates')
  const [high,low,large]=rates.bubbles.slice(-3)
  assert(high.freeze>low.freeze&&high.freeze>large.freeze)
  const powder=await page.evaluate(()=>{
   const i=__akari.blow(1200)
   return __akari.pop(i)&&__akari.state()
  })
  assert(powder.popped===1&&powder.shards===0&&powder.dust>0)
  states.powder=powder
  assert.deepEqual(errors,[])
  await writeFile('shots/winter-idle.json',JSON.stringify(states,null,2))
 }
 if(['--winter','--winter-blow'].includes(process.argv[2])){
  const state=()=>page.evaluate(()=>__akari.state())
  const drag=async(ball,x,y)=>{
   await input('down',ball.x,ball.y)
   await input('move',x,y)
   await input('up',x,y)
  }
  await input('down',501,428)
  const held=await shot(1.95,'winter-breath')
  assert(held.holding>115)
  await input('up',501,428)
  const growth=await shot(4.5,'winter-fern')
  assert(growth.bubbles[0].freeze>initial.bubbles[0].freeze)
  assert(growth.bubbles.at(-1).freeze>0&&growth.bubbles.at(-1).freeze<1)
  await drag(growth.bubbles[0],680,776)
  const moved=await state()
  assert(Math.hypot(moved.bubbles[0].x-680,moved.bubbles[0].y-776)<1)
  const tap=moved.bubbles.at(-1)
  await input('down',tap.x,tap.y)
  await input('up',tap.x,tap.y)
  const burst=await shot(4.86,'winter-shards')
  assert(burst.shards>0&&burst.popped===1)
  const frozen=await shot(7.5,'winter-frozen')
  assert(frozen.bubbles[0].frozen)
  assert.equal(await page.evaluate(()=>__akari.pop(0)),false)
  if(process.argv[2]==='--winter-blow'){
   assert.deepEqual(errors,[])
   await writeFile('shots/winter-blow.json',JSON.stringify(states,null,2))
  }else{
   const slide=await shot(12.36,'winter-river')
   assert(slide.settled>0&&slide.sliding===1)
   const after=await shot(17.2,'winter-garden')
   assert(after.settled>=slide.settled&&after.throughBridge===1)
   const fresh=await page.evaluate(()=>__akari.blow(1400))
   assert(await page.evaluate(i=>__akari.pop(i),fresh))
   const powder=await state()
   assert(powder.dust>0&&powder.shards===0&&powder.popped===2)
   states.powder=powder
   assert(await page.evaluate(()=>__akari.goScene('tower')))
   const evening=await shot(18,'winter-return')
   assert.equal(evening.scene,'tower')
   assert.equal(evening.popped,0)
   await input('down',122,190)
   const again=await state()
   assert.equal(again.scene,'winter')
   assert.equal(again.settled,after.settled)
   assert.equal(again.popped,2)
   states.again=again
   assert.deepEqual(errors,[])
   await writeFile('shots/winter.json',JSON.stringify(states,null,2))
  }
 }
 if(process.argv[2]==='--winter-keep'){
  const state=()=>page.evaluate(()=>__akari.state())
  assert(initial.charms.winter===0&&initial.bridge===0&&initial.floats===0)
  // Send the first bubble down the river and leave the rest to settle.
  const b=initial.bubbles[0]
  await input('down',b.x,b.y);await input('move',680,776);await input('up',680,776)
  // Step through the landing so the gift is born on its own frame.
  for(let t=8;t<13.4;t+=.5)await shot(t)
  const offered=await shot(14.4,'winter-keep-gift')
  assert(offered.deeds.winter>=1&&offered.gifts.length===1&&offered.sliding===1)
  await input('down',offered.gifts[0].x,offered.gifts[0].y);await input('up',offered.gifts[0].x,offered.gifts[0].y)
  const taken=await shot(15.1)
  assert(taken.charms.winter===1&&taken.gifts.length===0)
  const through=await shot(18.5,'winter-keep-mobile')
  assert(through.throughBridge===1&&through.bridge===1&&through.settled>=4&&through.keepsakes.length===1)
  assert(await page.evaluate(()=>__akari.save()))
  await page.reload()
  // The ice bubble that passed the bridge is now a light on the evening river.
  const evening=await shot(0,'winter-keep-river')
  assert(evening.scene==='tower'&&evening.floats===1&&evening.charms.winter===1)
  assert(await page.evaluate(()=>goScene('winter')))
  const morning=await shot(1,'winter-keep-return')
  assert(morning.settled>=through.settled&&morning.keepsakes.length===1&&morning.popped===0)
  assert.deepEqual(errors,[])
  await writeFile('shots/winter-keep.json',JSON.stringify(states,null,2))
 }
 if(process.argv[2]==='--winter-land'){
  for(const [i,x,y] of [[0,680,776],[4,1026,585]]){
   const b=initial.bubbles[i]
   await input('down',b.x,b.y)
   await input('move',x,y)
   await input('up',x,y)
  }
  const river=await shot(14.3,'winter-glide')
  assert.equal(river.sliding,1)
  assert(river.onSnow.some(b=>b.roof)&&river.onSnow.some(b=>!b.roof))
  const arch=await shot(16.46,'winter-arch')
  assert(arch.onRiver[0].depth>river.onRiver[0].depth)
  const town=await shot(18.5,'winter-landed')
  assert(town.settled>=4&&town.throughBridge===1)
  assert.deepEqual(errors,[])
  await writeFile('shots/winter-land.json',JSON.stringify(states,null,2))
 }
 if(face){
  for(const [name,yaw] of [['front',0],['profile',Math.PI/2],['rest',null]]){
   await page.evaluate(y=>__akari.studyFace(y),yaw)
   await shot(0,'face-'+name)
  }
  await input('down',501,428)
  await shot(1.95,'face-hold')
  await page.evaluate(()=>__akari.portrait(false))
  await writeFile('shots/face.json',JSON.stringify(states,null,2))
  if(restore){
   await shot(1.95,'study-restore-hold')
   await page.evaluate(()=>__akari.portrait(true))
   await shot(1.95,'acting-breath')
   await writeFile('shots/restore.json',JSON.stringify(states,null,2))
  }
  assert.deepEqual(errors,[])
 }
 if(quay){
  await page.evaluate(()=>__akari.quay(true))
  const waiting=await shot(0,'quay-wait')
  // Clear the passing bubble above the street and watch the first reply.
  const ball=waiting.bubbles[0]
  await input('down',ball.x,ball.y)
  await input('move',775,317)
  await input('up',775,317)
  const approach=await shot(4.74,'quay-breath')
  const {x,y}=approach.bubbles[0]
  await input('down',x,y)
  await input('up',x,y)
  const answer=await shot(5.55,'quay-answer')
  assert.equal(answer.popped,1)
  assert(answer.returns>approach.returns&&approach.returns>0)
  await page.evaluate(()=>__akari.quay(false))
  assert.deepEqual(errors,[])
  await writeFile('shots/quay.json',JSON.stringify(states,null,2))
 }
 if(acting){
  // Inspect the same face between the regular long-press and flight frames.
  await input('down',501,428)
  await page.evaluate(()=>__akari.portrait(true))
  await shot(1.95,'acting-breath')
  await input('up',501,428)
  const blink=await shot(2.12,'acting-blink')
  assert.equal(blink.airborne,initial.airborne+1)
  await shot(2.5,'acting-reopen')
  await page.evaluate(()=>__akari.portrait(false))
  const flight=await shot(4.9)
  const {x,y}=flight.bubbles.at(-1)
  await input('down',x,y)
  await input('up',x,y)
  await page.evaluate(()=>__akari.portrait(true))
  // The second blink falls during the smile triggered by the burst.
  // Keep the usual capture sequence available for round-to-round checks.
  if(process.argv.includes('--closed')){
   const closed=await shot(5.17,'acting-closed')
   assert.equal(closed.popped,1)
  }
  const answer=await shot(5.54,'acting-smile')
  assert.equal(answer.popped,1)
  assert(answer.returns>0)
  assert.deepEqual(errors,[])
  await writeFile('shots/acting.json',JSON.stringify(states,null,2))
 }
 if(!process.argv[2]||process.argv[2].startsWith('study-')){
  await page.evaluate(()=>__akari.portrait(true))
  await shot(0,process.argv[2]?process.argv[2]+'-portrait':'portrait')
  await page.evaluate(()=>__akari.portrait(false))
 }
 if(process.argv[2]?.startsWith('study-')){
  await input('down',501,428)
  await shot(1.95,process.argv[2]+'-hold')
  assert.deepEqual(errors,[])
 }
 if(delivery){
  // Deliver to different blocks. Check whether the last streets can light up,
  // then drag a new bubble over the river once every house has answered.
  for(let [sec,x,y] of [[0,912,623],[3,581,551],[6,955,354],[9,720,314],[12,1104,710]]){
   const state=sec?await shot(sec):initial
   let ball=state.bubbles[0]
   await input('down',ball.x,ball.y)
   await input('move',x,y)
   await input('up',x,y)
   await input('down',x,y)
   await input('up',x,y)
   if(sec<12)await page.evaluate(()=>__akari.blow(1650))
  }
  const full=await shot(54)
  assert.equal(full.popped,5)
  assert.equal(full.litHouses,full.totalHouses)
  assert(full.nights===1&&full.nightDone&&full.hue===1)
  await input('down',501,428)
  await shot(57)
  await input('up',501,428)
  const flight=await shot(58.4)
  const ball=flight.bubbles[0]
  await input('down',ball.x,ball.y)
  await input('move',820,550)
  const scene=await shot(58.6,'10-delivery')
  await input('up',820,550)
  assert(scene.returns>0&&scene.litHouses===full.totalHouses)
  assert(Math.hypot(scene.bubbles[0].x-820,scene.bubbles[0].y-550)<2)
  assert.deepEqual(errors,[])
  await writeFile('shots/delivery.json',JSON.stringify(states,null,2))
 }
 if(idle){
  await shot(15.1)
  const after=await shot(29,'idle-street')
  assert(initial.litHouses===0&&after.popped===0&&after.litHouses>10)
  assert.deepEqual(errors,[])
  await writeFile('shots/idle.json',JSON.stringify(states,null,2))
 }
 if(grown){
  const state=()=>page.evaluate(()=>__akari.state())
  const tap=async({x,y})=>{await input('down',x,y);await input('up',x,y)}
  if(trialName==='--keep'){
   assert(initial.litHouses===0&&initial.nights===0&&initial.charms.tower===0&&initial.gifts.length===0)
   assert(!initial.moon&&initial.stars.length===0&&initial.keepsakes.length===0&&initial.hue===0)
   // A real long press and a tap: the first delivery earns the first keepsake.
   await input('down',501,428)
   await shot(1.2)
   await input('up',501,428)
   const flight=await shot(3)
   await tap(flight.bubbles.at(-1))
   assert.equal((await state()).deeds.tower,1)
   const offered=await shot(12,'keep-gift')
   assert.equal(offered.gifts.length,1)
   await tap(offered.gifts[0])
   const taken=await shot(12.7,'keep-flight')
   assert(taken.charms.tower===1&&taken.gifts.length===0&&taken.popped===1)
   const hung=await shot(15,'keep-mobile')
   assert.equal(hung.keepsakes.length,1)
   // Touching the keepsake swings it. It must not start a breath.
   await tap(hung.keepsakes[0])
   const swung=await shot(15.3,'keep-swing')
   assert(swung.holding===0&&swung.airborne===hung.airborne)
   const text=await page.evaluate(()=>__akari.save())
   assert(JSON.parse(text).lit.length>=swung.litHouses&&swung.litHouses>50)
   await page.reload()
   const back=await shot(0,'keep-return')
   assert(back.litHouses>=swung.litHouses&&back.charms.tower===1&&back.keepsakes.length===1)
   assert(back.time===0&&back.popped===0&&back.deeds.tower===1)
   // Damaged or foreign data must start the first visit again without an error.
   for(const bad of ['{broken','[]','null','{"v":2,"nights":4}','"text"',
    '{"v":1,"lit":"x","hue":5,"nights":"many","done":true,"pick":99,"charms":{"tower":[9,"a",-1]},"ice":[[1,2],"q",[9e9,0,0,0]],"deeds":null}']){
    await page.evaluate(([key,text])=>localStorage.setItem(key,text),['akari-save-v1',bad])
    await page.reload()
    const first=await shot(0)
    assert(first.litHouses===0&&first.nights===0&&first.charms.tower===0&&first.hue===0&&!first.nightDone,bad)
    assert.equal(first.airborne,initial.airborne)
   }
   const clean=await shot(1,'keep-broken')
   assert.equal(clean.errorCount,0)
  }
  if(trialName==='--night'){
   // The stored kingdom is fully lit, so the night closes on the first frame.
   assert(initial.litHouses===initial.totalHouses&&initial.nights===1&&initial.nightDone&&initial.hue===1)
   await shot(.6)
   await shot(1.6)
   const fire=await shot(2.7,'night-fire')
   assert(fire.sparks>300&&fire.stars.length===0)
   const calm=await shot(13,'night-moon')
   assert(calm.moon&&calm.stars.length===1&&calm.stars[0].hue===1&&calm.sparks===0&&!calm.crown)
   // The new star has put its colour on the wand.
   await input('down',501,428)
   await shot(14.6,'night-rose')
   await input('up',501,428)
   const flight=await shot(17)
   await tap(flight.bubbles.at(-1))
   const painted=await shot(21,'night-paint')
   assert(painted.painted>5&&painted.painted<120&&painted.litHouses===painted.totalHouses)
   await tap(calm.stars[0])
   assert.equal((await state()).hue,0)
   await tap(calm.stars[0])
   assert.equal((await state()).hue,1)
   // One touch wakes the moon; the second lets the lights rise.
   await tap(calm.moon)
   const awake=await shot(22,'night-awake')
   assert(awake.moonAwake&&awake.nightDone&&awake.litHouses===awake.totalHouses)
   await tap(calm.moon)
   const rising=await shot(23.2,'night-rising')
   assert(!rising.nightDone&&rising.litHouses===0&&rising.dust>50)
   const evening=await shot(29,'night-evening')
   // The colour keeps spreading from house to house, and the houses remember it asleep.
   assert(!evening.moon&&evening.stars.length===1&&evening.painted>painted.painted&&evening.painted<120)
   await shot(44)
   const again=await shot(52,'night-again')
   assert(again.litHouses>10&&again.nights===1&&!again.nightDone)
   assert(await page.evaluate(()=>__akari.save()))
   await page.reload()
   const back=await shot(0,'night-return')
   assert(back.nights===1&&back.stars.length===1&&back.painted===again.painted&&again.painted>=evening.painted&&back.hue===1&&back.litHouses>=again.litHouses)
  }
  if(trialName==='--crown'){
   assert(initial.nights===7&&initial.hue===7&&initial.keepsakes.length===6&&initial.floats===5)
   for(const t of [.6,1.6,2.6,3.6])await shot(t)
   const fire=await shot(4.5,'crown-fire')
   assert(fire.stars.length===7&&fire.crown&&fire.sparks>300)
   const calm=await shot(16,'crown-moon')
   assert(calm.moon&&calm.sparks===0)
   await page.evaluate(()=>__akari.zoom(440,110,3))
   await shot(16.2,'crown-close')
   await page.evaluate(()=>__akari.zoom(0,0,0))
   // A rainbow bubble repaints the streets in several colours at once.
   const before=initial.painted
   await input('down',501,428)
   await shot(18,'crown-rainbow')
   await input('up',501,428)
   const flight=await shot(20.5)
   await tap(flight.bubbles.at(-1))
   const painted=await shot(25,'crown-paint')
   assert(painted.painted>=before&&painted.popped===1)
   assert(await page.evaluate(()=>goScene('winter')))
   const morning=await shot(1,'crown-winter')
   assert(morning.settled===4&&morning.keepsakes.length===3)
   assert(await page.evaluate(()=>goScene('festival')))
   const fair=await shot(1,'crown-festival')
   assert(fair.decorations===14&&fair.keepsakes.length===4&&fair.litHouses===fair.totalHouses)
  }
  assert.deepEqual(errors,[])
  await writeFile('shots/'+trialName.slice(2)+'.json',JSON.stringify(states,null,2))
 }
 if(!process.argv[2]){
  await input('down',501,428)
  let small=await shot(.21)
  let hold=await shot(1.95,'02-hold')
  assert(hold.holding>small.holding*1.6)
  await input('move',1015,640);await input('up',1015,640)
  const flight=await shot(5.4,'03-flight')
  assert.equal(flight.airborne,initial.airborne+1)
  assert(flight.returns>0)
  let {x,y}=flight.bubbles.at(-1)
  await input('down',x,y);await input('up',x,y)
  const opening=await shot(5.48,'03b-opening')
  assert.equal(opening.popped,1)
  const burst=await shot(5.78,'04-burst')
  assert(burst.popped===1&&burst.dust>0)
  let first=await shot(6.4)
  assert(first.litHouses>=1)
  const wave=await shot(14,'05-street')
  assert(wave.litHouses>first.litHouses)
  let id=await page.evaluate(()=>__akari.blow(2200))
  assert(await page.evaluate(i=>__akari.pop(i),id))
  await shot(33)
  await page.evaluate(()=>__akari.blow(2900))
  let night=await shot(37,'06-night')
  assert(night.popped===2&&night.litHouses>=wave.litHouses&&night.litHouses>night.totalHouses*.5)
  await shot(43.35,'07-drainage')
  const late=await shot(54,'08-late')
  assert(late.litHouses>=night.litHouses&&late.airborne===0)
  for(let i=0;i<4;i++){await input('down',501,428);await input('up',501,428)}
  let many=await page.evaluate(()=>__akari.state())
  assert(many.airborne===4&&many.bubbles.every(b=>b.radius<small.holding))
  let spread=await shot(56.6,'09-puffs')
  let q=spread.bubbles[0]
  await input('down',q.x,q.y)
  await input('move',1025,650)
  await input('up',1025,650)
  const moved=await page.evaluate(()=>__akari.state())
  assert(moved.airborne===4&&moved.bubbles.some(b=>Math.abs(b.x-1025)<2&&Math.abs(b.y-650)<2))
  states.drag=moved
  assert.equal(await page.evaluate(()=>__akari.pop(-1)),false)
  assert.equal(await page.evaluate(()=>__akari.pop(1000)),false)
  states.rapidTaps=many
  console.log('rapid taps',many.airborne)
  assert.deepEqual(errors,[])
  await writeFile('shots/checks.json',JSON.stringify(states,null,2))
 }
}finally{await browser.close();if(dir)await rm(dir,{recursive:true,force:true})}

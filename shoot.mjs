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
// The BGM files are optional and stay silent when missing; the browser still
// reports the failed file load, which is the only console error allowed.
const missingMusic=msg=>/ERR_FILE_NOT_FOUND|404/.test(msg.text())&&/\/audio\/bgm_(tower|festival)\.mp3$/.test(msg.location().url)
page.on('console',msg=>{if(msg.type()==='error'&&!missingMusic(msg))errors.push(msg.text());console.log(msg.text().slice(0,1300))})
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
 // Saves of the current version for trials that start after an evening.
 const current={
  // One evening is done: every house keeps an ember and three shapes came back.
  '--festival-keep':{v:2,n:361,nights:1,ember:'1'.repeat(361),treasures:[2],shapes:[0,2,4],flowers:[5,1,2]}
 }[trialName]
 const evening=trialName.startsWith('--evening'),saveTrial=trialName==='--save'
 // A browser that refuses storage altogether (private mode, policies).
 if(saveTrial)await page.addInitScript(()=>{
  if(location.search==='?deny')Object.defineProperty(window,'localStorage',{configurable:true,get(){throw new DOMException('denied','SecurityError')}})
 })
 if(stored||current)await page.addInitScript(([key,text])=>{
  // Seed once: a reload must find what the game itself saved.
  if(sessionStorage.getItem('akari-seeded')||localStorage.getItem(key)!==null)return
  sessionStorage.setItem('akari-seeded','1');localStorage.setItem(key,text)
 },current?['akari-save-v2',JSON.stringify(current)]:['akari-save-v1',JSON.stringify(stored)])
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
 let initial=await shot(0,fest?process.argv[2].slice(2)+'-start':snow?(process.argv[2]==='--winter'?'winter-start':process.argv[2].replace(/^--/,'')):restore?"study-restore":delivery||acting||quay||face?null:idle?'idle-start':grown||evening||saveTrial?trialName.slice(2)+'-start':process.argv[2]||'01-initial')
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
   // The festival after one evening. Its ribbon carries a film for every
   // ember, the balls carry the shapes of the evening, and the first climax
   // draws a constellation and sends a treasure with the mail.
   assert(initial.embers===361&&initial.rising>=900&&initial.constellations===0&&initial.fairs===0)
   assert.deepEqual(initial.bubbles.find(b=>b.kind==='collected').shapes,[0])
   let t=0,s=initial
   for(;t<5;t+=.5)s=await shot(t)
   // A finger drawn through the ribbon gathers what it passes; nothing has to be aimed.
   const before=s.collected
   await input('down',470,720)
   for(let i=1;i<=12;i++){await input('move',470+i*12,720-i*38);s=await shot(t=+(t+.05).toFixed(2))}
   await input('up',614,264)
   const traced=await shot(t+=.5,'festival-keep-trace')
   assert(traced.collected-before>=3&&traced.collected-before<=8,'a trace gathers a handful, never the whole ribbon')
   assert(traced.bubbles.filter(b=>b.kind==='collected').every(b=>b.shapes.length<=3))
   // The balls meet at home; the last one is popped above the square.
   let ball=null
   for(let i=0;i<60&&!s.climaxes;i++){
    s=await shot(t+=.5)
    const r=s.bubbles.find(b=>b.ready),left=s.bubbles.filter(b=>b.kind==='collected').length
    if(r&&(left===1||i>30)){ball=r;await tap(r);s=await shot(t+=.1,'festival-keep-fire')}
   }
   assert(s.climaxes===1&&s.drawing===0&&s.festivalGift>=12&&s.festivalGift<18)
   assert.deepEqual([...ball.shapes].sort(),[0,2,4],'the three shapes of the evening open as fireworks')
   const id=s.festivalGift
   const drawn=await shot(t+=4.5,'festival-keep-sky')
   assert(drawn.skyStars.length===7&&drawn.skyStars.every(q=>q.lit),'the constellation joins by itself')
   // A star answers a touch with a glow.
   await tap(drawn.skyStars[3])
   const answered=await state()
   assert.equal(answered.climaxes,1)
   // The mail brings the treasure; a touch hangs it on the mobile.
   let gift=null
   for(let i=0;i<60&&!gift;i++){s=await shot(t+=.5);gift=s.bubbles.find(b=>b.kind==='gift'&&b.treasure===id&&b.radius>20)}
   assert(gift,'the treasure comes with the mail')
   await shot(t,'festival-keep-gift')
   await tap(gift)
   const hung=await shot(t+=4,'festival-keep-mobile')
   assert(hung.treasures.includes(id)&&hung.fairs===1&&hung.sky===1&&hung.saves>=1)
   assert(hung.keepsakes.some(k=>k.treasure===id))
   await page.reload()
   const tower=await shot(0)
   assert(tower.scene==='tower'&&tower.fairs===1&&tower.sky===1&&tower.treasures.includes(id))
   assert(await page.evaluate(()=>goScene('festival')))
   const back=await shot(1,'festival-keep-return')
   assert(back.constellations===1&&back.skyStars.length===7&&back.skyStars.every(q=>q.lit)&&back.climaxes===0)
   assert(back.keepsakes.some(k=>k.treasure===id))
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
  const tap=async({x,y})=>{await input('down',x,y);await input('up',x,y)}
  assert(initial.treasures.length===0&&initial.bridge===0&&initial.snowman===0&&initial.kept===0&&initial.hollows.length===3)
  // Send the first bubble down the river and leave the rest to settle.
  const b=initial.bubbles[0]
  await input('down',b.x,b.y);await input('move',680,776);await input('up',680,776)
  let t=0,s=initial
  for(t=.5;t<13.4;t+=.5)s=await shot(t)
  // Three breaths, small first, then big, then middle, freeze on the quay.
  // Each settles in the hollow of its size and the parts swap places.
  for(const sec of [.6,2,1.2]){
   const parts=s.snowman
   await input('down',501,428)
   for(let k=0;k<sec-1e-6;k+=.5)s=await shot(t+=Math.min(.5,sec-k))
   await input('up',501,428)
   for(let i=0;i<40&&s.snowman===parts;i++)s=await shot(t+=.5)
   assert.equal(s.snowman,parts+1)
  }
  const stack=s.stack
  assert(stack[0]>stack[1]&&stack[1]>stack[2],'big at the bottom, small on top')
  for(let i=0;i<20&&!s.snowmanDone;i++)s=await shot(t+=.5)
  assert(s.snowmanDone)
  await shot(t+=1.5,'winter-keep-sunrise')
  const sun=await shot(t+=3,'winter-keep-gold')
  assert(sun.sunrise>.9&&sun.gilded>=3,'the sun rises and the ice bubbles turn gold')
  let gift=null
  for(let i=0;i<30&&!gift;i++){s=await shot(t+=.5);gift=s.gifts[0]}
  assert(gift&&gift.treasure>=6&&gift.treasure<12)
  await shot(t,'winter-keep-gift')
  await tap(gift)
  const taken=await shot(t+=.7)
  assert(taken.gifts.length===0)
  const through=await shot(t+=4,'winter-keep-mobile')
  assert(through.throughBridge===1&&through.bridge===1&&through.settled>=4&&through.keepsakes.length===1)
  assert(through.mornings===1&&through.snowmen===1&&through.treasures.includes(gift.treasure)&&through.saves>=1)
  // A frozen bubble passes a crystal shimmer on to its neighbours.
  const garden=through.onSnow.filter(q=>q.y>760).sort((p,q)=>p.x-q.x)[0]
  await tap(garden)
  const chain=await shot(t+=.4,'winter-keep-chain')
  assert(chain.shimmering>=2)
  await page.reload()
  // The ice bubble that passed the bridge is now a light on the evening river.
  const evening=await shot(0,'winter-keep-river')
  assert(evening.scene==='tower'&&evening.lanterns.length===1&&evening.treasures.includes(gift.treasure)&&evening.mornings===1)
  assert(await page.evaluate(()=>goScene('winter')))
  const morning=await shot(1,'winter-keep-return')
  assert(morning.kept===1&&morning.snowman===0&&morning.hollows.length===3,'the snowman of yesterday still stands')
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
  // Deliver to different blocks. Re-baselined (EXPANSION2): one pop lights
  // one town at most, so the pops are 4.5 s apart and each must change the
  // lit count of a single town. The kingdom is never lit by deliveries alone.
  let towns=initial.session.towns.map(t=>t.lit)
  for(let [sec,x,y] of [[0,912,623],[4.5,581,551],[9,955,354],[13.5,720,314],[18,1104,710]]){
   const state=sec?await shot(sec):initial
   const now=state.session.towns.map(t=>t.lit)
   assert(now.filter((n,i)=>n!==towns[i]).length<=1,'one town per pop')
   towns=now
   let ball=state.bubbles.at(-1)
   await input('down',ball.x,ball.y)
   await input('move',x,y)
   await input('up',x,y)
   await input('down',x,y)
   await input('up',x,y)
   if(sec<18)await page.evaluate(()=>__akari.blow(1650))
  }
  const settled=await shot(22.5)
  assert(settled.session.towns.map(t=>t.lit).filter((n,i)=>n!==towns[i]).length<=1,'one town per pop')
  const full=await shot(54)
  assert.equal(full.popped,5)
  assert(full.litHouses>0&&full.litHouses<full.totalHouses&&full.nights===0)
  await input('down',501,428)
  await shot(57)
  await input('up',501,428)
  const flight=await shot(58.4)
  const ball=flight.bubbles[0]
  await input('down',ball.x,ball.y)
  await input('move',820,550)
  const scene=await shot(58.6,'10-delivery')
  await input('up',820,550)
  assert(scene.returns>0&&scene.litHouses>=full.litHouses)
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
   // Re-baselined (EXPANSION2): a keepsake no longer follows the first
   // delivery; treasures come from the evening's climax (see --evening).
   // Kept: damaged or foreign data starts the first visit, and touching a
   // keepsake in its frame swings it without starting a breath.
   assert(initial.litHouses===0&&initial.nights===0&&initial.treasures.length===0&&initial.gifts.length===0)
   assert(initial.stars.length===0&&initial.keepsakes.length===0&&initial.hue===0&&initial.embers===0)
   for(const bad of ['{broken','[]','null','{"v":2,"nights":4}','"text"',
    '{"v":1,"lit":"x","hue":5,"nights":"many","done":true,"pick":99,"charms":{"tower":[9,"a",-1]},"ice":[[1,2],"q",[9e9,0,0,0]],"deeds":null}']){
    await page.evaluate(([key,text])=>{localStorage.clear();localStorage.setItem(key,text)},['akari-save-v1',bad])
    await page.reload()
    const first=await shot(0)
    assert(first.litHouses===0&&first.treasures.length===0&&first.hue===0&&first.embers===0&&first.painted===0,bad)
    assert(first.nights===0||bad.includes('"v":1'),bad)
    assert.equal(first.airborne,initial.airborne)
   }
   await page.evaluate(()=>{localStorage.clear();localStorage.setItem('akari-save-v1',JSON.stringify({v:1,lit:[5,6],nights:1,charms:{tower:[2,4]}}))})
   await page.reload()
   const hung=await shot(1,'keep-mobile')
   assert(hung.keepsakes.length===2&&hung.nights===1&&hung.embers===2)
   await tap(hung.keepsakes[0])
   const swung=await shot(1.3,'keep-swing')
   assert(swung.holding===0&&swung.airborne===hung.airborne&&swung.stamp===hung.keepsakes[0].treasure)
   const clean=await shot(2,'keep-broken')
   assert.equal(clean.errorCount,0)
  }
  if(trialName==='--night'){
   // Re-baselined: a kingdom saved fully lit by the first expansion keeps
   // every window as an ember. Tonight's light starts dark and the evening
   // begins with its first call, as on any other night.
   assert(initial.embers===initial.totalHouses&&initial.litHouses===0&&initial.nights===0)
   assert(initial.session.phase==='call'&&initial.migrated==='akari-save-v1')
   const embers=await shot(2,'night-embers')
   assert(embers.litHouses===0)
   const b=embers.bubbles[0]
   await tap(b)
   const lit=await shot(6,'night-lit')
   assert(lit.litHouses>0&&lit.session.towns.filter(t=>t.lit>0).length===1)
  }
  if(trialName==='--crown'){
   // Re-baselined: the old crown night is folded into the new save. Six
   // nights give six stars; keepsakes by season become treasures in frames,
   // and every scene's branch holds all eighteen frames (13 of them full).
   assert(initial.nights===6&&initial.hue===3&&initial.stars.length===6&&initial.keepsakes.length===13)
   assert(initial.treasures.length===13&&initial.lanterns.length===5&&initial.painted>200)
   await page.evaluate(()=>__akari.zoom(150,130,2.2))
   await shot(1,'crown-close')
   await page.evaluate(()=>__akari.zoom(0,0,0))
   assert(await page.evaluate(()=>goScene('winter')))
   const morning=await shot(1,'crown-winter')
   assert(morning.settled===4&&morning.keepsakes.length===13)
   assert(await page.evaluate(()=>goScene('festival')))
   const fair=await shot(1,'crown-festival')
   assert(fair.decorations===14&&fair.keepsakes.length===13)
  }
  assert.deepEqual(errors,[])
  await writeFile('shots/'+trialName.slice(2)+'.json',JSON.stringify(states,null,2))
 }
 if(evening){
  // Whole evenings played by scripted children. They only use what is on
  // screen: call columns, hovering bubbles, the giant, gifts, the sunset.
  let t=0,s=initial
  const step=async(dt=.5,name)=>{t=+(t+dt).toFixed(2);s=await shot(t,name);return s}
  const tap=async(x,y)=>{await input('down',x,y);await input('up',x,y)}
  const press=async(x,y,sec)=>{await input('down',x,y);const end=t+sec;while(t<end-1e-6)await step(Math.min(.5,+(end-t).toFixed(2)));await input('up',x,y)}
  // The princess's sleeve: never a target, so a press is always a breath.
  const blank={x:300,y:600}
  const marks={}
  const note=(key,value=t)=>{if(marks[key]===undefined){marks[key]=value;console.log(key,value)}}
  const watch=()=>{
   const ss=s.session
   if(ss.calls.some(c=>c.state==='awake'))note('firstAwake',ss.t)
   if(ss.phase==='gather')note('gather',ss.t)
   if(ss.burstAt!==null)note('burst',+(ss.burstAt-(t-ss.t)).toFixed(2))
   if(ss.treasureAt!==null)note('treasure',+(ss.treasureAt-(t-ss.t)).toFixed(2))
  }
  const hoveringAtCall=()=>s.bubbles.find(b=>b.age>=.95&&s.session.calls.some(c=>c.state==='active'&&Math.hypot(c.x-b.x,c.y-b.y)<160))
  // The ordinary child: notices a call after two seconds, blows for two
  // seconds, taps the bubble once it waits at the corner, makes the giant
  // a while after the band appears and opens the treasure when it hovers.
  async function standardEvening(limit,shots='',sunset=false){
   const served=new Set(),start=t-s.session.t
   for(const k in marks)delete marks[k]
   let gatherSeen=null,clock=s.session.t,giantDone=false,giantTapped=false,giftTapped=false,seedDone=false
   while(t-start<limit){
    watch()
    const ss=s.session
    // The evening ends at sunset; without one, a little after the sunset bubble shows.
    if(ss.phase==='sleep'||ss.t<clock-1)return
    clock=ss.t
    if(!sunset&&marks.orbSeen!==undefined&&ss.t-marks.orbSeen>=2)return
    // Call and burst times are scene times; the evening's own clock is ss.t.
    const call=ss.calls.find(c=>c.state==='active'&&!served.has(c.kind+c.town)&&t-c.at>=2)
    if(call){served.add(call.kind+call.town);await press(blank.x,blank.y,2);continue}
    const b=hoveringAtCall()
    if(b){await tap(b.x,b.y);await step(.5,marks.tap1?null:shots+'evening-wake');marks.tap1=1;continue}
    if(ss.phase==='gather'){
     gatherSeen??=t
     if(t-gatherSeen>=7&&!giantDone){giantDone=true;await input('down',blank.x,blank.y);for(let i=0;i<6;i++)await step(.5,i===5?shots+'evening-giant':null);await input('up',blank.x,blank.y);continue}
    }
    if(ss.giant?.ready&&!giantTapped){giantTapped=true;await tap(ss.giant.x,ss.giant.y);await step(1.5,shots+'evening-burst');continue}
    const gift=s.gifts[0]
    if(gift&&!giftTapped&&ss.burstAt!==null&&t-ss.burstAt>=10){giftTapped=true;await tap(gift.x,gift.y);await step(1.5,shots+'evening-treasure');continue}
    // The seed is carried with the finger to a street of the right bank and let go.
    if(s.seed&&!seedDone){
     seedDone=true
     const p=s.seed,to={x:760,y:640}
     await input('down',p.x,p.y)
     for(let i=1;i<=6;i++)await input('move',p.x+(to.x-p.x)*i/6,p.y+(to.y-p.y)*i/6)
     await input('up',to.x,to.y)
     await step(.5,shots+'evening-seed');continue
    }
    if(ss.orb&&marks.orbSeen===undefined){note('orbSeen',ss.t);await step(.5,shots+'evening-orb');continue}
    if(ss.orb&&ss.t-marks.orbSeen>=4&&sunset){await tap(ss.orb.x,ss.orb.y);await step(.5);continue}
    await step(.5)
   }
  }
  if(trialName==='--evening'){
   assert(initial.session.phase==='call'&&initial.session.night===0&&initial.session.calls[0].kind==='quay')
   assert(initial.airborne===1&&initial.litHouses===0&&initial.embers===0)
   await step(3,'evening-call')
   await standardEvening(112)
   const end=s
   assert(marks.firstAwake<=12,'first town awake by 12 s')
   assert(marks.burst>=60&&marks.burst<=85,'climax burst between 60 and 85 s')
   assert(marks.treasure<=110,'treasure in its frame by 110 s')
   assert(end.session.phase==='free'&&end.nights===1&&end.treasures.length===1)
   assert(end.frames.filter(f=>f.full).length===1&&end.session.buds.every(b=>b>=0))
   assert(end.litHouses===end.totalHouses&&end.embers>100&&end.saves>=1)
   assert(end.session.orb&&end.stars.length===1)
   assert(end.sprouts.length===1&&!end.sprouts[0].grown,'the seed is planted tonight')
   assert(end.invites[0]>.5&&end.invites[1]===0,'after the first evening the festival lantern sways; winter waits for three')
   // Touching the treasure in its frame stamps the next bubble.
   const frame=end.keepsakes[0]
   await tap(frame.x,frame.y)
   assert.equal((await page.evaluate(()=>__akari.state())).stamp,frame.treasure)
   await press(blank.x,blank.y,1)
   await step(1,'evening-stamp')
   // The saved evening comes back: one star, one treasure, embers in the town.
   await page.reload()
   const back=await shot(0,'evening-return')
   assert(back.nights===1&&back.treasures.length===1&&back.embers===end.embers&&back.litHouses===0&&back.stars.length===1)
   assert(back.session.night===1&&back.session.order.join()!==initial.session.order.join())
   assert(back.sprouts.length===1&&back.sprouts[0].grown&&back.sprouts[0].kind===end.sprouts[0].kind,'the sprout has grown by the next evening')
   states.marks=marks
  }
  if(trialName==='--evening-fast'){
   // A quick child drags every new bubble straight onto the calling corner.
   const start=0
   while(t<100&&marks.burst===undefined){
    watch()
    const ss=s.session
    const call=ss.calls.find(c=>c.state==='active')
    const first=s.bubbles.find(b=>b.age>=.95)
    if(call&&first&&Math.hypot(call.x-first.x,call.y-first.y)<160){await tap(first.x,first.y);await step(.5);continue}
    if(call){
     await press(blank.x,blank.y,.3)
     const b=(await page.evaluate(()=>__akari.state())).bubbles.at(-1)
     await input('down',b.x,b.y);await input('move',call.x,call.y-30);await input('up',call.x,call.y-30)
     await tap(call.x,call.y-30)
     await step(.5);continue
    }
    if(ss.giant){await tap(ss.giant.x,ss.giant.y);await step(.5);continue}
    if(ss.phase==='gather'){await press(blank.x,blank.y,.3);await step(.5);continue}
    await step(.5)
   }
   assert(marks.burst>=40,'the climax never comes before 40 s')
   states.marks=marks
  }
  if(trialName==='--evening-slow'){
   // One touch every eight seconds, never aimed: the helpers carry the evening.
   while(t<130&&marks.treasure===undefined){
    if(Math.abs(t%8)<.01&&t>0){
     const ss=s.session,g=s.gifts[0]
     if(g)await tap(g.x,g.y)
     else if(ss.giant?.ready)await tap(ss.giant.x,ss.giant.y)
     else await tap(blank.x,blank.y)
    }
    await step(.5)
    watch()
    if(t===40)await shot(t,'evening-slow-help')
   }
   assert(marks.burst<=100,'climax by 100 s with one touch every 8 s')
   assert(marks.treasure<=125,'treasure set by 125 s')
   states.marks=marks
  }
  if(trialName==='--evening-idle'){
   // Nobody touches anything for 150 s.
   let before=0,most=0
   while(t<150){
    await step(1,t===29?'evening-idle-29':t===149?'evening-idle-end':null)
    most=Math.max(most,s.litHouses-before);before=s.litHouses
    if(t===29)assert(s.litHouses>10,'the first evening shows once what a bubble does')
   }
   const towns=s.session.towns.filter(w=>w.awake).length
   assert(towns<=1&&s.session.phase!=='gather'&&s.popped===0)
   assert(s.embers===0&&s.litHouses<=60&&most<=30,'only small lights while nobody plays')
   assert(s.session.calls.filter(c=>c.state==='active').length<=2)
   states.idle={towns,lit:s.litHouses,most}
  }
  if(trialName==='--evening-two'){
   const plans=[initial.session]
   await standardEvening(130,'a-',true)
   assert(s.session.phase==='sleep'||s.session.phase==='call')
   while(s.session.phase!=='call')await step(.5)
   plans.push(s.session)
   const second=await step(.5,'evening-two-start')
   assert(second.embers>100&&second.litHouses<second.embers,'tonight returned to the embers')
   assert(second.sprouts.length===1&&second.sprouts[0].grown,'the seed of the first evening has grown')
   await standardEvening(130,'b-',true)
   const [a,b]=plans
   const differ=[a.order.join()!==b.order.join(),a.shapes.join()!==b.shapes.join(),a.treasure!==b.treasure]
   assert(differ.filter(Boolean).length>=3,'calls, shapes and treasure change between nights')
   assert(s.nights===2&&s.treasures.length===2&&s.stars.length===2)
   assert(s.sprouts.length===2&&s.sprouts[0].grown&&!s.sprouts[1].grown)
   states.plans=plans.map(p=>({order:p.order,shapes:p.shapes,treasure:p.treasure}))
  }
  assert.deepEqual(errors,[])
  await writeFile('shots/'+trialName.slice(2)+'.json',JSON.stringify(states,null,2))
 }
 if(saveTrial){
  const fresh=s=>s.nights===0&&s.treasures.length===0&&s.embers===0&&s.painted===0&&s.litHouses===0&&s.session.night===0
  assert(fresh(initial)&&initial.saves===0)
  // Nothing is written while playing between milestones.
  await page.evaluate(()=>{const i=__akari.blow(1500);__akari.pop(i)})
  const played=await shot(3)
  assert(played.saves===0&&await page.evaluate(()=>localStorage.getItem('akari-save-v2'))===null)
  const load=async(entries,search='')=>{
   await page.evaluate(e=>{localStorage.clear();for(const [k,v] of e)localStorage.setItem(k,v)},entries)
   await page.goto(new URL('dist/index.html'+search,import.meta.url).href)
   return shot(0)
  }
  for(const bad of ['{broken','[]','null','"text"','{"v":2,"n":361,"nights":"x","hue":5,"treasures":"all"}','{"v":2,"n":12,"nights":3}']){
   const first=await load([['akari-save-v2',bad]])
   assert(fresh(first),bad)
  }
  // A broken current save is not repaired from older keys.
  const v1={v:1,lit:[0,1,2,3],hue:'1'.repeat(361),nights:2,charms:{tower:[0,1],winter:[2],festival:[]},pick:2,ice:[[147,5,576,6,0]],bridge:3,letters:4,climaxes:1,merges:2,pops:9}
  const broken=await load([['akari-save-v2','{broken'],['akari-save-v1',JSON.stringify(v1)]])
  assert(fresh(broken))
  const fromV1=await load([['akari-save-v1',JSON.stringify(v1)]])
  assert(fromV1.migrated==='akari-save-v1'&&fromV1.nights===2&&fromV1.embers===4&&fromV1.painted===361)
  assert.deepEqual(fromV1.treasures,[0,1,8])
  assert(fromV1.bridge===3&&fromV1.letters===4&&fromV1.hue===2)
  const memory={v:1,n:361,lit:'f'+'0'.repeat(90),done:0,sky:3,starsLit:4,flowers:5,lanterns:2,letters:6,climaxes:2,snow:[[150,5,580,6,0]],visits:3}
  const fromMemory=await load([['akari-memory-v1',JSON.stringify(memory)]])
  assert(fromMemory.migrated==='akari-memory-v1'&&fromMemory.embers===4&&fromMemory.sky===3&&fromMemory.flowers===5)
  assert(fromMemory.bridge===2&&fromMemory.letters===6&&fromMemory.nights===0)
  const both=await load([['akari-save-v1',JSON.stringify(v1)],['akari-memory-v1',JSON.stringify(memory)]])
  assert(both.migrated==='akari-save-v1,akari-memory-v1'&&both.nights===2&&both.embers===4&&both.treasures.length===3&&both.sky===3)
  // Legacy saves are folded once: the first milestone writes the new key.
  assert(await page.evaluate(()=>__akari.save()))
  const v2=JSON.parse(await page.evaluate(()=>localStorage.getItem('akari-save-v2')))
  assert(v2.v===2&&v2.nights===2&&v2.ember.split('1').length-1===4)
  await page.reload()
  const again=await shot(0,'save-migrated')
  assert(again.migrated===''&&again.nights===2&&again.treasures.length===3&&again.embers===4)
  // Storage that throws: the first visit, playable, without an error.
  await page.goto(new URL('dist/index.html?deny',import.meta.url).href)
  const denied=await shot(0)
  assert(fresh(denied)&&denied.saveBroken)
  assert(await page.evaluate(()=>{const i=__akari.blow(1500);return __akari.pop(i)}))
  assert(!(await page.evaluate(()=>__akari.save())))
  const playing=await shot(2,'save-denied')
  assert(playing.popped===1&&playing.errorCount===0)
  assert.deepEqual(errors,[])
  await writeFile('shots/save.json',JSON.stringify(states,null,2))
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
  // Re-baselined (EXPANSION2): two pops light at most two towns, not half
  // the kingdom; the whole kingdom lights only at the evening's climax.
  assert(night.popped===2&&night.litHouses>wave.litHouses&&night.litHouses<night.totalHouses*.5)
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

import {createRequire} from 'node:module'
import {homedir,tmpdir} from 'node:os'
import {mkdir,writeFile,mkdtemp,rm} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {chromium}=(()=>{
 // The original workstation keeps Playwright in ~/workspace/wp-tools. Fall back
 // to a globally resolvable copy on other machines.
 try{return require(homedir()+'/workspace/wp-tools/node_modules/playwright')}
 catch{return require('playwright')}
})()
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
 // Expansion trials that start from a remembered kingdom seed an empty
 // localStorage, so a reload reads back what the game itself wrote.
 const chronicle=['--memory','--complete','--chain'].includes(process.argv[2])
 const seeded={'--complete':{v:1,n:361,lit:'f'.repeat(90)+'1',done:false,sky:0,starsLit:0,
  flowers:3,lanterns:2,letters:2,climaxes:1,snow:[],visits:5}}[process.argv[2]]
 if(seeded)await page.addInitScript(raw=>{
  if(localStorage.getItem('akari-memory-v1')===null)localStorage.setItem('akari-memory-v1',raw)
 },JSON.stringify(seeded))
 // The memory trial plants a damaged save before the next load of this tab.
 if(process.argv[2]==='--memory')await page.addInitScript(()=>{
  const next=sessionStorage.getItem('akari-next')
  if(next===null)return
  sessionStorage.removeItem('akari-next')
  const raw=JSON.parse(next)
  // Storage that refuses every access, as some private modes do.
  if(raw===null)for(const k of ['getItem','setItem','removeItem'])
   Storage.prototype[k]=()=>{throw new DOMException('denied','SecurityError')}
  else localStorage.setItem('akari-memory-v1',raw)
 })
 const url=new URL('dist/index.html',import.meta.url).href
 await page.goto(url,{timeout:90000})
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
 if(process.argv[2]==='--chain')assert(await page.evaluate(()=>goScene('winter')))
 let initial=await shot(0,chronicle?process.argv[2].slice(2)+'-start':fest?process.argv[2].slice(2)+'-start':snow?(process.argv[2]==='--winter'?'winter-start':process.argv[2].replace(/^--/,'')):restore?"study-restore":delivery||acting||quay||face?null:idle?'idle-start':process.argv[2]||'01-initial')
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
 if(process.argv[2]==='--memory'){
  // First visit: light a street and take the bud a child sends back.
  assert(initial.memory.visits===1&&initial.memory.lit===0&&initial.flowers===0)
  await input('down',501,428)
  await shot(1.95)
  await input('move',1015,640);await input('up',1015,640)
  const flight=await shot(5.4)
  const {x,y}=flight.bubbles.at(-1)
  await input('down',x,y);await input('up',x,y)
  let gift,t=6
  for(;t<=13&&!gift;t+=.5)gift=(await shot(t)).gifts[0]
  assert(gift)
  await input('down',gift.x,gift.y);await input('up',gift.x,gift.y)
  const lit=await shot(t+1.5,'memory-lit')
  assert(lit.litHouses>0&&lit.memory.lit===lit.litHouses&&lit.memory.flowers===1&&lit.flowers===1)
  assert(await page.evaluate(()=>__akari.save()))
  // Next visit: the remembered windows return in a wave from the tower.
  await page.reload({timeout:90000})
  const back=await shot(0,'memory-return')
  assert(back.memory.visits===2&&back.memory.lit===lit.litHouses&&back.litHouses===0&&back.flowers===1)
  const wave=await shot(3.2,'memory-welcome')
  assert(wave.litHouses>0)
  const home=await shot(9,'memory-home')
  assert(home.litHouses>=lit.litHouses&&!home.skyMode)
  // Damaged, foreign or unreadable saves open as a first visit.
  const saves=[['broken','{"v":1,"n":361,"lit":"ff'],
   ['foreign',JSON.stringify({v:1,n:12,lit:'fff',done:true,sky:3,flowers:2.5})],
   ['wrong',JSON.stringify({v:1,n:361,lit:'g'.repeat(91),done:'yes',sky:-4,starsLit:1e9,flowers:-1,
    lanterns:'many',letters:{},climaxes:[],snow:[[1,2],[0,0,500,99,1],'x',null],visits:NaN})],
   ['future',JSON.stringify({v:2,n:361,lit:'f'.repeat(90)+'1',done:true,sky:6})],
   ['array','[1,2,3]'],['empty',''],['denied',null]]
  for(const [name,raw] of saves){
   // Write now, so the closing page has nothing left to flush over the plant.
   await page.evaluate(()=>__akari.save())
   await page.evaluate(v=>sessionStorage.setItem('akari-next',v),JSON.stringify(raw))
   await page.reload({timeout:90000})
   const first=await shot(0,name==='broken'?'memory-broken':null),m=first.memory
   states['save-'+name]=m
   assert(m.visits===1&&m.lit===0&&!m.done&&m.sky===0&&m.starsLit===0&&m.flowers===0&&m.lanterns===0&&
    m.letters===0&&m.climaxes===0&&m.snow===0&&first.flowers===0&&first.litHouses===0,name)
   const i=await page.evaluate(()=>__akari.blow(1500))
   assert(await page.evaluate(i=>__akari.pop(i),i),name)
   const later=await shot(2)
   assert(later.popped===1&&!later.skyMode,name)
   // The damaged value is replaced by a readable first visit.
   if(raw!==null)assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem('akari-memory-v1'))).visits,1,name)
  }
  assert.deepEqual(errors,[])
  await writeFile('shots/memory.json',JSON.stringify(states,null,2))
 }
 if(process.argv[2]==='--complete'){
  // The save holds every house, but the kingdom has not yet said thank you.
  assert(initial.memory.lit===initial.totalHouses&&initial.litHouses===0&&!initial.memory.done)
  assert(initial.flowers===3&&initial.lanterns.length===2&&initial.garlands===1)
  const wave=await shot(4,'complete-welcome')
  assert(wave.litHouses>0&&wave.litHouses<wave.totalHouses)
  const thanks=await shot(10,'complete-thanks')
  assert(thanks.litHouses===thanks.totalHouses&&thanks.celebrating&&thanks.memory.done&&!thanks.skyMode)
  // The light leaves the highest spire and becomes the first star.
  await shot(15)
  const sky=await shot(16,'complete-sky')
  assert(sky.skyMode&&sky.constellation===0&&sky.stars.length===7&&sky.stars.filter(s=>s.lit).length===1)
  // A burst beside each socket lights it; the finished picture is kept at once.
  let t=16
  for(let i=1;i<7;i++){
   const star=(await page.evaluate(()=>__akari.state())).stars[i]
   assert(!star.lit)
   const b=await page.evaluate(()=>{const i=__akari.blow(1500);return {i,...__akari.state().bubbles[i]}})
   await input('down',b.x,b.y);await input('move',star.x,star.y+8);await input('up',star.x,star.y+8)
   assert(await page.evaluate(i=>__akari.pop(i),b.i))
   t+=.8
   const after=await shot(t,i===3?'complete-stars':null)
   assert(after.stars.length===0||after.stars[i].lit)
  }
  const finale=await shot(t+1.2,'complete-finale')
  assert(finale.completed===1&&finale.memory.sky===1&&finale.memory.starsLit===0&&finale.stars.length===0)
  // The next sockets fade in once the picture has had its moment.
  await shot(t+7.5)
  const next=await shot(t+8.5,'complete-next')
  assert(next.constellation===1&&next.stars.length===6&&next.stars.every(s=>!s.lit))
  // An unaimed breath now rises toward the next socket by itself.
  await input('down',501,428)
  await shot(t+10.45)
  await input('up',501,428)
  const start=(await page.evaluate(()=>__akari.state())).bubbles.at(-1)
  await shot(t+11.5)
  const rising=await shot(t+13.5,'complete-rising')
  const ball=rising.bubbles.at(-1),goal=rising.stars[0]
  assert(Math.hypot(ball.x-goal.x,ball.y-goal.y)<Math.hypot(start.x-goal.x,start.y-goal.y)*.75)
  // The next visit opens the sky as soon as the remembered lights are back.
  await page.reload({timeout:90000})
  const again=await shot(0,'complete-return')
  assert(again.memory.done&&again.memory.sky===1&&again.completed===1&&!again.skyMode)
  await shot(9)
  const night=await shot(10,'complete-again')
  assert(night.skyMode&&!night.celebrating&&night.constellation===1&&night.stars.length===6)
  assert.deepEqual(errors,[])
  await writeFile('shots/complete.json',JSON.stringify(states,null,2))
 }
 if(process.argv[2]==='--chain'){
  // Winter: frozen bubbles settle and one slides under the bridge.
  assert.equal(initial.scene,'winter')
  for(const [i,x,y] of [[0,680,776],[4,1026,585]]){
   const b=initial.bubbles[i]
   await input('down',b.x,b.y);await input('move',x,y);await input('up',x,y)
  }
  const town=await shot(18.5,'chain-snow')
  assert(town.settled>=4&&town.throughBridge===1&&town.memory.lanterns===1&&town.memory.snow>=4)
  // Evening: that bubble floats down the river as an ice lantern.
  assert(await page.evaluate(()=>goScene('tower')))
  const evening=await shot(19.5,'chain-lantern')
  assert(evening.scene==='tower'&&evening.lanterns.length===1&&evening.lanterns[0].ready)
  const l=evening.lanterns[0]
  await input('down',l.x,l.y);await input('up',l.x,l.y)
  const sent=await shot(20.3)
  assert(!sent.lanterns[0].ready)
  const glow=await shot(23,'chain-lantern-lit')
  assert(glow.litHouses>evening.litHouses)
  // Festival: a letter and the great burst become garlands over the river.
  await input('down',70,722)
  const fair=await shot(24,'chain-festival')
  assert(fair.scene==='festival'&&fair.time===0)
  const gift=fair.bubbles.find(b=>b.kind==='gift'&&b.visible)
  assert(gift)
  await input('down',gift.x,gift.y);await input('up',gift.x,gift.y)
  const full=await shot(29)
  const ready=full.bubbles.find(q=>q.ready)
  assert(ready)
  await input('down',ready.x,ready.y);await input('up',ready.x,ready.y)
  const fire=await shot(29.7,'chain-fire')
  assert(fire.climaxes===1&&fire.memory.climaxes===1&&fire.memory.letters===1)
  await input('down',1075,117)
  const garland=await shot(31,'chain-garland')
  assert(garland.scene==='tower'&&garland.garlands===1&&garland.lanterns.length===1)
  // The next visit keeps all of it.
  assert(await page.evaluate(()=>__akari.save()))
  await page.reload({timeout:90000})
  const next=await shot(0,'chain-return')
  assert(next.garlands===1&&next.lanterns.length===1&&next.memory.letters===1&&next.memory.snow===town.memory.snow)
  assert(await page.evaluate(()=>goScene('winter')))
  const snow=await shot(1,'chain-snow-return')
  assert(snow.settled===town.memory.snow)
  assert(await page.evaluate(()=>goScene('festival')))
  const letters=await shot(2,'chain-letters')
  assert(letters.decorations===1)
  assert.deepEqual(errors,[])
  await writeFile('shots/chain.json',JSON.stringify(states,null,2))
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

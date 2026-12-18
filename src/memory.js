// What the kingdom remembers between visits. Only localStorage is used.
// Any missing, damaged or foreign value falls back to the first visit, so a
// broken save can never stop the balcony from opening.
const memoryKey='akari-memory-v1'
const constellationCount=6
let memoryDirty=false,memoryWritten=-1e9
// Opens once every house has been lit: unaimed bubbles then rise to the stars.
let skyMode=false
function blankMemory(){
 return {lit:new Uint8Array(homes.length),done:false,sky:0,starsLit:0,flowers:0,
  lanterns:0,letters:0,climaxes:0,snow:[],visits:0}
}
function readMemory(){
 const m=blankMemory()
 let raw=null
 try{raw=localStorage.getItem(memoryKey)}catch(e){return m}
 if(typeof raw!=='string'||!raw)return m
 try{
  const d=JSON.parse(raw)
  if(!d||typeof d!=='object'||Array.isArray(d)||d.v!==1)return m
  const count=(x,limit)=>Number.isInteger(x)&&x>=0?Math.min(x,limit):0
  // Houses are stored as a hexadecimal bit field over the baked layout.
  if(d.n===homes.length&&typeof d.lit==='string'&&d.lit.length===Math.ceil(homes.length/4)&&/^[0-9a-f]*$/.test(d.lit)){
   for(let i=0;i<homes.length;i++)m.lit[i]=(parseInt(d.lit[i>>2],16)>>(i&3))&1
  }
  const all=m.lit.every(Boolean)
  m.done=d.done===true&&all
  m.sky=m.done?count(d.sky,constellationCount):0
  // A bit for each star of the constellation in progress.
  m.starsLit=m.done&&m.sky<constellationCount?count(d.starsLit,255):0
  m.flowers=count(d.flowers,9999)
  m.lanterns=count(d.lanterns,9999)
  m.letters=count(d.letters,9999)
  m.climaxes=count(d.climaxes,9999)
  m.visits=count(d.visits,1e6)
  if(Array.isArray(d.snow))for(const s of d.snow.slice(-60)){
   if(!Array.isArray(s)||s.length!==5)continue
   const [x,y,dd,r,roof]=s
   if(![x,y,dd,r].every(Number.isFinite)||x<-600||x>1400||y<-30||y>420||dd<380||dd>2600||r<1||r>20||(roof!==0&&roof!==1))continue
   m.snow.push([x,y,dd,r,roof])
  }
 }catch(e){return blankMemory()}
 return m
}
const memory=readMemory()
memory.visits++
function encodeMemory(){
 let lit=''
 for(let i=0;i<homes.length;i+=4){
  let v=0
  for(let j=0;j<4;j++)if(memory.lit[i+j])v|=1<<j
  lit+=v.toString(16)
 }
 const round=x=>Math.round(x*100)/100
 return {v:1,n:homes.length,lit,done:memory.done,sky:memory.sky,starsLit:memory.starsLit,
  flowers:memory.flowers,lanterns:memory.lanterns,letters:memory.letters,climaxes:memory.climaxes,
  snow:memory.snow.map(s=>[round(s[0]),round(s[1]),round(s[2]),round(s[3]),s[4]]),visits:memory.visits}
}
function writeMemory(){
 memoryDirty=false
 memoryWritten=performance.now()
 try{localStorage.setItem(memoryKey,JSON.stringify(encodeMemory()));return true}catch(e){return false}
}
// Writes are throttled in real time. Hidden pages flush immediately.
function flushMemory(force=false){
 if(memoryDirty&&(force||performance.now()-memoryWritten>400))writeMemory()
}
function remember(){memoryDirty=true}
remember()
addEventListener('pagehide',()=>flushMemory(true))
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushMemory(true)})

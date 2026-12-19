// Durable progress: one versioned localStorage key. Each field is checked on
// the way in; anything that can not be read leaves the game exactly as it is
// on a first visit. Saves of the first expansion (akari-save-v1 from this
// branch, akari-memory-v1 from the other one) are folded in once: keepsakes,
// colours, letters and snow carry over, old lit flags become embers.
const SAVE_KEY='akari-save-v2',LEGACY_KEYS=['akari-save-v1','akari-memory-v1'],charmSeasons=['tower','winter','festival']
// 0 amber, then rose, sky, mint, violet, lemon, snow; 7 paints a rainbow.
const tintRGB=[[1,.373,.046],[1,.27,.52],[.2,.55,1],[.22,1,.5],[.6,.36,1],[1,.84,.13],[.78,.9,1]]
const TREASURES=18,SPROUT_KINDS=8,MAX_SPROUTS=12,MAX_SNOWMEN=5,MAX_FLOWERS=24
function freshProgress(){
 return {nights:0,fairs:0,mornings:0,hue:new Uint8Array(homes.length),ember:new Uint8Array(homes.length),
  treasures:[],sprouts:[],flowers:[],sky:0,snowmen:[],shapes:[],pick:0,stamp:-1,
  ice:[],bridge:0,letters:0,climaxes:0,merges:0,pops:0,migrated:''}
}
const toInt=(x,hi=1e6)=>Number.isFinite(x)?min(hi,max(0,Math.floor(x))):0
const isObject=d=>!!d&&typeof d==='object'&&!Array.isArray(d)
function readIce(list,p){
 if(!Array.isArray(list))return
 for(const b of list.slice(-60)){
  if(!Array.isArray(b))continue
  const [x,y,depth,r,roof]=b
  if([x,y,depth,r].every(Number.isFinite)&&abs(x)<2400&&y>-10&&y<500&&depth>400&&depth<2400&&r>=2&&r<=13)
   p.ice.push([x,y,depth,r,roof?1:0])
 }
}
function parseCurrent(d){
 const p=freshProgress(),n=homes.length
 if(!isObject(d)||d.v!==2||d.n!==n)return null
 p.nights=toInt(d.nights,99999);p.fairs=toInt(d.fairs,99999);p.mornings=toInt(d.mornings,99999)
 if(typeof d.hue==='string'&&d.hue.length===n&&/^[0-7]+$/.test(d.hue))for(let i=0;i<n;i++)p.hue[i]=+d.hue[i]
 if(typeof d.ember==='string'&&d.ember.length===n&&/^[01]+$/.test(d.ember))for(let i=0;i<n;i++)p.ember[i]=+d.ember[i]
 if(Array.isArray(d.treasures))p.treasures=[...new Set(d.treasures.filter(i=>Number.isInteger(i)&&i>=0&&i<TREASURES))]
 if(Array.isArray(d.sprouts))for(const s of d.sprouts.slice(-MAX_SPROUTS)){
  if(!Array.isArray(s))continue
  const [x,depth,kind,night]=s
  if(Number.isFinite(x)&&Number.isFinite(depth)&&abs(x)<1200&&depth>400&&depth<2400&&Number.isInteger(kind)&&kind>=0&&kind<SPROUT_KINDS&&Number.isInteger(night)&&night>=0)
   p.sprouts.push([x,depth,kind,night])
 }
 if(Array.isArray(d.flowers))p.flowers=d.flowers.filter(h=>Number.isInteger(h)&&h>=0&&h<8).slice(-MAX_FLOWERS)
 p.sky=toInt(d.sky,7)
 if(Array.isArray(d.snowmen))for(const s of d.snowmen.slice(-MAX_SNOWMEN)){
  if(Array.isArray(s)&&s.length===3&&s.every(r=>Number.isFinite(r)&&r>=3&&r<=14))p.snowmen.push(s.map(Number))
 }
 if(Array.isArray(d.shapes))p.shapes=d.shapes.filter(i=>Number.isInteger(i)&&i>=0&&i<6).slice(0,3)
 p.pick=toInt(d.pick,7)
 p.stamp=Number.isInteger(d.stamp)&&p.treasures.includes(d.stamp)?d.stamp:-1
 readIce(d.ice,p)
 for(const k of ['bridge','letters','climaxes','merges','pops'])p[k]=toInt(d[k])
 return p
}
// akari-save-v1: lit ids, hue digits, nights, keepsakes by season, snow.
function foldSaveV1(d,p){
 if(!isObject(d)||d.v!==1)return false
 const n=homes.length
 if(typeof d.hue==='string'&&d.hue.length===n&&/^[0-6]+$/.test(d.hue))for(let i=0;i<n;i++)p.hue[i]=+d.hue[i]
 if(Array.isArray(d.lit))for(const i of d.lit)if(Number.isInteger(i)&&i>=0&&i<n)p.ember[i]=1
 p.nights=max(p.nights,toInt(d.nights,9999))
 charmSeasons.forEach((s,k)=>{
  const list=d.charms?.[s]
  if(Array.isArray(list))for(const i of list)if(Number.isInteger(i)&&i>=0&&i<6&&!p.treasures.includes(6*k+i))p.treasures.push(6*k+i)
 })
 const pick=toInt(d.pick,7)
 if(pick>=1&&pick<=3)p.pick=pick
 if(!p.ice.length)readIce(d.ice,p)
 for(const k of ['bridge','letters','climaxes','merges','pops'])p[k]=max(p[k],toInt(d[k]))
 return true
}
// akari-memory-v1: a hexadecimal bit field of lit houses, constellations,
// tower flowers, ice lanterns (bridge passes), letters, bursts and snow.
function foldMemoryV1(d,p){
 if(!isObject(d)||d.v!==1)return false
 const n=homes.length
 if(d.n===n&&typeof d.lit==='string'&&d.lit.length===Math.ceil(n/4)&&/^[0-9a-f]*$/.test(d.lit))
  for(let i=0;i<n;i++)if((parseInt(d.lit[i>>2],16)>>(i&3))&1)p.ember[i]=1
 p.sky=max(p.sky,min(6,toInt(d.sky,6)))
 const flowers=min(MAX_FLOWERS,toInt(d.flowers,9999))
 while(p.flowers.length<flowers)p.flowers.push(1+p.flowers.length%6)
 p.bridge=max(p.bridge,toInt(d.lanterns,9999))
 for(const k of ['letters','climaxes'])p[k]=max(p[k],toInt(d[k],9999))
 if(!p.ice.length&&Array.isArray(d.snow))readIce(d.snow.map(s=>Array.isArray(s)?s.slice(0,5):s),p)
 return true
}
let saveBroken=false
function readProgress(){
 let store
 try{store=localStorage;store.getItem(SAVE_KEY)}catch(e){saveBroken=true;return freshProgress()}
 const load=key=>{
  try{
   const raw=store.getItem(key)
   return typeof raw==='string'&&raw?JSON.parse(raw):undefined
  }catch(e){return undefined}
 }
 // Once the current key exists it is the only truth, even when unreadable.
 let present=false
 try{present=store.getItem(SAVE_KEY)!==null}catch(e){}
 const current=load(SAVE_KEY)
 if(present){
  try{const p=parseCurrent(current);if(p)return p}catch(e){}
  return freshProgress()
 }
 const p=freshProgress(),folded=[]
 try{if(foldSaveV1(load(LEGACY_KEYS[0]),p))folded.push(LEGACY_KEYS[0])}catch(e){}
 try{if(foldMemoryV1(load(LEGACY_KEYS[1]),p))folded.push(LEGACY_KEYS[1])}catch(e){}
 // A save that could not be read at all starts the first visit.
 if(!folded.length)return freshProgress()
 p.migrated=folded.join(',')
 return p
}
if(location.hash==='#reset')try{for(const k of [SAVE_KEY,...LEGACY_KEYS])localStorage.removeItem(k)}catch(e){}
const progress=readProgress()
let saves=0
function snapshot(){
 return {v:2,n:homes.length,nights:progress.nights,fairs:progress.fairs,mornings:progress.mornings,
  hue:houseState.map(h=>h.hue).join(''),ember:houseState.map(h=>h.ember?1:0).join(''),
  treasures:progress.treasures,sprouts:progress.sprouts,flowers:progress.flowers,sky:progress.sky,
  snowmen:progress.snowmen,shapes:progress.shapes,pick:pickedHue,stamp:stampTreasure,
  // Until the winter morning has been visited the stored snow is still the truth.
  ice:iceRestored?resting.filter(b=>!b.snowman).map(b=>[+b.site.x.toFixed(1),+b.site.y.toFixed(1),+b.site.d.toFixed(1),+b.site.r.toFixed(2),b.site.roof?1:0]):progress.ice,
  bridge:progress.bridge,letters:progress.letters,climaxes:progress.climaxes,merges:progress.merges,pops:progress.pops}
}
// Written only at the milestones of a night: a treasure set in its frame,
// a seed planted, a colour finished, an evening closed. Never on a timer.
function flushSave(){
 try{
  const text=JSON.stringify(snapshot())
  localStorage.setItem(SAVE_KEY,text)
  saves++
  return text
 }catch(e){return null}
}
// Kept for the scenes that count their small deeds; the count is stored at
// the next milestone.
function persist(){}
// A separate generator keeps new effects from disturbing the bubble paths.
let seed2=771203
const rnd2=()=>((seed2=Math.imul(1664525,seed2)+1013904223>>>0)/4294967296),R2=(a,b)=>a+(b-a)*rnd2()
// Variation for one night of one scene: the same night always plays the
// same, and nothing here touches rnd().
function nightRandom(night,scene){
 let s=(Math.imul(night+1,0x9e3779b1)^Math.imul(scene+1,0x85ebca6b)^0x5bd1e995)>>>0
 return ()=>{
  s=s+0x6d2b79f5>>>0
  let t=Math.imul(s^s>>>15,s|1)
  t^=t+Math.imul(t^t>>>7,t|61)
  return ((t^t>>>14)>>>0)/4294967296
 }
}
const tintColor=hue=>new T.Color(...tintRGB[hue>6||!hue?(hue>6?1:0):hue])
function tintBubble(b,hue=0){
 b.hue=hue
 b.u.tint.value.set(...tintRGB[hue>6?1:hue])
}

// Durable progress. Each field is checked on the way in; anything that can
// not be read leaves the game exactly as it is on a first visit.
const SAVE_KEY='akari-save-v1',charmSeasons=['tower','winter','festival']
// Deliveries, landings or festival showers needed before each keepsake.
const charmSteps=[1,3,7,13,21,31]
// 0 amber, then one colour for each completed night; 7 paints a rainbow.
const tintRGB=[[1,.373,.046],[1,.27,.52],[.2,.55,1],[.22,1,.5],[.6,.36,1],[1,.84,.13],[.78,.9,1]]
function freshProgress(){
 return {lit:[],hue:new Uint8Array(homes.length),nights:0,done:false,pick:0,
  charms:{tower:[],winter:[],festival:[]},deeds:{tower:0,winter:0,festival:0},
  ice:[],bridge:0,letters:0,climaxes:0,merges:0,pops:0}
}
function parseProgress(raw){
 const p=freshProgress()
 if(typeof raw!=='string'||!raw)return p
 const d=JSON.parse(raw)
 if(!d||typeof d!=='object'||Array.isArray(d)||d.v!==1)return p
 const int=(x,hi=1e6)=>Number.isFinite(x)?min(hi,max(0,Math.floor(x))):0
 const n=homes.length
 if(Array.isArray(d.lit))p.lit=[...new Set(d.lit.filter(i=>Number.isInteger(i)&&i>=0&&i<n))]
 if(typeof d.hue==='string'&&d.hue.length===n&&/^[0-6]+$/.test(d.hue))for(let i=0;i<n;i++)p.hue[i]=+d.hue[i]
 p.nights=int(d.nights,9999)
 p.done=d.done===true&&p.lit.length===n
 p.pick=int(d.pick,7)
 if(p.pick>min(7,p.nights))p.pick=0
 for(const s of charmSeasons){
  const list=d.charms?.[s]
  if(Array.isArray(list))p.charms[s]=[...new Set(list.filter(i=>Number.isInteger(i)&&i>=0&&i<charmSteps.length))]
  p.deeds[s]=int(d.deeds?.[s])
 }
 if(Array.isArray(d.ice))for(const b of d.ice.slice(-60)){
  if(!Array.isArray(b))continue
  const [x,y,depth,r,roof]=b
  if([x,y,depth,r].every(Number.isFinite)&&abs(x)<2400&&y>-10&&y<500&&depth>400&&depth<2400&&r>=2&&r<=13)
   p.ice.push([x,y,depth,r,roof?1:0])
 }
 for(const k of ['bridge','letters','climaxes','merges','pops'])p[k]=int(d[k])
 return p
}
let saveBroken=false
function readProgress(){
 try{return parseProgress(localStorage.getItem(SAVE_KEY))}
 catch(e){saveBroken=true;return freshProgress()}
}
if(location.hash==='#reset')try{localStorage.removeItem(SAVE_KEY)}catch(e){}
const progress=readProgress()
let nights=progress.nights,nightDone=progress.done,pickedHue=progress.pick
// The evening can start again without reloading the page.
let duskAt=0,waveAt=15,rewindAt=-100,rewindFrom=1
let saveDirty=false,saveClock=0
function persist(){saveDirty=true}
function snapshot(){
 return {v:1,lit:houseState.filter(h=>isFinite(h.ignite)).map(h=>h.id),hue:houseState.map(h=>h.hue).join(''),
  nights,done:nightDone,pick:pickedHue,charms:progress.charms,deeds:progress.deeds,
  // Until the winter morning has been visited the stored snow is still the truth.
  ice:iceRestored?resting.map(b=>[+b.site.x.toFixed(1),+b.site.y.toFixed(1),+b.site.d.toFixed(1),+b.site.r.toFixed(2),b.site.roof?1:0]):progress.ice,
  bridge:progress.bridge,letters:progress.letters,climaxes:progress.climaxes,merges:progress.merges,pops:progress.pops}
}
function flushSave(){
 saveDirty=false;saveClock=Date.now()
 try{
  const text=JSON.stringify(snapshot())
  localStorage.setItem(SAVE_KEY,text)
  return text
 }catch(e){return null}
}
// Writes are batched; a closing tab still stores the last delivery.
function autosave(){if(saveDirty&&Date.now()-saveClock>1200)flushSave()}
addEventListener('pagehide',()=>{if(saveDirty)flushSave()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&saveDirty)flushSave()})
// A separate generator keeps new effects from disturbing the bubble paths.
let seed2=771203
const rnd2=()=>((seed2=Math.imul(1664525,seed2)+1013904223>>>0)/4294967296),R2=(a,b)=>a+(b-a)*rnd2()
function tintBubble(b,hue=0){
 b.hue=hue
 b.u.tint.value.set(...tintRGB[hue>6?1:hue])
}
const nextCharm=s=>charmSteps.findIndex((_,i)=>!progress.charms[s].includes(i))
// The index of a keepsake that has been earned but not yet received.
function charmDue(s){
 const i=nextCharm(s)
 return i>=0&&progress.deeds[s]>=charmSteps[progress.charms[s].length]?i:-1
}

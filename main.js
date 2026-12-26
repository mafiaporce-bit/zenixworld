import {setupScreen} from './screen.js'
import {stations,loop,tunnelView,stationAt,trainCenter,travelTo,trip,stopTrain} from './rail.js'
import {saveProgress,restoreProgress,hasProgress} from './checkpoint.js'
import {bridgeStarts} from './bridges.js'
import {volcanoView} from './caldera.js'
import {grove} from './canopy.js'
import {animalNames} from './herds.js'
import {registerTrees,obstacle,machinery,updateKits} from './field.js'
import {makeShift,buildings,boostSpeed,nameOf,playerName,clamp} from './shift.js'
import {sound} from './sound.js'
import {pilot} from './pilot.js'
import {ports,region,ground,coast,sea} from './geography.js'
import {makeAtlas,metric,navigatorRadar} from './atlas.js'
const $=id=>document.getElementById(id)
const show=(id,on)=>$(id).hidden=!on
const set=(id,txt)=>{if($(id).textContent!==txt)$(id).textContent=txt}
const read=(k,f=null)=>{try{return JSON.parse(localStorage.getItem('infinite.zenji.'+k))??f}catch{return f}}
const save=(k,v)=>{try{localStorage.setItem('infinite.zenji.'+k,JSON.stringify(v))}catch{}}
const enterGameScreen=setupScreen(document,window)
const game=makeShift((id,force)=>sound.cue(id,force)),{s}=game
const controls=pilot(game,handle),atlas=makeAtlas(game,resume),radar=$('radar').getContext('2d')
let music=read('music',true),mode='menu',previous='menu',biome=read('sky','ruins'),muted=read('muted',false),grade=read('detail',0)
let canvas=$('world'),engine,built,frame=0,last=0,hintUntil=0,history=read('save')
s.friends=new Set(history?.friends||[]);s.places=new Set(history?.places||[]);s.builds=history?.builds||[]
const icons={whale:'🐋',pad:'🚀',rocket:'🚀',zenji:'👦🏻',jet:'🛩️',drone:'🛸',dragon:'🐉',eagle:'🦅',dolphin:'🐬',sub:'🤿',boat:'🚤',crane:'🏗️',orbit:'🚀',ride:'🚗',animal:'🐾',Hippo:'🦛',Tiger:'🐅',Gazelle:'🦌',Zebra:'🦓',Elephant:'🐘',Giraffe:'🦒',Jaguar:'🐆',Flamingo:'🦩',Rhino:'🦏',Ostrich:'🪶',Antelope:'🦌',Monkey:'🐒','Cargo truck':'🚛','Dump truck':'🚚','Garbage truck':'♻️','Atlas freighter':'🚢'}
const icon=t=>t.icon||icons[t.obj?.name]||icons[t.kind]||'✨'
// This is a display and control preference shared by new and resumed adventures.
// Keeping it separate from the checkpoint lets a child switch mid-ride.
const playerOptions=['zenji','phoenix','both']
const parties={
 zenji:{label:'Zenji',art:'Zenji smiling by the lagoon in his navy clogs.'},
 phoenix:{label:'Phoenix',art:'Phoenix laughing by the lagoon, holding his toy hippo.'},
 both:{label:'Both',art:$('art').getAttribute('aria-label')}
}
function selectPlayers(choice,persist=true){
 if(!playerOptions.includes(choice))choice='both'
 const previousName=playerName(s)
 s.players=choice
 if(s.note===previousName)s.note=playerName(s)
 if(persist)save('players',choice)
 document.body.dataset.players=choice
 const name=playerName(s)
 set('heroName',name.toUpperCase())
 set('loadingParty','Exploring with '+name)
 $('art').setAttribute('aria-label',parties[choice].art)
 $('crew').setAttribute('aria-label',name+' riding'+(choice==='both'?' together':''))
 for(const input of document.querySelectorAll('.players input'))input.checked=input.value===choice
}
for(const box of [$('startPlayers'),$('pausePlayers')]){
 for(const value of playerOptions){
  const item=document.createElement('label'),radio=document.createElement('input')
  radio.type='radio';radio.value=value;radio.name=box.id
  radio.onchange=()=>selectPlayers(value)
  const visual=document.createElement('span')
  for(const face of value==='both'?playerOptions.slice(0,2):[value]){
   const avatar=document.createElement('i')
   avatar.className=face;avatar.ariaHidden='true';visual.append(avatar)
  }
  visual.append(document.createTextNode(parties[value].label))
  item.append(radio,visual);box.append(item)
 }
}
selectPlayers(read('players','both'),false)
let savedAt=-Infinity,guarding=false,playing=false
// Keep one same-page history entry for the game. Leave the browser's own
// state intact, including when this game is embedded in an app.
const nav=window.history
function armBack(){
 if(!playing||!nav)return
 try{
  if(!nav.state?.zenjiPlay)nav.pushState({...nav.state,zenjiPlay:true},'')
  guarding=!!nav.state?.zenjiPlay
 }catch{guarding=false}
}
addEventListener('popstate',()=>{
 if(!playing||mode==='menu'||mode==='loading')return
 armBack()
 if(mode==='safeBack')return
 if(['atlas','chooser','roads','stations','help','builder'].includes(mode))dismiss()
 else pause('safeBack')
})
addEventListener('pageshow',e=>{
 if(e.persisted&&playing){armBack();if(mode==='play')pause('safeBack')}
})
addEventListener('beforeunload',e=>{
 if(playing){remember();e.preventDefault();e.returnValue=true}
})
function remember(){
 if(!s.area||!playing)return
 savedAt=performance.now()
 const ok=saveProgress(game)
 if(mode!=='menu')save('active',true)
 set('safeNote',ok?'Your game is saved on this device.':'Your adventure is still here.')

 const p=s.mode==='orbit'?s.earth:s.mode==='pad'||s.mode==='rocket'?ports[13]:s
 history={x:p?.x??1332,y:Math.max(8,p?.y??22),z:p?.z??455,yaw:p?.yaw||0,places:[...s.places],friends:[...s.friends],builds:s.builds}
 save('save',history)
}
function settings(){
 document.body.classList.toggle('night',biome==='neon')
 $('jungle').setAttribute('aria-pressed',String(biome==='ruins'))
 $('neon').setAttribute('aria-pressed',String(biome==='neon'))
 $('audio').querySelector('use').setAttribute('href',muted?'#muteI':'#soundI')
 set('quiet',muted?'Sound off':'Sound on')
 set('music',music?'Music on':'Nature only')
 sound.setMusic(music)
 set('fidelity',['Auto detail','Performance','High detail'][grade])
 sound.setMuted(muted)
 const saved=!!history||hasProgress()
 show('continue',saved)
 const interrupted=saved&&read('active',false)
 document.body.classList.toggle('interrupted',interrupted)
 set('continue',interrupted?'▶　Keep playing':'Continue exploring')
 if(interrupted&&$('continue').nextElementSibling!==$('startRow'))$('startRow').before($('continue'))
 else if(!interrupted&&$('continue').nextElementSibling===$('startRow'))$('hero').append($('continue'))
}
function callAnimal(){
 if(mode!=='play'||muted)return
 if(['animal','whale','dolphin','sub'].includes(s.mode))sound.call(s)
}
$('animalCall').onclick=callAnimal

function toggleSound(){muted=!muted;save('muted',muted);settings()}
$('music').onclick=()=>{music=!music;save('music',music);if(muted){muted=false;save('muted',false)}settings()}
$('audio').onclick=$('quiet').onclick=toggleSound
$('fidelity').onclick=()=>{grade=(grade+1)%3;save('detail',grade);engine?.quality?.(grade);settings()}
function sky(n){biome=n;save('sky',n);settings()}
$('jungle').onclick=()=>sky('ruins');$('neon').onclick=()=>sky('neon')
function modal(id){
 show('panels',!!id)
 for(const k of ['paused','chooser','atlas','help','builder','roads','stations','safeBack'])show(k,k===id)
 $('hud').hidden=mode!=='play'
 document.activeElement?.blur()
 if(id)$(id).scrollTop=0
}
function pause(id='paused'){
 controls.reset();remember();mode=id;modal(id)
 sound.update('pause')
 if(id==='atlas')atlas.open()
 if(id==='chooser')activities()
 if(id==='stations')schedule()
 if(id==='roads'){
  $('bridgeList').replaceChildren()
  for(const p of bridgeStarts)tile('bridgeList',p.name+'<small>'+p.destination+'</small>','🌉',()=>game.driveBridge(p))
 }
 if(id==='paused')set('journal',s.places.size+' places visited　·　'+s.friends.size+' kinds of friends　·　'+s.builds.length+' creations')
}
function resume(){controls.reset();mode='play';modal();last=performance.now();hintUntil=s.t+5}
function dismiss(){if(mode==='help'&&previous==='menu'){mode='menu';modal()}else if(mode==='help'&&previous==='paused')pause();else resume()}
for(const el of document.querySelectorAll('.dismiss'))el.onclick=()=>{
 if(el.classList.contains('primary')&&(mode==='paused'||mode==='safeBack'))enterGameScreen()
 dismiss()
}
$('manual').onclick=$('guide').onclick=()=>{previous=mode;mode='help';modal('help')}
$('home').onclick=$('backMenu').onclick=()=>{
 remember();playing=false;save('active',false)
 if(guarding&&nav?.state?.zenjiPlay)nav.back()
 guarding=false
 mode='menu';s.phase='menu';modal();show('menu',true);show('world',false);settings();sound.update('menu')}
$('restart').onclick=()=>{game.jump(ports[0]);resume()}

$('pauseBtn').onclick=()=>pause()
$('mapBtn').onclick=()=>pause('atlas')
$('build').onclick=()=>pause('builder')
function replaceCanvas(){
 const n=canvas.cloneNode(false);canvas.replaceWith(n);canvas=n
}
async function fallback(){
 show('crew',false)
 registerTrees([]);replaceCanvas()
 engine=(await import('./cpu.js')).software(canvas,buildings,biome);built=biome
}
async function start(which=0){
 if(mode!=='menu')return
 playing=true;armBack()
 mode='loading';sound.init()
 // Unlock audio before fullscreen consumes the Play or Continue gesture.
 enterGameScreen()
 settings();modal();show('loading',true);show('world',true)
 try{
  await document.fonts.ready
  if(engine&&built!==biome){engine.dispose?.();engine=null;replaceCanvas()}
  if(!engine){
   registerTrees([])
   if(canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'})||canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'high-performance'})){
    const {graphics}=await import('./render.js')
    engine=graphics(canvas,buildings,biome);built=biome
    canvas.addEventListener('webglcontextlost',async e=>{e.preventDefault();if(e.target!==canvas)return;pause();await fallback()},{once:true})
   }else await fallback()
  }
  launch(which)
  engine.quality?.(grade);engine.resize();engine.render(s,0)
 }catch(e){
  console.warn('Switching to simple graphics',e)
  try{await fallback();launch(which);engine.render(s,0)}catch(failure){
   console.error(failure);set('loadingText','Unable to load. Please reopen in Chrome or Safari.')
   setTimeout(()=>{playing=false;mode='menu';show('loading',false);show('world',false)},2400);return
  }
 }
 show('menu',false);show('loading',false);resume();remember()
 if(which==='train')pause('stations')
}
function launch(which){
 game.start(which==='resume'&&history?history:ports[which]||ports[0])
 if(which==='resume'&&restoreProgress(game)){game.update(.001);return}
 if(which==='train')game.take('ride',s.rides.find(r=>r.kind==='train'))
 if(which==='carpet')game.flyCarpet('sky')
 if(which==='zenji'){
  game.jump({x:1911,z:753,y:9,yaw:Math.PI})
  game.take('zenji');s.orbit=Math.PI
 }
 if(which===1)game.take('animal',s.herds[0])
 if(which===0)s.portrait=true
 if(which==='rocket')game.take('pad')
 if(which==='whale')garden()
 if(which==='boat')game.take('boat',s.boats[0])
 if(which==='trucking')game.chooseTruck('flatbed')
 if(which==='elephant')game.chooseAnimal(1)
 if(which==='river')walkRiver()
 if(which==='crane')game.take('crane',s.cranes[1])
}
function walkRiver(){
 game.jump({...ports[16],y:7})
 game.take('zenji')
}
for(const name of ['trucking','river','elephant'])$(name).onclick=()=>start(name)
function garden(){
 game.take('whale',{id:'garden',x:1232,z:280,yaw:0,name:'Whale'})
}
$('whales').onclick=()=>start('whale')
$('rocket').onclick=()=>start('rocket')
$('fly').onclick=()=>start('carpet')
$('railStart').onclick=()=>start('train')
$('playZenji').onclick=()=>start('zenji');$('play').onclick=()=>start();$('wharf').onclick=()=>start('crane');$('boats').onclick=()=>start('boat');$('hippos').onclick=()=>start(1);$('continue').onclick=()=>start('resume')
function tile(container,label,emoji,fn){
 const el=document.createElement('button')
 el.innerHTML='<i>'+emoji+'</i><span>'+label+'</span>'
 el.onclick=()=>{fn();if(mode==='chooser'||container==='bridgeList'||container==='pieces')resume()}
 $(container).append(el)
}
function boardTrain(){
 const v=s.rides.find(r=>r.kind==='train')
 if(s.vehicle!==v)game.take('ride',v)
 controls.reset()
 pause('stations')
}
let railChoice=0
function schedule(){
 const v=s.vehicle,here=stationAt(trainCenter(v),2),list=$('railStops')
 list.replaceChildren()
 function ride(i){
  if(mode!=='stations'||s.vehicle!==v)return
  travelTo(v,i);s.until=0;resume();remember()
 }
 tile('railStops','Full loop<small>Both tunnels · '+metric(loop)+'</small>','🚆',()=>ride(stations.length))
 for(const p of stations){
  const {distance,underground}=trip(v,p)
  const status=p===here?'You are here':(underground?'Tunnel · ':'')+metric(distance)
  tile('railStops',p.name+'<small>'+status+'</small>',p.icon,()=>{
   if(p===here){stopTrain(v);resume()}
   else ride(p.i)
  })
  if(p===here)list.lastElementChild.setAttribute('aria-current','location')
 }
 railChoice=0
}
function trainKeys(k){
 const buttons=$('railStops').children
 const columns=innerWidth>innerHeight&&innerHeight<=520?4:2
 const delta=({ArrowUp:-columns,ArrowDown:columns,ArrowLeft:-1,ArrowRight:1,Next:1,Prev:-1})[k]
 if(delta){
  buttons[railChoice].classList.remove('selected')
  railChoice=(railChoice+buttons.length+delta)%buttons.length
  buttons[railChoice].classList.add('selected')
  buttons[railChoice].scrollIntoView?.({block:'nearest'})
 }else if(k==='Enter')buttons[railChoice].onclick()
 else if(['Escape','KeyP','KeyX','Space'].includes(k))dismiss()
}
function activities(){
 $('rides').replaceChildren()
 $('safari').replaceChildren()
 $('freight').replaceChildren()
 $('chooser').scrollTop=0
 tile('freight','Flying carpet','<svg class="rug"><use href="#carpetI"/></svg>',()=>game.take('carpet'))
 tile('freight','Train','🚆',boardTrain)
 tile('freight','Sky Gardens','🏞️',()=>game.flyCarpet('sky'))
 tile('freight','Volcano Island','🌋',()=>{const carpet=s.mode==='carpet';game.jump(volcanoView);if(carpet)game.take('carpet')})
 tile('freight','Karst Coast','🌊',()=>game.flyCarpet('coast'))
 tile('freight','Monkey Grove','🌴',()=>{game.jump(grove);game.take('zenji')})
 tile('freight','Bridges','🌉',()=>pause('roads'))
 tile('freight','Submarine','🤿',()=>game.take('sub'))
 tile('freight','Palm River','🏞️',walkRiver)
 tile('freight','Crane Harbor','🏗️',()=>game.take('crane',s.cranes[1]))
 tile('freight','Sunbird Port','⚓',()=>game.take('crane',s.cranes[3]))
 for(const kind of ['flatbed','dump','garbage']){
  const v=s.rides.find(v=>v.kind===kind)
  tile('freight',v.name,icons[v.name],()=>game.chooseTruck(kind))
 }
 animalNames.forEach((n,i)=>tile('safari',n,icons[n],()=>game.chooseAnimal(i)))
 const jump=i=>()=>game.jump(ports[i])
 const take=n=>()=>game.take(n)
 function vehicle(kind,obj){
  return ()=>{game.take(kind,obj)}
 }

 tile('rides',playerName(s),'👣',()=>{
  if(s.mode==='drone'&&s.area==='Crane Harbor'&&s.z>410)game.jump({x:1285,y:10,z:397,yaw:0})
  game.take('zenji')
 })
 tile('rides','Scout drone','🛸',take('drone'))
 tile('rides','Ride a whale','🐋',take('whale'))
 tile('rides','Cargo ship','🚢',vehicle('boat',s.cranes[1].ship))
 for(const crane of s.cranes)tile('rides',crane.name,'🏗️',vehicle('crane',crane))
 tile('rides','Rocket island','🚀',take('pad'))
 tile('rides','Coral Garden','🪸',jump(14))
 tile('rides','Build & plant','🏡',()=>pause('builder'))
 if(s.friends.has('Sky dragon'))tile('rides','My dragon','🐲',()=>{game.jump(ports[2]);game.take('dragon')})

 tile('rides','Speedboat','🚤',vehicle('boat',s.boats[0]))
 tile('rides','Dragon cave','🐉',jump(2))
 tile('rides','Eagle','🦅',take('eagle'))
 tile('rides','Whale Reef','🐋',jump(3))

 tile('rides','Dolphin','🐬',take('dolphin'))

 tile('rides','Spaceplane','🛩️',take('jet'))
 tile('rides','Outer space','🚀',take('orbit'))
 for(const r of s.rides||[])if(!r.truck&&r.kind!=='train')tile('rides',r.name,/kestrel|heli/i.test(r.name)?'🚁':/dune/i.test(r.name)?'🚙':'🚗',vehicle('ride',r))
 for(const b of s.boats.slice(1,3))tile('rides',b.name,b.kind<2?'⛵':'🛥️',vehicle('boat',b))
}
for(const [kind,title,emoji] of [['home','Island hut','🏡'],['tree','Palm tree','🌴'],['block','Stack a block','🧱'],['bridge','Footbridge','🌉'],['undo','Undo last','↩️']]){
 tile('pieces',title,emoji,()=>{
  if(kind==='undo'){s.builds.pop();game.tell('Last creation removed');return}
  if(s.mode==='pad'||s.mode==='rocket'||s.mode==='orbit'||s.underwater){game.tell('Return to the surface to build');return}
  const dist=s.mode==='zenji'?6:s.mode==='boat'?s.vehicle.radius+9:11
  const q=Math.sin(s.yaw),c=Math.cos(s.yaw)
  const r=({tree:.65,block:1.51,bridge:4.58,home:4.1})[kind]
  updateKits(s.builds)
  let spot
  // If the requested grid square is occupied, offer a neighbouring one on
  // the same side of the player. Avoid placing a wall through a moving herd.
  for(const [reach,across] of [[0,0],[0,3],[0,-3],[3,0],[3,3],[3,-3],[0,6],[0,-6],[6,0],[3,6],[3,-6]]){
   const x=3*Math.round((s.x-q*(dist+reach)+c*across)/3),z=3*Math.round((s.z-c*(dist+reach)-q*across)/3)
   const stack=s.builds.filter(p=>p.x===x&&p.z===z)
   if(stack.length&&(kind!=='block'||stack.some(p=>p.kind!=='block')))continue
   const y=Math.max(ground(x,z),sea+.1)+stack.length*2.8
   const top=y+({tree:10,block:2.8,bridge:1.38,home:6.86})[kind]
   if(obstacle(x,z,y+.013,top,r-.02,true)||machinery(s,x,z,y+.013,top,r)||
      s.boats.some(b=>Math.hypot(x-b.x,z-b.z)<b.radius+r+1)||
      s.herds.some(a=>Math.hypot(x-a.x,z-a.z)<(a.reach||1.8)+r))continue
   spot={x,y,z};break
  }
  if(!spot){game.tell('Try an open spot a little farther away');return}
  const {x,y,z}=spot
  if(s.builds.length>=200){game.tell('Undo an item to make room');return}
  s.builds.push({x,y,z,kind,yaw:Math.round(s.yaw/(Math.PI*.5))*Math.PI*.5});game.tell(title+' placed')
 })
}
function handle(k){
 if(mode==='loading')return
 if((mode==='menu'||mode==='paused')&&(k==='PlayerNext'||k==='PlayerPrev')){
  selectPlayers(playerOptions[(playerOptions.indexOf(s.players)+(k==='PlayerNext'?1:2))%3]);return
 }
 if(mode==='menu'){
  if(k==='Digit7')return start('train')
  if(k==='Digit6')start('carpet')
  if(k==='Enter'||k==='KeyF'||k==='Space')start(read('active',false)&&hasProgress()?'resume':0)
  if(k==='ArrowLeft'||k==='ArrowRight')sky(biome==='ruins'?'neon':'ruins')
  return
 }
 if(mode==='stations')return trainKeys(k)
 if(mode==='atlas'){if(k==='KeyM')resume();else atlas.key(k);return}
 if(mode!=='play'){if(k==='Escape'||k==='Enter'||k==='KeyP'||k==='KeyX')dismiss();return}
 if(k==='Escape'||k==='KeyP')return pause()
 if(k==='KeyM'||k==='KeyG'&&!s.tree)return pause('atlas')
 if(k==='KeyX'||k==='Space'&&s.mode==='drone'&&!s.near.length)return pause('chooser')
 if(k==='Digit7')return boardTrain()
 if(s.vehicle?.kind==='train'){
  const v=s.vehicle
  if(k==='Space')return pause('stations')
  if(k==='KeyC'){if(!tunnelView(v))v.cab=!v.cab;return}
  if(k==='KeyB'){controls.reset();stopTrain(v);return}
  if(k==='KeyL'){
   if(stationAt(trainCenter(v))&&v.destination==null&&!v.speed){controls.reset();game.take('zenji')}
   return
  }
 }
 if(/^Digit[1-5]$/.test(k)){controls.reset();game.chooseAnimal(+k.slice(-1)-1);hintUntil=s.t+4;return}
 if(k==='KeyH'&&!game.harbor())return callAnimal()
 if(k==='KeyB'&&s.vehicle?.truck!==true)return pause('builder')
 if(['KeyI','KeyO','KeyU'].includes(k)&&['zenji','animal'].includes(s.mode)&&game.canopy.options()[['KeyI','KeyO','KeyU'].indexOf(k)]?.action==='grass')controls.reset()
 const old=s.mode;game.key(k)
 if(k==='Digit6'||k==='KeyI'&&s.mode==='carpet'||k==='KeyL'||k==='KeyZ'||old!==s.mode||s.mode==='animal'&&k==='Space'){controls.reset();hintUntil=s.t+5}
}
addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return
 if(e.target?.matches?.('.players input')&&(e.code==='Space'||e.code.startsWith('Arrow')))return
 if(e.target?.tagName==='BUTTON'&&(e.code==='Enter'||e.code==='Space'))return
 if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
 if(e.repeat||game.keys.has(e.code))return
 controls.keyboard()
 if(mode==='play')game.keys.add(e.code)
 handle(e.code)
})
addEventListener('keyup',e=>game.keys.delete(e.code))
addEventListener('blur',()=>{controls.reset();if(mode==='play')pause()})
addEventListener('pagehide',remember)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')pause()})
addEventListener('resize',()=>{controls.reset();engine?.resize()})
$('bridgePick').onclick=()=>pause('roads')
const seats=[0,1,2].map(i=>{
 const b=$('seat'+i)
 b.onpointerdown=()=>{b.lock=b.hit?.obj}
 b.onpointercancel=()=>{b.lock=null}
 b.onclick=e=>{
  const same=!e.detail||b.hit?.obj===b.lock
  b.lock=null
  if(mode==='play'&&same&&b.hit&&s.vehicle?.truck===true){
   controls.reset();game.interact(b.hit);hintUntil=s.t+4
  }
 }
 return b
})
function seatBar(){
 const driving=s.vehicle?.truck===true&&!s.vehicle.auto
 show('nearSeats',driving)
 if(!driving)return
 $('bridgePick').disabled=!!(s.vehicle.loading||s.vehicle.aboard)
 const others=s.near.filter(q=>q.obj?.truck===true).slice(0,2).sort((a,b)=>s.rides.indexOf(a.obj)-s.rides.indexOf(b.obj))
 const targets=[others[0],others[1],s.near.find(q=>q.kind==='crane')]
 for(let i=0;i<3;i++){
  const b=seats[i],q=targets[i]
  b.hidden=!q;b.hit=q
  if(q)set(b.id,icon(q)+' '+q.obj.name.replace(' truck',''))
 }
}
const buttons=Array.from({length:5},()=>{
 const b=document.createElement('button');$('spots').append(b)
 b.onpointerdown=e=>{
  e.preventDefault();b.setPointerCapture?.(e.pointerId)
  b.down={id:e.pointerId,x:e.clientX,y:e.clientY,hit:b.hit}
 }
 b.onpointercancel=()=>{b.down=null}
 b.onpointerup=e=>{
  const p=b.down;b.down=null
  if(!p||p.id!==e.pointerId||mode!=='play'||Math.hypot(e.clientX-p.x,e.clientY-p.y)>18)return
  const q=s.near.find(q=>q.kind===p.hit?.kind&&(q.obj===p.hit.obj||q.obj.id!=null&&q.obj.id===p.hit.obj.id))
  if(q){controls.reset();game.interact(q);hintUntil=s.t+5}
 }
 b.onclick=e=>{if(e.detail===0&&b.hit&&mode==='play'){game.interact(b.hit);hintUntil=s.t+5}}
 return b
})
function mark(){
 let count=0
 const placed=[]
 const special=o=>o.kind==='pad'||o.kind==='whale'||o.kind==='nature'||(s.vehicle?.truck===true&&(o.obj?.truck===true||o.kind==='crane'))
 let fins=0
 for(const term of [...s.near].sort((a,b)=>Number(special(b))-Number(special(a)))){
  if(s.vehicle?.truck===true&&s.vehicle.auto||s.vehicle?.atlas&&(s.vehicle.docking||term.obj===s.vehicle.truck||term.kind==='crane'))continue
  if(s.mode==='carpet'&&(term.dist>68||count>=1||s.speed>68))continue
  if(!term.on||term.kind==='whale'&&fins>=2)continue
  if(count===(s.mode==='animal'||s.portrait?3:buttons.length))break
  const x=term.px,y=term.py-(special(term)?25:0)
  if(term.kind==='nature'&&Math.abs(x-innerWidth*.5)<(s.mode==='animal'?67:40)&&Math.abs(y-innerHeight*.5)<innerHeight*.14)continue
  if(term.kind==='nature'&&x>innerWidth*.48&&y>innerHeight-300)continue
  if((s.vehicle?.truck===true||s.vehicle?.atlas)&&x>innerWidth*.45&&y>innerHeight-300)continue
  if(x<27||x>innerWidth-27||y<54||y>innerHeight*.80)continue
  const riding=s.mode==='animal'||s.mode==='drone'&&s.portrait
  if(!special(term)&&(s.mode==='zenji'||riding)&&Math.abs(innerWidth*.5-x)<(riding?Math.min(innerWidth*.25,innerHeight*.32):76)&&Math.abs(innerHeight*.46-y)<(riding?innerHeight*.33:95))continue
  if(innerHeight>innerWidth&&y<168||x>innerWidth-160&&y<154||x>innerWidth-212&&y>innerHeight-219)continue
  if(placed.some(p=>Math.abs(x-p.x)<(innerWidth<=470?54:innerWidth<750?105:129)&&Math.abs(y-p.y)<51))continue
  if((x<innerWidth*.22||x>innerWidth-194)&&y<96)continue
  placed.push({x,y})
  if(term.kind==='whale')fins++
  const b=buttons[count++]
  b.classList.toggle('ocean',special(term))
  b.classList.toggle('leaf',term.kind==='nature')
  const name=term.kind==='dragon'?'Befriend':term.name||term.obj.name
  b.hit=term;b.hidden=false;b.setAttribute('aria-label',name)
  const html=icon(term)+((innerWidth>720||special(term)&&innerWidth>470)&&term.kind!=='animal'?'<small>'+name+'</small>':'')
  if(b.tag!==html){b.innerHTML=html;b.tag=html}
  b.style.left=clamp(x,innerWidth>720?70:28,innerWidth-(innerWidth>720?70:28))+'px';b.style.top=y+'px'
 }
 for(;count<buttons.length;count++){buttons[count].hit=null;buttons[count].hidden=true}
}
const hints={carpet:'Steer diagonally to climb or dive in a turn',pad:'Press Launch to fly to space',rocket:'Hold on for liftoff',whale:'Surface to swim up · Ashore to walk on the beach',crane:'Dock Atlas to load the ship · To truck fills a truck',boat:'Push up to sail · Tap a whale to dive with it',drone:'Move with the stick · Swipe to turn, climb or descend',zenji:'Walk with the stick · Swipe to look around',animal:'Tap another animal or choose Switch',sub:'Tap a whale to ride · Swipe to change depth',orbit:'Cruise between planets · Drone returns to Earth',dragon:'Swipe up to climb · Hold Boost to soar'}
function draw(){
 const markPoint=engine.render(s,frameTime)
 mark()
 const train=s.vehicle?.kind==='train'
 if(!train||s.vehicle.destination==null)set('ride',nameOf(s))
 const pair=!s.tree&&(s.mode==='boat'&&!!s.vehicle?.helmSeat||s.mode==='drone'&&!s.pin||['zenji','carpet','animal','whale','dolphin','eagle','dragon'].includes(s.mode))
 show('pairView',pair)
 if(pair){
  const facing=s.mode==='zenji'?Math.cos(s.yaw+s.orbit-(s.facing??s.yaw))<-.82:s.orbit||s.portrait
  set('viewLabel',facing?'Follow':s.players==='both'?'See us':'See me')
 }
 $('hud').classList.toggle('byRail',train)
 show('trainView',train)
 const platform=train&&!s.vehicle.speed&&s.vehicle.destination==null&&stationAt(trainCenter(s.vehicle))
 show('trainStop',train&&!platform)
 show('trainExit',!!platform)
 const carpet=s.mode==='carpet'
 $('hud').classList.toggle('magic',carpet)
 show('carpetTrip',carpet)
 if(carpet)set('carpetTrip',s.area==='Sky Gardens'?'🌊 Coast':'🏞️ Sky')
 const launch=s.mode==='rocket',harbor=game.harbor(),crane=s.mode==='crane',atlasBoat=s.vehicle?.atlas
 const swimming=s.swimming||s.canDive||['whale','dolphin','sub'].includes(s.mode)
 const secondaryDive=s.canDive&&s.dip==null&&game.actionLabel()!=='Dive'
 $('hud').classList.toggle('diving',!!secondaryDive)
 $('hud').classList.toggle('beachside',s.mode==='zenji'&&s.beachside&&s.dip==null)
 $('hud').classList.toggle('mission',launch||s.mode==='pad')
 $('hud').classList.toggle('crane',crane)
 $('hud').classList.toggle('atWheel',s.vehicle?.truck===true)
 $('hud').classList.toggle('berthed',!!harbor?.sail)
 show('footAction',secondaryDive||game.jumpReady())
 set('footAction',secondaryDive?'Dive':'Jump')
 show('shore',swimming)
 show('rideWhale',s.mode==='zenji'&&s.beachside&&s.dip==null||['sub','dolphin'].includes(s.mode)&&s.dip!=null&&s.near.some(q=>q.kind==='whale'))
 seatBar()
 const options=game.canopy.options()
 $('hud').classList.toggle('forage',!!options.length||!!s.tree)
 $('hud').classList.toggle('inTree',!!s.tree)
 for(let i=0;i<3;i++){
  const id='nature'+i,q=options[i]
  $(id).choice=q?.action==='fruit'?q.name:q?.action
  show(id,!!q&&(s.tree||s.near[0]?.kind!=='nature'||s.near[0].action!==q.action))
  if(q){
   set(id,q.icon+' '+q.name)
   $(id).disabled=s.t<(s.actionFood?.start??-2)+.38
   $(id).classList.toggle('vine',q.action==='swing')
  }
 }
 const truck=s.vehicle?.truck===true
 $('hud').classList.toggle('freighting',!!harbor)
 show('water',!!s.waterHint)
 if(s.waterHint){
  $('water').dataset.zone=s.waterZone
  set('depthLabel',s.waterHint)
 }
 show('dockAction',crane||harbor?.call||harbor?.crane)
 show('stack',!!harbor?.stack)
 show('sail',!!harbor?.sail)
 show('unload',!!harbor?.unload)
 show('truckMove',!!harbor?.truck)
 show('board',!!harbor?.board)
 show('cross',!!harbor?.cross)
 if(harbor){
  set('dockAction',harbor.crane?'Use crane':harbor.action)
  $('dockAction').disabled=!!(harbor.loading||harbor.lock)
  if(crane)set('stack',harbor.stack)
  $('stack').disabled=!!s.vehicle?.auto
  $('unload').disabled=harbor.lock||!harbor.canUnload
  if(harbor.truck)set('truckMove',harbor.truck)
  if(harbor.cross)set('cross',harbor.cross)
  for(const id of ['sail','board','truckMove','cross'])$(id).disabled=!!(harbor.lock||truck&&harbor.loading)
 }
 $('do').disabled=!!(s.tree?s.tree.mode!=='perch':crane?s.vehicle?.auto:harbor?.loading)
 $('liftIcon').toggleAttribute('hidden',!crane);show('goIcon',!crane)
 if(crane)$('liftIcon').classList.toggle('down',!!(s.vehicle.auto?s.vehicle.auto.drop:s.vehicle.held))
 show('countdown',launch&&s.launch<3.95)
 if(launch)set('countdown',s.launch>=3?'GO!':Math.ceil(3-s.launch))
 show('animalCall',!muted&&['animal','dolphin','sub','whale'].includes(s.mode))
 set('district',s.area)
 if(!train||s.vehicle.destination==null)set('info',s.tree?'🌿 '+Object.values(s.basket).reduce((a,b)=>a+b,0)+' picked':launch?Math.round(s.speed*3.6)+' km/h · '+Math.round(s.y-4)+' m':s.mode==='pad'?'Ready':harbor&&(truck||crane||harbor.sail||harbor.loading||harbor.sailing)?harbor.info:Math.round(s.speed*3.6)+' km/h'+(carpet||s.mode==='drone'||s.underwater?' · '+Math.round(s.underwater?s.depth:s.y+4)+' m':''))
 if(!train){
 set('go',game.actionLabel())
 set('goIcon',carpet?s.cruise?'❚❚':'▶':s.tree?'↘':truck?icons[s.vehicle.name]:atlasBoat?'🚢':s.dip!=null?'🌊':s.mode==='pad'?'🚀':launch?'◉':(s.mode==='whale'||s.canDive&&!s.near.length)?'🌊':s.mode==='crane'?'📦':s.near.length?icon(s.near[0]):s.mode==='drone'?'🌍':s.mode==='zenji'?'👟':s.mode==='dolphin'?'🌊':s.mode==='jet'?'🚀':'↗')
 set('clue',s.waterHint||carpet&&(s.until>s.t||!s.cruise)?'':s.tree?s.tree.mode==='perch'?'Swipe to look around · Tap a vine to swing':'':truck?s.vehicle.auto?'Hold Boost to speed up the ramp':s.t<hintUntil?'Push forward to drive · Pull back to reverse':'':s.mode==='drone'&&s.area==='Coral Garden'&&s.t<hintUntil?'Tap a whale to ride through the reef':harbor?.sail&&crane&&s.vehicle.ship?(s.vehicle.auto?'Hold Boost to speed up the lift':'Load ship, then sail to the other island'):atlasBoat&&s.t<hintUntil?'Undock to steer or choose the other island':s.dip!=null?'Tap Surface to rise · Ashore to walk':s.mode==='zenji'&&s.beachside&&s.t<hintUntil?'Use the stick to walk · Ride whale to swim':s.t<hintUntil?hints[s.mode]||'Move with the stick · Swipe to turn':'')
 }else{
  const v=s.vehicle,through=tunnelView(v),target=stations[v.destination]
  $('trainView').disabled=through
  set('trainView',through?'Tunnel':v.cab?'Outside':'Cab view')
  set('goIcon','🚆');set('go','Stations')
  if(v.destination!=null){
   set('ride',target?'To '+target.name:'Full loop')
   set('info',metric(v.remaining))
  }
  set('clue',s.t<hintUntil&&v.destination==null?'Push up to drive · Pull back to reverse':'')
 }
 show('message',s.until>s.t&&s.note!==s.area&&s.note!==nameOf(s))
 if(s.until>s.t)set('message',s.note)
 if(frame%5===0){
  radar.setTransform(1,0,0,1,180,180);navigatorRadar(radar,s)
 }
 show('waypoint',!!s.pin&&s.mode!=='orbit')
 if(s.pin){
  const el=$('waypoint'),a=Math.atan2(s.x-s.pin.x,s.z-s.pin.z)-s.yaw-(s.mode==='zenji'?s.orbit:0)
  el.style.top=(markPoint.behind?innerHeight*.43:clamp(markPoint.y,115,innerHeight*.68))+'px'
  el.style.left=clamp(markPoint.behind?Math.sin(a)<0?innerWidth:0:markPoint.x,78,innerWidth-78)+'px'
  set('waypoint','◆ '+metric(Math.hypot(s.x-s.pin.x,s.z-s.pin.z)))
 }
}
let frameTime=.016
function tick(now){
 requestAnimationFrame(tick)
 controls.poll(mode,mode==='help')
 const activeTime=Math.max(0,(now-last)*.001)
 frameTime=Math.min(activeTime,.14);last=now
 if(mode!=='play')return
 game.update(frameTime,activeTime);draw();frame++
 sound.update('flight',s.speed/boostSpeed(s),s.boost,clamp((40-s.y)/34)*clamp((75-coast(s.x,s.z))/75),s.mode,s)
 if(now-savedAt>=2500)remember()
}
settings();requestAnimationFrame(tick)

const clamp=n=>Math.max(0,Math.min(1,Number(n)||0));
const mix={menu:0,flight:.31,pause:.016};
let music=true,nature,animals,winch,gears,cameraState='',nextCall=0,lastStep,lastLatch=0,lastBreach=-10;
const calls={},pending=new Set()
const album={
 concrete:new URL('./concrete.mp3',import.meta.url),thicket:new URL('./thicket.mp3',import.meta.url),
 liftoff:new URL('./liftoff.mp3',import.meta.url),
 score:new URL('./meadow.mp3',import.meta.url),lagoon:new URL('./lagoon.mp3',import.meta.url),
 Hippo:new URL('./hippo.mp3',import.meta.url),Elephant:new URL('./elephant.mp3',import.meta.url),
 Tiger:new URL('./tiger.mp3',import.meta.url),Zebra:new URL('./zebra.mp3',import.meta.url),
 Gazelle:new URL('./gazelle.mp3',import.meta.url),Whale:new URL('./whale.mp3',import.meta.url),
 Dolphin:new URL('./dolphin.mp3',import.meta.url)
};
let vocal=null,forestBed,nearReef=false,reefTime=0
function call(s){
 if(!ctx||muted||phase!=='flight')return
 const now=ctx.currentTime
 if(now-(lastCue.tap??-2)<.85)return
 const name=s.mode==='animal'?s.vehicle.name:s.mode==='dolphin'?'Dolphin':'Whale'
 if(playAnimal(name,0,0,true,!!s.vehicle?.young)){
  if(s.mode==='animal')s.vehicle.callTime=s.t
  lastCue.tap=lastCue[name]=now
  nextCall=now+12
 }else nextCall=now
}
function setMusic(value){music=value;if(ctx)setScore()}
let breeze,flutter;
let ctx,master,score,fx,motor,wind,air,whir,hum,blade,bladeRate,noise,surf,foam;
let phase='menu',speed=0,boost=false,muted=false,musicBuffer,track;
let nextEngine=0;
const lastCue=Object.create(null);
function gain(output,level=0) {
  const node=ctx.createGain();
  node.gain.value=level;node.connect(output);
  return node;
}
function filter(output,type,hz,q){
  const node=ctx.createBiquadFilter();
  node.type=type;node.frequency.value=hz;node.Q.value=q;node.connect(output);
  return node;
}
function oscillator(output,type,hz) {
  const node=ctx.createOscillator();
  node.type=type;node.frequency.value=hz;node.connect(output);node.start();
  return node;
}
function noiseSource(output,loop=false){
  const node=ctx.createBufferSource();
  node.buffer=noise;node.loop=loop;node.connect(output);
  return node;
}
function follow(param,value,lag=.12){
  param.setTargetAtTime(value,ctx.currentTime,lag);
}
// Load the wildlife independently so the game can start while the score decodes.
async function decode(name){
 if(!ctx||calls[name]||pending.has(name))return
 pending.add(name)
 try{
  const response=await fetch(album[name])
  if(!response.ok)return
  const samples=await ctx.decodeAudioData(await response.arrayBuffer())
  if(name==='score'){musicBuffer=samples;setScore()}
  else if(name==='lagoon'){
   forestBed=ctx.createBufferSource();forestBed.buffer=samples;forestBed.loop=true
   forestBed.connect(nature);forestBed.start()
  }else calls[name]=samples
 }catch{}finally{pending.delete(name)}
}
function loadScore(){
 for(const name of Object.keys(album)){
  if(name==='score'&&musicBuffer||name==='lagoon'&&forestBed)continue
  void decode(name)
 }
}
// Short field calls. Each puff specifies its start, length, fundamental
// range, two vocal tract resonances, breath fraction and relative strength.
// Build the clip on first use so a call works before any downloads finish.
const fieldCalls={
 Monkey:[[.025,.24,548,939,1290,2460,.1,.55],[.26,.24,783,411,1220,2380,.076,1],[.54,.18,614,537,1240,2120,.15,.84],[.74,.23,705,410,1220,2120,.09,.74]],
 Giraffe:[[.02,1.27,79,54,275,658,.13,.9],[1.09,.42,69,47,380,1310,.89,.39]],
 Jaguar:[[.03,.79,93,48,296,817,.53,1],[.65,.51,76,48,365,977,.65,.68]],
 Ostrich:[[.04,.55,83,58,172,360,.14,.67],[.66,.78,101,48,166,331,.17,1]],
 Flamingo:[[.02,.41,298,244,921,1694,.16,1],[.54,.31,337,258,1038,1818,.21,.71]],
 Antelope:[[.02,.32,166,107,670,1530,.67,1],[.49,.29,185,117,725,1610,.64,.72]],
 Rhino:[[.04,.65,73,41,325,775,.72,1],[.57,.45,59,37,466,1680,.94,.66]]
}
function fieldCall(name){
 const parts=fieldCalls[name],rate=24000
 const length=Math.ceil(rate*Math.max(...parts.map(([start,d])=>start+d)))
 const buffer=ctx.createBuffer(1,length,rate),samples=buffer.getChannelData(0)
 const {sin,cos,PI,exp,abs,min,max}=Math
 // A damped pair of poles gives the low throat sound and a brighter nasal
 // component. The irregular airflow excites both, even between pulses.
 function resonator(hz,bandwidth){
  const r=exp(-PI*bandwidth/rate),a=2*r*cos(2*PI*hz/rate)
  let prev=0,prev2=0
  return x=>{
   const y=a*prev-r*r*prev2+x
   const out=(y-prev2)*(1-r)
   prev2=prev;prev=y
   return out
  }
 }
 for(const [start,d,from,to,f1,f2,air,level] of parts){
  const lo=resonator(f1,f1*.31),hi=resonator(f2,f2*.29)
  const offset=Math.round(start*rate)
  let phase=0,flutter=0
  for(let i=0;i<Math.round(d*rate);i++){
   const t=i/rate,u=t/d,wind=Math.random()*2-1
   flutter+=.025*(wind-flutter)
   const hz=(from+(to-from)*u)*(1+.19*sin(u*5.31)+.042*sin(t*36)+flutter*.66)
   phase=(phase+hz/rate)%1
   const pulse=(phase<.21?sin(phase*PI/.21):0)-.134
   const source=(1-air)*pulse*(1+flutter)+air*wind*.51
   const envelope=min(1,u*8)*min(1,(1-u)*5)*(.68+.32*sin(u*PI))
   const voice=lo(source)+.39*hi(source)
   samples[offset+i]+=level*envelope*voice
  }
 }
 // Blend in the existing big-cat growl or a pair of clipped gazelle snorts
 // if those local effects have decoded. Keep both attacks under a second.
 const clip=name==='Jaguar'?calls.Tiger:name==='Antelope'?calls.Gazelle:null
 let peak=0
 for(let i=0;i<length;i++)peak=max(peak,abs(samples[i]))
 if(peak)for(let i=0;i<length;i++)samples[i]*=.41/peak
 if(clip){
  const data=clip.getChannelData(0)
  for(const [start,d,offset,pitch] of name==='Jaguar'?[[.015,1.1,.376,.81]]:[[.02,.34,.466,.84],[.49,.31,2.129,.88]]){
   for(let i=0;i<d*rate;i++){
    const t=i/rate,p=(offset+t*pitch)*clip.sampleRate,j=Math.floor(p)
    if(j+1>=data.length)break
    const envelope=min(1,t*28,(d-t)*12)
    const x=(data[j]+(data[j+1]-data[j])*(p-j))*envelope
    samples[i+Math.round(start*rate)]+=x*.56
   }
  }
 }
 return buffer
}
function playAnimal(name,distance=0,pan=0,force=false,young=false){
 if(fieldCalls[name]&&!calls[name])calls[name]=fieldCall(name)
 const data=calls[name]
 if(!data)return false
 const at=ctx.currentTime
 if(vocal&&force){
  const old=vocal
  follow(old.volume.gain,0,.045)
  try{old.src.stop(at+.23)}catch{}
 }
 const volume=gain(animals,0)
 const src=ctx.createBufferSource(),panner=ctx.createStereoPanner?.()
 src.buffer=data
 src.playbackRate.value=(young?1.13:1)*(.954+Math.random()*.084)
 if(panner){panner.pan.value=pan;src.connect(panner);panner.connect(volume)}else src.connect(volume)
 const level=({Hippo:.54,Elephant:.39,Tiger:.4,Zebra:.55,Gazelle:.4,Dolphin:.6,Whale:.36,
  Giraffe:.37,Jaguar:.34,Ostrich:.34,Flamingo:.32,Antelope:.36,Rhino:.43})[name]??.36
 const relative=level/(1+.038*distance)
 volume.gain.setValueAtTime(0,at)
 volume.gain.linearRampToValueAtTime(relative,at+.062)
 src.onended=()=>{volume.disconnect();if(vocal?.src===src)vocal=null}
 src.start(at+.024);vocal={src,volume}
 return true
}
function setScore(){
  const level=music?(mix[phase]??0):0;
  follow(score.gain,level,phase==='pause'?.085:.20);
  if(!level){
    if(track){
      const old=track;track=null;
      follow(old.fader.gain,0,.045);
      old.source.stop(ctx.currentTime+.26);
    }
    return;
  }
  if(!track&&musicBuffer){
    const source=ctx.createBufferSource();
    const fader=gain(score);
    source.buffer=musicBuffer;source.loop=true;
    source.connect(fader);source.onended=()=>fader.disconnect();
    source.start();follow(fader.gain,1,.08);
    track={source,fader};
  }
}
function configure(){
  master=gain(ctx.destination,muted?0:1);
  fx=gain(master,1);
  score=gain(master);
  nature=gain(master);animals=gain(master);
  winch=gain(master);gears=gain(master)
  noiseSource(filter(gears,'bandpass',960,1.6),true).start(0,.14)
  noiseSource(filter(winch,'bandpass',418,2),true).start(0,.71)
  oscillator(gain(winch,.082),'sine',163)
  oscillator(gain(gears,.09),'triangle',92)
  // A shared noise bed is sampled at different offsets for the slipstream,
  // blade wash, servos and impacts. The two aerodynamics layers have distinct
  // filters so the pitch doesn't simply rise and fall with a single sample.
  noise=ctx.createBuffer(1,Math.round(ctx.sampleRate*2),ctx.sampleRate);
  const channel=noise.getChannelData(0);
  for(let i=0;i<channel.length;i++)channel[i]=Math.random()*2-1;
  motor=gain(master);
  breeze=gain(master);
  flutter=filter(breeze,'bandpass',665,.59);
  noiseSource(flutter,true).start(0,.24);
  wind=gain(motor);
  air=filter(wind,'bandpass',470,.44);
  noiseSource(air,true).start(0,.46);
  // Distant breakers and the brighter wash rolling up the sand.
  surf=gain(master);foam=gain(master);
  noiseSource(filter(surf,'lowpass',520,.83),true).start(0,1.42);
  noiseSource(filter(foam,'bandpass',2150,.86),true).start(0,.8);
  const wash=gain(motor,.052);
  blade=filter(wash,'bandpass',230,1.36);
  noiseSource(blade,true).start();
  bladeRate=oscillator(gain(wash.gain,.026),'sine',39);
  hum=oscillator(gain(motor,.014),'sine',83);
  whir=oscillator(gain(motor,.006),'triangle',173);
  // Motor variations keep the two banks from sounding mechanically identical.
  oscillator(gain(whir.frequency,1.7),'sine',.77);
  oscillator(gain(hum.frequency,1.05),'sine',.51);
  setScore();
}
function init(){
  try{
    if(!ctx){
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)return;
      ctx=new Audio({latencyHint:'interactive'});
      configure();
    }
    if(ctx.state!=='running')ctx.resume().catch(()=>{});
    if(!muted)loadScore();
  }catch{
    // Some embedded browsers deny audio until a later explicit gesture.
  }
}
function setMuted(value) {
  muted=!!value;
  if(!master)return;
  if(!muted&&ctx.state!=='running')ctx.resume().catch(()=>{});
  follow(master.gain,muted?0:1,.018);
  if(!muted)loadScore();
}
function shape(node,at,length,peak,attack){
  const a=node.gain;
  a.setValueAtTime(0,at);
  a.linearRampToValueAtTime(peak,at+attack);
  a.exponentialRampToValueAtTime(.00002,at+length);
  a.setValueAtTime(0,at+length+.005);
}
function tone(from,to,length,peak,delay=0,attack=.008,type='sine'){
  const at=ctx.currentTime+delay,env=gain(fx);
  const osc=ctx.createOscillator();
  osc.type=type;
  osc.frequency.setValueAtTime(from,at);
  osc.frequency.exponentialRampToValueAtTime(to,at+length*.76);
  shape(env,at,length,peak,attack);
  osc.connect(env);osc.start(at);osc.stop(at+length+.012);
  osc.onended=()=>env.disconnect();
}
function burst(from,to,length,peak,delay=0,attack=.012,q=.65){
  const at=ctx.currentTime+delay,env=gain(fx);
  const band=filter(env,'bandpass',from,q);
  band.frequency.setValueAtTime(from,at);
  band.frequency.exponentialRampToValueAtTime(to,at+length);
  const source=noiseSource(band);
  shape(env,at,length,peak,attack);
  source.start(at,Math.random()*.63,length+.012);
  source.onended=()=>env.disconnect();
}
// Keep switches quiet so a close animal is the first thing the player hears.
let rumble=null
function effect(name,level,rate=1,offset=0){
 const samples=calls[name]
 if(!samples||offset>=samples.duration)return
 const source=ctx.createBufferSource(),volume=gain(fx,level)
 source.buffer=samples;source.playbackRate.value=rate;source.connect(volume)
 source.onended=()=>volume.disconnect()
 source.start(0,offset)
 return source
}
function cue(id,force=1){
 if(!fx||muted)return
 if(id==='pick'||id==='leap'){
  if(id==='pick'){burst(3100,1320,.18,.08);burst(1750,310,.1,.074,.08);burst(620,210,.08,.046,.12)}
  else burst(490,1250,.24,.068)
  return
 }
 if(id==='soft'){
  burst(320,96,.38,.23*force);burst(921,280,.26,.09*force,.04);return
 }
 if(id==='branch'||id==='touch'){
  const wood=id==='branch'
  const sample=effect(wood?'thicket':'concrete',.22+force*.58,(wood?.82:.75)+Math.random()*.21)
  burst(wood?377:226,72,.31,(sample?.083:.36)*force,0,.005)
  if(!sample)burst(wood?2170:563,215,.38,.23*force,.032)
  return
 }
 if(id==='splash'){
  burst(585,249,.46,.21*force);burst(2100,868,.41,.12*force,.043)
  burst(3250,1719,.3,.061*force,.18);return
 }

 if(id!=='button'||ctx.currentTime-(lastCue.button||-4)<.16)return
 lastCue.button=ctx.currentTime
 burst(570,160,.094,.042)
}
let lastRailBeat=-1
function soundscape(now,s,mode,active){
 const v=s?.vehicle
 const offset=active&&!muted&&mode==='rocket'?s.launch-2.72:-1
 if(offset<0&&rumble){rumble.stop();rumble=null}
 else if(offset>=0&&!rumble)rumble=effect('liftoff',.64,1,offset)
 const ride=mode==='animal',deep=s?.underwater
 const crane=mode==='crane'&&active
 const motorRate=crane?v.drive:0,hoistRate=crane?v.hoist:0
 follow(gears.gain,motorRate*.19,.12);follow(winch.gain,hoistRate*.22,.14)
 const latch=crane&&v.latch>0
 if(latch&&!lastLatch){
  burst(690,90,.4,.17);tone(175,76,.27,.047)
  burst(1250,275,.18,.093,.11)
 }
 lastLatch=latch
 follow(animals.gain,active?1:0,active?.14:.045)
 if(!active){follow(nature.gain,0,.12);return}
 if(v?.kind==='train'){
  const beat=Math.floor(v.distance/24)
  if(lastRailBeat!==beat&&s.speed>2){
   const strength=.019+.047*Math.min(1,s.speed/76)
   burst(430,90,.115,strength);burst(370,95,.1,strength*.84,Math.min(.145,6/s.speed))
  }
  lastRailBeat=beat
 }
 const available=mode!=='orbit'&&!deep
 const reef=Math.hypot(s.x-1306,s.z-226)<65
 if(reef&&!nearReef)reefTime=s.t
 nearReef=reef
 const altitude=clamp((145-s.y)/127)
 follow(nature.gain,available?altitude*(ride||mode==='zenji'?.68:.38):0,.42)
 const focus=ride?v.name:mode==='dolphin'?'Dolphin':deep||reef||mode==='whale'?'Whale':null
 const current=mode+(ride?v.name:'')+(reef?'reef':'')
 if(current!==cameraState){
  cameraState=current;lastCue.switch=now
  nextCall=now+(focus?.24:2.2)
  lastStep=undefined
  if(vocal)follow(vocal.volume.gain,0,.135)
 }
 if(muted)return
 if(reef&&!deep){
  const cycle=(s.t-reefTime)%24
  if(cycle>5.36&&cycle<5.65&&s.t-lastBreach>2){
   lastBreach=s.t
   burst(210,95,1.25,.26,0,.12);burst(1640,412,1.15,.145,.13,.15)
   burst(2830,777,1.2,.061,.27,.29)
  }
 }
 // Alternate a close call with occasional distant replies. A species can
 // be heard before it comes into view. Attenuation is measured in metres.
 if(now>=nextCall){
  let name=focus,dist=0,pan=0,calf=ride&&v.young,caller=ride?v:null
  if(!focus||now-lastCue[focus]<13&&now-lastCue[focus]>5&&now-lastCue.switch>4){
   const herd=(s.near||[]).filter(h=>h.kind==='animal'&&h.dist<54&&h.obj!==v)
   if(herd.length){
    const t=herd[Math.floor(Math.random()*Math.min(herd.length,8))]
    caller=t.obj;name=t.obj.name;calf=t.obj.young;dist=t.dist+13
    const right=(t.obj.x-s.x)*Math.cos(s.yaw)-(t.obj.z-s.z)*Math.sin(s.yaw)
    pan=Math.max(-.8,Math.min(.8,right/Math.max(1,t.dist)))
   }
  }
  if(!name)nextCall=now+1.65
  else if(playAnimal(name,dist,pan,true,calf)){
   if(caller)caller.callTime=s.t
   lastCue[name]=now
   nextCall=now+(name==='Whale'?19:8.2)+Math.random()*6
  }else nextCall=now+.25
 }
 if(!deep&&(ride||mode==='zenji')){
  const heavy=ride&&v.kind<2
  const foot=ride?Math.floor((v.cycle+Math.PI*2)*2/Math.PI)%4:Math.floor(s.travel/.78)
  if(foot!==lastStep&&lastStep!=null&&s.speed>.26&&!s.swimming&&(!s.vy||ride)&&now-(lastCue.step??-2)>.107){
   lastCue.step=now
   const f=.9+Math.random()*.18
   if(ride&&v.wet>.2){
    burst(2090,370,.4,.07);burst(660,275,.27,.061,.08)
   }else{
    burst((heavy?332:755)*f,heavy?91:218,heavy?.25:.143,heavy?.149:.075)
    burst(1730,760,.11,.032,.02)
    if(heavy)tone(93*f,42,.15,.026)
   }
  }
  lastStep=foot
 }
}
function update(nextPhase,velocity=0,accelerating=false,water=0,mode='drone',s){
  const changed=nextPhase!==phase;
  phase=nextPhase;speed=clamp(velocity);boost=!!accelerating;
  if(!motor)return;
  const now=ctx.currentTime;
  if(changed){
    setScore();
  }
  if(!changed&&now<nextEngine)return;
  nextEngine=now+.035;
  const flight=phase==='flight'
  soundscape(now,s,mode,flight&&!!s)
  const sail=mode==='boat'&&s?.vehicle?.kind<=1
  const vehicle=({drone:.38,boat:sail?.046:.43,ride:s?.vehicle?.kind==='train'?.10+speed*.13:.43,crane:.048,jet:.39,sub:.21,orbit:.075})[mode]||0;
  const thrust=flight&&boost?1:0;
  const breaking=.5-.5*Math.cos(now*1.51+.55*Math.sin(now*.68));
  const sea=flight?clamp(water)*(s?.underwater?.33:.58):0;
  follow(surf.gain,sea*(.042+.083*breaking),.45);
  const spray=mode==='boat'&&flight?Math.sqrt(speed):0
  follow(foam.gain,sea*(.009+.025*breaking**3)+spray*(.067+.028*breaking),.28);
  const v=flight?speed:0;
  const freight=mode==='boat'&&s?.vehicle?.kind===5
  const rpm=mode==='boat'?(freight?34+v*17:46+Math.sqrt(v)*56+thrust*11):(mode==='ride'?48:mode==='sub'?32:77)+v*38+thrust*14;
  const glide=flight&&mode==='carpet'?Math.sqrt(v):0;
  follow(breeze.gain,glide*(.088+.014*Math.sin(4.7*now)+.021*Math.abs(s?.bank||0)),.17);
  follow(flutter.frequency,315+glide*576+104*Math.sin(now*1.8),.18);
  follow(motor.gain,flight?vehicle:0,flight?.15:.074);
  follow(hum.frequency,rpm,.135);
  follow(whir.frequency,2.083*rpm,.115);
  follow(bladeRate.frequency,rpm*.51,.14);
  follow(blade.frequency,180+v*211+thrust*96);
  follow(wind.gain,.014+v*.054+thrust*.03,.16);
  follow(air.frequency,383+v*546+thrust*354,.14);
}
export const sound={init,setMuted,setMusic,cue,update,call};

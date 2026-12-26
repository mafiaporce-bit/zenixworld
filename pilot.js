// The stick, screen and action buttons own their pointers independently.
// A thumb can move across any other control without transferring its input.
export function pilot(game, handler){
 const $=id=>document.getElementById(id)
 const {keys,stick,look}=game,active=new Map(),padKeys=new Set()
 const surface=$('controls'),ring=$('stick'),thumb=$('knob'),jet=$('jet'),hud=$('hud'),chooser=$('chooser')
 let buttons=[],usingPad=false,stickID=null,origin,point=[0,0],padMove=[0,0],padLook=[0,0],drag=null
 function scale(x,y,dead,straight){
   const mag=Math.hypot(x,y)
   if(mag<=dead)return [0,0]
   const ax=Math.abs(x),ay=Math.abs(y)
   x=Math.sign(x)*Math.max(0,ax-straight*ay)
   y=Math.sign(y)*Math.max(0,ay-straight*ax)
   const amount=Math.min(1,(mag-dead)/(1-dead))
   const f=amount*(.62+.38*amount)/Math.hypot(x,y)
   return [x*f,y*f]
 }
 const held=code=>Number(keys.has(code))
 function applyStick(){
   const values=stickID!==null?point:padMove
   stick.x=values[0];stick.y=values[1]
   let [x,y]=values
   if(!x&&!y){
     x=held('KeyD')-held('KeyA');y=held('KeyW')-held('KeyS')
     if(game.s.mode==='carpet'||game.s.vehicle?.kind==='train'){x+=held('ArrowRight')-held('ArrowLeft');y+=held('ArrowUp')-held('ArrowDown')}
     const norm=Math.max(1,Math.hypot(x,y));x/=norm;y/=norm
   }
   thumb.style.transform='translate('+x*80+'%,'+(-y*80)+'%)'
   ring.classList.toggle('active',!!(x||y||stickID!==null))
 }
 function move(e){
   if(stickID===null||e.pointerId!==stickID)return
   point=scale((e.clientX-origin.x)/origin.r,(origin.y-e.clientY)/origin.r,.065,.065)
   applyStick()
 }
 function releaseStick(e){
   if(e&&e.pointerId!==stickID)return
   stickID=null;point=[0,0];applyStick()
 }
 ring.onpointerdown=e=>{
   if(stickID!==null||e.button>0||game.s.phase!=='flight')return
   e.preventDefault()
   const rect=ring.getBoundingClientRect()
   stickID=e.pointerId;usingPad=false
   origin={x:rect.left+rect.width/2,y:rect.top+rect.height/2,r:rect.width*.32}
   ring.setPointerCapture?.(stickID)
   move(e)
 }
 ring.onpointermove=move
 ring.onpointerup=ring.onlostpointercapture=ring.onpointercancel=releaseStick
 ring.oncontextmenu=e=>e.preventDefault()

 function applyLook(){
   look.x=drag?(drag.steer||0):padLook[0]
   look.y=drag?drag.lift:padLook[1]
 }
 function grab(e,owner){
   if(drag||e.button>0||game.s.phase!=='flight')return
   e.preventDefault()
   usingPad=false
   const w=surface.clientWidth||globalThis.innerWidth||800
   const h=surface.clientHeight||globalThis.innerHeight||500
   const mouse=e.pointerType==='mouse'
   const margin=owner===jet?12:mouse?3:6
   drag={id:e.pointerId,owner,x:e.clientX,y:e.clientY,last:0,lift:0,margin,
     turnPixels:Math.min(mouse?321:187,Math.max(116,Math.min(w*.36,h*.46))),
     liftPixels:Math.min(110,Math.max(54,h*.144))}
   if(owner===surface)surface.setPointerCapture?.(e.pointerId)
   surface.classList.add('panning')
   applyLook()
 }
 function swipe(e){
   if(!drag||e.pointerId!==drag.id)return
   const d=drag,dx=e.clientX-d.x,dy=d.y-e.clientY
   if(!Number.isFinite(dx+dy))return
   // Filter thumb jitter on the secondary axis. Once engaged, each axis
   // keeps its own threshold so a diagonal gesture stays predictable.
   const tx=d.tx??Math.max(d.margin,Math.min(22,.23*Math.abs(dy)))
   const ty=d.ty??Math.max(d.margin+3,Math.min(30,.23*Math.abs(dx)))
   if(Math.abs(dx)>tx)d.tx=tx
   if(Math.abs(dy)>ty)d.ty=ty
   const x=Math.sign(dx)*Math.max(0,Math.abs(dx)-tx)
   // Turn by the distance dragged, independent of frame rate. Holding
   // a finger still, even at the screen edge, never keeps spinning.
   if(game.s.mode==='carpet')d.steer=Math.max(-1,Math.min(1,x/(d.turnPixels*.58)))
   else if(x!==d.last){
     game.pan((x-d.last)*Math.PI/(2*d.turnPixels))
     d.last=x
   }
   // A vertical pull controls climb rate and can be held for long climbs.
   const u=Math.min(1,Math.max(0,Math.abs(dy)-ty)/d.liftPixels)
   d.lift=u?Math.sign(dy)*u*(.5+.5*u):0
   applyLook()
 }
 function drop(e){
   if(!drag||(e&&e.pointerId!==drag.id))return
   const tap=e?.type==='pointerup'&&drag.owner===surface&&drag.tx==null&&drag.ty==null&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<10
   drag=null;surface.classList.remove('panning');applyLook()
   if(tap){
    let best=1,choice
    for(const item of game.s.near){
     if(!item.on||!item.hitRadius)continue
     const d=Math.hypot((e.clientX-item.hitX)/item.hitRadius,(e.clientY-item.hitY)/(item.hitHeight||item.hitRadius))
     if(d<=best){best=d;choice=item}
    }
    if(choice){reset();game.interact(choice)}
   }
 }
 surface.onpointerdown=e=>{
   if(e.target&&e.target!==surface)return
   grab(e,surface)
 }
 surface.onpointermove=e=>{if(drag?.owner===surface)swipe(e)}
 surface.onpointerup=surface.onlostpointercapture=surface.onpointercancel=drop
 surface.oncontextmenu=e=>e.preventDefault()
 function press(code,down){
   if(down){
     if(keys.has(code))return
     keys.add(code);handler(code)
   }else keys.delete(code)
 }
 // Only Boost is continuous. For the other actions wait for a release on
 // the original button, and cancel the gesture if a thumb drags away.
 const enabled=el=>game.s.phase==='flight'&&!hud?.hidden&&!el.disabled&&!el.hidden
 const gesture=(el,e)=>({el,choice:el.choice,id:e.pointerId,x:e.clientX,y:e.clientY,limit:e.pointerType==='mouse'?9:17})
 function moved(p,e){
   return Math.hypot(e.clientX-p.x,e.clientY-p.y)>p.limit
 }
 function endedInside(p,e){
   if(p.cancelled||moved(p,e))return false
   const b=p.el.getBoundingClientRect()
   return e.clientX>=b.left-4&&e.clientX<=b.right+4&&e.clientY>=b.top-4&&e.clientY<=b.bottom+4
 }
 const nonPointer=e=>e.detail===0&&!e.pointerType&&!e.sourceCapabilities?.firesTouchEvents
 let panelTap=null,openedAt=null
 for(const el of document.querySelectorAll('[data-k]')){
   const code=el.dataset.k
   function trigger(){
     if(!enabled(el)||keys.has(code))return
     press(code,true);press(code,false)
   }
   el.oncontextmenu=e=>e.preventDefault()
   el.onpointerdown=e=>{
     if(e.button>0||active.has(el)||!enabled(el))return
     e.preventDefault();usingPad=false;active.set(el,gesture(el,e))
     el.setPointerCapture?.(e.pointerId);el.classList.add('pressed')
     if(el===jet){grab(e,el);press(code,true)}
   }
   el.onpointermove=el===jet?swipe:e=>{
     const p=active.get(el)
     if(p&&p.id===e.pointerId&&moved(p,e)){
       p.cancelled=true;el.classList.remove('pressed')
     }
   }
   el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{
     const p=active.get(el)
     if(!p||p.id!==e.pointerId)return
     active.delete(el);el.classList.remove('pressed')
     if(el===jet){drop(e);press(code,false);return}
     if(e.type!=='pointerup'||p.choice!==el.choice||!enabled(el)||!endedInside(p,e))return
     el.blur()
     trigger()
     if(chooser&&!chooser.hidden||$('stations')&&!$('stations').hidden)openedAt={x:e.clientX,y:e.clientY,time:e.timeStamp}
   }
   el.onclick=e=>{
     // Keyboard, switch-access and screen-reader activation have no pointer.
     if(nonPointer(e)&&!active.has(el))trigger()
     el.blur()
   }
 }
 // Some mobile browsers retarget the synthetic click after the HUD hides.
 // A selection must start AND finish inside the chooser, without scrolling.
 // Delegation covers the freshly built animal and vehicle buttons.
 for(const panel of [chooser,$('stations')].filter(Boolean)){
   const button=e=>e.target.closest('button')
   panel.addEventListener('pointerdown',e=>{
     const el=button(e)
     const repeat=openedAt&&e.timeStamp-openedAt.time<260&&
       Math.hypot(e.clientX-openedAt.x,e.clientY-openedAt.y)<32
     panelTap=el&&e.button===0&&!repeat?gesture(el,e):null
   },true)
   panel.addEventListener('pointermove',e=>{
     if(panelTap?.id===e.pointerId&&moved(panelTap,e))panelTap=null
   },true)
   panel.addEventListener('pointercancel',e=>{
     if(panelTap?.id===e.pointerId)panelTap=null
   },true)
   panel.addEventListener('lostpointercapture',e=>{
     if(panelTap?.id===e.pointerId&&!panelTap.released)panelTap=null
   },true)
   panel.addEventListener('pointerup',e=>{
     if(panelTap?.id===e.pointerId)panelTap.released=endedInside(panelTap,e)
   },true)
   panel.addEventListener('click',e=>{
     const p=panelTap
     panelTap=null
     if(nonPointer(e)||p?.released&&p.el===button(e))return
     e.preventDefault();e.stopImmediatePropagation()
   },true)
 }
 function reset(){
   panelTap=openedAt=null
   for(const el of active.keys())el.classList.remove('pressed')
   active.clear();padKeys.clear()
   game.resetInput()
   padMove=[0,0];padLook=[0,0];releaseStick();drop();applyLook()
 }
 function poll(mode,help){
   let pad
   try{pad=Array.from(navigator.getGamepads?.()||[]).find(g=>g?.connected&&g.mapping==='standard')}catch{}
   if(!pad)usingPad=false
   const last=buttons
   buttons=pad?pad.buttons.map(b=>b.pressed):[]
   const hit=i=>!!buttons[i]&&!last[i]
   if(pad&&buttons.some((b,i)=>b&&!last[i]))usingPad=true
   if(mode==='stations'){
    if(hit(0))handler('Enter')
    else if(hit(1)||hit(9))handler('Escape')
    else if(hit(14)||hit(12))handler('Prev')
    else if(hit(15)||hit(13))handler('Next')
    return
   }
   if(mode==='atlas'){
    if(hit(0))handler('Enter')
    else if(hit(1)||hit(9))handler('Escape')
    else if(hit(3))handler('KeyC')
    else if(hit(14)||hit(12))handler('Prev')
    else if(hit(15)||hit(13))handler('Next')
    return
   }
   if((mode==='menu'||mode==='paused')&&(hit(12)||hit(13))){
    handler(hit(12)?'PlayerPrev':'PlayerNext');return
   }
   if(mode==='menu'&&!help&&hit(2)){handler('KeyF');return}
   if(hit(9)){handler(help?'Escape':mode==='play'?'Escape':'Enter');return}
   if(help||mode!=='play'){
    if(hit(0))handler('Enter')
    else if(hit(1))handler('Escape')
    else if(mode==='menu'&&(hit(14)||hit(15)))handler(hit(14)?'ArrowLeft':'ArrowRight')
    return
   }
   if(game.s.phase==='flight'){
    const axes=pad?.axes||[]
    padMove=scale(axes[0]||0,-(axes[1]||0),.155,.065)
    padLook=scale(axes[2]||0,-(axes[3]||0),.155,.19)
    applyStick();applyLook()
    if(padMove[0]||padMove[1]||padLook[0]||padLook[1])usingPad=true
    for(const [idx,k] of [[5,'ShiftRight'],[3,'KeyC']]){
     if(buttons[idx]&&!padKeys.has(k)){padKeys.add(k);press(k,true)}
     if(!buttons[idx]&&padKeys.has(k)){padKeys.delete(k);press(k,false)}
    }
    if(hit(0))handler('Space')
    if(hit(1))handler('KeyV')
    if(hit(2))handler('KeyX')
    if(hit(8))handler('KeyM')
   }else if(game.s.phase==='care'&&hit(0))handler('Sync')
 }
 return {poll,reset,get gamepad(){return usingPad},keyboard(){usingPad=false}}
}

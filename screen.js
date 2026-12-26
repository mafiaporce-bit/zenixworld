// The manifest controls new installs. Existing Android shortcuts may still
// use a browser window, where fullscreen must start from a player's gesture.
export function setupScreen(doc,win){
 const root=doc.documentElement
 const buttons=[doc.getElementById('fitScreen'),doc.getElementById('pauseScreen')]
 const notice=doc.getElementById('screenNotice')
 const media=query=>win.matchMedia?.(query)?.matches===true
 const supported=()=>!!root.requestFullscreen&&doc.fullscreenEnabled!==false
 let busy=false,noticeTimer,voluntaryExit=false
 function refresh(){
  const entered=!!doc.fullscreenElement
  const hide=!supported()||(!entered&&media('(display-mode: fullscreen)'))
  for(const button of buttons){
   button.hidden=hide
   const label=entered?'Exit full screen':'Full screen'
   button.title=label
   button.setAttribute('aria-label',label)
   button.querySelector('use').setAttribute('href',entered?'#shrinkI':'#expandI')
  }
  buttons[1].querySelector('span').textContent=entered?'Exit full screen':'Full screen'
  if(entered)notice.hidden=true
 }
 async function change(manual=false){
  if(busy||!supported())return
  const entered=!!doc.fullscreenElement
  if(!entered&&media('(display-mode: fullscreen)'))return
  if(!manual&&(entered||voluntaryExit||!media('(pointer: coarse)')||win.top!==win))return
  busy=true
  try{
   if(entered){
    await doc.exitFullscreen()
    voluntaryExit=true
   }else{
    await root.requestFullscreen({navigationUI:'hide'})
    voluntaryExit=false
   }
  }catch{
   // Embedded windows and browsers may decline. Never hold up a launch.
   if(manual){
    notice.textContent=entered?'Use Back to exit full screen.':'Full screen unavailable here. Try opening the game in Chrome.'
    notice.hidden=false
    win.clearTimeout(noticeTimer)
    noticeTimer=win.setTimeout(()=>{notice.hidden=true},4200)
   }
  }finally{busy=false;refresh()}
 }
 for(const button of buttons)button.onclick=()=>change(true)
 doc.addEventListener('fullscreenchange',refresh)
 win.addEventListener('pageshow',refresh)
 refresh()
 return ()=>change(false)
}

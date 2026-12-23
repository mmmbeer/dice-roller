// Use a single wake-up per idle period. Pointer movement only updates the
// deadline. No animation runs on the WebGL canvas or the Roll button.
export function themeHint(button){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let timer,deadline,lit=false
  function eligible(){
    return !document.hidden&&!reduced.matches&&!button.disabled&&
      button.getAttribute('aria-expanded')!=='true'&&!document.querySelector('dialog[open]')
  }
  function check(){
    timer=undefined
    if(!eligible())return
    const remaining=deadline-performance.now()
    if(remaining>0){
      timer=setTimeout(check,remaining)
      return
    }
    lit=true
    button.classList.add('glimmer')
  }
  function reset(){
    if(lit){
      lit=false
      button.classList.remove('glimmer')
    }
    deadline=performance.now()+6000
    if(timer===undefined&&!document.hidden&&!reduced.matches)timer=setTimeout(check,6000)
  }
  for(const event of ['pointerdown','pointerup','pointermove','keydown','wheel','focusin','visibilitychange','close']){
    document.addEventListener(event,reset,{capture:true,passive:true})
  }
  reduced.addEventListener('change',reset)
  reset()
  return reset
}

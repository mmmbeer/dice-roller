// One timer for both one-shot hints. Movement updates the deadline without
// starting another timer. Neither hint needs a WebGL redraw.
export function themeHint(button,hint,shakeReady){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let timer,started,lit=false,hinted=false
  function check(){
    timer=undefined
    if(document.hidden||reduced.matches||button.disabled||
       button.getAttribute('aria-expanded')==='true'||document.querySelector('dialog[open]'))return
    const elapsed=performance.now()-started
    if(hint&&!hinted&&elapsed>=3500&&elapsed<4000&&shakeReady()){
      hint.classList.add('show')
      hinted=true
    }
    if(elapsed<6000){
      const next=hint&&elapsed<3500?3500:6000
      timer=setTimeout(check,next-elapsed)
      return
    }
    lit=true
    button.classList.add('glimmer')
  }
  function reset(){
    if(lit)button.classList.remove('glimmer')
    if(hinted)hint.classList.remove('show')
    lit=hinted=false
    started=performance.now()
    if(document.hidden||reduced.matches){
      clearTimeout(timer)
      timer=undefined
    }else if(timer===undefined)timer=setTimeout(check,hint?3500:6000)
  }
  for(const event of ['pointerdown','pointerup','pointermove','keydown','wheel','focusin','visibilitychange','close']){
    document.addEventListener(event,reset,{capture:true,passive:true})
  }
  reduced.addEventListener('change',reset)
  reset()
  return reset
}

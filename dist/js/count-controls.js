import {types,count} from './roll.js?v=011aec811261'
import {icon} from './ornament.js?v=aa8408b60a2d'

export function countControls(choices,clear,counts,preview,roll){
  const fields=[]
  for(const side of types){
    const el=document.createElement('div'),name='d'+side
    el.className='choice'
    el.id=name
    el.innerHTML=`<div class="step">
        <button aria-label="Add one ${name}"><svg viewBox="0 0 20 12" aria-hidden="true"><path d="m4 9 6-6 6 6"/></svg></button>
        <input type="number" inputmode="numeric" min="0" max="9999" aria-label="${name} count">
        <button class="minus" aria-label="Remove one ${name}"><svg viewBox="0 0 20 12" aria-hidden="true"><path d="m4 3 6 6 6-6"/></svg></button>
      </div>
      <button class="add" aria-label="Add ${name}" title="Add ${name}">${icon(side)}${name}</button>`
    choices.append(el)
    const input=el.querySelector('input'),buttons=el.querySelectorAll('button')
    fields.push({side,el,input,buttons})
    for(const btn of buttons){
      btn.onclick=()=>{counts[side]=count(counts[side]+(btn.className==='minus'?-1:1));preview()}
    }
    input.onfocus=()=>input.select()
    input.oninput=()=>{
      counts[side]=count(input.value)
      if(input.value!==''&&Number(input.value)!==counts[side])input.value=counts[side]
      preview()
    }
    input.onblur=()=>input.value=counts[side]
    input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();input.blur();roll()}}
  }
  clear.onclick=()=>{for(const s of types)counts[s]=0;preview()}

  return function refreshCounts(busy){
    for(const {side,el,input,buttons} of fields){
      el.classList.toggle('selected',!!counts[side])
      for(const b of buttons)b.disabled=busy||(b.className==='minus'?!counts[side]:counts[side]===9999)
      input.disabled=busy
      input.classList.toggle("wide",counts[side]>=100)
      if(input!==document.activeElement)input.value=counts[side]
    }
  }
}

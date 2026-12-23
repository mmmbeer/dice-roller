import {contributions,resultToken} from './results.js?v=c4b29986a875'
import {tally} from './tally.js?v=68c7fadd73a9'
import {setupShake} from './shake.js?v=a3dbc7d9bc3e'
import {types,notation,count,generate,urlCounts,reroll} from './roll.js?v=d5ab117b9f5c'
import {frame,icon} from './ornament.js?v=aa8408b60a2d'
import {appearance} from './appearance.js?v=b05b730130a2'
import {openingMaterial} from './dice-materials.js?v=b8f511e7e34e'
import {createDiceTray} from './dice-3d.js?v=5fb8259b95b6'
import {createSound} from './sound.js?v=df51f73dae01'

const audio=createSound()
const $=id=>document.getElementById(id)
const get=key=>{try{return localStorage.getItem(key)}catch{}}
const save=(key,value)=>{try{localStorage.setItem(key,value)}catch{}}
let material=openingMaterial(get('theme'))
save('theme',material.id)
let sound=get('sound')!=='off',busy=false,last=null,tray
const preset=urlCounts(location.search)
const counts=preset.counts||{4:0,6:0,8:1,10:0,12:1,20:1,100:0}
const past=[]
const choices=$('choices')
new ResizeObserver(()=>frame($('frame'))).observe($('frame'))
function fallback(e){
  console.warn('3D rendering unavailable',e)
  tray=null
  $('diceCanvas').hidden=true
  $('fallback').hidden=false
  $('fallback').textContent='3D unavailable. You can still roll dice.'
}
try{tray=createDiceTray($('diceCanvas'),material.id,rollOne)}catch(e){fallback(e)}
appearance(material,m=>{
  material=m
  save('theme',m.id)
  tray?.setAppearance(m.id).catch(fallback)
})
for(const d of document.querySelectorAll('dialog')){
  d.querySelector('.close').onclick=()=>d.close()
  d.onclick=e=>{if(e.target===d)d.close()}
}
function setAudio(on){
  sound=on
  audio.setEnabled(on)
  $('audio').setAttribute('aria-pressed',on)
  $('audio').title=on?'Mute sound':'Enable sound'
}
setAudio(sound)
$('audio').onclick=()=>{setAudio(!sound);if(sound)audio.unlock();save('sound',sound?'on':'off')}
// Unlock on a gesture, including the button that enables motion controls.
document.addEventListener('pointerdown',audio.unlock)
document.addEventListener('keydown',audio.unlock)
document.addEventListener('visibilitychange',()=>{if(document.hidden)audio.silence()})
function history(){
  $('entries').replaceChildren()
  if(!past.length)$('entries').textContent='No rolls yet.'
  for(const result of past){
    const article=document.createElement('article')
    const heading=document.createElement('strong')
    heading.textContent=result.formula+' = '+result.total.toLocaleString()
    article.append(heading)
    if(result.change){
      const c=result.change,detail=document.createElement('small')
      const which='d'+c.sides+' #'+(c.index+1)+(c.digit?' ('+c.digit+')':'')
      detail.textContent=c.previous===null?'Rolled '+which:'Rerolled '+which+' from '+c.previous+' to '+c.value
      article.append(detail)
    }
    for(const g of result.groups){
      const line=document.createElement('div')
      line.textContent='d'+g.sides+' · '+g.values.map(v=>v??'·').join(', ')
      article.append(line)
    }
    $('entries').append(article)
  }
  $('history').showModal()
}
$('past').onclick=history
$('how').onclick=()=>$('guide').showModal()
function refresh(){
  const formula=notation(counts)
  tray?.present(last,busy)
  $('formula').textContent=formula||'No dice'
  $('clear').disabled=!formula||busy
  $('roll').disabled=!formula||busy
  $('theme').disabled=busy
  $('roll').setAttribute('aria-busy',busy)
  $('empty').hidden=!!formula||!tray
  for(const side of types){
    const el=$('d'+side)
    el.classList.toggle('selected',!!counts[side])
    for(const b of el.querySelectorAll('button'))b.disabled=busy||(b.className==='minus'?!counts[side]:counts[side]===9999)
    const input=el.querySelector('input')
    input.disabled=busy
    input.classList.toggle("wide",counts[side]>=100)
    if(input!==document.activeElement)input.value=counts[side]
  }
}
function preview(){
  last=generate(counts,true)
  $('status').replaceChildren()
  $('diceCanvas').style.top=''
  refresh()
  tray?.show(last.dice).catch(fallback)
}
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
  const input=el.querySelector('input')
  for(const btn of el.querySelectorAll('button')){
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
$('clear').onclick=()=>{for(const s of types)counts[s]=0;preview()}
function resultLabel(r){
  const btn=document.createElement('button')
  btn.title='Show roll breakdown'
  btn.onclick=history
  const total=document.createElement('strong')
  const entries=contributions(r)
  total.textContent='Total '
  btn.append(total)
  if(r.size===1){
    total.append(resultToken(entries[0]))
  }else{
    total.append(r.total.toLocaleString())
    const detail=document.createElement('span')
    detail.className='result-list'
    for(const item of entries)detail.append(resultToken(item))
    btn.append(detail)
    const rolled=r.groups.reduce((n,g)=>n+g.values.filter(v=>v!==null).length,0)
    if(rolled<r.size||r.size>r.shown){
      const note=document.createElement('small')
      note.textContent=rolled<r.size?rolled+' of '+r.size+' rolled':r.size+' dice · View results'
      btn.append(note)
    }
  }
  $('status').replaceChildren(btn)
  if(r.change&&r.size>1){
    const list=btn.querySelector('.result-list')
    const token=list.children[entries.findIndex(item=>!item.held)]
    if(token&&list.scrollWidth>list.clientWidth)list.scrollLeft=token.offsetLeft-list.offsetLeft-(list.clientWidth-token.offsetWidth)/2
  }
}
function rollOne(index,flick,keyboard=false){
  if(busy||!last?.dice[index]||!tray)return
  return performRoll(reroll(last,index),flick,keyboard)
}
async function roll(push=null){
  if(busy||!notation(counts))return
  await performRoll(generate(counts),push)
}
async function performRoll(result,push,keyboard=false){
  busy=true
  last=result
  refresh()
  $('linkNotice')?.remove()
  $('status').replaceChildren()
  if(!push&&!last.change)$('diceCanvas').style.top=matchMedia('(max-height:610px)').matches?'46px':'100px'
  const fx=audio.begin(material.id,$('tray').dataset.tray,last.change?1:last.dice.length)
  let view
  try{
    view=last.change?await tray.rollOne(last.dice,last.change.mesh,push,fx.impact):await tray?.roll(last.dice,push,fx.impact)
  }catch(e){fallback(e)}
  try{await tally(last,view,$('tray'),$('status'),fx.add)}catch(error){console.warn('Tally unavailable',error)}
  past.unshift(last)
  past.splice(20)
  resultLabel(last)
  busy=false
  refresh()
  if(keyboard)tray?.focus(last.change.mesh)
}
$('roll').onclick=()=>roll()
setupShake({
  button:$('shake'),notice:$('motionNotice'),roll,
  canRoll:()=>!busy&&!tray?.held()&&!!notation(counts)&&$('picker').hidden&&!document.querySelector('dialog[open]')&&document.activeElement?.tagName!=='INPUT',
  nudge:push=>tray?.nudge(push)
})
document.addEventListener('keydown',e=>{
  if(e.code==='Space'&&!e.repeat&&e.target===document.body){e.preventDefault();roll()}
})
preview()

if(preset.invalid){
  const notice=document.createElement('button')
  notice.id='linkNotice'
  notice.textContent='Some counts were ignored. Use one whole number from 0 to 99 per die type.  ×'
  notice.title='Dismiss'
  notice.onclick=()=>notice.remove()
  $('tray').append(notice)
}

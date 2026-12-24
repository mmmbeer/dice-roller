import {setupAppMode} from './app-mode.js?v=f187354d2f44'
import {themeHint} from './theme-hint.js?v=c41f7e674d4d'
import {createHistory} from './roll-history.js?v=7db388cea7d6'
import {tally} from './tally.js?v=aa44ee405b2c'
import {setupShake} from './shake.js?v=1a558723903a'
import {notation,generate,urlCounts,reroll,types} from './roll.js?v=011aec811261'
import {frame} from './ornament.js?v=aa8408b60a2d'
import {appearance} from './appearance.js?v=760b459620f1'
import {openingMaterial} from './dice-materials.js?v=b040e751189d'
import {createDiceTray} from './dice-3d.js?v=22eb9e7b1338'
import {audioControls} from './audio-controls.js?v=e4f7f4335bed'
import {countControls} from './count-controls.js?v=29d2bfc83bcc'

const $=id=>document.getElementById(id)
const enterOnRoll=$('installDialog')&&setupAppMode()
const get=key=>{try{return localStorage.getItem(key)}catch{}}
const save=(key,value)=>{try{localStorage.setItem(key,value)}catch{}}
let material=openingMaterial(get('theme'))
save('theme',material.id)
let busy=false,last=null,tray
const preset=urlCounts(location.search)
const counts=preset.counts||{4:0,6:0,8:1,10:0,12:1,20:1,100:0}
const record=createHistory(groups=>{
  for(const side of types)counts[side]=0
  for(const {sides,values} of groups)counts[sides]=values.length
  preview()
},()=>busy)
const refreshCounts=countControls($('choices'),$('clear'),counts,preview,roll)
const audio=audioControls($('audio'),get('sound')!=='off',save)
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
$('how').onclick=()=>$('guide').showModal()
function refresh(preview=false){
  const formula=notation(counts)
  tray?.present(last,busy,preview)
  $('formula').textContent=formula||'No dice'
  $('clear').disabled=!formula||busy
  $('roll').disabled=!formula||busy
  $('theme').disabled=busy
  resetHint()
  $('roll').setAttribute('aria-busy',busy)
  $('empty').hidden=!!formula||!tray
  refreshCounts(busy)
}
function preview(){
  last=generate(counts,true)
  $('status').replaceChildren()
  $('diceCanvas').style.top=''
  refresh(true)
  tray?.show(last.dice).catch(fallback)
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
  const fromShake=!!push&&!result.change
  if(!fromShake)shake?.firstRoll()
  const fullscreen=enterOnRoll?.(fromShake)
  let view
  try{
    view=await tray?.roll(push,fx.impact,fullscreen)
  }catch(e){fallback(e)}
  try{await tally(last,view,$('tray'),$('status'),fx.add)}catch(error){console.warn('Tally unavailable',error)}
  finally{fx.finish()}
  busy=false
  record(last)
  refresh()
  if(keyboard)tray?.focus(last.change.mesh)
}
$('roll').onclick=()=>roll()
const shake=setupShake({
  preferred:get('shake')!=='off',remember:on=>save('shake',on?'on':'off'),
  picker:$('picker'),rollButton:$('roll'),button:$('shake'),notice:$('motionNotice'),roll,
  canRoll:()=>!busy&&!$('roll').disabled&&!tray?.held()&&!!notation(counts)&&$('picker').hidden&&!document.querySelector('dialog[open]')&&document.activeElement?.tagName!=='INPUT',
  nudge:push=>tray?.nudge(push)
})
const resetHint=themeHint($('theme'),shake&&$('shakeHint'),()=>shake.ready())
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

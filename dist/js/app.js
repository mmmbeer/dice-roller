import {setupAppMode} from './app-mode.js?v=477a785544b0'
import {themeHint} from './theme-hint.js?v=4ba146e50000'
import {createHistory} from './roll-history.js?v=7970cf131fbd'
import {tally} from './tally.js?v=efdf30ae456a'
import {setupShake} from './shake.js?v=a3dbc7d9bc3e'
import {notation,generate,urlCounts,reroll} from './roll.js?v=0911e04816d4'
import {frame} from './ornament.js?v=aa8408b60a2d'
import {appearance} from './appearance.js?v=ffbf9568ce9c'
import {openingMaterial} from './dice-materials.js?v=e6e8b53e4749'
import {createDiceTray} from './dice-3d.js?v=057e12105fea'
import {audioControls} from './audio-controls.js?v=14ec05fec369'
import {countControls} from './count-controls.js?v=672062b1e381'

const $=id=>document.getElementById(id)
if($('installDialog'))setupAppMode()
const resetHint=themeHint($('theme'))
const get=key=>{try{return localStorage.getItem(key)}catch{}}
const save=(key,value)=>{try{localStorage.setItem(key,value)}catch{}}
let material=openingMaterial(get('theme'))
save('theme',material.id)
let busy=false,last=null,tray
const preset=urlCounts(location.search)
const counts=preset.counts||{4:0,6:0,8:1,10:0,12:1,20:1,100:0}
const record=createHistory()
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
  let view
  try{
    view=await tray?.roll(push,fx.impact)
  }catch(e){fallback(e)}
  try{await tally(last,view,$('tray'),$('status'),fx.add)}catch(error){console.warn('Tally unavailable',error)}
  record(last)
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

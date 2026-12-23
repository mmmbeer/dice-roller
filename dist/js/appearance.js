import {DICE_MATERIALS} from './dice-materials.js?v=e6e8b53e4749'
import {trays,resolveTray,paint} from './trays.js?v=eceaaa9e26c1'
const $=id=>document.getElementById(id)
function swatch(el,m){
  el.dataset.finish=m.finish||m.kind
  el.style.setProperty('--light',m.light||'transparent')
  el.style.setProperty('--t',m.color)
  el.style.setProperty('--tex',m.previewAsset?'url(assets/dice/textures/'+m.previewAsset+')':'none')
}
export function appearance(initial,changeDice){
  let dice=initial,choice='match'
  const picker=$('picker'),button=$('theme')
  const tabs=[$('diceTab'),$('trayTab')],panels=[$('themes'),$('surfaces')]
  const refresh=()=>{
    const current=resolveTray(choice,dice.id)
    paint($('tray'),current)
    if(built)paint($('matchPreview'),resolveTray('match',dice.id))
    button.style.setProperty('--t',dice.color)
    const title='Themes · '+dice.name+' dice, '+current.name+' tray'
    button.title=title
    button.setAttribute('aria-label',title)
    panels.forEach((panel,i)=>{
      for(const btn of panel.children)btn.setAttribute('aria-pressed',btn.value===(i?choice:dice.id))
    })
  }
  function option(panel,item){
    const btn=document.createElement('button')
    btn.value=item.id
    const sample=document.createElement('i')
    sample.setAttribute('aria-hidden','true')
    const label=document.createElement('span')
    label.textContent=item.name
    btn.append(sample,label)
    if(panel===panels[0])swatch(sample,item)
    else if(item.id==='match')sample.id='matchPreview'
    else paint(sample,item)
    btn.onclick=()=>{
      if(panel===panels[0]){
        if(dice!==item){dice=item;changeDice(item)}
      }else{
        choice=item.id
      }
      refresh()
    }
    panel.append(btn)
  }
  let built=false
  function buildOptions(){
    DICE_MATERIALS.forEach(m=>option(panels[0],m))
    option(panels[1],{id:'match',name:'Match dice'})
    trays.forEach(t=>option(panels[1],t))
    built=true
    refresh()
  }
  refresh()
  function switchTo(index){
    for(let i=0;i<2;i++){
      panels[i].hidden=i!==index
      tabs[i].setAttribute('aria-selected',i===index)
      tabs[i].tabIndex=i===index?0:-1
    }
    tabs[index].focus({preventScroll:true})
    panels[index].scrollTop=0
    panels[index].querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
  }
  function close(restore=false){
    picker.hidden=true
    button.setAttribute('aria-expanded','false')
    if(restore)button.focus({preventScroll:true})
  }
  button.onclick=()=>{
    if(!picker.hidden)return close()
    if(!built)buildOptions()
    picker.hidden=false
    button.setAttribute('aria-expanded','true')
    switchTo(0)
  }
  tabs.forEach((tab,i)=>{
    tab.onclick=()=>switchTo(i)
    tab.onkeydown=e=>{
      if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();switchTo(1-i)}
    }
  })
  picker.querySelector('.close').onclick=()=>close(true)
  document.addEventListener('keydown',e=>{if(!picker.hidden&&e.key==='Escape')close(true)})
  function dismiss(e){
    if(!picker.hidden&&!picker.contains(e.target)&&!button.contains(e.target))close()
  }
  document.addEventListener('pointerdown',dismiss)
  document.addEventListener('focusin',dismiss)
}

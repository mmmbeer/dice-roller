import {DICE_MATERIALS} from './dice-materials.js'
import {trays,resolveTray,paint} from './trays.js'
import {icon} from './ornament.js'
const $=id=>document.getElementById(id)
function swatch(el,m){
  el.dataset.finish=m.kind
  el.style.setProperty('--t',m.color)
  el.style.setProperty('--tex',m.previewAsset?'url(assets/dice/textures/'+m.previewAsset+')':'none')
}
export function appearance(initial,stored,changeDice,save){
  let dice=initial,choice=trays.some(t=>t.id===stored)?stored:'match'
  const picker=$('picker'),buttons=[$('theme'),$('surface')]
  const tabs=[$('diceTab'),$('trayTab')],panels=[$('themes'),$('surfaces')]
  $('theme').innerHTML=icon(20)
  const refresh=()=>{
    const current=resolveTray(choice,dice.id)
    paint($('tray'),current)
    paint($('surface'),current)
    paint($('matchPreview'),resolveTray('match',dice.id))
    swatch($('theme'),dice)
    buttons.forEach((button,i)=>{
      const label=i?'Tray theme, '+(choice==='match'?'Match dice, ':'')+current.name:'Dice theme, '+dice.name
      button.title=label
      button.setAttribute('aria-label',label)
    })
    panels.forEach((panel,i)=>{
      for(const btn of panel.children)btn.setAttribute('aria-pressed',btn.value===(i?choice:dice.id))
    })
  }
  function option(panel,item){
    const btn=document.createElement('button')
    btn.value=item.id
    btn.innerHTML='<i aria-hidden="true"></i>'+item.name
    const sample=btn.firstElementChild
    if(panel===panels[0])swatch(sample,item)
    else if(item.id==='match')sample.id='matchPreview'
    else paint(sample,item)
    btn.onclick=()=>{
      if(panel===panels[0]){
        if(dice!==item){dice=item;changeDice(item);save('theme',item.id)}
      }else{
        choice=item.id
        save('tray',choice)
      }
      refresh()
    }
    panel.append(btn)
  }
  DICE_MATERIALS.forEach(m=>option(panels[0],m))
  option(panels[1],{id:'match',name:'Match dice'})
  trays.forEach(t=>option(panels[1],t))
  refresh()
  let opener
  function switchTo(index){
    for(let i=0;i<2;i++){
      panels[i].hidden=i!==index
      tabs[i].setAttribute('aria-selected',i===index)
      tabs[i].tabIndex=i===index?0:-1
      buttons[i].setAttribute('aria-expanded',i===index&&!picker.hidden)
    }
    tabs[index].focus({preventScroll:true})
    panels[index].scrollTop=0
  }
  function close(restore=false){
    picker.hidden=true
    buttons.forEach(b=>b.setAttribute('aria-expanded','false'))
    if(restore)opener.focus()
  }
  buttons.forEach((button,i)=>{
    button.onclick=()=>{
      if(!picker.hidden&&!panels[i].hidden)return close()
      opener=button
      picker.hidden=false
      switchTo(i)
    }
    tabs[i].onclick=()=>switchTo(i)
    tabs[i].onkeydown=e=>{
      if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();switchTo(1-i)}
    }
  })
  picker.querySelector('.close').onclick=()=>close(true)
  document.addEventListener('keydown',e=>{if(!picker.hidden&&e.key==='Escape')close(true)})
  function dismiss(e){
    if(!picker.hidden&&!picker.contains(e.target)&&!buttons.some(b=>b.contains(e.target)))close()
  }
  document.addEventListener('pointerdown',dismiss)
  document.addEventListener('focusin',dismiss)
}

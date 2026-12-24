import {themeGroups,searchTerms,readFavorites,toggleFavorite} from './theme-catalog.js?v=ee9dae5d4e56'
import {resolveTray,paint} from './trays.js?v=f0c2fe36ed83'
const $=id=>document.getElementById(id)
function swatch(el,m){
  el.dataset.finish=m.finish||m.kind
  el.style.setProperty('--light',m.light||'transparent')
  el.style.setProperty('--t',m.color)
  el.style.setProperty('--tex',m.previewAsset?'url(assets/dice/textures/'+m.previewAsset+')':'none')
}
export function appearance(initial,changeDice){
  let dice=initial,choice='match',active=0,onlyFavorites=false
  const picker=$('picker'),button=$('theme')
  const tabs=[$('diceTab'),$('trayTab')],panels=[$('themes'),$('surfaces')]
  const search=$('themeSearch'),category=$('themeCategory'),favorites=$('favorites')
  const empty=$('themeEmpty'),reset=$('resetThemes'),groups=[],selected=[null,null]
  let saved
  function refresh(){
    const current=resolveTray(choice,dice.id)
    paint($('tray'),current)
    button.style.setProperty('--t',dice.color)
    button.title='Themes · '+dice.name+' dice, '+current.name+' tray'
    button.setAttribute('aria-label',button.title)
    if(!groups.length)return
    paint($('matchPreview'),resolveTray('match',dice.id))
    panels.forEach((panel,i)=>{
      selected[i]?.setAttribute('aria-pressed',false)
      selected[i]=panel.querySelector('[value="'+(i?choice:dice.id)+'"]')
      selected[i].setAttribute('aria-pressed',true)
    })
    showCurrent()
  }
  function showCurrent(){
    $('themeCurrent').textContent='Selected · '+selected[active].textContent
  }
  function star(item){
    const btn=document.createElement('button')
    btn.className='star'
    btn.append(favorites.querySelector('svg').cloneNode(true))
    btn.setAttribute('aria-label','Favorite '+item.name)
    const update=()=>{
      btn.setAttribute('aria-pressed',saved.has(item.id))
      btn.title=saved.has(item.id)?'Remove from favorites':'Add to favorites'
    }
    update()
    btn.onclick=()=>{
      toggleFavorite(saved,item.id)
      update()
      if(onlyFavorites)favorites.focus({preventScroll:true})
      filter(false)
    }
    return btn
  }
  function option(item,isTray){
    const cell=document.createElement('div'),btn=document.createElement('button')
    cell.className='theme-card'
    btn.value=item.id
    btn.setAttribute('aria-pressed',false)
    const sample=document.createElement('i')
    sample.setAttribute('aria-hidden','true')
    const label=document.createElement('span')
    label.textContent=item.name
    btn.append(sample,label)
    cell.append(btn)
    if(!isTray){
      swatch(sample,item)
      btn.title=item.description
      cell.append(star(item))
    }else if(item.id==='match')sample.id='matchPreview'
    else paint(sample,item)
    btn.onclick=()=>{
      if(isTray)choice=item.id
      else if(dice!==item){dice=item;changeDice(item)}
      refresh()
    }
    return cell
  }
  function buildOptions(){
    saved=readFavorites()
    panels[1].append(option({id:'match',name:'Match dice'},true))
    panels.forEach((panel,i)=>{
      groups[i]=themeGroups(i)
      for(const group of groups[i]){
        if(!i)category.add(new Option(group.name,group.name))
        const section=document.createElement('section'),heading=document.createElement('h3')
        heading.textContent=group.name
        section.append(heading)
        for(const entry of group.entries){
          entry.cell=option(entry.item,i)
          section.append(entry.cell)
        }
        panel.append(section)
        group.section=section
      }
    })
    refresh()
  }
  function filter(scroll=true){
    const terms=searchTerms(search.value)
    favorites.setAttribute('aria-pressed',onlyFavorites)
    $('favoriteCount').textContent=saved.size
    let count=0
    for(const {section,name,entries} of groups[active]){
      const before=count
      for(const {keywords,item,cell} of entries){
        cell.hidden=!!(category.value&&category.value!==name)||
          (onlyFavorites&&!saved.has(item.id))||!terms.every(t=>keywords.includes(t))
        if(!cell.hidden)count++
      }
      section.hidden=count===before
    }
    if(active)panels[1].firstElementChild.hidden=!!(terms.length||category.value)
    empty.hidden=count>0
    if(!count){
      empty.querySelector('p').textContent=onlyFavorites&&!saved.size?
        'Tap the star beside a finish to save it here.':'No matching '+(active?'trays.':'dice.')
      reset.textContent=active?'Show all trays':'Show all dice'
    }
    $('themeCount').textContent=count+' '+(active?(count===1?'tray':'trays'):(count===1?'finish':'finishes'))
    if(scroll)panels[active].scrollTop=0
  }
  function clearFilters(){
    search.value=category.value=''
    onlyFavorites=false
    filter()
  }
  search.oninput=category.onchange=()=>filter()
  reset.onclick=()=>{clearFilters();tabs[active].focus()}
  favorites.onclick=()=>{
    onlyFavorites=!onlyFavorites
    search.value=category.value=''
    filter()
  }
  refresh()
  function switchTo(index){
    active=index
    for(let i=0;i<2;i++){
      panels[i].hidden=i!==index
      tabs[i].setAttribute('aria-selected',i===index)
      tabs[i].tabIndex=i===index?0:-1
    }
    favorites.hidden=!!index
    search.placeholder=index?'Search trays':'Search dice'
    tabs[index].focus({preventScroll:true})
    showCurrent()
    clearFilters()
  }
  function close(restore=false){
    picker.hidden=true
    button.setAttribute('aria-expanded','false')
    if(restore)button.focus({preventScroll:true})
  }
  button.onclick=()=>{
    if(!picker.hidden)return close()
    if(!groups.length)buildOptions()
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
  document.addEventListener('keydown',e=>{
    if(picker.hidden||e.key!=='Escape')return
    e.preventDefault()
    if(search.value){search.value='';filter()}
    else close(true)
  })
  function dismiss(e){
    if(!picker.hidden&&!picker.contains(e.target)&&!button.contains(e.target))close()
  }
  document.addEventListener('pointerdown',dismiss)
  document.addEventListener('focusin',dismiss)
}

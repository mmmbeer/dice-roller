import {contributions,resultToken} from './results.js?v=a271f6b2b160'
import {icon} from './ornament.js?v=aa8408b60a2d'
import {historyLimit,summarize,matches,changeLabel,groupPage} from './history-data.js?v=3109887fe579'

const $=id=>document.getElementById(id)
const number=n=>n.toLocaleString()
const time=new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit',second:'2-digit'})
function el(tag,cls,text){
  const item=document.createElement(tag)
  if(cls)item.className=cls
  if(text!=null)item.textContent=text
  return item
}

function groupRow(group,change){
  const {sides,values,rolled,subtotal}=group
  const row=el('div','roll-group')
  row.setAttribute('role','group')
  row.setAttribute('aria-label',values.length+'d'+sides+', subtotal '+number(subtotal))
  const name=el('div','roll-type')
  name.innerHTML=icon(sides)
  name.append(number(values.length)+'d'+sides)
  const body=el('div','roll-values')
  const chips=el('div','roll-chips')
  const amount=el('b','group-total',rolled?number(subtotal):'—')
  amount.setAttribute('aria-label',rolled?'Subtotal '+number(subtotal):'Unrolled')
  row.append(name,body,amount)
  body.append(chips)
  const prev=el('button',null,'Previous')
  const next=el('button',null,'Next')
  const range=el('span')
  range.setAttribute('aria-live','polite')
  function show(target){
    const {items,page,pages,start}=groupPage(group,change,target)
    chips.replaceChildren()
    for(const item of items){
      const {index,value,changed,critical}=item
      const chip=el('span','roll-value',String(value))
      const label='d'+sides+' #'+(index+1)+', '+(critical?'natural ':'')+value+(changed?', just rolled':'')
      chip.title=label
      chip.setAttribute('aria-label',label)
      if(changed)chip.classList.add('changed')
      if(critical)chip.classList.add(value===20?'crit-high':'crit-low')
      if(rolled<values.length)chip.prepend(el('small',null,'#'+(index+1)))
      chips.append(chip)
    }
    if(pages>1){
      range.textContent=number(start+1)+'–'+number(start+items.length)+' of '+number(rolled)
      prev.disabled=page===0
      next.disabled=page===pages-1
      prev.onclick=()=>show(page-1)
      next.onclick=()=>show(page+1)
      if(!range.parentNode){
        const pager=el('div','roll-pager')
        pager.append(prev,range,next)
        body.append(pager)
      }
    }
  }
  show()
  if(rolled<values.length)body.append(el('span','unrolled',number(values.length-rolled)+' unrolled'))
  return row
}

function rollRow(entry,expanded,load,busy){
  const {result,at,groups,ones,twenties}=entry
  const detail=el('details','roll-row')
  const summary=el('summary')
  const meta=el('div','roll-meta')
  const stamp=el('time',null,time.format(at))
  stamp.dateTime=at.toISOString()
  meta.append(el('span','roll-number','#'+entry.number),stamp)
  for(const [value,n,cls] of [[20,twenties,'crit-high'],[1,ones,'crit-low']]){
    if(n)meta.append(el('span',cls,'Nat '+value+(n>1?' × '+number(n):'')))
  }
  const left=el('div','roll-info')
  left.append(meta,el('strong','roll-formula',result.formula))
  if(result.change)left.append(el('div','roll-change',changeLabel(result.change)))
  if(result.rolled<result.size)left.append(el('div','roll-partial',number(result.rolled)+' of '+number(result.size)+' rolled'))
  const sum=el('div','roll-sum')
  sum.append(el('small',null,result.rolled<result.size?'Partial':'Total'),el('b',null,number(result.total)))
  summary.append(left,sum,el('span','roll-chevron'))
  detail.append(summary)
  function expand(){
    if(!detail.open||detail.children.length>1)return
    const panel=el('div','roll-breakdown')
    for(const group of groups)panel.append(groupRow(group,result.change))
    const foot=el('div','roll-tools')
    const reuse=el('button','roll-load','Load dice')
    reuse.title='Use these dice counts without rolling'
    reuse.disabled=busy()
    reuse.onclick=()=>{
      if(busy())return
      $('history').close()
      load(result.groups)
    }
    foot.append(el('span',null,number(result.size)+(result.size===1?' die':' dice')),reuse)
    panel.append(foot)
    detail.append(panel)
  }
  detail.ontoggle=expand
  detail.open=expanded
  expand()
  return detail
}

export function createHistory(load,busy){
  const past=[]
  const dialog=$('history'),filters=$('history-filters'),list=$('entries')
  let serial=0,filter='all'
  function render(){
    const shown=past.filter(entry=>matches(entry,filter))
    filters.hidden=!past.length
    for(const button of filters.children)button.setAttribute('aria-pressed',button.value===filter)
    const count=filter==='all'?past.length:shown.length+' of '+past.length
    $('history-count').textContent=count+(past.length===1?' roll':' rolls')+' · This session'
    list.replaceChildren()
    if(!shown.length){
      const empty=el('div','history-empty')
      empty.innerHTML=icon(20)
      const missing={rerolls:'No rerolls yet',ones:'No natural 1s yet',twenties:'No natural 20s yet'}
      empty.append(el('strong',null,missing[filter]||'No rolls yet'))
      empty.append(el('span',null,past.length?'Choose All rolls to see your history.':'Your last '+historyLimit+' rolls will appear here.'))
      list.append(empty)
    }
    shown.forEach((entry,i)=>list.append(rollRow(entry,i===0,load,busy)))
    list.scrollTop=0
  }
  function history(){
    filter='all'
    render()
    dialog.showModal()
  }
  for(const btn of filters.children)btn.onclick=()=>{filter=btn.value;render()}
  $('past').onclick=history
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
      const rolled=r.rolled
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

  return result=>{
    past.unshift(summarize(result,++serial))
    if(past.length>historyLimit)past.pop()
    if(dialog.open)render()
    resultLabel(result)
  }
}

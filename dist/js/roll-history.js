import {contributions,resultToken} from './results.js?v=c4b29986a875'
const $=id=>document.getElementById(id)

export function createHistory(){
  const past=[]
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
        line.textContent='d'+g.sides+' · '+(result.rolled===result.size?g.values:g.values.map(v=>v??'·')).join(', ')
        article.append(line)
      }
      $('entries').append(article)
    }
    $('history').showModal()
  }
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
    past.unshift(result)
    if(past.length>20)past.pop()
    resultLabel(result)
  }
}

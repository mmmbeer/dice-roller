import {icon} from './ornament.js?v=aa8408b60a2d'
import {natural} from './naturals.js?v=9e79175408d4'

// Both the live tally and the final breakdown use one token per logical die.
export function contributions(result){
  const entries=[]
  let offset=0,total=0
  for(const {sides,values} of result.groups){
    for(const value of values){
      if(entries.length===result.shown)break
      const count=sides===100?2:1
      const held=!!result.change&&result.change.offset!==offset
      total+=value
      entries.push({sides,value,offset,count,total,held,natural:held?null:natural(sides,value)})
      offset+=count
    }
  }
  if(result.size>result.shown)entries.push({
    value:result.total-total,offset,count:0,total:result.total,
    held:!!result.change,remaining:result.size-result.shown
  })
  return entries
}

export function resultToken(item){
  const token=document.createElement('span')
  token.className='result-token'
  const name=item.sides?'d'+item.sides:'Sum of '+item.remaining+' more dice'
  const label=name+', '+(item.value===null?'unrolled':item.value)
  token.setAttribute('aria-label',label)
  token.title=label
  if(item.sides)token.innerHTML=icon(item.sides)
  else token.textContent='Σ'
  const value=document.createElement('b')
  value.textContent=item.value===null?'·':String(item.value)
  token.append(value)
  return token
}

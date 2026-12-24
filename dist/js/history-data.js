// Keep history in this tab. The results already hold immutable snapshots,
// including groups shared by sequential single-die rolls.
export const historyLimit=20
export const pageSize=24
export function summarize(result,number,at=new Date()){
  const {change}=result
  let ones=0,twenties=0
  const groups=result.groups.map(({sides,values})=>{
    let subtotal=0,rolled=0
    for(const value of values){
      if(value===null)continue
      subtotal+=value
      rolled++
      // Held values belong in the subtotal, but are not new critical rolls.
      if(sides===20&&!change){
        if(value===1)ones++
        if(value===20)twenties++
      }
    }
    return {sides,values,subtotal,rolled}
  })
  if(change?.sides===20){
    ones=Number(change.value===1)
    twenties=Number(change.value===20)
  }
  return {result,number,at,groups,ones,twenties}
}

export function matches(entry,filter){
  if(filter==='rerolls')return entry.result.change?.previous!=null
  if(filter==='ones'||filter==='twenties')return entry[filter]>0
  return true
}

export function changeLabel(c){
  const die='d'+c.sides+' #'+(c.index+1)+(c.digit?' '+c.digit:'')
  if(c.previous===null)return 'Rolled '+die+' · '+c.value
  const delta=c.value-c.previous
  const diff=delta===0?'no change':(delta>0?'+':'−')+Math.abs(delta)
  return 'Rerolled '+die+' · '+c.previous+' → '+c.value+' ('+diff+')'
}

// A partial roll only has values in visible slots. Skip the unrolled dice
// without creating thousands of placeholder elements or losing die indices.
export function groupPage(group,change,page){
  const {values,sides,rolled}=group
  const changed=change?.sides===sides?change.index:-1
  const pages=Math.max(1,Math.ceil(rolled/pageSize))
  // Rerolling a die on a later page opens that page first.
  if(page===undefined){
    let position=0
    for(let i=0;i<changed;i++)if(values[i]!==null)position++
    page=Math.floor(position/pageSize)
  }
  page=Math.min(pages-1,Math.max(0,page))
  const start=page*pageSize
  const items=[]
  const count=Math.min(rolled-start,pageSize)
  const complete=rolled===values.length
  let skip=complete?0:start
  for(let i=complete?start:0;i<values.length&&items.length<count;i++){
    if(values[i]===null)continue
    if(skip>0){skip--;continue}
    const value=values[i]
    const fresh=!change||changed===i
    items.push({index:i,value,changed:changed===i,
      critical:fresh&&sides===20&&(value===1||value===20)})
  }
  return {items,page,pages,start}
}

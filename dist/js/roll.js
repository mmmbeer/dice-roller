export const visibleLimit=32
export const types=[4,6,8,10,12,20,100]
export const count=n=>Math.max(0,Math.min(9999,Math.trunc(Number(n)||0)))
export const notation=counts=>types.filter(s=>counts[s]).map(s=>counts[s]+'d'+s).join(' + ')

const entropy=new Uint32Array(512)
let next=entropy.length
function sample(sides){
  const limit=2**32-2**32%sides
  let v
  do{
    if(next===entropy.length){crypto.getRandomValues(entropy);next=0}
    v=entropy[next++]
  }while(v>=limit)
  return v%sides+1
}
function visibleDice(dice,sides,values){
  const capacity=Math.floor((visibleLimit-dice.length)/(sides===100?2:1))
  const shown=Math.min(capacity,values.length)
  for(let i=0;i<shown;i++){
    const value=values[i]??sides
    if(sides===100){
      dice.push({sides:100,value:Math.floor(value%100/10)*10||100},{sides:10,value:value%10||10})
    }else dice.push({sides,value})
  }
  return shown
}

export function generate(counts,preview=false,draw=sample){
  const dice=[],groups=[]
  let total=0,size=0,shown=0
  for(const sides of types){
    const n=counts[sides]
    if(!n)continue
    const values=new Array(n)
    if(preview)values.fill(null)
    else for(let i=0;i<n;i++){
      values[i]=draw(sides)
      total+=values[i]
    }
    size+=n
    shown+=visibleDice(dice,sides,values)
    groups.push({sides,values})
  }
  return {formula:notation(counts),total,dice,groups,shown,size,rolled:preview?0:size}
}

// Only explicit dice parameters replace the starting set. A repeated key is ambiguous.
export function urlCounts(search){
  const params=new URLSearchParams(search)
  const counts=Object.fromEntries(types.map(side=>[side,0]))
  let supplied=false,invalid=false
  for(const side of types){
    const values=params.getAll('d'+side)
    if(!values.length)continue
    supplied=true
    if(values.length!==1||!/^\d{1,2}$/.test(values[0])){
      invalid=true
      continue
    }
    counts[side]=Number(values[0])
  }
  return {counts:supplied?counts:null,invalid}
}

// A percentile result is one history entry but has two separate physical dice.
export function slots(result){
  const items=[]
  let offset=0
  for(const {sides,values} of result.groups){
    for(let index=0;index<values.length&&offset<result.dice.length;index++){
      const count=sides===100?2:1
      items.push({index,sides,offset,count,value:values[index]})
      offset+=count
    }
  }
  return items
}

export function reroll(result,mesh,draw=sample){
  const item=slots(result).find(s=>mesh>=s.offset&&mesh<s.offset+s.count)
  if(!Number.isInteger(mesh)||!item)throw RangeError('Choose a visible die')
  const {sides,index,offset}=item
  const dice=result.dice.slice()
  const tens=sides===100&&mesh===offset
  const rolled=draw(sides===100?10:sides)
  dice[mesh]={...dice[mesh],value:tens?rolled*10:rolled}
  const value=sides===100?(dice[offset].value%100+dice[offset+1].value%10||100):rolled
  const groups=result.groups.map(group=>{
    if(group.sides!==sides)return group
    const values=group.values.slice()
    values[index]=value
    return {sides,values}
  })
  const change={mesh,offset,index,sides,previous:item.value,value,
    digit:sides===100?(tens?'tens':'units'):null}
  return {...result,groups,dice,rolled:result.rolled+Number(item.value===null),total:result.total-(item.value??0)+value,change}
}

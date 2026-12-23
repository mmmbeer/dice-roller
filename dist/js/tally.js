import {draw} from './tally-drawing.js?v=b04c8f1938e6'
import {natural,timeEntries,drawNatural,gold,blue} from './naturals.js?v=9e79175408d4'
import {particleProfile} from './dice-particle-profiles.js?v=92bf0e709517'

import {contributions,resultToken} from './results.js?v=a271f6b2b160'
export {contributions}

const clamp=x=>Math.max(0,Math.min(1,x))
function palette(view,stage){
  const profile=particleProfile(view.material.effect)
  const colors={ruby:'#ff5474',gold:'#ffe092',copper:'#ffb491',platinum:'#e7eeff','rusty-iron':'#ffc696',silver:'#e0f6ff',bronze:'#feb882',amethyst:'#daacff',crimson:'#ff8596',emerald:'#65ffc0',sapphire:'#80d6ff',obsidian:'#c4caff',rose:'#ffb6d3',verdigris:'#69ffed'}
  const accent=profile?.color[1]||colors[view.material.id]||getComputedStyle(stage).getPropertyValue('--trim')
  const shape=profile?.shape||({snow:'crystal',sun:'ember',knot:'glyph',moon:'star'})[stage.dataset.pattern]||'star'
  return {accent,shape}
}

function mountBoard(stage,status,entries,baseline,accent){
  const canvas=document.createElement('canvas')
  canvas.className='flight'
  canvas.setAttribute('aria-hidden','true')
  const width=stage.clientWidth,height=stage.clientHeight
  // Only the transient overlay is scaled. Keep the DOM score and WebGL
  // canvas at their native resting resolution throughout the tally.
  const dpr=Math.min(devicePixelRatio,entries.length>=12?1.5:2,Math.max(1,Math.sqrt(1800000/(width*height))))
  canvas.width=width*dpr;canvas.height=height*dpr
  const ctx=canvas.getContext('2d')
  const board=document.createElement('div')
  board.className='tally'
  board.setAttribute('aria-hidden','true')
  board.innerHTML='<strong>Total 0</strong><div></div>'
  board.style.setProperty('--glow',accent)
  const [counter,list]=board.children
  counter.textContent='Total '+baseline.toLocaleString()
  list.className='result-list'
  for(const item of entries){
    const token=resultToken(item)
    if(item.held)token.classList.add('held-value')
    list.append(token)
    item.token=token
  }
  status.replaceChildren(board)
  const compact=list.scrollWidth>list.clientWidth+1
  if(compact)list.classList.add('compact')
  stage.append(canvas)
  const area=canvas.getBoundingClientRect()
  ctx.scale(canvas.width/area.width,canvas.height/area.height)
  return {canvas,board,ctx,width,height,list,counter,compact,area}
}

function planPaths(entries,view,change,total,{area,width,height,compact,counter}){
  const totalBox=counter.getBoundingClientRect()
  const center=box=>({x:box.left+box.width/2-area.left,y:box.top+box.height/2-area.top})
  const countTime=timeEntries(entries,width)
  entries.forEach((item,i)=>{
    if(item.held)return
    const faces=change?view.faces:view.faces.slice(item.offset,item.offset+item.count)
    if(change)item.total=total
    const source=faces.length?{x:faces.reduce((n,f)=>n+f.x,0)/faces.length,y:faces.reduce((n,f)=>n+f.y,0)/faces.length}:{x:width/2,y:height*.58}
    const dest=compact?center(totalBox):center(item.token.lastElementChild.getBoundingClientRect())
    Object.assign(item,{faces,source,dest,curve:(i%2?1:-1)*Math.min(50,width*.1)})
  })
  return countTime
}

function animate(stage,entries,ui,{baseline,accent,shape,countTime,onAdd}){
  const {width,height,ctx,counter,list,compact}=ui
  const expected=entries.filter(item=>!item.held).length
  const start=performance.now()
  let added=0,glow=accent
  let shown=baseline,from=baseline,target=baseline,changed=0
  return new Promise((resolve,reject)=>{
    function frame(now){
      try{
        if(stage.clientWidth!==width||stage.clientHeight!==height||document.hidden)return resolve()
        const ms=now-start
        ctx.clearRect(0,0,width,height)
        let arrived
        for(const item of entries){
          if(item.held)continue
          const t=(ms-item.start)/item.duration
          if(t<0)break
          if(t<1){
            if(item.natural)drawNatural(ctx,item,t,accent,width,height)
            draw(ctx,item,t,accent,shape)
          }else if(!item.done){
            item.done=true
            onAdd?.(added,expected,item.natural)
            added++
            glow=item.natural===20?gold:item.natural===1?blue:accent
            if(item.natural)item.token.style.color=glow
            from=target
            target=item.total
            changed=item.start+item.duration
            item.token.classList.add('landed')
            arrived=item.token
          }
        }
        if(arrived&&compact)list.scrollLeft=arrived.offsetLeft-list.offsetLeft+arrived.offsetWidth-list.clientWidth
        const progress=clamp((ms-changed)/countTime)
        const total=Math.round(from+(target-from)*(1-(1-progress)**2))
        if(shown!==total){counter.textContent='Total '+total.toLocaleString();shown=total}
        const pulse=changed?Math.sin(progress*Math.PI):0
        counter.style.transform='scale('+(1+pulse*.1)+')'
        counter.style.textShadow='0 0 '+(pulse*18+3)+'px '+glow
        if(added===expected&&progress===1&&ms>changed+countTime+120)resolve()
        else requestAnimationFrame(frame)
      }catch(e){reject(e)}
    }
    requestAnimationFrame(frame)
  })
}

export async function tally(result,view,stage,status,onAdd){
  if(!view?.faces?.length||matchMedia('(prefers-reduced-motion:reduce)').matches){
    const one=result.change||(result.size===1?result.dice[0]:null)
    onAdd?.(0,1,natural(one?.sides,one?.value))
    return
  }
  const change=result.change
  const entries=contributions(result)
  const baseline=change?result.total-change.value:0
  const {accent,shape}=palette(view,stage)
  const ui=mountBoard(stage,status,entries,baseline,accent)
  try{
    const countTime=planPaths(entries,view,change,result.total,ui)
    await animate(stage,entries,ui,{baseline,accent,shape,countTime,onAdd})
  }finally{
    ui.canvas.remove()
    ui.board.remove()
  }
}

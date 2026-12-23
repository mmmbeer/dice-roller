import {natural,timeEntries,drawNatural,gold,blue} from './naturals.js?v=320452493a6e'
import {particleProfile} from './dice-particle-profiles.js?v=92bf0e709517'

import {contributions,resultToken} from './results.js?v=c4b29986a875'
export {contributions}

const clamp=x=>Math.max(0,Math.min(1,x))
function spark(ctx,shape,x,y,r,angle){
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(angle)
  ctx.beginPath()
  if(shape==='crystal'){
    for(let i=0;i<3;i++){
      ctx.moveTo(0,-r);ctx.lineTo(0,r);ctx.rotate(Math.PI/3)
    }
    ctx.stroke()
  }else if(shape==='glyph'){
    ctx.moveTo(0,-r);ctx.lineTo(.65*r,0);ctx.lineTo(0,r);ctx.lineTo(-.65*r,0)
    ctx.closePath();ctx.stroke()
  }else if(shape==='ember'){
    ctx.ellipse(0,0,r*.5,r,0,0,Math.PI*2);ctx.fill()
  }else{
    for(let i=0;i<4;i++){
      ctx.lineTo(0,-r);ctx.lineTo(.22*r,-.22*r);ctx.rotate(Math.PI/2)
    }
    ctx.closePath();ctx.fill()
  }
  ctx.restore()
}

function draw(ctx,entry,t,accent,shape){
  const {faces,source,dest,value,curve}=entry
  if(entry.natural){
    accent=entry.natural===20?gold:blue
    shape=entry.natural===20?'star':'glyph'
  }
  ctx.save()
  ctx.shadowColor=accent
  ctx.strokeStyle=ctx.fillStyle=accent
  const light=Math.sin(Math.PI*clamp(t/(entry.natural ? .79 : .59)))
  if(light>0){
    for(const f of faces){
      const r=Math.max(17,f.size*.34)
      const gradient=ctx.createRadialGradient(f.x,f.y,0,f.x,f.y,r)
      gradient.addColorStop(0,accent);gradient.addColorStop(1,'transparent')
      ctx.fillStyle=gradient;ctx.globalAlpha=light*.56
      ctx.fillRect(f.x-r,f.y-r,r*2,r*2)
      ctx.shadowBlur=11
      ctx.globalAlpha=light
      ctx.drawImage(f.canvas,f.left,f.top,f.size,f.size)
      ctx.drawImage(f.canvas,f.left,f.top,f.size,f.size)
      ctx.fillStyle=accent
      if(!entry.natural)for(let j=0;j<5;j++){
        const a=j*2*Math.PI/5+t*1.2,d=r*(.4+t*1.3)
        spark(ctx,shape,f.x+Math.cos(a)*d,f.y+Math.sin(a)*d,light*(j%2?3:5),a)
      }
    }
  }
  const lift=entry.natural ? .57 : .29
  const travel=clamp((t-lift)/(1-lift))
  if(travel>0){
    const arc=entry.natural===1?42:entry.natural===20?-55:-24
    const at=k=>({x:source.x+(dest.x-source.x)*k+curve*Math.sin(k*Math.PI),y:source.y+(dest.y-source.y)*k+arc*Math.sin(k*Math.PI)})
    const p=at(travel)
    ctx.globalAlpha=clamp(travel*6)
    ctx.shadowBlur=9
    ctx.beginPath()
    ctx.moveTo(p.x,p.y)
    for(let j=1;j<=8;j++){
      const k=travel-j*.022
      if(k<=0)break
      const tail=at(k)
      if(shape==='electric')tail.x+=Math.sin(j*27+t*60)*6
      ctx.lineTo(tail.x,tail.y)
    }
    ctx.globalAlpha*=.62
    ctx.lineWidth=2
    ctx.stroke()
    for(let j=1;j<=6;j++){
      const k=travel-j*.036
      if(k<=0)break
      const q=at(k)
      ctx.globalAlpha=(7-j)/7
      spark(ctx,shape,q.x+Math.sin(j*5+curve)*9,q.y+Math.cos(j)*8,5-j*.6,k*5)
    }
    ctx.globalAlpha=clamp(travel*7)
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.font='bold '+(18+15*Math.sin(Math.PI*travel)+6*(1-travel))+'px Georgia,serif'
    ctx.strokeStyle='#191329';ctx.lineWidth=3
    ctx.strokeText(value,p.x,p.y)
    ctx.fillStyle='#fffbea'
    ctx.fillText(value,p.x,p.y)
    ctx.shadowBlur=16;ctx.fillText(value,p.x,p.y)
  }
  ctx.restore()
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
  const profile=particleProfile(view.material.effect)
  const colors={ruby:'#ff5474',gold:'#ffe092',copper:'#ffb491',platinum:'#e7eeff','rusty-iron':'#ffc696',silver:'#e0f6ff',bronze:'#feb882',amethyst:'#daacff',crimson:'#ff8596',emerald:'#65ffc0',sapphire:'#80d6ff',obsidian:'#c4caff',rose:'#ffb6d3',verdigris:'#69ffed'}
  const accent=profile?.color[1]||colors[view.material.id]||getComputedStyle(stage).getPropertyValue('--trim')
  const shape=profile?.shape||({snow:'crystal',sun:'ember',knot:'glyph',moon:'star'})[stage.dataset.pattern]||'star'
  const canvas=document.createElement('canvas')
  canvas.className='flight'
  canvas.setAttribute('aria-hidden','true')
  const width=stage.clientWidth,height=stage.clientHeight,dpr=Math.min(2,devicePixelRatio)
  canvas.width=width*dpr;canvas.height=height*dpr
  const ctx=canvas.getContext('2d')
  ctx.scale(dpr,dpr)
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
  try{
    const stageBox=stage.getBoundingClientRect()
    const totalBox=counter.getBoundingClientRect()
    const center=box=>({x:box.left+box.width/2-stageBox.left,y:box.top+box.height/2-stageBox.top})
    const countTime=timeEntries(entries,width)
    entries.forEach((item,i)=>{
      if(item.held)return
      const faces=change?view.faces:view.faces.slice(item.offset,item.offset+item.count)
      if(change)item.total=result.total
      const source=faces.length?{x:faces.reduce((n,f)=>n+f.x,0)/faces.length,y:faces.reduce((n,f)=>n+f.y,0)/faces.length}:{x:width/2,y:height*.58}
      const dest=compact?center(totalBox):center(item.token.lastElementChild.getBoundingClientRect())
      Object.assign(item,{faces,source,dest,curve:(i%2?1:-1)*Math.min(50,width*.1)})
    })
    const start=performance.now()
    let added=0,glow=accent
    let shown=baseline,from=baseline,target=baseline,changed=0
    await new Promise((resolve,reject)=>{
      function frame(now){
        try{
          if(stage.clientWidth!==width||stage.clientHeight!==height||document.hidden)return resolve()
          const ms=now-start
          ctx.clearRect(0,0,width,height)
          for(const item of entries){
            if(item.held)continue
            const t=(ms-item.start)/item.duration
            if(t<0)break
            if(t<1){
              if(item.natural)drawNatural(ctx,item,t,accent,width,height)
              draw(ctx,item,t,accent,shape)
            }else if(!item.done){
              item.done=true
              onAdd?.(added++,change?1:entries.length,item.natural)
              glow=item.natural===20?gold:item.natural===1?blue:accent
              if(item.natural)item.token.style.color=glow
              from=target
              target=item.total
              changed=item.start+item.duration
              item.token.classList.add('landed')
              if(compact)list.scrollLeft=item.token.offsetLeft-list.offsetLeft+item.token.offsetWidth-list.clientWidth
            }
          }
          const progress=clamp((ms-changed)/countTime)
          const total=Math.round(from+(target-from)*(1-(1-progress)**2))
          if(shown!==total){counter.textContent='Total '+total.toLocaleString();shown=total}
          const pulse=changed?Math.sin(progress*Math.PI):0
          counter.style.transform='scale('+(1+pulse*.1)+')'
          counter.style.textShadow='0 0 '+(pulse*18+3)+'px '+glow
          if(target===result.total&&progress===1&&ms>changed+countTime+120)resolve()
          else requestAnimationFrame(frame)
        }catch(e){reject(e)}
      }
      requestAnimationFrame(frame)
    })
  }finally{
    canvas.remove()
    board.remove()
  }
}

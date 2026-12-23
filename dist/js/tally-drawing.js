import {gold,blue} from './naturals.js?v=9e79175408d4'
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

export function draw(ctx,entry,t,accent,shape){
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

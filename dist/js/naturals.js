// Only a freshly rolled d20 can trigger an effect. The last item in a large
// tally may represent a sum of dice with no corresponding face.
export function natural(sides,value){
  return sides===20&&(value===1||value===20)?value:null
}

export function timeEntries(entries,width){
  const active=entries.filter(item=>!item.held)
  const special=active.filter(item=>item.natural).length
  const gap=Math.min(235,1480/Math.max(1,active.length-1))
  const base=active.length>12?550:800
  const pause=Math.min(630,1050/Math.max(1,special))
  let start=0
  for(const item of active){
    item.start=start
    item.duration=base+(item.natural?pause:0)
    item.label=!!item.natural&&(active.length<=3||special===1||gap+pause>600&&width>=520)
    start+=gap+item.duration-base
  }
  return Math.min(135,gap*.84)
}

const tau=Math.PI*2
const clamp=x=>Math.min(1,Math.max(0,x))
const ease=x=>1-(1-clamp(x))**3
export const gold='#ffd06b',blue='#9bc9ff'

function diamond(ctx,x,y,w,h){
  ctx.beginPath()
  ctx.moveTo(x,y-h)
  ctx.lineTo(x+w,y)
  ctx.lineTo(x,y+h)
  ctx.lineTo(x-w,y)
  ctx.closePath()
  ctx.fill()
}

function crown(ctx,r,t,win){
  const drop=win?0:ease((t-.15)*1.9)
  ctx.save()
  ctx.translate(0,-r*(.95+ease(t*5)*.38))
  const scale=Math.min(1.35,r/52)*(.68+.32*ease(6*t))
  ctx.scale(scale,scale)
  ctx.strokeStyle=win?'#fff1a4':'#c5dafa'
  ctx.lineWidth=1.5
  ctx.lineJoin='round'
  const metal=ctx.createLinearGradient(0,-15,0,13)
  metal.addColorStop(0,win?'#fffadb':'#ebf6ff')
  metal.addColorStop(1,win?'#ed941c':'#617da7')
  ctx.fillStyle=metal
  ctx.shadowBlur=8
  ctx.shadowColor=win?'#f59d21':'#426bb6'
  for(const side of [-1,1]){
    ctx.save()
    ctx.scale(side,1)
    ctx.translate(drop*15,drop*19)
    ctx.rotate(drop*.78)
    ctx.beginPath()
    ctx.moveTo(0,-12)
    ctx.lineTo(10,0)
    ctx.lineTo(22,-8)
    ctx.lineTo(17,7)
    ctx.lineTo(0,7)
    if(!win){
      ctx.lineTo(side*2,1)
      ctx.lineTo(-side*2,-2)
    }
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.fillRect(0,10,17,2.5)
    diamond(ctx,23,-11,3,4)
    ctx.restore()
  }
  if(win){
    diamond(ctx,0,-16,3.5,5)
    ctx.fillStyle='#a55518'
    diamond(ctx,0,0,3,4.5)
  }
  ctx.restore()
}

function radiance(ctx,r,t,accent){
  const burst=ease(t*2.5)
  ctx.save()
  ctx.rotate(.28*t)
  for(let i=0;i<32;i++){
    ctx.rotate(tau/32)
    const h=r*(1+burst*(i%2 ? .52 : .95))
    const w=r*(i%2 ? .033 : .065)
    ctx.fillStyle=i%2?accent:gold
    ctx.globalAlpha=clamp(1-t*1.08)*burst*.72
    ctx.beginPath()
    ctx.moveTo(-w,-r*.76);ctx.lineTo(0,-h);ctx.lineTo(w,-r*.76)
    ctx.fill()
  }
  ctx.restore()
  ctx.strokeStyle=gold
  ctx.lineWidth=1.7
  ctx.beginPath()
  ctx.arc(0,0,r*(.62+burst*.46),-Math.PI+.15,-.15)
  ctx.arc(0,0,r*(.62+burst*.46),.15,Math.PI-.15)
  ctx.stroke()
  for(let i=0;i<38;i++){
    const a=i*2.39996
    const p=clamp((t-.018*(i%8))*1.17)
    const d=r*(.75+ease(p)*(1.05+.19*(i%6)))
    const x=d*Math.cos(a),y=d*Math.sin(a)+r*(p*p*1.1-.65*p)
    const size=(i%6+3)*Math.sin(Math.PI*p)**.68
    ctx.fillStyle=[gold,accent,'#fffee3'][i%3]
    diamond(ctx,x,y,size*.38,size)
    if(i%3===0)diamond(ctx,x,y,size,size*.25)
  }
}

function rain(ctx,r,t){
  ctx.save()
  ctx.lineWidth=1.4
  ctx.strokeStyle=blue
  const opacity=ctx.globalAlpha
  for(let i=0;i<30;i++){
    const p=(i*.618+t*(1.2+.1*(i%5)))%1
    const x=r*((i*1.371%1)*3.35-1.675)
    const y=r*(p*3.14-1.55)
    if(Math.abs(x)<r*.83&&Math.abs(y)<r*1.23)continue
    ctx.globalAlpha=opacity*.85*Math.sin(p*Math.PI)
    ctx.beginPath()
    ctx.moveTo(x+2,y-r*(.1+.14*p))
    ctx.lineTo(x,y)
    ctx.stroke()
  }
  ctx.globalAlpha=opacity
  for(let i=0;i<4;i++){
    const p=clamp((t-.28-i*.105)*2.5)
    if(p===0||p===1)continue
    ctx.save()
    ctx.globalAlpha*=1-p
    ctx.beginPath()
    ctx.ellipse((i%2?1:-1)*r*(.35+i*.25),r*(1.07+i*.09),r*.46*p,r*.11*p,0,0,tau)
    ctx.stroke()
    ctx.restore()
  }
  ctx.restore()
}

export function drawNatural(ctx,item,t,accent,width,height){
  const {x,y}=item.faces[0].dieCenter
  const win=item.natural===20
  const r=Math.max(24,Math.min(108,item.faces[0].size*.48))
  const opacity=clamp(t*9)*clamp((1-t)*3)
  ctx.save()
  ctx.translate(x,y)
  const hue=win?gold:blue
  const glow=ctx.createRadialGradient(0,0,r*.42,0,0,r*2.5)
  glow.addColorStop(0,win?'#ffba3a55':'#06122c75')
  glow.addColorStop(.32,win?'#ffaf2545':'#081029aa')
  glow.addColorStop(1,'transparent')
  ctx.fillStyle=glow
  ctx.globalAlpha=opacity
  ctx.fillRect(-r*2.5,-r*2.5,r*5,r*5)
  if(win)radiance(ctx,r,t,accent)
  else rain(ctx,r,t)
  ctx.globalAlpha=opacity
  crown(ctx,r,t,win)
  if(item.label){
    const size=Math.min(22,Math.max(14,r*.32))
    const bottom=Math.min(height-y-25,r*1.38+size)
    const top=-r*1.45-size*1.6
    const offset=y+bottom>height-145&&y+top>90?top:bottom
    ctx.translate(0,offset+(win?-1:1)*9*(ease(t*2)-.5))
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.font='bold '+size+'px Georgia,serif'
    ctx.shadowColor='#090715'
    ctx.shadowBlur=8
    const label='NATURAL '+item.natural
    // Fit the caption and diamonds symmetrically near either rail.
    const end=ctx.measureText(label).width/2+13
    const fit=Math.min(1,Math.max(0,Math.min(x,width-x)-4)/(end+4))
    ctx.scale(fit,fit)
    ctx.lineWidth=4
    ctx.strokeStyle='#0c0919bb'
    ctx.strokeText(label,0,0)
    ctx.fillStyle=win?'#ffedb0':'#dbeaff'
    ctx.fillText(label,0,0)
    ctx.fillStyle=hue
    for(const sign of [-1,1])diamond(ctx,end*sign,0,4,6)
  }
  ctx.restore()
}

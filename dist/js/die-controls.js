import {projectBounds} from './die-projection.js?v=b507e1207e51'
import {slots} from './roll.js?v=011aec811261'

// Build a screen-space hit region from each resting mesh. No raycasting or
// pointer tracking is needed while the dice are moving.
function silhouette(die,camera,w,h){
  const dots=[]
  const {left:x,top:y,width,height}=projectBounds(die,camera,w,h,dots)
  dots.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  function half(points){
    const path=[]
    for(const p of points){
      while(path.length>1){
        const a=path.at(-2),b=path.at(-1)
        if((b[0]-a[0])*(p[1]-a[1])>(b[1]-a[1])*(p[0]-a[0]))break
        path.pop()
      }
      path.push(p)
    }
    return path.slice(0,-1)
  }
  const hull=half(dots).concat(half(dots.reverse()))
  const polygon=hull.map(([u,v])=>((u-x)*100/width).toFixed(2)+'% '+((v-y)*100/height).toFixed(2)+'%')
  return {left:x+'px',top:y+'px',width:width+'px',height:height+'px',clipPath:'polygon('+polygon.join(',')+')'}
}

export function dieControls(container,box,select){
  let start=null
  const layer=document.createElement('div')
  layer.className='die-controls'
  layer.setAttribute('role','group')
  layer.setAttribute('aria-label','Roll individual dice')
  container.append(layer)
  function cancel(){
    start?.button.classList.remove('held')
    start=null
  }
  function draw(result,disabled){
    cancel()
    layer.replaceChildren()
    if(!result||disabled||result.dice.length!==box.diceList.length)return
    const w=container.clientWidth,h=container.clientHeight
    for(const slot of slots(result)){
      for(let i=0;i<slot.count;i++){
        const mesh=slot.offset+i,button=document.createElement('button')
        const part=slot.count===2?(i?' units':' tens'):''
        const name='d'+slot.sides+' #'+(slot.index+1)+part
        button.setAttribute('aria-label',(slot.value===null?'Roll ':'Reroll ')+name+(slot.value===null?'':', showing '+slot.value))
        button.title='Click or flick to roll '+name
        Object.assign(button.style,silhouette(box.diceList[mesh],box.camera,w,h))
        button.onpointerdown=e=>{
          if(!e.isPrimary||e.button!==0||start)return
          button.setPointerCapture(e.pointerId)
          start={x:e.clientX,y:e.clientY,time:e.timeStamp,id:e.pointerId,button}
          button.classList.add('held')
        }
        button.onpointerup=e=>{
          if(start?.id!==e.pointerId||button!==start.button)return
          const x=e.clientX-start.x,y=start.y-e.clientY,distance=Math.hypot(x,y)
          const speed=distance/Math.max(30,e.timeStamp-start.time)
          cancel()
          const flick=distance>=9?{x:x/distance,y:y/distance,z:0,strength:Math.min(1.5,.78+speed*.55)}:null
          select(mesh,flick)
        }
        button.onpointercancel=button.onlostpointercapture=e=>{if(start?.id===e.pointerId)cancel()}
        button.onclick=e=>{if(e.detail===0)select(mesh,null,true)}
        layer.append(button)
      }
    }
  }
  return {draw,held:()=>!!start,focus:i=>layer.children[i]?.focus({preventScroll:true})}
}

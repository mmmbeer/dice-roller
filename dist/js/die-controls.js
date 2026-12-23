import {THREE} from '../vendor/three.js?v=16c0398441ea'
import {slots} from './roll.js?v=0911e04816d4'

// Bevels and adjacent triangles share vertex positions. Project each once.
const indices=new WeakMap()
export function uniqueVertices(vertices){
  if(indices.has(vertices))return indices.get(vertices)
  const points=new Map()
  for(let i=0;i<vertices.count;i++){
    const key=vertices.getX(i)+','+vertices.getY(i)+','+vertices.getZ(i)
    points.set(key,i)
  }
  const result=[...points.values()]
  indices.set(vertices,result)
  return result
}

// Build a screen-space hit region from each resting mesh. No raycasting or
// pointer tracking is needed while the dice are moving.
function silhouette(die,camera,w,h){
  const point=new THREE.Vector3(),vertices=die.geometry.getAttribute('position')
  const dots=[]
  die.updateMatrixWorld()
  for(const i of uniqueVertices(vertices)){
    point.fromBufferAttribute(vertices,i).applyMatrix4(die.matrixWorld).project(camera)
    dots.push([(point.x+1)*w/2,(1-point.y)*h/2])
  }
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
  const x=Math.min(...hull.map(p=>p[0])),y=Math.min(...hull.map(p=>p[1]))
  const width=Math.max(...hull.map(p=>p[0]))-x,height=Math.max(...hull.map(p=>p[1]))-y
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

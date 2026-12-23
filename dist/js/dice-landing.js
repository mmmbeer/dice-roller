import {THREE} from '../vendor/three.js?v=16c0398441ea'
import {gridPosition} from './tray-layout.js?v=a1e97983120d'
import {separate,singleLanding} from './throw-physics.js?v=0f00a6def41b'

const zAxis=new THREE.Vector3(0,0,1)
export function faceUp(die,side,value,angle){
  const normals=die.geometry.getAttribute("normal")
  const target=side===4?zAxis.clone().negate():zAxis
  // The d4 is read at its apex. Percentile faces are numbered by tens.
  const index=side===100?value/10:side===10?value:value+1
  const group=die.geometry.groups.find(g=>g.materialIndex===index)
  if(!group)throw Error('Missing face '+index+' on d'+side)
  const normal=new THREE.Vector3().fromBufferAttribute(normals,group.start).normalize()
  die.quaternion.setFromUnitVectors(normal,target)
  const pos=die.geometry.getAttribute('position'),p=new THREE.Vector3()
  if(side!==4){
    // Align the texture baseline so the top number can be read from the controls.
    const uv=die.geometry.getAttribute('uv'),i=group.start
    const edge=j=>new THREE.Vector3().fromBufferAttribute(pos,j).sub(p.fromBufferAttribute(pos,i))
    const a=edge(i+1),b=edge(i+2)
    const u=a.multiplyScalar(uv.getY(i+2)-uv.getY(i)).addScaledVector(b,uv.getY(i)-uv.getY(i+1))
    u.applyQuaternion(die.quaternion)
    const correction=({8:index%2?-127.5:-7.5,10:-6,100:-6,12:5,20:-7.5})[side]||0
    angle+=correction*Math.PI/180-Math.atan2(u.y,u.x)
  }
  die.rotateOnWorldAxis(zAxis,angle)
  let depth=0
  for(let j=0;j<pos.count;j++)depth=Math.max(depth,-p.fromBufferAttribute(pos,j).applyQuaternion(die.quaternion).z)
  die.position.z=depth
}

export function landingFace(d,{sides,value},index){
  const from=d.quaternion.clone(),origin=d.position.clone()
  faceUp(d,sides,value,.17*Math.sin(index*3.9+2))
  const face=d.quaternion.clone(),depth=d.position.z
  d.quaternion.copy(from)
  d.position.copy(origin)
  return {face,depth}
}

function placement(d,depth){
  const origin=d.position.clone(),target=origin.clone()
  target.z=depth
  return {d,origin,target}
}

export function individualTarget(meshes,change,start,bounds,depth){
  const i=change.mesh,die=meshes[i]
  const pose=placement(die,depth)
  const held=meshes.filter(d=>d!==die).map(d=>d.position)
  const landing=change.digit?start:singleLanding(pose.target,start,held,bounds)
  pose.target.x=landing.x
  pose.target.y=landing.y
  return pose
}

export function groupTargets(meshes,dice,bounds,faces){
  const {x,y}=bounds
  const targets=meshes.map((d,i)=>placement(d,faces[i].depth))
  for(const {target} of targets){
    target.x=THREE.MathUtils.clamp(target.x,-x+77,x-77)
    target.y=THREE.MathUtils.clamp(target.y,-y+77,y-77)
  }
  const pairs=dice.filter(d=>d.sides===10).length>1&&dice.some(d=>d.sides===100)
  if(pairs||!separate(targets,x,y)){
    targets.forEach(({target},i)=>{
      const [px,py]=gridPosition(i,dice.length,bounds)
      target.x=px
      target.y=py
    })
  }
  return targets
}

export function settleDice(targets,render){
  // Return false when the caller only needs to repaint a resized canvas.
  const distance=Math.sqrt(Math.max(...targets.map(({origin,target})=>origin.distanceToSquared(target))))
  if(distance<.5)return false
  const duration=Math.min(380,135+distance*.48)
  const start=performance.now()
  return new Promise((resolve,reject)=>{
    function settle(now){
      const fraction=Math.min(1,Math.max(0,now-start)/duration)
      const progress=fraction*fraction*(3-2*fraction)
      for(const {d,origin,target} of targets){
        d.position.lerpVectors(origin,target,progress)
      }
      try{render(now,fraction===1)}catch(error){reject(error);return}
      if(fraction<1)requestAnimationFrame(settle)
      else resolve(true)
    }
    requestAnimationFrame(settle)
  })
}

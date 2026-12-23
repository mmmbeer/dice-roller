import {THREE} from '../vendor/three.js?v=16c0398441ea'

const identity=new THREE.Quaternion()
const up=new THREE.Vector3(0,0,1)
const clamp=THREE.MathUtils.clamp

// Leave the launch, wall hits and most of the descent to Cannon. Start
// steering just before the floor, while the numbers are still tumbling.
function approachingFloor(body,depth,age){
  if(age<.18)return false
  const fall=-body.velocity.z
  return (fall>=0&&body.position.z-depth<24+fall*.095)||age>=.95
}

export function guideTumble(body,face,depth){
  const axis=new THREE.Vector3()
  const start=new THREE.Quaternion()
  const rotation=new THREE.Quaternion()
  const correction=new THREE.Quaternion()
  const step=new THREE.Quaternion()
  const previous=new THREE.Quaternion()
  const tilt=new THREE.Vector3()
  let speed,begin,duration,twist,rock,finished

  function reset(){
    begin=undefined
    finished=false
  }
  reset()

  // Integrate a falling angular speed. The final angular acceleration
  // reaches zero too, so there is no hard cut from motion to rest.
  function coast(t){
    const angle=speed*duration*(1-(1-t)**3)/3
    return rotation.setFromAxisAngle(axis,angle).multiply(start)
  }

  function beginLanding(age){
    begin=age
    start.copy(body.quaternion)
    previous.copy(start)
    axis.copy(body.angularVelocity)
    speed=axis.length()
    axis.normalize()
    const travel=Math.hypot(body.velocity.x,body.velocity.y)
    const energy=clamp(speed/65+travel/3800,0,1)
    duration=.38+.24*energy
    // Preserve some yaw as the face comes up. A slight rock about the
    // contact edge dies away without tipping onto a neighboring number.
    twist=clamp(body.angularVelocity.z*.022,-.36,.36)
    rock=.035+.065*energy
    tilt.set(-body.velocity.y,body.velocity.x,0)
    if(tilt.lengthSq()<1)tilt.set(1,0,0)
    tilt.normalize()
    const end=coast(1)
    correction.copy(end).invert().premultiply(face)
    correction.premultiply(step.setFromAxisAngle(up,-twist))
  }

  function poseAt(t){
    const blend=t*t*t*(10+t*(-15+6*t))
    const pose=coast(t).premultiply(step.slerpQuaternions(identity,correction,blend))
    const tail=Math.max(0,(t-.52)/.48)
    const yaw=twist*tail*tail*(3-2*tail)
    const pitch=rock*Math.sin(2*Math.PI*tail)*Math.sin(Math.PI*tail)**2
    return pose.premultiply(step.setFromAxisAngle(up,yaw))
      .premultiply(step.setFromAxisAngle(tilt,pitch))
  }

  function advance(age,dt){
    // A hard rebound can put the die back in flight. Keep its actual
    // post-impact spin until the next descent, before the face settles.
    if(begin!==undefined&&age<.95&&age-begin<duration*.65&&
        body.velocity.z>360&&body.position.z>depth+20)reset()
    if(begin===undefined){
      if(approachingFloor(body,depth,age))beginLanding(age)
      return
    }
    const t=Math.min(1,(age-begin)/duration)
    if(t===1){
      body.quaternion.copy(face)
      body.angularVelocity.setZero()
      finished=true
    }else{
      const pose=poseAt(t)
      step.copy(previous).invert().premultiply(pose)
      const scale=(step.w<0?-2:2)/dt
      body.angularVelocity.set(step.x*scale,step.y*scale,step.z*scale)
      previous.copy(pose)
      body.quaternion.copy(pose)
    }
    body.aabbNeedsUpdate=true
    body.updateInertiaWorld()
  }
  return {advance,reset,get finished(){return finished}}
}

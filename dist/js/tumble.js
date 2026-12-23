import {THREE} from '../vendor/three.js?v=16c0398441ea'

// Let the launch determine the spin. During the first bounce, brake that spin
// and blend in a fixed correction so the drawn face is up before the die rests.
// A fixed arc avoids switching quaternion hemispheres as the die turns.
const freeFlight=.15
const braking=.38
const identity=new THREE.Quaternion()

export function guideTumble(body,face){
  const axis=new THREE.Vector3()
  const start=new THREE.Quaternion()
  const rotation=new THREE.Quaternion()
  const correction=new THREE.Quaternion()
  const step=new THREE.Quaternion()
  const previous=new THREE.Quaternion()
  let speed,begin
  function coast(t){
    const angle=speed*braking*(t-t*t/2)
    return rotation.setFromAxisAngle(axis,angle).multiply(start)
  }
  function reset(){
    begin=undefined
  }
  function advance(age,dt){
    if(age<freeFlight)return
    if(begin===undefined){
      begin=age
      start.copy(body.quaternion)
      previous.copy(start)
      axis.copy(body.angularVelocity)
      speed=axis.length()
      axis.normalize()
      correction.copy(coast(1)).invert().premultiply(face)
      return
    }
    const t=Math.min(1,(age-begin)/braking)
    if(t===1){
      body.quaternion.copy(face)
      body.angularVelocity.setZero()
    }else{
      const blend=t*t*(3-2*t)
      const pose=coast(t).premultiply(step.slerpQuaternions(identity,correction,blend))
      // Supply the solver with the angular velocity of the guided path.
      step.copy(previous).invert().premultiply(pose)
      const scale=(step.w<0?-2:2)/dt
      body.angularVelocity.set(step.x*scale,step.y*scale,step.z*scale)
      previous.copy(pose)
      body.quaternion.copy(pose)
    }
    body.aabbNeedsUpdate=true
    body.updateInertiaWorld()
  }
  return {advance,reset}
}

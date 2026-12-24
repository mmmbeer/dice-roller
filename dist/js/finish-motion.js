import {natural} from './naturals.js?v=9e79175408d4'

// Each die owns its last contact, motion and landing. The shader material
// and texture remain shared across matching shapes, even on a large tray.
const responsive=new Set(['dragons-eye','clockwork','frostbite','quicksilver','sakura','arcane-runes','mimic','blood-moon','phoenix','dragon-hoard',
  'holographic-foil','ooze','noxious','hell','soul-trap'])
export const responds=id=>responsive.has(id)
export const settles=id=>id==='quicksilver'||id==='sakura'||id==='clockwork'||id==='frostbite'||id==='dragon-hoard'||id==='holographic-foil'||id==='ooze'

function response(die,id){
  return die.userData.response??={
    x:0,y:0,hit:id==='quicksilver' ? .75 : 0,elapsed:0,landed:0,critical:0,turn:die.id*.37%6.283,
    moving:false,speed:id==='clockwork' ? .8 : 0,listener:null
  }
}

export function launch(die,id){
  const s=response(die,id)
  if(s.listener)die.body.removeEventListener('collide',s.listener)
  s.moving=true
  s.critical=0
  s.landed=-1
  s.speed=1
  const locatesImpact=id==='quicksilver'||id==='phoenix'||id==='ooze'
  if(!locatesImpact&&id!=='dragons-eye')return
  s.elapsed=4
  s.hit=s.x=s.y=0
  if(!die.body?.addEventListener)return
  const radius=die.geometry.boundingSphere.radius
  s.listener=({contact,target})=>{
    const strength=Math.min(1,Math.abs(contact.getImpactVelocityAlongNormal())/620)
    if(strength<.09||strength<s.hit*Math.exp(-s.elapsed*6))return
    // Cannon reports world-space offsets from each body to the contact.
    const at=target===contact.bi?contact.ri:contact.rj
    if(locatesImpact){
      s.x=at.x/radius
      s.y=at.y/radius
    }
    s.hit=strength
    s.elapsed=0
  }
  die.body.addEventListener('collide',s.listener)
}

export function land(die,result){
  const s=die.userData.response
  if(!s?.moving)return
  if(s.listener)die.body.removeEventListener('collide',s.listener)
  s.listener=null
  s.moving=false
  s.landed=0
  const n=result&&natural(result.sides,result.value)
  s.critical=n===20?1:n===1?-1:0
}

export function advanceResponse(die,id,dt,motion,finished){
  const s=response(die,id)
  if(!motion||finished){
    s.x=s.y=s.speed=s.hit=s.critical=0
    s.elapsed=4
    if(!s.moving)s.landed=4
    return false
  }
  s.elapsed=Math.min(4,s.elapsed+dt)
  if(!s.moving)s.landed=Math.min(4,s.landed+dt)
  if(!s.moving&&s.landed>=3){
    s.critical=s.speed=s.hit=0
    return false
  }
  // These finishes only need the contact and landing clocks.
  if(id!=='dragons-eye'&&id!=='clockwork'&&id!=='mimic')return true
  const body=s.moving&&die.body
  const spin=body?Math.min(1,Math.sqrt(body.angularVelocity.lengthSquared())/28):0
  const decay=Math.exp(-dt*2.2)
  s.speed=body?Math.max(.35,spin):s.speed*decay
  if(id==='dragons-eye'){
    const follow=1-Math.exp(-dt*9)
    s.x+=((body?Math.tanh(body.velocity.x/750):0)-s.x)*follow
    s.y+=((body?Math.tanh(body.velocity.y/750):0)-s.y)*follow
  }
  // All three gear ratios repeat after 22 full revolutions.
  if(id==='clockwork'){
    const drive=s.moving ? .6+spin : s.critical<0?0:s.critical>0?2*Math.exp(-s.landed*1.7):s.speed
    s.turn=(s.turn+dt*drive*3.1)%(44*Math.PI)
  }
  return true
}

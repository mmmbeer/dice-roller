import {guideTumble} from './tumble.js?v=87b4ea4be9ef'

// Convert a phone impulse to a throw in Dice Box world units.
export function impulse(push,bounds,random=Math.random){
  const {x,y}=bounds
  const heading=Math.hypot(push.x,push.y)<.25?random()*Math.PI*2:Math.atan2(push.y,push.x)
  const angle=heading+(random()-.5)*.85
  const dx=Math.cos(angle),dy=Math.sin(angle)
  const distance=Math.min(x/Math.abs(dx),y/Math.abs(dy))
  const speed=Math.min(2350,Math.max(1150,4.2*distance))*(.92+.16*random())*push.strength
  const spin=(15+random()*13)*push.strength
  return {
    velocity:{x:dx*speed,y:dy*speed,z:Math.min(760,(475+random()*115+100*Math.abs(push.z))*push.strength)},
    angle:{x:-dy*spin,y:dx*spin,z:(random()-.5)*24}
  }
}

// A button toss fans the dice apart from their current positions. Give each
// die independent spin and guaranteed travel, even on a tall, narrow tray.
export function buttonImpulse(position,bounds,index,length,base,random=Math.random){
  const angle=base+2*Math.PI*index/length+(random()-.5)*.38
  let dx=Math.cos(angle),dy=Math.sin(angle)
  if(Math.abs(position.x)>.58*bounds.x&&dx*position.x>0)dx=-dx
  if(Math.abs(position.y)>.58*bounds.y&&dy*position.y>0)dy=-dy
  const distance=Math.min(bounds.x/Math.abs(dx),bounds.y/Math.abs(dy))
  const speed=Math.max(1350,Math.min(2400,distance*4.6))*(1+random()*.2)
  const spin=20+random()*13
  return {
    velocity:{x:dx*speed,y:dy*speed,z:610+210*random()},
    angle:{x:-dy*spin,y:dx*spin,z:(random()-.5)*30}
  }
}

// The perspective camera narrows the visible area above the table.
// Catch airborne dice at the lip even if one step carries them past a wall.
export function contain(body,radius,bounds,cameraZ,impact){
  const {position:p,velocity:v}=body
  const ratio=Math.max(.4,1-(p.z+radius*.35)/cameraZ)
  for(const key of ['x','y']){
    const limit=Math.max(1,bounds[key]*ratio-radius)
    if(Math.abs(p[key])<=limit)continue
    const sign=Math.sign(p[key])
    p[key]=sign*limit
    if(v[key]*sign>0){
      impact?.('rim',Math.abs(v[key]),p.x/bounds.x)
      v[key]*=-.78
    }
  }
}

// Simulate only the visible throw. Later sensor reversals feed the same moving bodies.
export function simulateThrow(box,bounds,push,render,dice,impact,faces,interiorStep){
  const guides=dice.map((die,i)=>guideTumble(die.body,faces[i].face,faces[i].depth))
  const started=performance.now()
  let previous=started,elapsed=0,remainder=0,lastPush=0,quiet=0
  const radii=dice.map(d=>{
    if(!d.geometry.boundingSphere)d.geometry.computeBoundingSphere()
    return d.geometry.boundingSphere.radius
  })
  function kick(signal){
    if(elapsed>1.05)return
    lastPush=elapsed
    quiet=0
    const base=Math.random()*2*Math.PI
    for(const [i,die] of dice.entries()){
      guides[i].reset()
      const b=die.body
      const {velocity:v,angle:a}=signal?impulse(signal,bounds):buttonImpulse(b.position,bounds,i,dice.length,base)
      b.wakeUp()
      b.velocity.set(v.x,v.y,b.position.z>110?Math.min(0,b.velocity.z):v.z)
      b.angularVelocity.set(a.x,a.y,a.z)
    }
  }
  kick(push)
  function collision({body,contact,target}){
    const kind=body===box.box_body.desk?'floor':body.diceShape?'dice':'rim'
    impact(kind,Math.abs(contact.getImpactVelocityAlongNormal()),target.position.x/bounds.x)
  }
  if(impact)for(const die of dice)die.body.addEventListener('collide',collision)
  const done=new Promise((resolve,reject)=>{
    function tick(now){
      try{
        remainder+=Math.min(.1,Math.max(0,(now-previous)/1000))
        previous=now
        while(remainder>=1/120){
          box.world.step(1/120)
          remainder-=1/120
          elapsed+=1/120
          for(let i=0;i<dice.length;i++){
            guides[i].advance(elapsed-lastPush,1/120)
            contain(dice[i].body,radii[i],bounds,box.camera.position.z,impact)
            interiorStep?.(dice[i],1/120)
          }
          // An apex, glancing impact or brief pause against the rim is not rest.
          const resting=dice.every((die,i)=>guides[i].finished&&
            die.body.velocity.lengthSquared()<32*32&&Math.abs(die.body.position.z-faces[i].depth)<1.5)
          quiet=resting?quiet+1/120:0
        }
        for(const die of dice){
          die.position.copy(die.body.position)
          die.quaternion.copy(die.body.quaternion)
        }
        render(now)
        const timedOut=elapsed-lastPush>2.6||now-started>4500
        if(quiet>=.075||(timedOut&&guides.every(guide=>guide.finished)))resolve()
        else requestAnimationFrame(tick)
      }catch(e){reject(e)}
    }
    requestAnimationFrame(tick)
  })
  return {kick,done:done.finally(()=>{
    if(impact)for(const die of dice)die.body.removeEventListener('collide',collision)
  })}
}

// When space is reserved for the total, keep each die close to where it stopped.
export function separate(targets,x,y){
  for(let pass=0;pass<24;pass++){
    let moved=false
    for(let i=0;i<targets.length;i++){
      const a=targets[i].target
      for(let j=i+1;j<targets.length;j++){
        const b=targets[j].target
        let dx=a.x-b.x,dy=a.y-b.y
        const distance=Math.hypot(dx,dy)
        if(distance>=117)continue
        if(distance<.001){dx=Math.cos(j);dy=Math.sin(j)}
        else{dx/=distance;dy/=distance}
        const shift=(118-distance)*.52
        a.x+=dx*shift;a.y+=dy*shift
        b.x-=dx*shift;b.y-=dy*shift
        moved=true
      }
    }
    if(!moved)return true
    for(const {target:p} of targets){
      p.x=Math.max(-x+77,Math.min(x-77,p.x))
      p.y=Math.max(-y+77,Math.min(y-77,p.y))
    }
  }
  return !targets.some(({target:a},i)=>targets.slice(i+1).some(({target:b})=>Math.hypot(a.x-b.x,a.y-b.y)<106))
}

// Find a clear landing near the actual stop without moving any locked neighbors.
export function singleLanding(stop,origin,held,bounds){
  const x=bounds.x-77,y=bounds.y-77
  const clamp=(v,max)=>Math.min(max,Math.max(-max,v))
  const cx=clamp(stop.x,x),cy=clamp(stop.y,y)
  const free=(u,v)=>held.every(p=>Math.hypot(p.x-u,p.y-v)>=118)
  if(free(cx,cy))return {x:cx,y:cy}
  for(let r=8;r<=248;r+=8){
    for(let i=0;i<32;i++){
      const angle=i*Math.PI/16
      const u=clamp(cx+r*Math.cos(angle),x),v=clamp(cy+r*Math.sin(angle),y)
      if(free(u,v))return {x:u,y:v}
    }
  }
  return {x:origin.x,y:origin.y}
}

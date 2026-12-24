// Embed the lights just inside the actual hull, including the shallow d4.
// Directions follow a golden spiral. Vary depth to avoid a uniform shell.
export const count=12
export function constellation(planes){
  const points=new Float32Array(count*4)
  for(let i=0;i<count;i++){
    const z=1-(2*i+1)/count,r=Math.sqrt(1-z*z)
    const x=r*Math.cos(2.4*i),y=r*Math.sin(2.4*i)
    let reach=1
    for(const p of planes){
      const dot=x*p.x+y*p.y+z*p.z
      if(dot>0)reach=Math.min(reach,p.w/dot)
    }
    const depth=reach*(.54+.32*((i*7)%11)/10)
    points.set([x*depth,y*depth,z*depth,1],4*i)
  }
  return points
}

// Layered materials are shared across identical dice. Bind the current die's
// motion just before its draw, even when Three reuses the same program.
export function lightUniforms(renderer,scene,camera,geometry,die){
  const {starPoints,liquid,glowState,spill}=this.uniforms
  if(starPoints){
    const time=die.userData.starlight??0
    for(let i=0;i<count;i++){
      const wave=.5+.5*Math.sin(time*(1.7+.28*(i%6))+i*4.33)
      starPoints.value[4*i+3]=.22+1.18*wave*wave
    }
  }else if(liquid){
    const state=die.userData.potion
    if(state)liquid.value.set(state.phase,state.slope,state.foam)
    else liquid.value.set(0,0,0)
  }else if(glowState){
    if(this.uniforms.contactState){
      const r=die.userData.response
      this.uniforms.contactState.value.set(r?.x??0,r?.y??0,r?.elapsed??4,r?.hit??0)
      this.uniforms.landingState.value.set(r?.landed??4,r?.critical??0,r?.turn??0,r?.speed??0)
    }
    const s=die.userData.radiance
    if(s)glowState.value.set(s.phase,s.power,s.strike)
    else glowState.value.set(0,.5,0)
  }else if(spill){
    const state=die.parent?.userData.radiance
    spill.value=state?.spill??1
    if(this.uniforms.phase)this.uniforms.phase.value=state?.phase??0
  }
  this.uniformsNeedUpdate=true
}

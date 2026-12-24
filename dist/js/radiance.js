// Per-die clocks keep matching dice independent even with one shared material.
// Times are in seconds. The simulation only reads motion, never writes to it.
export function createRadiance(id,index=0){
  const seed=(id*.61803398875)%1
  return {seed,clock:0,age:0,next:.28+(index%6)*.46+seed*.2,strike:seed*16,
    last:-10,boost:0,phase:0,power:0,spill:1}
}

export function energize(s,storm){
  s.boost=1
  // Avoid retriggering a flash that has just fired. Stagger the discharge
  // during the throw instead of flashing a whole group at the same time.
  if(storm&&s.age-s.last>1.6)s.next=Math.min(s.next,s.age+.2+.82*s.seed)
}

export function advanceRadiance(s,theme,dt,motion,fade=1){
  const storm=theme==='stormglass'
  if(!motion){
    s.phase=5*s.seed
    s.power=storm ? .58 : 0
    s.spill=1
    return
  }
  s.age+=dt
  s.boost*=Math.exp(-1.7*dt)
  s.clock+=dt*(1+s.boost*1.8)
  s.phase=s.clock+5*s.seed
  s.power=s.boost
  s.spill=1+.23*s.boost
  if(storm){
    if(fade===1&&s.age>=s.next){
      s.last=s.age
      s.strike=(s.strike+6.83)%31
      s.next=s.age+2.65+1.6*(.5+.5*Math.sin(s.strike*4.7))
    }
    // One quick stroke, then a softer afterglow in the surrounding cloud.
    if(fade===0)s.last=-10
    const elapsed=s.age-s.last
    s.power=fade*(.66*Math.exp(-elapsed*6)+.34*Math.exp(-elapsed*1.85))
    s.spill=.76+.86*s.power
  }else if(theme==='blood-moon'){
    // Share a two-beat pulse between the veins and their pool of light.
    const cycle=(s.phase*.8)%1
    const first=Math.max(0,1-Math.abs(cycle-.16)/.153)
    const second=Math.max(0,1-Math.abs(cycle-.395)/.129)
    s.power=fade*(first*first+.64*second*second+.043*(1+Math.sin(s.phase*3.4)))
    s.spill=.82+.39*s.power
  }else if(theme==='neon-light'){
    s.spill+=.08*Math.sin(s.phase*2.4)
  }else if(theme==='molten-core'||theme==='lava'){
    s.spill+=.17*Math.sin(s.phase*2.1)
  }else if(theme==='radioactive'){
    s.spill+=.24*Math.sin(s.phase*2.6)
  }else if(theme==='sunburst'){
    s.spill+=.18*Math.sin(s.phase*1.9)
  }
}

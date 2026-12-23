// Keep the final image sharp. Limit the transient fill cost on dense phone
// trays and oversized displays, then react only to sustained slow frames.
export function motionRatio(full,width,height,count){
  if(full<=1||!width||!height)return full
  const dense=count>=12&&Math.min(width,height)<=600
  const budget=Math.sqrt(1800000/(width*height))
  return Math.min(full,dense?1.5:2,Math.max(1,budget))
}

export function motionResolution(renderer,count=0){
  const full=renderer.getPixelRatio()
  let last,slow=0,ratio=full,adjusted=false

  function sample(now){
    if(adjusted||ratio<=1)return
    if(last===undefined){
      // The first draw follows layout, including the expanded shake area.
      // Resize here so the cleared backing buffer is repainted immediately.
      const canvas=renderer.domElement
      const initial=motionRatio(full,canvas?.clientWidth,canvas?.clientHeight,count)
      if(initial<full){
        ratio=initial
        renderer.setPixelRatio(ratio)
      }
    }
    const interval=now-last
    last=now
    slow=interval>36&&interval<1500?slow+1:0
    if(slow<3)return
    adjusted=true
    ratio=Math.max(1,Math.min(ratio*.75,interval>60?1:1.5))
    renderer.setPixelRatio(ratio)
  }

  function restore(){
    if(ratio!==full)renderer.setPixelRatio(full)
    ratio=full
    adjusted=false
    last=undefined
    slow=0
  }
  return {sample,restore}
}

// Sample only the throw. Ignore a single shader compilation stall or a tab
// returning from the background. Never resize more than once mid-throw.
export function motionResolution(renderer){
  const full=renderer.getPixelRatio()
  let last,slow=0,reduced=false

  function sample(now){
    if(reduced||full<=1)return
    const interval=now-last
    last=now
    slow=interval>36&&interval<1500?slow+1:0
    if(slow<3)return
    reduced=true
    renderer.setPixelRatio(Math.max(1,Math.min(full*.75,interval>60?1:1.5)))
  }

  function restore(){
    if(!reduced)return
    renderer.setPixelRatio(full)
    reduced=false
    last=undefined
    slow=0
  }
  return {sample,restore}
}

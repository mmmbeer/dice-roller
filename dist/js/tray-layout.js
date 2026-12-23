// Dice Box creates new contact materials and five new walls on every call.
// Keep the original bodies, contact table and solver state when only the bounds change.
export function reuseWalls(box){
  const create=box.makeWorldBox.bind(box)
  box.makeWorldBox=()=>{
    const walls=box.box_body
    if(!walls.desk)return create()
    const {containerWidth:x,containerHeight:y}=box.display
    walls.topWall.position.y=.93*y
    walls.bottomWall.position.y=-.93*y
    walls.leftWall.position.x=.93*x
    walls.rightWall.position.x=-.93*x
    for(const body of Object.values(walls))body.aabbNeedsUpdate=true
    box.world.broadphase.dirty=true
  }
}

export function layout(box,container,n){
  // Hidden or collapsing trays can report zero dimensions during navigation.
  const w=Math.max(1,container.clientWidth),h=Math.max(1,container.clientHeight)
  const cols=Math.min(n||1,Math.max(1,Math.round(Math.sqrt(n*w/h))))
  const rows=Math.ceil(n/cols)||1
  const scale=Math.min(w/(cols*152+50),h/(rows*152+50),Math.min(w,h)/435,1.52)
  const x=w/(2*scale),y=h/(2*scale)
  if(x!==box.display.containerWidth||y!==box.display.containerHeight||box.display.currentHeight!==h/2||box.display.currentWidth!==w/2){
    box.desk?.geometry.dispose()
    box.desk?.material.dispose()
    box.light?.shadow.dispose()
    box.setDimensions({x,y})
  }
  return {cols,rows,x,y}
}

export function switchArea(box,container,full){
  const stage=container.parentElement
  // Preserve the projected location of each die as the controls fade away or return.
  const before=container.getBoundingClientRect()
  const positions=box.diceList.map(d=>{
    const point=d.position.clone().project(box.camera)
    return {x:before.left+(1+point.x)*before.width/2,y:before.top+(1-point.y)*before.height/2}
  })
  stage.classList.toggle('shaking',full)
  if(!full)container.style.top=matchMedia('(max-height:610px)').matches?'46px':'100px'
  const bounds=layout(box,container,box.diceList.length)
  const rect=container.getBoundingClientRect()
  box.diceList.forEach((d,i)=>{
    const factor=1-d.position.z/box.camera.position.z
    d.position.x=((positions[i].x-rect.left)*2/rect.width-1)*bounds.x*factor
    d.position.y=(1-(positions[i].y-rect.top)*2/rect.height)*bounds.y*factor
  })
  return bounds
}

export function gridPosition(i,n,{cols,rows}){
  const row=Math.floor(i/cols),width=Math.min(cols,n-row*cols)
  return [(i%cols-(width-1)/2)*146,((rows-1)/2-row)*142]
}

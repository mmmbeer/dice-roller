import {THREE} from '../vendor/three.js?v=16c0398441ea'

// Bevels and adjacent triangles share vertex positions. Project each once.
const indices=new WeakMap()
function uniqueVertices(vertices){
  if(indices.has(vertices))return indices.get(vertices)
  const points=new Map()
  for(let i=0;i<vertices.count;i++){
    const key=vertices.getX(i)+','+vertices.getY(i)+','+vertices.getZ(i)
    points.set(key,i)
  }
  const result=[...points.values()]
  indices.set(vertices,result)
  return result
}

// Bounds and optional hit-test points use the same visible mesh in CSS pixels.
export function projectBounds(die,camera,w,h,points){
  const point=new THREE.Vector3(),vertices=die.geometry.getAttribute('position')
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
  die.updateMatrixWorld()
  for(const i of uniqueVertices(vertices)){
    point.fromBufferAttribute(vertices,i).applyMatrix4(die.matrixWorld).project(camera)
    const x=(point.x+1)*w/2,y=(1-point.y)*h/2
    left=Math.min(left,x)
    right=Math.max(right,x)
    top=Math.min(top,y)
    bottom=Math.max(bottom,y)
    points?.push([x,y])
  }
  return {left,top,width:right-left,height:bottom-top}
}

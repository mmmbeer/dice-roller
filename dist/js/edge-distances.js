import {THREE as T} from '../vendor/three.js?v=16c0398441ea'

// On a numbered face the closest other plane is a neighbor. Its signed
// distance is affine on that face, so the GPU can interpolate it exactly.
// Five slots cover a d12's pentagons. Fill unused slots with a distant plane.
export function addEdgeDistances(geometry,{planes,radius}){
  if(geometry.hasAttribute('edgeGaps'))return true
  const {position,normal}=geometry.attributes
  const gaps=new Float32Array(position.count*4).fill(2)
  const fifth=new Float32Array(position.count).fill(2)
  const point=i=>new T.Vector3().fromBufferAttribute(position,i).divideScalar(radius)
  for(const {start,count,materialIndex} of geometry.groups){
    if(!materialIndex)continue
    const axis=new T.Vector3().fromBufferAttribute(normal,start).normalize()
    const points=Array.from({length:count},(_,i)=>point(start+i))
    let slot=0
    for(const plane of planes){
      if(axis.dot(plane)>.98)continue
      // A neighbor approaches both endpoints of a seam. Planes touching
      // only a corner cannot determine the nearest edge on these shapes.
      const distances=points.map(p=>plane.w-p.dot(plane))
      const first=distances.findIndex(d=>d<.05)
      if(first<0||!points.some((p,i)=>distances[i]<.05&&p.distanceToSquared(points[first])>.0001))continue
      if(slot>=5)return false
      distances.forEach((d,i)=>{
        if(slot===4)fifth[start+i]=d
        else gaps[(start+i)*4+slot]=d
      })
      slot++
    }
    if(slot!==count/3+2)return false
  }
  geometry.setAttribute('edgeGaps',new T.BufferAttribute(gaps,4))
  geometry.setAttribute('fifthGap',new T.BufferAttribute(fifth,1))
  return true
}

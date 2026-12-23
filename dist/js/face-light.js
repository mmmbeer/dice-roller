import {THREE} from '../vendor/dice-runtime.js'

// Reproject the engraved digits from the original face UVs. This also follows
// faces swapped by the dice engine, and the three markings around a d4 apex.
export function faceStamp(die,side,value,camera,rect,stage){
  const face=side===100?value/10:side===10?value:value+1
  const geometry=die.geometry
  const {position,uv}=geometry.attributes
  const center=die.position.clone().project(camera)
  const radius=geometry.boundingSphere?.radius||68
  const half=Math.ceil(radius*rect.height/(2*Math.tan(camera.fov*Math.PI/360)*(camera.position.z-die.position.z-radius)))+4
  const size=half*2
  const canvas=document.createElement('canvas')
  const scale=Math.min(2,devicePixelRatio)
  canvas.width=canvas.height=Math.ceil(size*scale)
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.scale(scale,scale)
  ctx.fillStyle='white'
  ctx.fillRect(0,0,size,size)
  die.updateMatrixWorld()
  let left=size,right=0,top=size,bottom=0
  for(const {materialIndex:id,start,count} of geometry.groups){
    if(!id||(side===4?id===face:id!==face))continue
    const source=die.material[id]?.bumpMap?.image
    if(!source)continue
    for(let j=start;j<start+count;j+=3){
      const [a,b,c]=[j,j+1,j+2].map(i=>{
        const point=new THREE.Vector3().fromBufferAttribute(position,i).applyMatrix4(die.matrixWorld).project(camera)
        const x=half+(point.x-center.x)*rect.width/2
        const y=half-(point.y-center.y)*rect.height/2
        left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
        return {x,y,u:uv.getX(i),v:1-uv.getY(i)}
      })
      const u=b.u-a.u,v=b.v-a.v,s=c.u-a.u,t=c.v-a.v,det=u*t-v*s
      if(Math.abs(det)<1e-8)continue
      const x1=((b.x-a.x)*t-(c.x-a.x)*v)/det
      const y1=((b.y-a.y)*t-(c.y-a.y)*v)/det
      const x2=((c.x-a.x)*u-(b.x-a.x)*s)/det
      const y2=((c.y-a.y)*u-(b.y-a.y)*s)/det
      ctx.save()
      ctx.beginPath()
      ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y)
      ctx.closePath()
      ctx.clip()
      ctx.transform(x1,y1,x2,y2,a.x-x1*a.u-x2*a.v,a.y-y1*a.u-y2*a.v)
      ctx.drawImage(source,0,0,1,1)
      ctx.restore()
    }
  }
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height)
  const data=pixels.data
  for(let i=0;i<data.length;i+=4){
    const x=(i/4)%canvas.width/scale-half,y=Math.floor(i/4/canvas.width)/scale-half
    const apex=side===4&&x*x+y*y>half*half*.16
    data[i+3]=apex?0:Math.max(0,255-data[i]*1.5)
    data[i]=data[i+1]=data[i+2]=255
  }
  ctx.putImageData(pixels,0,0)
  const x=rect.left-stage.left+(1+center.x)*rect.width/2
  const y=rect.top-stage.top+(1-center.y)*rect.height/2
  return {canvas,size,left:x-half,top:y-half,
    x:side===4?x:x+(left+right)/2-half,y:side===4?y:y+(top+bottom)/2-half}
}

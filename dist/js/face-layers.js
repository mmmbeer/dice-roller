import {THREE as T} from '../vendor/three.js?v=16c0398441ea'

// One layer per used face, including the bevel. Keep the original UVs and
// groups for landing, the tally and the WebGL 1 renderer. Array layers clamp
// independently even when the factory's UVs extend past a face boundary.
function faceIndices(geometry){
  const ids=[0,...new Set(geometry.groups.map(g=>g.materialIndex).filter(Boolean))]
  if(!geometry.hasAttribute('faceLayer')){
    const values=new Float32Array(geometry.attributes.position.count)
    for(const {start,count,materialIndex} of geometry.groups){
      values.fill(ids.indexOf(materialIndex),start,start+count)
    }
    geometry.setAttribute('faceLayer',new T.BufferAttribute(values,1))
  }
  return ids
}

function pixels(canvas){
  return canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
}

// All procedural finishes use just the emboss mask and the green channel
// of the printed face. Patina additionally needs the full RGB texture.
export function faceLayers(geometry,materials,patina){
  const ids=faceIndices(geometry)
  const {width,height}=materials[0].map.image
  const channels=patina?4:2
  const data=new Uint8Array(width*height*ids.length*channels)
  let out=0
  for(const id of ids){
    const {map,bumpMap}=materials[id]
    const image=map.image,mask=bumpMap?.image
    if([image,mask].some(c=>c&&(c.width!==width||c.height!==height)))return null
    const rgb=pixels(image),ink=mask?pixels(mask):rgb
    for(let p=0;p<rgb.length;p+=4){
      data[out++]=ink[p]
      data[out++]=rgb[p+1]
      if(patina){
        data[out++]=rgb[p]
        data[out++]=rgb[p+2]
      }
    }
  }
  const texture=new T.DataArrayTexture(data,width,height,ids.length)
  texture.format=patina?T.RGBAFormat:T.RGFormat
  texture.generateMipmaps=true
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.magFilter=T.LinearFilter
  texture.needsUpdate=true
  return texture
}

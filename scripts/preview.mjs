// Run from the repository root using Node 24 with @napi-rs/canvas, sharp and the Cormorant Garamond font.
// This renders the actual game meshes and UV-mapped labels without a browser.
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {DiceBox,THREE} from '../dist/vendor/dice-runtime.js'
import {diceTheme,materialById} from '../dist/js/dice-materials.js'
import {faceUp} from '../dist/js/dice-landing.js'
import {resolveTray} from '../dist/js/trays.js'
const {createCanvas,Image,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas')
const scale=3,w=1200,h=630
const card=createCanvas(w*scale,h*scale)
const ctx=card.getContext('2d')
ctx.scale(scale,scale)
globalThis.document={
  querySelector:()=>({clientWidth:w,clientHeight:h}),
  createElement:()=>createCanvas(256,256)
}
globalThis.HTMLImageElement=Image
const box=new DiceBox('#diceCanvas',{baseScale:140,sounds:false})
const tray=resolveTray('match','amethyst')
const felt=ctx.createRadialGradient(798,290,36,690,325,705)
felt.addColorStop(0,'#754596')
felt.addColorStop(.42,tray.center)
felt.addColorStop(.8,tray.edge)
felt.addColorStop(1,'#130b20')
ctx.fillStyle=felt
ctx.fillRect(0,0,w,h)
let seed=703
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const surface=ctx.getImageData(0,0,card.width,card.height)
for(let i=0;i<surface.data.length;i+=4){
  const noise=(rand()+rand()-1)*12
  for(let j=0;j<3;j++)surface.data[i+j]+=noise
}
ctx.putImageData(surface,0,0)
const seal=await loadImage(Buffer.from(readFileSync('dist/seal.svg','utf8').replace('<svg ','<svg width="2220" height="2220" ')))
ctx.globalAlpha=.31
ctx.drawImage(seal,442,-80,790,790)
ctx.globalAlpha=1
function diamond(x,y,r,color){
  ctx.fillStyle=color
  ctx.beginPath()
  ctx.moveTo(x-r,y);ctx.lineTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r)
  ctx.closePath();ctx.fill()
}
for(let i=0;i<170;i++){
  const x=530+rand()*675,y=rand()*630
  const r=rand()**4*2.6+.45
  ctx.save()
  ctx.globalAlpha=rand()*.75+.18
  ctx.shadowBlur=r*5;ctx.shadowColor='#ffc65b'
  diamond(x,y,r,'#ffdd94')
  ctx.restore()
}
const center=307
const font='"Cormorant Garamond",Georgia,serif'
ctx.textAlign='center'
ctx.shadowColor='#0b0218'
ctx.shadowBlur=25
ctx.shadowOffsetY=10
ctx.fillStyle='#ffefcf'
ctx.font='bold 92px '+font
ctx.fillText('Adventurer’s',center,250,516)
const gold=ctx.createLinearGradient(0,260,0,393)
gold.addColorStop(0,'#fff7d8')
gold.addColorStop(.63,'#ffe19a')
gold.addColorStop(1,'#d8913b')
ctx.fillStyle=gold
ctx.font='bold 199px '+font
ctx.fillText('Dice',center,390)
ctx.shadowBlur=0;ctx.shadowOffsetY=0
for(const sign of [-1,1]){
  const rule=ctx.createLinearGradient(center,0,center+sign*185,0)
  rule.addColorStop(0,'#ffd589');rule.addColorStop(1,'#ffd58900')
  ctx.fillStyle=rule
  ctx.fillRect(center+sign*21,422,sign*164,1.5)
  diamond(center+sign*17,423,2.3,tray.trim)
}
diamond(center,423,7,'#ffda88')
ctx.fillStyle='#ffe6b4'
ctx.font='bold 21px sans-serif'
const label='3D DICE ROLLER'
const spaced=Array.from(label,ch=>ctx.measureText(ch).width+4.5)
let left=center-spaced.reduce((a,b)=>a+b)/2
Array.from(label).forEach((ch,i)=>{ctx.fillText(ch,left+spaced[i]/2,474);left+=spaced[i]})

// Build with g++ scripts/preview-gl.cpp -o ./preview-gl -lEGL -lGLESv2
// on Linux with Mesa and its development headers. No browser is required.
import {execFileSync} from 'node:child_process'
import {applyFinish} from '../dist/js/finishes.js'
const chunks=[]
function integers(...values){chunks.push(Buffer.from(new Int32Array(values).buffer))}
function floats(values){chunks.push(Buffer.from(new Float32Array(values).buffer))}
function shader(source){
  const bytes=Buffer.from(source)
  integers(bytes.length)
  chunks.push(bytes)
}
function texture(img){
  const size=img.width
  integers(size)
  const canvas=createCanvas(size,size)
  const c=canvas.getContext('2d')
  c.transform(1,0,0,-1,0,size)
  c.drawImage(img,0,0)
  chunks.push(Buffer.from(c.getImageData(0,0,size,size).data))
}
const V=THREE.Vector3
const camera=new THREE.OrthographicCamera(-w/2,w/2,h/2,-h/2,1,4000)
camera.position.z=2500
camera.updateMatrixWorld()
async function die(id,sides,x,y,r,angle,tiltX,tiltY){
  box.theme_customColorset=diceTheme(id)
  box.DiceFactory.materials_cache={}
  await box.loadTheme({})
  const mesh=box.DiceFactory.create('d'+sides,box.colorData)
  applyFinish(mesh,materialById(id))
  faceUp(mesh,sides,sides,angle)
  mesh.rotateOnWorldAxis(new V(1,0,0),tiltX)
  mesh.rotateOnWorldAxis(new V(0,1,0),tiltY)
  const g=mesh.geometry
  mesh.scale.setScalar(r/g.boundingSphere.radius)
  mesh.position.set(x-w/2,h/2-y,r)
  mesh.updateMatrixWorld()
  const modelView=new THREE.Matrix4().multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld)
  const {vertexShader,fragmentShader,defines,uniforms}=mesh.material[0]
  const preamble='precision highp float;\n'+Object.entries(defines).map(([k,v])=>'#define '+k+' '+v+'\n').join('')
  shader(preamble+`attribute vec3 position,normal;
    attribute vec2 uv;
    uniform mat4 projectionMatrix,modelViewMatrix;
    uniform mat3 normalMatrix;
  `+vertexShader)
  shader(preamble+fragmentShader)
  floats(camera.projectionMatrix.elements)
  floats(modelView.elements)
  floats(new THREE.Matrix3().getNormalMatrix(modelView).elements)
  floats([uniforms.radius.value,...uniforms.tint.value.toArray()])
  integers(uniforms.planes.value.length)
  floats(uniforms.planes.value.flatMap(p=>p.toArray()))
  integers(g.attributes.position.count)
  for(const attr of ['position','normal','uv'])floats(g.attributes[attr].array)
  const visible=g.groups.filter(({start,count})=>{
    for(let i=start;i<start+count;i+=3){
      if(new V().fromBufferAttribute(g.attributes.normal,i).applyQuaternion(mesh.quaternion).z>0)return true
    }
    return false
  })
  integers(visible.length)
  for(const {start,count,materialIndex} of visible){
    const m=mesh.material[materialIndex]
    integers(start,count,m.uniforms.bevel.value)
    texture(m.uniforms.faceMap.value.image)
    texture(m.uniforms.labelMap.value.image)
  }
  ctx.save()
  ctx.translate(x+r*.08,y+r*.39)
  ctx.scale(1,.82)
  const shade=ctx.createRadialGradient(0,0,r*.22,0,0,r*1.31)
  shade.addColorStop(0,'#080316f9')
  shade.addColorStop(.42,'#080316cb')
  shade.addColorStop(1,'#08031600')
  ctx.fillStyle=shade;ctx.fillRect(-r*2,-r*2,r*4,r*4)
  ctx.restore()
}
integers(card.width,card.height,3)
await die('emerald',6,1028,190,132,.29,-.42,-.49)
await die('ruby',8,1034,449,145,-.24,-.04,-.16)
await die('amethyst',20,777,310,207,.105,.06,-.045)
const frame=ctx.getImageData(0,0,card.width,card.height)
const rgba=execFileSync(process.env.PREVIEW_GL||"./preview-gl",[],{
  env:{...process.env,EGL_PLATFORM:'surfaceless'},
  input:Buffer.concat(chunks),maxBuffer:frame.data.length*2
})
if(rgba.length!==frame.data.length)throw Error('Incomplete render')
for(let y=0;y<card.height;y++){
  let src=(card.height-y-1)*card.width*4
  for(let x=0;x<card.width;x++,src+=4){
    const dest=(y*card.width+x)*4
    const through=1-rgba[src+3]/255
    for(let c=0;c<3;c++)frame.data[dest+c]=rgba[src+c]+through*frame.data[dest+c]
  }
}
const sharp=createRequire(import.meta.url)('sharp')
await sharp(frame.data,{raw:{width:card.width,height:card.height,channels:4}})
  .resize(w,h).jpeg({quality:90,chromaSubsampling:'4:4:4'}).toFile('dist/assets/adventurers-dice-gems.jpg')

// One-time migration of the pinned esbuild output. See PERFORMANCE.md for regeneration.
// Keep the complete Three r143 module so Dice Box and Nebula share the same classes.
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'

import {strengthenLabels} from './label-contrast.mjs'
const source=readFileSync(0,'utf8')
if(createHash('sha256').update(source).digest('hex')!=='a8b12f6f2c187ee45635c628eddfa3d0ec1fb44a23453798cdfaf32b6792fe29'){
  throw Error('Expected the original dice-runtime.js from 6699f78 on stdin')
}
function write(name,content){
  if(name==='dice-box')content=strengthenLabels(content)
  const file=new URL('../dist/vendor/'+name+'.js',import.meta.url)
  writeFileSync(file,content.trim()+'\n')
}
function at(anchor){
  const index=source.indexOf(anchor)
  if(index<0)throw Error('Missing module boundary '+anchor)
  return index
}
const cannon=at('var ss=class r{constructor(e){e===void 0&&(e=[0,0,0,0,0,0,0,0,0]')
const box=at(',cc=class{constructor(e){typeof e=="object"')
const three=at('var s_={};eb(s_,')
const nebula=at('var qR=Object.create,A_=Object.defineProperty')
const physics='zd,R,no,Vd,qs,rc,Ws,We,Vs'
write('cannon',source.slice(cannon,box)+';\nexport{'+physics+'}')
const bindings={
  Ai:'Mesh',ie:'Vector3',tt:'Color',Sd:'MeshStandardMaterial',Ed:'MeshPhongMaterial',
  Li:'Texture',tc:'CanvasTexture',wd:'CylinderGeometry',rn:'BufferGeometry',
  Ft:'Float32BufferAttribute',Ys:'Sphere',nt:'Vector2',bd:'Scene',u0:'WebGLRenderer',
  $t:'PerspectiveCamera',Pd:'SpotLight',Td:'HemisphereLight',Md:'ShadowMaterial',Ql:'PlaneGeometry'
}
write('dice-box',`import {THREE} from './three.js'
import {${physics}} from './cannon.js'
const {${Object.entries(bindings).map(([id,name])=>name+':'+id)}}=THREE
${source.slice(at('var tb=Object.defineProperty'),at('var qd="143"'))}
var ${source.slice(box+1,three)}
export {Wd as DiceBox}`)

// Shader strings account for most lines in the generated library. Keep whole GLSL
// programs and their original whitespace, grouped by ShaderChunk responsibility.
const sections=[
  ['common','TT'],['environment','XT'],['diffuse','dA'],['lighting','_A'],['surface','SA'],
  ['shadows','iC'],['basic','MC'],['lambert','OC'],['materials','HC'],[null,'Ke']
]
const shaderIndex=source.slice(at(',Ke={alphamap_fragment:')+5).split('}')[0]
const ids=shaderIndex.split(',').map(entry=>entry.split(':')[1])
let imports=''
for(let i=0;i<sections.length-1;i++){
  const [name,first]=sections[i],next=sections[i+1][1]
  const chunk=source.slice(at(','+first+'=')+1,at(','+next+'='))
  const names=ids.filter(id=>chunk.startsWith(id+'=')||chunk.includes(','+id+'='))
  write('glsl-'+name,'var '+chunk+';\nexport{'+names+'}')
  imports+="import {"+names+"} from './glsl-"+name+".js'\n"
}
write('three',imports+source.slice(0,at('var tb=Object.defineProperty'))+
  source.slice(three,at(',TT='))+';var '+source.slice(at(',Ke={alphamap_fragment:')+1,nebula)+
  '\nexport {s_ as THREE}')
write('nebula',`import {THREE} from './three.js'
const {Vector3:k,Euler:Gn,AdditiveBlending:ya,CustomBlending:su,MultiplyBlending:bo,
  NoBlending:Ji,NormalBlending:Bn,SubtractiveBlending:yo}=THREE
${source.slice(nebula).replace('Wd as DiceBox,','').replace('s_ as THREE,','')}`)
write('dice-runtime',`export {THREE} from './three.js'
export {DiceBox} from './dice-box.js'`)

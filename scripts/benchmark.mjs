// Compare against a previous checkout via node scripts/benchmark.mjs /path/to/checkout
import {readFileSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {gzipSync} from 'node:zlib'
import {pathToFileURL} from 'node:url'
import {performance} from 'node:perf_hooks'

function moduleSizes(root,optional){
  const seen=new Set()
  let bytes=0,gzip=0
  function visit(file){
    if(seen.has(file))return
    seen.add(file)
    const source=readFileSync(file,'utf8')
    bytes+=Buffer.byteLength(source)
    gzip+=gzipSync(source).length
    for(const [,dynamic,path] of source.matchAll(/\b(?:from\s*|(import)\s*\(\s*)['"](\.\.?\/[\w./-]+\.js)/g)){
      if(!dynamic||optional)visit(resolve(dirname(file),path))
    }
  }
  visit(resolve(root,'dist/js/app.js'))
  return {files:seen.size,bytes,gzip}
}

function median(action,iterations){
  for(let i=0;i<10;i++)action()
  const times=[]
  for(let pass=0;pass<11;pass++){
    const start=performance.now()
    for(let i=0;i<iterations;i++)action()
    times.push((performance.now()-start)/iterations)
  }
  return Number(times.sort((a,b)=>a-b)[5].toFixed(4))
}

async function measure(root){
  const {types,generate}=await import(pathToFileURL(resolve(root,'dist/js/roll.js')))
  const counts=Object.fromEntries(types.map(side=>[side,9999]))
  console.log(root,{
    initial:moduleSizes(root,false),
    all:moduleSizes(root,true),
    preview69993ms:median(()=>generate(counts,true),100),
    roll69993ms:median(()=>generate(counts,false),30)
  })
}
for(const root of [...process.argv.slice(2),process.cwd()])await measure(root)

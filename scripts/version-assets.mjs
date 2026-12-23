// Run node scripts/version-assets.mjs before publishing. Resolve dependencies
// first so a change in a nested module also updates the entry point URL.
import {createHash} from 'node:crypto'
import {readFileSync,renameSync,writeFileSync} from 'node:fs'
import {dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../dist/',import.meta.url))
const versions=new Map()
const active=new Set()
const entry=/(\b(?:href|src)=")(js\/app\.js|vendor\/[\w.-]+\.js|tray(?:\.[a-f0-9]{12})?\.css)(?:\?v=[\w.-]+)?(?=")/g
const dependency=/(\b(?:from\s*|import\s*\(\s*)['"])((?:\.\/|\.\.\/vendor\/)[\w.-]+\.js)(?:\?v=[\w.-]+)?(?=['"])/g

function version(file){
  if(versions.has(file))return versions.get(file)
  if(active.has(file))throw new Error('Circular module import in '+file)
  active.add(file)
  const source=readFileSync(file,'utf8')
  const links=file.endsWith('.html')?entry:dependency
  const content=source.replace(links,(_,prefix,path)=>{
    const target=resolve(dirname(file),path)
    const digest=version(target)
    // Some caches ignore query strings on stylesheets.
    if(path.endsWith('.css')){
      const name='tray.'+digest+'.css'
      if(name!==path&&!process.argv.includes('--check'))renameSync(target,resolve(root,name))
      return prefix+name
    }
    return prefix+path+'?v='+digest
  })
  if(source!==content){
    if(process.argv.includes('--check'))throw new Error('Run node scripts/version-assets.mjs to update '+file)
    writeFileSync(file,content)
  }
  const hash=createHash('sha256').update(content).digest('hex').slice(0,12)
  versions.set(file,hash)
  active.delete(file)
  return hash
}
version(resolve(root,'index.html'))
version(resolve(root,'vendor/dice-runtime.js'))

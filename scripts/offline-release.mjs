import {createHash} from 'node:crypto'
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'

// Include every runtime asset, even textures and effects loaded on demand.
export function offlineRelease(output,script){
  const worker=readFileSync(new URL('./offline-worker.js',import.meta.url),'utf8')
  const files=readdirSync(output,{recursive:true})
    .filter(path=>/\.(js|css|webmanifest|png|webp|svg|mp3)$/.test(path))
    .filter(path=>!['js/app.js','js/app.100c286bdb4f.js','sw.js'].includes(path))
    .sort()
  const hash=createHash('sha256').update(worker)
  for(const path of ['index.html',...files])hash.update(path).update(readFileSync(resolve(output,path)))
  const cache='adventurers-dice-'+hash.digest('hex').slice(0,16)
  const config={CACHE:cache,ENTRY:script,FILES:files.map(path=>'/'+path)}
  const header=Object.entries(config).map(([name,value])=>'const '+name+'='+JSON.stringify(value)).join('\n')
  writeFileSync(resolve(output,'sw.js'),header+'\n'+worker)
}

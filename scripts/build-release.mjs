import {offlineRelease} from './offline-release.mjs'
// Keep the editable modules in dist/. Use content-addressed bundles for
// publication so caches cannot combine files from different releases.
import {build} from 'esbuild'
import {cpSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {basename,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {gzipSync} from 'node:zlib'

const root=fileURLToPath(new URL('../',import.meta.url))
const output=resolve(root,'build')
const source=resolve(root,'dist')
const {metafile,outputFiles}=await build({
  absWorkingDir:root,
  entryPoints:['dist/js/app.js'],
  bundle:true,format:'esm',splitting:true,platform:'browser',target:'es2020',
  minifyWhitespace:true,legalComments:'inline',
  entryNames:'[name]-[hash]',chunkNames:'[name]-[hash]',
  outdir:'build/js',metafile:true,write:false
})

const outputs=Object.entries(metafile.outputs)
const [entry,info]=outputs.find(([,file])=>file.entryPoint==='dist/js/app.js')
const script='js/'+basename(entry)
const preload=info.imports.filter(i=>i.kind==='import-statement')
  .map(i=>'<link rel="modulepreload" href="js/'+basename(i.path)+'">').join('\n')
const html=readFileSync(resolve(source,'index.html'),'utf8')
  .replace(/<link rel="modulepreload" [^>]*>\n/g,'')
  .replace(/<script type="module" src="js\/app\.js[^"]*"><\/script>/,
    preload+'\n<script type="module" src="'+script+'"></script>')
if(!html.includes('src="'+script+'"'))throw Error('Missing app entry in index.html')
rmSync(output,{recursive:true,force:true})
cpSync(source,output,{recursive:true,filter:path=>!path.endsWith('.js')})
writeFileSync(resolve(output,'index.html'),html)
for(const file of outputFiles){
  writeFileSync(file.path,file.contents)
  console.log(basename(file.path),file.contents.length,'bytes,',gzipSync(file.contents).length,'gzip')
}
// Keep the previous HTML entry points usable during the cache transition.
for(const old of ['app.js','app.100c286bdb4f.js']){
  writeFileSync(resolve(output,'js',old),"import './"+basename(entry)+"'\n")
}
offlineRelease(output,script)

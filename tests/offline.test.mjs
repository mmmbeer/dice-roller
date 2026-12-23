import test from 'node:test'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {mkdtempSync,readFileSync,rmSync,writeFileSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {offlineRelease} from '../scripts/offline-release.mjs'
import {themeHint} from '../dist/js/theme-hint.js'

const origin='https://dice.example'
const entry='js/app-HASH.js'
function build(t){
  const tmp=mkdtempSync(join(tmpdir(),'roller-offline-'))
  t.after(()=>rmSync(tmp,{recursive:true,force:true}))
  mkdirSync(join(tmp,'js'))
  const files={'index.html':'<script src="'+entry+'"></script>',[entry]:'app',
    'js/dice-particles-HASH.js':'particles','icon.png':'icon','sound.mp3':'bank',
    'tray.css':'styles','site.webmanifest':'manifest','art.svg':'inlay','ice.webp':'texture'}
  for(const [path,body] of Object.entries(files))writeFileSync(join(tmp,path),body)
  offlineRelease(tmp,entry)
  return {files,worker:readFileSync(join(tmp,'sw.js'),'utf8')}
}

function harness(worker,files){
  const handlers={},storage=new Map([['adventurers-dice-old',new Map()],['another-app',new Map()]])
  const caches={
    async open(name){
      if(!storage.has(name))storage.set(name,new Map())
      const cache=storage.get(name)
      return {
        async addAll(requests){
          for(const request of requests)cache.set(new URL(request.url).pathname,await fetch(request))
        },
        async match(path){return cache.get(path)?.clone()},
        async put(path,response){cache.set(path,response)}
      }
    },
    async keys(){return [...storage.keys()]},
    async delete(name){storage.delete(name)}
  }
  let online=true,claimed=false
  async function fetch(request){
    const url=new URL(request.url||request,origin)
    const body=files[url.pathname.slice(1)||'index.html']
    if(!online||!body)throw Error('Missing '+url.pathname)
    return new Response(body)
  }
  const self={location:{origin},clients:{claim(){claimed=true}},addEventListener(name,handler){handlers[name]=handler}}
  runInNewContext(worker,{self,caches,URL,Request,fetch})
  function send(name,props={}){
    let result
    handlers[name]({waitUntil:p=>result=p,respondWith:p=>result=p,...props})
    return result
  }
  return {storage,send,claimed:()=>claimed,disconnect:()=>online=false,
    request:(path,mode='cors',method='GET')=>send('fetch',{request:{url:new URL(path,origin).href,mode,method}})}
}

test('A cold offline launch restores presets, artwork, sound and optional effects',async t=>{
  const {worker,files}=build(t)
  const app=harness(worker,files)
  await app.send('install')
  assert.ok(app.storage.has('adventurers-dice-old'))
  await app.send('activate')
  assert.ok(app.claimed())
  assert.ok(!app.storage.has('adventurers-dice-old'))
  assert.ok(app.storage.has('another-app'))
  app.disconnect()
  for(const path of ['/','/?d6=6&d20=1','/index.html?d100=2']){
    assert.equal(await (await app.request(path,'navigate')).text(),files['index.html'])
  }
  for(const [path,body] of Object.entries(files)){
    if(path!=='index.html')assert.equal(await (await app.request('/'+path)).text(),body)
  }
  for(const path of ['https://elsewhere.example/ice.webp','/unknown','/sw.js','/tray.css?unrelated=1']){
    assert.equal(app.request(path),undefined)
  }
  assert.equal(app.request('/tray.css','cors','POST'),undefined)
  assert.equal(app.request('/other','navigate'),undefined)
})

test('Incomplete builds and stale shell responses never replace working caches',async t=>{
  const {worker,files}=build(t)
  for(const change of [{'ice.webp':null},{'index.html':'previous'}]){
    const app=harness(worker,{...files,...change})
    await assert.rejects(app.send('install'))
    assert.deepEqual([...app.storage.keys()],['adventurers-dice-old','another-app'])
    assert.ok(!app.claimed())
  }
})

test('Manifest requests full screen with standalone fallback and install icons',()=>{
  const manifest=JSON.parse(readFileSync('dist/site.webmanifest','utf8'))
  assert.equal(manifest.start_url,'/')
  assert.equal(manifest.scope,'/')
  assert.equal(manifest.display,'fullscreen')
  assert.deepEqual(manifest.display_override,['fullscreen','standalone'])
  for(const size of ['192x192','512x512'])assert.ok(manifest.icons.some(icon=>icon.sizes===size))
})

test('Themes glimmers once after six idle seconds, avoiding busy, hidden and reduced motion states',t=>{
  const listeners={}
  const motion={matches:false,addEventListener:(name,fn)=>listeners.motion=fn}
  const classes=new Set()
  let expanded=false,open=false
  const button={classList:{add:key=>classes.add(key),remove:key=>classes.delete(key)},getAttribute:()=>String(expanded)}
  t.mock.timers.enable({apis:['setTimeout']})
  let now=0
  t.mock.method(performance,'now',()=>now)
  globalThis.document={hidden:false,addEventListener:(name,fn)=>listeners[name]=fn,querySelector:()=>open}
  globalThis.matchMedia=()=>motion
  t.after(()=>{delete globalThis.document;delete globalThis.matchMedia})
  const reset=themeHint(button)
  function tick(ms){now+=ms;t.mock.timers.tick(ms)}
  tick(5000)
  listeners.pointermove()
  tick(5999)
  assert.equal(classes.size,0)
  tick(1)
  assert.ok(classes.has('glimmer'))
  listeners.pointerdown()
  assert.equal(classes.size,0)
  for(const state of ['motion','expanded','dialog','hidden','busy']){
    motion.matches=state==='motion'
    expanded=state==='expanded'
    open=state==='dialog'
    document.hidden=state==='hidden'
    button.disabled=state==='busy'
    reset()
    tick(6100)
    assert.equal(classes.size,0,state)
  }
  button.disabled=false
  reset()
  tick(6000)
  assert.ok(classes.has('glimmer'))
})

test('Mobile fullscreen follows the real document state, including an external exit',async t=>{
  const {setupAppMode}=await import('../dist/js/app-mode.js')
  const elements={},listeners={}
  const get=id=>elements[id]??={classList:{toggle(){}},setAttribute(k,v){this[k]=v}}
  globalThis.window={addEventListener(){}}
  globalThis.matchMedia=query=>({matches:query.includes('coarse'),addEventListener(){}})
  globalThis.document={
    readyState:'loading',fullscreenEnabled:true,getElementById:get,
    addEventListener:(name,listener)=>listeners[name]=listener,
    documentElement:{requestFullscreen(){document.fullscreenElement=this}},
    exitFullscreen(){document.fullscreenElement=null}
  }
  t.after(()=>{delete globalThis.window;delete globalThis.matchMedia;delete globalThis.document})
  setupAppMode()
  const button=get('fullscreen')
  assert.equal(button.hidden,false)
  await button.onclick()
  assert.equal(document.fullscreenElement,document.documentElement)
  assert.equal(button['aria-label'],'Exit fullscreen')
  await button.onclick()
  assert.equal(document.fullscreenElement,null)
  await button.onclick()
  document.exitFullscreen()
  listeners.fullscreenchange()
  assert.equal(button['aria-label'],'Enter fullscreen')
})

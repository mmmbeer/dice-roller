import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {urlCounts} from '../dist/js/roll.js'

const root='https://dice.dndadventurerslog.com/'
const file=path=>new URL('../dist/'+path.replace(/^\//,''),import.meta.url)
const read=path=>readFileSync(file(path),'utf8')
const page=read('index.html')
const meta=Object.fromEntries([...page.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]+)"/g)].map(([,key,value])=>[key,value]))
const graph=JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph']
test('The roller and all presets share one canonical, indexable URL',()=>{
  assert.deepEqual([...page.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map(m=>m[1]),[root])
  assert.equal(meta['og:url'],root)
  assert.ok(meta.description.includes('d20'))
  assert.match(meta.robots,/max-image-preview:large/)
  assert.ok(read('robots.txt').includes('Sitemap: '+root+'sitemap.xml'))
  assert.deepEqual([...read('sitemap.xml').matchAll(/<loc>(.+?)<\/loc>/g)].map(m=>m[1]),[root])
  for(const type of ['WebSite','WebPage','WebApplication'])assert.equal(graph.find(x=>x['@type']===type).url,root)
})
test('Share cards reference the same real JPEG and publish correct dimensions',()=>{
  const url=meta['og:image']
  assert.equal(meta['twitter:image'],url)
  assert.equal(meta['twitter:card'],'summary_large_image')
  assert.equal(meta['twitter:image:alt'],meta['og:image:alt'])
  assert.equal(graph.find(x=>x['@type']==='ImageObject').url,url)
  assert.ok(read('sitemap.xml').includes('<image:loc>'+url+'</image:loc>'))
  assert.ok(url.startsWith(root))
  const jpg=readFileSync(file(new URL(url).pathname))
  assert.equal(jpg.readUInt16BE(0),0xffd8)
  const start=jpg.indexOf(Buffer.from([255,192]))
  assert.ok(start>0)
  assert.equal(jpg.readUInt16BE(start+5),Number(meta['og:image:height']))
  assert.equal(jpg.readUInt16BE(start+7),Number(meta['og:image:width']))
  assert.ok(jpg.length<500000)
})
test('The return link, help text, presets and icons work without a crawler running JS',()=>{
  assert.match(page,/<nav[^>]*>[\s\S]*?<a href="https:\/\/dndadventurerslog\.com\/">Adventurer’s Log/)
  assert.equal(page.match(/<h1>/g).length,1)
  assert.match(page,/free 3D dice roller for D&amp;D/)
  const examples=[...page.matchAll(/href="\/(\?d\d+=\d+)"/g)]
  assert.ok(examples.length>=3)
  for(const [,query] of examples)assert.ok(urlCounts(query).counts&&!urlCounts(query).invalid)
  for(const [,path] of page.matchAll(/<link [^>]*href="(\/[^"]+)"/g))assert.ok(existsSync(file(path)),path)
  for(const icon of JSON.parse(read('site.webmanifest')).icons){
    const png=readFileSync(file(icon.src))
    assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),icon.sizes)
  }
})

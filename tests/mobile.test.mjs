import test from 'node:test'
import assert from 'node:assert/strict'
import {setupShake} from '../dist/js/shake.js'
import {themeHint} from '../dist/js/theme-hint.js'
import {setupAppMode} from '../dist/js/app-mode.js'

function phone(t,{permission,touch=true,preferred=true}={}){
  t.mock.timers.enable({apis:['setTimeout']})
  let now=1,observer,requests=0,enters=0,rolls=0,saved
  t.mock.method(performance,'now',()=>now)
  const handlers={},events={},elements={}
  const get=id=>elements[id]??={hidden:true,classes:new Set(),
    classList:{add:c=>get(id).classes.add(c),remove:c=>get(id).classes.delete(c),toggle(){}},
    setAttribute(name,v){this[name]=v},getAttribute(name){return this[name]}}
  const globals={
    window:{isSecureContext:true,screen:{orientation:{angle:0}},
      DeviceMotionEvent:permission?{requestPermission(){requests++;return Promise.resolve(permission)}}:{},
      addEventListener(name,fn){events[name]=fn},removeEventListener(name){delete events[name]}},
    navigator:{maxTouchPoints:touch?1:0,userActivation:{isActive:false},userAgent:''},
    document:{hidden:false,readyState:'loading',getElementById:get,querySelector:()=>null,querySelectorAll:()=>[],
      addEventListener(name,fn){(handlers[name]??=[]).push(fn)},fullscreenEnabled:true,
      documentElement:{requestFullscreen(){enters++;document.fullscreenElement=this}},
      exitFullscreen(){document.fullscreenElement=null}},
    matchMedia:q=>({matches:touch&&q.includes('coarse'),addEventListener(){}}),
    MutationObserver:class{constructor(fn){observer=fn}observe(){}}
  }
  for(const [name,value] of Object.entries(globals)){
    const old=Object.getOwnPropertyDescriptor(globalThis,name)
    Object.defineProperty(globalThis,name,{value,configurable:true})
    t.after(()=>{if(old)Object.defineProperty(globalThis,name,old);else delete globalThis[name]})
  }
  const button=get('shake'),rollButton=get('roll'),picker=get('picker')
  const controller=setupShake({button,rollButton,picker,preferred,notice:get('motionNotice'),
    canRoll:()=>!rollButton.disabled,remember:v=>saved=v,roll:async()=>rolls++,nudge(){}})
  function tick(dt){now+=dt;t.mock.timers.tick(dt)}
  return {get,button,picker,rollButton,controller,events,observer,tick,
    fire(name){handlers[name]?.forEach(fn=>fn())},
    motion(x){events.devicemotion({acceleration:{x,y:0,z:0}})},
    state:()=>({requests,enters,rolls,saved})}
}

test('Default shake starts without a tap when allowed, pauses when covered and remembers opt-out',async t=>{
  const p=phone(t)
  assert.equal(p.button['aria-pressed'],'true')
  assert.equal(p.controller.ready(),false)
  p.motion(0)
  assert.equal(p.controller.ready(),true)
  for(const x of [19,-18,20]){p.tick(100);p.motion(x)}
  assert.equal(p.state().rolls,1)
  document.hidden=true
  p.fire('visibilitychange')
  assert.equal(p.events.devicemotion,undefined)
  document.hidden=false
  p.fire('visibilitychange')
  p.picker.hidden=false
  p.observer()
  assert.equal(p.events.devicemotion,undefined)
  p.picker.hidden=true
  p.observer()
  p.rollButton.disabled=true
  p.observer()
  assert.equal(p.events.devicemotion,undefined)
  p.rollButton.disabled=false
  p.observer()
  assert.ok(p.events.devicemotion)
  await p.button.onclick()
  assert.equal(p.state().saved,false)
  assert.equal(p.events.devicemotion,undefined)
  p.controller.firstRoll()
  assert.equal(p.events.devicemotion,undefined)
})

test('Shake permission is requested once on the first roll, never during setup',async t=>{
  const p=phone(t,{permission:'granted'})
  assert.equal(p.state().requests,0)
  await p.controller.firstRoll()
  await p.controller.firstRoll()
  assert.equal(p.state().requests,1)
  p.motion(0)
  assert.equal(p.controller.ready(),true)
})

test('Denying access leaves tap rolls available without another prompt',async t=>{
  const p=phone(t,{permission:'denied'})
  await p.controller.firstRoll()
  await p.controller.firstRoll()
  assert.equal(p.state().requests,1)
  assert.equal(p.state().saved,false)
  assert.equal(p.events.devicemotion,undefined)
  assert.equal(p.controller.ready(),false)
})

test('A saved off setting wins over the mobile default',async t=>{
  const p=phone(t,{preferred:false})
  p.controller.firstRoll()
  assert.equal(p.events.devicemotion,undefined)
  await p.button.onclick()
  assert.ok(p.events.devicemotion)
  assert.equal(p.state().saved,true)
})

test('The hint runs after 3.5 seconds only with motion data, then Themes glimmers once',t=>{
  const p=phone(t)
  const theme=p.get('theme'),hint=p.get('shakeHint')
  themeHint(theme,hint,p.controller.ready)
  p.tick(3500)
  assert.equal(hint.classes.size,0)
  p.motion(0)
  p.fire('pointerdown')
  p.tick(3499)
  assert.equal(hint.classes.size,0)
  p.tick(1)
  assert.ok(hint.classes.has('show'))
  assert.equal(theme.classes.size,0)
  p.tick(2500)
  assert.ok(theme.classes.has('glimmer'))
  p.fire('pointerdown')
  assert.equal(hint.classes.size,0)
  p.button.onclick()
  p.tick(3500)
  assert.equal(hint.classes.size,0)
})

test('First eligible roll enters fullscreen and a manual exit persists through later rolls',async t=>{
  const p=phone(t)
  const enter=setupAppMode()
  await enter(true)
  assert.equal(p.state().enters,0)
  navigator.userActivation.isActive=true
  await enter(false)
  assert.equal(p.state().enters,1)
  await p.get('fullscreen').onclick()
  await enter(false)
  assert.equal(document.fullscreenElement,null)
  assert.equal(p.state().enters,1)
})

test('Desktop rolls leave fullscreen and motion off',async t=>{
  const p=phone(t,{touch:false})
  const enter=setupAppMode()
  await enter(false)
  assert.equal(p.state().enters,0)
  assert.equal(p.controller,undefined)
})

test('A rejected fullscreen request leaves the manual control available and does not retry on each tap',async t=>{
  const p=phone(t)
  let calls=0
  document.documentElement.requestFullscreen=async()=>{calls++;throw Error('Denied')}
  const enter=setupAppMode()
  await enter(false)
  await enter(false)
  assert.equal(calls,1)
  assert.equal(p.get('fullscreen').hidden,false)
})

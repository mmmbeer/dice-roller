import {createTrayLights} from './tray-lights.js?v=fc26e94b4d1d'
import {interiorMotion} from './interior-motion.js?v=06e6fad9616f'
import {motionResolution} from './motion-resolution.js?v=36158f8d8f4a'
import {DiceBox} from '../vendor/dice-box.js?v=9f6a89edb441'
import {diceTheme,materialById} from './dice-materials.js?v=67369d69ef53'
import {dieControls} from './die-controls.js?v=868085b91dfc'
import {faceStamp} from './face-light.js?v=8d232088dcfc'
import {simulateThrow} from './throw-physics.js?v=61a8ffdffcb6'
import {limitFaceTextures,syncDice,prepareBodies,refreshMaterials} from './dice-pool.js?v=eb543ba17018'
import {layout,switchArea,gridPosition,reuseWalls} from './tray-layout.js?v=a1e97983120d'
import {faceUp,landingFace,groupTargets,individualTarget,settleDice} from './dice-landing.js?v=870100fe1ed1'

const reduced=globalThis.matchMedia?.('(prefers-reduced-motion:reduce)')

function createBox(theme){
  const box=new DiceBox('#diceCanvas',{
    assetPath:new URL('./assets/dice/',document.baseURI).href,
    framerate:1/60,sounds:false,shadows:true,theme_surface:'green-felt',
    theme_customColorset:diceTheme(theme),theme_colorset:'custom',
    theme_texture:theme.texture,theme_material:theme.surface,
    gravity_multiplier:320,light_intensity:.91,baseScale:60,strength:1.7,iterationLimit:240
  })
  box.resizeWorld=()=>{}
  reuseWalls(box)
  limitFaceTextures(box.DiceFactory)
  return box
}

export function createDiceTray(container,theme,select){
  let appearance=materialById(theme),current,disabled=false,rolling=false
  const box=createBox(appearance)
  const stage=container.parentElement
  const controls=dieControls(container,box,select)
  const interiors=interiorMotion(box,reduced,()=>render(false),document.getElementById('picker'))
  // Particles can outlive the throw. Reuse the final shadow map for
  // those frames and for changes that only recolor the same meshes.
  function render(moved=true){
    const renderer=box.renderer
    renderer.shadowMap.autoUpdate=false
    if(moved)renderer.shadowMap.needsUpdate=true
    interiors.update(appearance.id,rolling||!!particles?.system)
    box.trayLights?.update(box.diceList,appearance,moved)
    renderer.render(box.scene,box.camera)
  }
  let motion,particles,loading
  function loadEffects(){
    if(!appearance.effect||reduced.matches)return
    return loading??=import('./dice-particles.js?v=0eb098f9567e')
      .then(module=>{particles=module.createDiceParticleSystem(box)})
      .catch(error=>console.warn('Particles unavailable',error))
  }
  let work=box.initialize().then(()=>{
    box.renderer.setPixelRatio(Math.min(devicePixelRatio,2))
    if(box.renderer.capabilities.isWebGL2)box.trayLights=createTrayLights(box.scene)
    container.dataset.renderer='webgl'
    loadEffects()
  })
  function frame(time){
    particles?.tick(time)
    render()
  }
  function arrange(){
    const dice=current.dice
    const bounds=layout(box,container,dice.length)
    const spread=dice.length===3&&bounds.x>bounds.y*1.15&&bounds.x>232
    const spots=spread?[[-158,48],[142,22],[-6,-81]]:null
    syncDice(box,dice,appearance)
    dice.forEach(({sides,value},i)=>{
      const die=box.diceList[i]
      const [x,y]=spots?.[i]||gridPosition(i,dice.length,bounds)
      die.position.set(x,y,0)
      faceUp(die,sides,value,[.31,-.25,.12,-.45][i%4])
    })
    interiors.wake()
    render()
    controls.draw(current,disabled)
  }
  function present(result,busy,preview){
    current=result
    disabled=busy
    if(preview){
      for(const die of box.diceList)delete die.userData.response
    }else controls.draw(current,disabled)
  }
  async function show(dice){
    await work
    if(!rolling&&dice===current.dice)arrange()
  }
  let requestedTheme
  function setAppearance(id){
    requestedTheme=id
    work=work.then(async()=>{
      // A slow texture fetch can outlive several taps. Skip superseded
      // selections instead of building and drawing each one in turn.
      if(requestedTheme!==id||appearance.id===id)return
      appearance=materialById(id)
      loadEffects()
      await refreshMaterials(box,appearance)
      if(requestedTheme===id)render(false)
    })
    return work
  }
  async function toss(push,impact,selected,resolution){
    const shake=push&&!selected
    const bounds=shake?switchArea(box,container,true):layout(box,container,current.dice.length)
    prepareBodies(box.diceList,selected)
    const moving=selected?[selected]:box.diceList
    const faces=moving.map((die,i)=>{
      const index=current.change?.mesh??i
      return landingFace(die,current.dice[index],index)
    })
    particles?.begin(appearance.effect,moving.length,moving)
    const flight=simulateThrow(box,bounds,push,time=>{
      resolution.sample(time)
      frame(time)
    },moving,impact,faces,interiors.begin(moving))
    if(shake)motion=flight
    try{await flight.done}finally{
      interiors.end(moving,current)
      motion=null
      if(shake)switchArea(box,container,false)
    }
    return faces
  }
  function stamps(targets){
    try{
      const rect=container.getBoundingClientRect(),tray=stage.getBoundingClientRect()
      // The absolute tally canvas starts inside the tray border.
      const area={left:tray.left+stage.clientLeft,top:tray.top+stage.clientTop}
      const faces=targets.map(({d},i)=>{
        const {sides,value}=current.dice[current.change?.mesh??i]
        return faceStamp(d,sides,value,box.camera,rect,area)
      })
      return {faces,material:appearance}
    }catch(error){console.warn('Face lighting unavailable',error)}
  }
  async function roll(push,impact,fullscreen){
    await work
    // A fullscreen transition can resize the tray. Keep the previous pose
    // until the new bounds are ready, without previewing the sampled result.
    if(fullscreen){
      rolling=true
      try{await fullscreen}finally{rolling=false}
    }
    const {dice,change}=current
    if(reduced.matches){
      if(change){
        const {sides,value}=dice[change.mesh]
        layout(box,container,dice.length)
        faceUp(box.diceList[change.mesh],sides,value,.17*Math.sin(change.mesh*3.9+2))
        render()
      }else{
        container.style.top=matchMedia('(max-height:610px)').matches?'46px':'100px'
        arrange()
      }
      return
    }
    const resolution=motionResolution(box.renderer,dice.length)
    rolling=true
    try{
      // A slow optional download must not delay a roll.
      loadEffects()
      syncDice(box,dice,appearance)
      const selected=change&&box.diceList[change.mesh]
      const start=selected?.position.clone()
      const faces=await toss(push,impact,selected,resolution)
      const bounds=layout(box,container,dice.length)
      const targets=change?[individualTarget(box.diceList,change,start,bounds,faces[0].depth)]
        :groupTargets(box.diceList,dice,bounds,faces)
      // Changing the backing resolution clears the canvas. Restore inside
      // the last draw so a blank frame cannot appear before the tally.
      const animated=await settleDice(targets,(time,final)=>{
        if(final)resolution.restore()
        frame(time)
      })
      if(!animated){
        resolution.restore()
        render()
      }
      return stamps(targets)
    }finally{
      resolution.restore()
      stage.classList.remove('shaking')
      particles?.finish(()=>render(false))
      rolling=false
      if(!particles?.system)interiors.schedule()
    }
  }
  new ResizeObserver(()=>{
    if(!box.initialized||rolling||!current||!container.clientWidth||!container.clientHeight)return
    if(box.display.currentWidth!==container.clientWidth/2||box.display.currentHeight!==container.clientHeight/2)arrange()
  }).observe(container)
  return {show,setAppearance,roll,present,held:controls.held,focus:controls.focus,nudge:push=>motion?.kick(push)}
}

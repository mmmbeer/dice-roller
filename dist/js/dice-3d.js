import {motionResolution} from './motion-resolution.js?v=f324dfc476c2'
import {DiceBox} from '../vendor/dice-box.js?v=9f6a89edb441'
import {diceTheme,materialById} from './dice-materials.js?v=b8f511e7e34e'
import {dieControls} from './die-controls.js?v=aa5edc790b48'
import {faceStamp} from './face-light.js?v=2b5168e7cfff'
import {simulateThrow} from './throw-physics.js?v=0f00a6def41b'
import {syncDice,prepareBodies,refreshMaterials} from './dice-pool.js?v=0e68e575ce60'
import {layout,switchArea,gridPosition,reuseWalls} from './tray-layout.js?v=a1e97983120d'
import {faceUp,landingFace,groupTargets,individualTarget,settleDice} from './dice-landing.js?v=cae4c4478c90'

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
  return box
}

export function createDiceTray(container,theme,select){
  let appearance=materialById(theme),current,disabled=false,rolling=false
  const box=createBox(appearance)
  const stage=container.parentElement
  const controls=dieControls(container,box,select)
  const render=()=>box.renderer.render(box.scene,box.camera)
  let motion,particles,loading
  function loadEffects(){
    if(!appearance.effect||reduced.matches)return
    return loading??=import('./dice-particles.js?v=250795df0906')
      .then(module=>{particles=module.createDiceParticleSystem(box)})
      .catch(error=>console.warn('Particles unavailable',error))
  }
  let work=box.initialize().then(()=>{
    box.renderer.setPixelRatio(Math.min(devicePixelRatio,2))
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
    render()
    controls.draw(current,disabled)
  }
  function present(result,busy,preview){
    current=result
    disabled=busy
    if(!preview)controls.draw(current,disabled)
  }
  async function show(dice){
    await work
    if(!rolling&&dice===current.dice)arrange()
  }
  function setAppearance(id){
    work=work.then(async()=>{
      appearance=materialById(id)
      loadEffects()
      await refreshMaterials(box,appearance)
      render()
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
    },moving,impact,faces)
    if(shake)motion=flight
    try{await flight.done}finally{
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
  async function roll(push,impact){
    await work
    const {dice,change}=current
    if(reduced.matches){
      if(change){
        const {sides,value}=dice[change.mesh]
        faceUp(box.diceList[change.mesh],sides,value,.17*Math.sin(change.mesh*3.9+2))
        render()
      }else{
        container.style.top=matchMedia('(max-height:610px)').matches?'46px':'100px'
        arrange()
      }
      return
    }
    const resolution=motionResolution(box.renderer)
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
      particles?.finish(render)
      rolling=false
    }
  }
  new ResizeObserver(()=>{
    if(!box.initialized||rolling||!current||!container.clientWidth||!container.clientHeight)return
    if(box.display.currentWidth!==container.clientWidth/2||box.display.currentHeight!==container.clientHeight/2)arrange()
  }).observe(container)
  return {show,setAppearance,roll,present,held:controls.held,focus:controls.focus,nudge:push=>motion?.kick(push)}
}

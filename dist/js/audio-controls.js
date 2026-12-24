import {createSound} from './sound.js?v=256b50dfc46b'

export function audioControls(button,sound,save){
  const audio=createSound()
  function setAudio(on){
    sound=on
    audio.setEnabled(on)
    button.setAttribute('aria-pressed',on)
    button.title=on?'Mute sound':'Enable sound'
  }
  setAudio(sound)
  button.onclick=()=>{setAudio(!sound);if(sound)audio.unlock();save('sound',sound?'on':'off')}
  // Ordinary rolls unlock during the roll gesture itself. Prime audio when
  // enabling shake so a later motion event can resume the same context.
  const shake=document.getElementById('shake')
  shake?.addEventListener('click',()=>{
    if(shake.getAttribute('aria-pressed')!=='true')audio.unlock()
  },{capture:true})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)audio.silence()})
  return audio
}

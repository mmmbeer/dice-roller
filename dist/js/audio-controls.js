import {createSound} from './sound.js?v=c02e5d25491b'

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
  // Unlock on a gesture, including the button that enables motion controls.
  document.addEventListener('pointerdown',audio.unlock)
  document.addEventListener('keydown',audio.unlock)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)audio.silence()})
  return audio
}

// A soft repeating music-box phrase, synthesized only after user interaction.
let context:AudioContext | undefined;
let timer:number | undefined;
let enabled=false;
let index=0;
const notes=[293.66,440,554.37,659.25,0,554.37,440,0,246.94,369.99,440,554.37,0,493.88,369.99,0];

function chime() {
  if(!context)return;
  const freq=notes[index++%notes.length];
  if(!freq)return;
  const now=context.currentTime;
  for(const harmonic of [1,2,3.01]){
    const oscillator=context.createOscillator(), level=context.createGain();
    oscillator.frequency.value=freq*harmonic;
    level.gain.setValueAtTime(.00001,now);
    level.gain.exponentialRampToValueAtTime(.04/(harmonic*harmonic),now+.08);
    level.gain.exponentialRampToValueAtTime(.00001,now+3.8);
    oscillator.connect(level).connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now+4);
  }
}
async function update() {
  clearInterval(timer);
  if(!context)return;
  if(!enabled || document.hidden) return context.suspend();
  await context.resume();
  chime();
  timer=window.setInterval(chime,1100);
}
export async function toggleSound() {
  context??=new AudioContext();
  enabled=!enabled;
  await update();
  return enabled;
}
document.addEventListener('visibilitychange',update);

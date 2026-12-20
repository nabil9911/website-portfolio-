import { MathUtils, PerspectiveCamera, Vector3 } from 'three';

const el = <T extends HTMLElement = HTMLElement>(selector:string) => document.querySelector<T>(selector)!;
const all = (selector:string) => Array.from(document.querySelectorAll<HTMLElement>(selector));
const root = document.documentElement;
const dialog = el<HTMLDialogElement>('dialog');
const room = el('.room'), interior = el('.interior'), gallery = el('.gallery-ui');
const walls = el('.walls'), garden = el('.grounds'), porch = el('.porch'), doors = el('.doors');
const front = el('.front'), enter = el('.enter'), breeze = el('.breeze');
const pins = [el('.bio'),el('.mail')];
const leaves = all('.doors div');
const prompt = el('.prompt'), skip = el('.skip');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const compact = matchMedia('(max-aspect-ratio: 7/10)');
const { lerp, smoothstep, clamp } = MathUtils;
const camera = new PerspectiveCamera(54, 1, .01, 120);
const point = new Vector3();
let width=0, height=0, distance=0, focal=0, frame=0, previous=0;
let progress=0, section='', pointer=0, sway=0, targetPan=0, pan=0;
let collection='products', selection=1;
let flight: {from:number;to:number;start:number;duration:number} | null = null;

// Both drawings share a 2.2 m tall front door. Project the facade, porch
// and far wall separately so the room stays behind the hinged door leaves.
const doorHeight = 2.2;
const facade = 1672 * doorHeight / 104;
const gate = 1672 * doorHeight / 690;
const hingeSpan = gate * 635 / 1672;
function project(x:number,y:number,z:number) {
  point.set(x,y,z).project(camera);
  return {x:(point.x+1)*width/2,y:(1-point.y)*height/2};
}
function plane(node:HTMLElement, w:number, x:number, y:number, origin:number) {
  node.style.transform = `translate3d(${x-width/2-w/2}px,${y-w*origin/1672}px,0) scale(${w/1672})`;
}
function showSection(next:string) {
  if(next===section) return;
  section=next;
  const inside = next==='gallery';
  root.classList.toggle('inside',inside);
  root.classList.toggle('walking',next==='porch');
  room.inert=gallery.inert=!inside;
  front.inert=next!=='garden';
  enter.inert=inside;
  el('.place').textContent=inside?'The gallery':next==='garden'?'Front garden':'Doorstep';
  el('#number').textContent=inside?'03':next==='garden'?'01':'02';
  el('.direction').textContent=inside?'Scroll to leave':'Scroll to enter';
  prompt.dataset.go=inside?'garden':'gallery';
  skip.dataset.go=inside?'garden':'gallery';
  skip.firstChild!.textContent=inside?'Back outside ':'Skip to gallery ';
}
function draw() {
  const t=reduce.matches ? Number(progress>=.5) : progress;
  const near=smoothstep(t,0,.54), crossing=smoothstep(t,.54,.92);
  const short=height<540 && width>height;
  const portrait=width/height<.83;
  const startW=Math.min(1.98*height, Math.max(width+24,height*(portrait?1.19:1.65)));
  const startY=height*(portrait ? .71 : short ? .734 : .715+.06*smoothstep(width/height,1.62,1.96));
  const entryW=Math.max(width+16,2.07*height);
  const startZ=focal*facade/startW, stopZ=focal*gate/entryW;
  // Constant optical speed on the garden path, slower on the steps.
  const z=Math.exp(lerp(Math.log(startZ),Math.log(stopZ),near))*(1-.995*crossing);
  const aimY=lerp(startY,height*.512,near);
  camera.position.set(sway*.22*(1-near),0,z);
  camera.setViewOffset(width,height,0,height/2-aimY,width,height);
  camera.updateMatrixWorld();
  const outside = t<.85;
  walls.hidden=!outside;
  doors.hidden=!outside;
  if(outside) {
    const center=project(0,0,0);
    const faceW=focal*facade/z, porchW=focal*gate/z;
    const dx=faceW/1672, gap=hingeSpan*focal/z, tall=doorHeight*focal/z;
    const blend=smoothstep(t,.26,.39);
    plane(garden,faceW,center.x,center.y,705);
    const fills=porchW>width+4 && porchW*419/1672>height-center.y && porchW*521/1672>center.y;
    garden.hidden=fills;
    plane(porch,porchW,center.x,center.y,521);
    porch.style.opacity=String(blend);
    const feather=(1-smoothstep(t,.34,.51))*17;
    porch.style.setProperty('--fade',fills?'0%':feather+'%');
    const faded=1-smoothstep(t,.005,.135);
    front.style.opacity=breeze.style.opacity=String(faded);
    pins.forEach((node,i)=>{
      const x=center.x+(i?496:-496)*dx;
      node.style.left=clamp(x, width*.117, width*.883)+'px';
      node.style.top=center.y-(portrait?135:i?207:180)*dx+'px';
    });
    enter.style.left=center.x+'px';
    enter.style.top=center.y+'px';
    enter.style.width=Math.max(94,Math.min(width,gap))+'px';
    enter.style.height=Math.max(90,Math.min(height,tall))+'px';
    enter.style.opacity=String(1-smoothstep(t,.18,.32));
    const opening=smoothstep(t,.475,.72);
    doors.style.visibility=opening>0?'visible':'hidden';
    if(opening>0) {
      const l=center.x-gap/2, r=center.x+gap/2, top=center.y-tall/2, bottom=center.y+tall/2;
      walls.style.clipPath=`polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,
        ${l}px ${top}px,${r}px ${top}px,${r}px ${bottom}px,${l}px ${bottom}px,${l}px ${top}px)`;
      Object.assign(doors.style,{left:center.x+'px',top:center.y+'px',width:gap+'px',height:tall+'px',perspective:focal+'px'});
      leaves.forEach((door,i)=>{
        door.style.transform=`rotateY(${(i?-1:1)*opening*111}deg)`;
        door.style.filter=`brightness(${1-opening*.48})`;
      });
    } else walls.style.clipPath='none';
  }

  // The prints are anchored to the illustrated wall, including on phones
  // where the viewer moves sideways to see the adjacent frames.
  const single=compact.matches;
  const finalW=single ? clamp(4.2*width,2*height,2.35*height) : Math.min(Math.max(width,2.04*height),width*2.01,height*2.42);
  const wallDepth=6;
  const travel=smoothstep(t,.49,1);
  camera.position.set(0,0,wallDepth*.27*(1-travel));
  camera.clearViewOffset();
  camera.updateMatrixWorld();
  const roomW=project(finalW*wallDepth/(2*focal),0,-wallDepth).x*2-width;
  const wallY=height*lerp(.425,.465,travel);
  const roomX=width/2 - roomW*pan*(292/1672);
  plane(interior,roomW,roomX,wallY,408);
  el('.gallery-title').style.top=(wallY - roomW*221/1672)+'px';
  gallery.style.opacity=String(smoothstep(t,.765,.91));
  el('.track').style.setProperty('--progress',String(.1+.9*t));
  showSection(t<.11?'garden':t<.865?'porch':'gallery');
}
function tick(now:number) {
  frame=0;
  const dt=Math.min(now-previous,65);
  previous=now;
  if(flight) {
    const u=clamp((now-flight.start)/flight.duration,0,1);
    window.scrollTo(0,lerp(flight.from,flight.to,smoothstep(u,0,1))*distance);
    if(u===1) flight=null;
  }
  const target=clamp(scrollY/distance,0,1);
  progress=reduce.matches||flight ? target:MathUtils.damp(progress,target,12,dt/1000);
  sway=reduce.matches?0:MathUtils.damp(sway,pointer,5,dt/1000);
  pan=reduce.matches?targetPan:MathUtils.damp(pan,targetPan,9,dt/1000);
  if(Math.abs(target-progress)<.0004)progress=target;
  if(!reduce.matches&&Math.abs(sway-pointer)<.002)sway=pointer;
  if(Math.abs(pan-targetPan)<.001)pan=targetPan;
  draw();
  if(progress===0 && !flight && ['#gallery','#work','#products'].includes(location.hash)){
    history.replaceState(null,'',location.pathname+location.search);
  }
  if(flight || progress!==target || pan!==targetPan || (!reduce.matches && sway!==pointer)) request();
}
function request() { if(!frame)frame=requestAnimationFrame(tick) }
function go(where:string, immediate=false) {
  if(dialog.open)dialog.close();
  const to=where==='garden'?0:1;
  if(immediate || reduce.matches || Math.abs(progress-to)<.02) {
    flight=null;
    window.scrollTo(0,to*distance);
    progress=to;
    draw();
  } else {
    flight={from:progress,to,start:performance.now(),duration:1000+Math.abs(progress-to)*2400};
  }
  history.replaceState(null,'',to?(collection==='work'?'#work':'#gallery'):location.pathname+location.search);
  request();
}
function exhibits() {
  const items=all(`[data-group="${collection}"] .print`);
  const single=compact.matches;
  const page=Math.floor(selection/3);
  targetPan=single?selection%3-1:0;
  all('[data-group]').forEach(node=>node.hidden=node.dataset.group!==collection);
  all('[data-collection]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.collection===collection)));
  items.forEach((item,i)=>{
    item.hidden=Number(item.dataset.page)!==page;
    item.inert=single && i!==selection;
  });
  const count=single?items.length:Math.ceil(items.length/3);
  el('.pager').classList.toggle('multiple',count>1);
  el('output').textContent=`${(single?selection:page)+1} / ${count}`;
  request();
}
function step(by:number) {
  const count=all(`[data-group="${collection}"] .print`).length;
  selection=compact.matches?(selection+by+count)%count :
    ((Math.floor(selection/3)+by+Math.ceil(count/3))%Math.ceil(count/3))*3;
  exhibits();
}
function resize() {
  const oldDistance=distance;
  width=root.clientWidth;
  height=el('.viewport').clientHeight;
  distance=Math.max(1,el('#journey').offsetHeight-innerHeight);
  if(oldDistance && !flight && progress>.99)window.scrollTo(0,distance);
  focal=height/(2*Math.tan(MathUtils.degToRad(camera.fov/2)));
  camera.aspect=width/height;
  exhibits();
  pan=targetPan;
  draw();
}
function openPanel(name:string) {
  flight=null;
  all('[data-view]').forEach(view=>view.hidden=view.dataset.view!==name);
  dialog.setAttribute('aria-label',name==='art'?el('article:not([hidden]) h2').textContent!:el('[data-view]:not([hidden]) .kicker').textContent!);
  if(!dialog.open)dialog.showModal();
  el('.close').focus();
}
all('[data-go]').forEach(button=>button.addEventListener('click',event=>{
  event.preventDefault();
  go(button.dataset.go!,button===skip && button.dataset.go==='gallery');
}));
function inspectItem(index:number) {
  const count=all(`[data-group="${collection}"] .print`).length;
  selection=(index+count)%count;
  exhibits();
  all('article').forEach(item=>item.hidden=item.dataset.art!==collection+'-'+selection);
  const name=el('article:not([hidden]) h2').textContent!;
  if(!dialog.open)openPanel('art');
  else dialog.setAttribute('aria-label',name);
  dialog.scrollTop=0;
}
all('.print').forEach(print=>print.addEventListener('click',event=>{
  if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  inspectItem(Number(print.dataset.item));
}));
all('[data-browse]').forEach(button=>button.addEventListener('click',()=>inspectItem(selection+Number(button.dataset.browse))));
dialog.addEventListener('keydown',event=>{
  if(el('[data-view="art"]').hidden)return;
  if(event.key==='ArrowRight'||event.key==='ArrowLeft')inspectItem(selection+(event.key==='ArrowRight'?1:-1));
});
all('[data-panel]').forEach(button=>button.addEventListener('click',()=>openPanel(button.dataset.panel!)));
all('[data-collection]').forEach(button=>button.addEventListener('click',()=>{
  if(collection===button.dataset.collection)return;
  collection=button.dataset.collection!;
  selection=compact.matches?1:0;
  exhibits();
  history.replaceState(null,'','#'+collection);
}));
all('[data-step]').forEach(button=>button.addEventListener('click',()=>step(Number(button.dataset.step))));
dialog.addEventListener('click',e=>{if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left)dialog.close()});
dialog.addEventListener('close',()=>{
  if(['#contact','#about','#menu'].includes(location.hash))history.replaceState(null,'',location.pathname);
});
el('#copy').addEventListener('click',async()=>{
  const button=el('#copy');
  try{
    await navigator.clipboard.writeText(button.dataset.email!);
    button.textContent='Copied';
    setTimeout(()=>button.textContent='Copy',1800);
  }catch{
    const range=document.createRange();
    range.selectNodeContents(el('a[href^="mailto:"]'));
    getSelection()?.removeAllRanges();
    getSelection()?.addRange(range);
    button.textContent='Select & copy';
  }
});
window.addEventListener('scroll',request,{passive:true});
window.addEventListener('resize',resize);
reduce.addEventListener('change',resize);
window.addEventListener('pointermove',event=>{
  if(event.pointerType==='mouse' && !reduce.matches && !dialog.open && section==='garden'){
    pointer=(event.clientX/width-.5)*2;
    request();
  }
});
window.addEventListener('wheel',()=>flight=null,{passive:true});
let startX=0,startY=0;
window.addEventListener('touchstart',e=>{
  flight=null;
  startX=e.touches[0].clientX;startY=e.touches[0].clientY;
},{passive:true});
window.addEventListener('touchend',e=>{
  const dx=e.changedTouches[0].clientX-startX;
  if(!dialog.open && compact.matches && section==='gallery' && Math.abs(dx)>50 &&
      Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-startY)*1.5) step(dx<0?1:-1);
},{passive:true});
window.addEventListener('keydown',e=>{
  if(dialog.open)return;
  if(['ArrowUp','ArrowDown','Home','End','PageUp','PageDown',' '].includes(e.key))flight=null;
  if(section==='gallery' && compact.matches && ['ArrowLeft','ArrowRight'].includes(e.key))step(e.key==='ArrowLeft'?-1:1);
  if(e.key==='Escape' && progress>0)go('garden');
});
function route(){
  const id=location.hash.slice(1);
  if(['menu','contact','about'].includes(id))openPanel(id);
  if(['gallery','products','work'].includes(id)) {
    collection=id==='work'?'work':'products';
    exhibits();
    window.scrollTo(0,distance);
    progress=1;draw();
  }
}
window.addEventListener('hashchange',route);
resize();
route();

el('#audio').addEventListener('click',async()=>{
  const {toggleSound}=await import('./house-sound');
  const on=await toggleSound();
  el('#audio').setAttribute('aria-pressed',String(on));
  el('.audio-label').textContent=on?'Sound on':'Sound off';
});

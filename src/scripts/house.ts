import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import { renderInteriors, lookAt, lookBy, turnBy } from './interiors';

import { routes, names, routeTo, type Room, type Route } from '../data/tour';

const el = <T extends HTMLElement = HTMLElement>(selector:string) => document.querySelector<T>(selector)!;
const all = (selector:string) => Array.from(document.querySelectorAll<HTMLElement>(selector));
const root = document.documentElement;
const dialog = el<HTMLDialogElement>('dialog');
const foyer = el('.foyer'), gallery = el('.gallery-ui');
const rooms = all('.room');
const walls = el('.walls'), garden = el('.grounds'), porch = el('.porch'), doors = el('.doors');
const front = el('.front'), enter = el('.enter'), breeze = el('.breeze');
const mailbox = el('.mailbox');
const leaves = all('.doors div');
const prompt = el('.prompt'), skip = el('.skip');
let active:Route='main';
let stops:readonly Room[]=routes.main;
root.style.setProperty('--steps',String(stops.length-1));
const isRoom=(s:string):s is Room=>Object.hasOwn(names,s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const compact = matchMedia('(max-aspect-ratio: 7/10)');
const { lerp, smoothstep, clamp } = MathUtils;
const camera = new PerspectiveCamera(54, 1, .01, 120);
const point = new Vector3();
let width=0, height=0, distance=0, focal=0, frame=0, previous=0;
let progress=0, section='', pointer=0, sway=0, targetPan=0, pan=0;
let collection='products', selection=1;
let flight: {from:number;to:number;start:number;duration:number;continueTo?:Room} | null = null;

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
const navigation:Record<Room,[Room,Room]> = {
  garden:['gallery','gallery'], gallery:['living-room','garden'],
  'living-room':['upstairs','gallery'], stairs:['upstairs','living-room'],
  kitchen:['stairs','upstairs'], upstairs:['bedroom','stairs'],
  bathroom:['upstairs','bedroom'], bedroom:['upstairs','garden'],
  'garden-path':['sea-garden','living-room'], 'sea-garden':['garden-path','living-room'],
};
const roomNumbers:Record<Room,string>={garden:'01',gallery:'02', 'living-room':'03',stairs:'04',kitchen:'05',upstairs:'06',bathroom:'07',bedroom:'08','garden-path':'09','sea-garden':'10'};
function showSection(t:number) {
  const index=Math.floor(t+.13);
  const room=stops[index];
  const transit=t-index>.13;
  const inside=t>=.87;
  const next=transit?(inside?'walk-'+index:'porch'):room;
  if(next===section)return;
  section=next;
  root.classList.toggle('inside',inside);
  root.classList.toggle('walking',next==='porch');
  root.classList.toggle('at-end',index===stops.length-1);
  root.classList.toggle('in-bedroom',next==='bedroom');
  rooms.forEach(node=>node.inert=transit || !(room==='gallery'?node===foyer:node.classList.contains(room)));
  gallery.inert=next!=='gallery';
  front.inert=next!=='garden';
  const turning=active==='outside' && next==='porch';
  enter.inert=inside||turning;
  const [ahead,back]=transit && (inside||turning) ? [stops[index+1],room] : navigation[room];
  const returnTo=active==='outside' && !transit && inside?'garden':back;
  el('.place').textContent=next==='porch'&&!turning?'Doorstep':names[room];
  el('#number').textContent=roomNumbers[room];
  el('.direction').textContent=inside||turning?names[ahead]:'Scroll to enter';
  prompt.dataset.go=ahead;
  skip.dataset.go=returnTo;
  skip.firstChild!.textContent=(!inside&&!turning?'Skip to gallery':returnTo==='garden'?(active==='outside'?'Front garden':'Back outside'):
    back==='stairs'&&room==='upstairs'?'Downstairs':names[returnTo])+' ';
  all('nav [data-go]').forEach(link=>{
    if(link.dataset.go===room)link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
function draw(dt=0) {
  const t=reduce.matches ? Math.round(progress) : progress;
  const onTrail=active==='outside';
  const turn=onTrail?smoothstep(t,.13,.87):0;
  const near=onTrail?0:smoothstep(t,0,.54), crossing=onTrail?0:smoothstep(t,.54,.92);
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
  // The path enters from the left as the facade moves out to the right.
  const seam=turn*124-12;
  walls.style.maskImage=onTrail?`linear-gradient(to right,transparent ${seam-11}%,black ${seam+11}%)`:'';
  walls.hidden=!outside;
  doors.hidden=!outside;
  if(outside) {
    const center=project(0,0,0);
    center.x+=turn*width*.85;
    const faceW=focal*facade/z, porchW=focal*gate/z;
    const dx=faceW/1672, gap=hingeSpan*focal/z, tall=doorHeight*focal/z;
    const blend=onTrail?0:smoothstep(t,.26,.39);
    plane(garden,faceW,center.x,center.y,705);
    // Keep the whole box on the near hedge even on narrow phones. Use the
    // initial crop so its base stays fixed to the path as the camera advances.
    const halfBox=62, swayRoom=11;
    const postOffset=Math.min(230, (width/2-12)*1672/startW-halfBox-swayRoom);
    mailbox.style.left=(836+postOffset)+'px';
    mailbox.inert=turn>0 || center.x+(postOffset-halfBox)*dx>=width || blend>.5;
    const fills=porchW>width+4 && porchW*419/1672>height-center.y && porchW*521/1672>center.y;
    garden.hidden=fills;
    plane(porch,porchW,center.x,center.y,521);
    porch.style.opacity=String(blend);
    const feather=(1-smoothstep(t,.34,.51))*17;
    porch.style.setProperty('--fade',fills?'0%':feather+'%');
    const faded=1-smoothstep(t,.005,.135);
    front.style.opacity=breeze.style.opacity=String(faded);
    enter.style.left=center.x+'px';
    enter.style.top=center.y+'px';
    enter.style.width=Math.max(94,Math.min(width,gap))+'px';
    enter.style.height=Math.max(90,Math.min(height,tall))+'px';
    enter.style.opacity=String(1-smoothstep(t,.18,.32));
    const opening=onTrail?0:smoothstep(t,.475,.72);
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

  // The interior planes are completely occluded until the front door opens.
  if((onTrail || t>.44) && renderInteriors(t,width,height,compact.matches,pan,dt,reduce.matches,active))request();
  if(t<=.44 || onTrail)gallery.style.opacity='0';
  el('.track').style.setProperty('--progress',String(.05+.95*t/(stops.length-1)));
  showSection(t);
}
function tick(now:number) {
  frame=0;
  const dt=Math.min(now-previous,65);
  previous=now;
  if(flight) {
    const u=clamp((now-flight.start)/flight.duration,0,1);
    progress=lerp(flight.from,flight.to,smoothstep(u,0,1));
    window.scrollTo(0,progress*distance);
    if(u===1){
      const {continueTo}=flight;
      flight=null;
      if(continueTo)go(continueTo);
    }
  }
  const target=clamp(scrollY/distance,0,stops.length-1);
  progress=reduce.matches||flight ? target:MathUtils.damp(progress,target,12,dt/1000);
  sway=reduce.matches?0:MathUtils.damp(sway,pointer,5,dt/1000);
  pan=reduce.matches?targetPan:MathUtils.damp(pan,targetPan,9,dt/1000);
  if(Math.abs(target-progress)<.0004)progress=target;
  if(!reduce.matches&&Math.abs(sway-pointer)<.002)sway=pointer;
  if(Math.abs(pan-targetPan)<.001)pan=targetPan;
  draw(dt);
  if(!flight && isRoom(section) && !document.querySelector('dialog[open]')){
    if(active!=='main' && routes.main.includes(section) && target<=stops.indexOf(section)+.13)useRoute('main');
    setAddress(section);
  }
  if(flight || progress!==target || pan!==targetPan || (!reduce.matches && sway!==pointer)) request();
}
function request() { if(!frame)frame=requestAnimationFrame(tick) }
function setAddress(where:string) {
  const hash=where==='garden'?'':'#'+(where==='gallery' && collection==='work'?'work':where);
  if(location.hash!==hash) history.replaceState(null,'',location.pathname+location.search+hash);
}
function useRoute(next:Route) {
  if(active===next)return;
  turnBy(0);
  active=next;
  stops=routes[next];
  root.style.setProperty('--steps',String(stops.length-1));
  distance=Math.max(1,(el('#journey').offsetHeight-innerHeight)/(stops.length-1));
  window.scrollTo(0,progress*distance);
  request();
}
function go(where:string, immediate=false) {
  if(dialog.open)dialog.close();
  if(!isRoom(where))return;
  const next=routeTo(where,active==='outside'||progress<=.13);
  const from=isRoom(section)?Math.round(progress):progress;
  const snap=immediate || reduce.matches;
  let continueTo:Room|undefined;
  let destination=where;
  // Walk back to the common junction before changing paths. A URL or
  // reduced-motion jump can select the destination path immediately.
  if(snap)useRoute(next);
  else if(!stops.includes(where)){
    let fork=0;
    while(fork+1<stops.length && stops[fork+1]===routes[next][fork+1])fork++;
    if(from<=fork+.13)useRoute(next);
    else {
      continueTo=where;
      destination=stops[fork];
    }
  }
  const to=stops.indexOf(destination);
  const length=Math.abs(to-from);
  if(snap || length<.02) {
    flight=null;
    window.scrollTo(0,to*distance);
    progress=to;
    draw();
  } else {
    flight={from,to,continueTo,start:performance.now(),duration:Math.min(6200,850+length*(Math.min(to,from)<1?2200:1650))};
  }
  setAddress(where);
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
  width=root.clientWidth;
  height=el('.viewport').clientHeight;
  distance=Math.max(1,(el('#journey').offsetHeight-innerHeight)/(stops.length-1));
  // Browsers can clamp scrollY to the new document height before resize.
  // Keep the camera at its current point along the walk, including the last room.
  if(!flight)window.scrollTo(0,progress*distance);
  focal=height/(2*Math.tan(MathUtils.degToRad(camera.fov/2)));
  camera.aspect=width/height;
  exhibits();
  pan=targetPan;
  draw();
}
function openPanel(name:string) {
  flight=null;
  if(name.startsWith('story-')){
    lookAt(Number(name.slice(6)));
    request();
  }
  all('[data-view]').forEach(view=>view.hidden=view.dataset.view!==name);
  const view=el('[data-view]:not([hidden])');
  dialog.setAttribute('aria-label',(view.querySelector('article:not([hidden]) h2, :scope > h2') || view.querySelector('.kicker'))!.textContent!);
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  el('.close').focus();
}
all('[data-go]').forEach(button=>button.addEventListener('click',event=>{
  event.preventDefault();
  go(button.dataset.go!,button===skip && (section==='garden'||section==='porch'));
}));
function inspectItem(index:number) {
  const count=all(`[data-group="${collection}"] .print`).length;
  selection=(index+count)%count;
  exhibits();
  all('[data-art]').forEach(item=>item.hidden=item.dataset.art!==collection+'-'+selection);
  const name=el('[data-art]:not([hidden]) h2').textContent!;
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
all('[data-pan]').forEach(button=>button.addEventListener('click',()=>{
  turnBy(Number(button.dataset.pan));
  request();
}));
all('[data-look]').forEach(button=>button.addEventListener('click',()=>{
  lookBy(Number(button.dataset.look));
  request();
}));
dialog.addEventListener('click',e=>{if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left)dialog.close()});
dialog.addEventListener('close',()=>{
  if(['#contact','#about','#menu'].includes(location.hash))history.replaceState(null,'',location.pathname);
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
  if(document.querySelector('dialog[open]') || Math.abs(dx)<50 ||
    Math.abs(dx)<Math.abs(e.changedTouches[0].clientY-startY)*1.5)return;
  if(compact.matches && section==='gallery')step(dx<0?1:-1);
  if(section==='bedroom'){ lookBy(dx<0?1:-1); request() }
  if(section==='kitchen'||section==='bathroom'||section==='sea-garden'){ turnBy(dx<0?1:-1);request() }
},{passive:true});
window.addEventListener('keydown',e=>{
  if(dialog.open)return;
  if(['ArrowUp','ArrowDown','Home','End','PageUp','PageDown',' '].includes(e.key))flight=null;
  if(section==='gallery' && compact.matches && ['ArrowLeft','ArrowRight'].includes(e.key))step(e.key==='ArrowLeft'?-1:1);
  if(section==='bedroom' && ['ArrowLeft','ArrowRight'].includes(e.key)){
    lookBy(e.key==='ArrowLeft'?-1:1);
    request();
  }
  if((section==='kitchen'||section==='bathroom'||section==='sea-garden') && ['ArrowLeft','ArrowRight'].includes(e.key)){
    turnBy(e.key==='ArrowLeft'?-1:1);
    request();
  }
  if(e.key==='Escape' && progress>0){
    const back=section==='bedroom'?'upstairs':section==='bathroom'?'upstairs':section==='kitchen'?'stairs':skip.dataset.go;
    go(section==='porch'?'garden':back!);
  }
});
function route(){
  const id=location.hash.slice(1);
  if(id==='about')go('living-room',true);
  if(['menu','about'].includes(id))openPanel(id);
  if(['gallery','products','work'].includes(id)) {
    collection=id==='work'?'work':'products';
    exhibits();
    pan=targetPan;
    go('gallery',true);
  } else if(isRoom(id))go(id,true);
}
// A saved pixel offset can point to a different room after a rotation or
// a motion preference change. Restore the room from its URL instead.
history.scrollRestoration='manual';
window.addEventListener('hashchange',route);
resize();
route();

el('#audio').addEventListener('click',async()=>{
  const {toggleSound}=await import('./house-sound');
  const on=await toggleSound();
  el('#audio').setAttribute('aria-pressed',String(on));
  el('.audio-label').textContent=on?'Sound on':'Sound off';
});

import { doors, type Door, type Route } from '../data/tour';
import { MathUtils } from 'three';

const { clamp, lerp, smoothstep } = MathUtils;
const find = (selector:string) => document.querySelector<HTMLElement>(selector)!;
const foyer = find('.foyer-view');
const living = find('.living-view');
const tv = find('.television');
const bedroom = find('.bedroom-view');
const stairs = find('.stairs-view');
const path = find('.path-view');
const sea = find('.sea-garden .interior');
const landing = find('.landing-view');
const kitchen = find('.kitchen .interior');
const bathroom = find('.bathroom .interior');
const swing = find('.swing');
const leaf = find('.swing div');
const title = find('.gallery-title');
const gallery = find('.gallery-ui');
const lookAround = find('.look-around');
const current = find('.current-story');
const pins = Array.from(document.querySelectorAll<HTMLElement>('.story-pin'));
const deskPhoto = find('.bedroom .table-photo');
const archButton = find('.foyer .passage');
const ratio = 941/1672;
let story = 1;
let gaze = .36;

export function lookAt(index:number) {
  story = (index + pins.length) % pins.length;
  const pin = pins[story];
  current.dataset.panel = pin.dataset.panel;
  current.textContent = pin.getAttribute('aria-label');
}
export function lookBy(direction:number) { lookAt(story + direction) }

// Each drawing is a plane. The projected width is inversely proportional
// to camera distance. Keep the eye inside the drawing on narrow screens.
function place(node:HTMLElement, w:number, left:number, top:number) {
  node.style.transform = `translate3d(${left}px,${top}px,0) scale(${w/1672})`;
  node.style.setProperty('--unit', String(1672/w));
}
function frame(size:number, span:number, focus:number) {
  if(span<size)return (size-span)/2;
  return clamp(size/2 - span*focus, size-span, 0);
}
function visible(x:number, w:number, margin=22) {
  return x >= margin && x <= w-margin;
}

// First line up with the opening, then move through it. The wall travels
// past the viewer while the room seen through the gap stays further away.
function approach(w:number,h:number,base:number,focus:number,eye:number,
    openingX:number, openingY:number, endWidth:number, t:number, extent=1672) {
  const turn = smoothstep(t,0,.59);
  const span = base * Math.pow(endWidth/base,smoothstep(t,.08,1));
  const left = frame(w,span*extent/1672,lerp(focus,openingX,turn)*1672/extent);
  const top = frame(h,span*ratio,lerp(eye,openingY,turn));
  return {span,left,top,opening:left+openingX*span};
}


type Projection = ReturnType<typeof approach>;
const views = [foyer,living,stairs,landing,kitchen,bathroom,bedroom,path,sea];
const branches = { kitchen, bathroom };
let angle=0, viewAngle=0;
export function turnBy(direction:number) {
  angle=direction===0?0:clamp(angle+direction,-2,2);
}
function show(node:HTMLElement, projection:Projection) {
  node.parentElement!.hidden=false;
  place(node,projection.span,projection.left,projection.top);
}

// Fit the moving foreground wall around the doorway, then use the actual
// opening as a window onto the more distant room. The leaf pivots in 3D.
function doorway(name:Door, t:number, w:number, h:number, start:Projection, to:HTMLElement, focus:number, zoom=1, eye=.5) {
  const door=doors[name];
  const {x,y,width,height,source}=door;
  const sourceX='sourceX' in door?door.sourceX:x;
  const from = name==='kitchen'?stairs:landing;
  const span0=start.span;
  const wall=approach(w,h,span0,(w/2-start.left)/span0,(h/2-start.top)/(span0*ratio),
    (x+width/2)/1672,(y+height*.47)/941,Math.max(w*1672/width,h*1672/(height*.93))*1.04,t,1672+x-sourceX);
  if(t<1)show(from,wall);
  if(t<.14)return wall;
  const k=wall.span/1672;
  const l=wall.left+x*k, r=l+width*k, top=wall.top+y*k, bottom=top+height*k;
  const reveal=smoothstep(t,.26,.95);
  const fill=Math.max(w,h/ratio)*zoom;
  const span=Math.max(Math.min(h,Math.max(2*bottom-h,h-2*top)+2)/ratio,fill*lerp(.70,1,smoothstep(t,.14,.68)));
  const left=lerp(wall.opening-span*.5,frame(w,span,focus),reveal);
  const dest={span,left,top:frame(h,span*ratio,lerp(.5,eye,reveal)),opening:0};
  show(to,dest);
  if(t<1){
    to.parentElement!.style.clipPath=`inset(${top}px ${w-r}px ${h-bottom}px ${l}px)`;
    const open=smoothstep(t,.14,.59);
    if(open<1){
      swing.hidden=false;
      Object.assign(swing.style,{width:width+'px',height:height+'px',transform:`translate3d(${l}px,${top}px,0) scale(${k})`});
      leaf.style.background=`url('/house/${source}.webp') -${sourceX}px -${y}px`;
      leaf.style.transform=`rotateY(${-108*open}deg)`;
      leaf.style.filter=`grayscale(1) brightness(${1-.5*open})`;
    }
  }
  return wall;
}

const segment=(x:number)=>clamp((x-.13)/.74,0,1);

// The first step and the upper landing share the salon's coordinate
// system. Walk towards the runner, then raise the eye along the stairs.
const runner=1274/1672;
function atSteps(w:number,h:number,lounge:Projection,u:number) {
  return approach(w,h,lounge.span,(w/2-lounge.left)/lounge.span,.5,
    runner,420/941,Math.max(w*2.24,h/ratio*1.54),u);
}

function climb(w:number,h:number,start:Projection,u:number) {
  const rise=smoothstep(u,0,1);
  const span=start.span*Math.pow(Math.max(11.5*w,14*h)/start.span,rise);
  const step=Math.sin(2*Math.PI*14*u)*Math.sin(Math.PI*u);
  const left=frame(w,span,runner);
  const aim=lerp(start.top+274*start.span/1672,h/2,smoothstep(u,0,.84));
  const top=aim-274*span/1672+step*h*.003;
  if(u<1)show(stairs,{span,left,top,opening:0});
  if(u===0)return;
  const k=span/1672;
  const scale=Math.min(k*361,Math.max(w,h/ratio));
  const center=lerp(top+274*k,h/2,smoothstep(rise,.24,.75));
  const landingTop=clamp(center-scale*ratio/2,Math.min(0,h-scale*ratio),Math.max(0,h-scale*ratio));
  show(landing,{span:scale,left:(w-scale)/2,top:landingTop,opening:0});
  if(u<1){
    const shape=[[1166,214],[1376,214],[1376,277],[1350,293],[1350,345],[1196,345],[1196,293],[1166,277]];
    landing.parentElement!.style.clipPath='polygon('+shape.map(([x,y])=>
      `${left+k*x}px ${top+k*y}px`).join(',')+')';
  }
}

// Coordinates trace the terrace columns and the flower arch. Move
// through each opening with the far view growing more slowly than the frame.
const terrace=[[152,223],[173,186],[247,212],[314,248],[338,292],[338,651],[267,699],[260,667],[152,642]];
const roses=[[636,389],[669,321],[736,266],[832,241],[905,251],[979,302],[1021,376],[1021,695],[636,695]];
function throughArch(w:number,h:number,from:HTMLElement,to:HTMLElement,start:Projection,
    end:Projection,outline:number[][],eye:number,u:number) {
  if(u===1){show(to,end);return}
  const opening=outline===terrace?245:830;
  const wall=approach(w,h,start.span,(w/2-start.left)/start.span,.5,opening/1672,eye,
    Math.max(w*1672/(outline===terrace?176:325),h*1672/255)*1.03,u);
  show(from,wall);
  if(u<=.16)return;
  const step=smoothstep(u,.16,.92);
  const span=lerp(end.span*.82,end.span,step);
  const left=lerp(wall.opening-span/2,end.left,step);
  const top=(h-span*ratio)/2;
  show(to,{span,left,top,opening:0});
  const section=to.parentElement!;
  const k=wall.span/1672;
  section.style.clipPath='polygon('+outline.map(([x,y])=>
    `${wall.left+k*x}px ${wall.top+k*y}px`).join(',')+')';
  section.style.opacity=String(smoothstep(u,.16,.54));
  // Fade the ground into the path instead of a straight line across the paving.
  const bottom=wall.top+k*(outline===terrace?645:695);
  const feather=h*.09*(1-step);
  section.style.maskImage=`linear-gradient(transparent ${top}px, black ${top+feather}px,
    black ${Math.min(bottom-k*42,h-top-feather)}px, transparent ${Math.min(bottom,h-top)}px)`;
}

function panorama(node:HTMLElement,u:number,w:number,wide:number,dt:number,snap:boolean) {
  if(u<.2)angle=0;
  viewAngle=snap?angle:MathUtils.damp(viewAngle,angle,8,dt/1000);
  if(Math.abs(angle-viewAngle)<.001)viewAngle=angle;
  const close=Math.abs(viewAngle)*smoothstep(w/wide,.55,.93)*smoothstep(u,.74,1);
  const zoom=1+.29*close;
  const focus=.5+.25*viewAngle*(1-w/(wide*zoom));
  const controls=node.nextElementSibling as HTMLElement;
  controls.querySelector<HTMLButtonElement>('[data-pan="0"]')!.disabled=angle===0;
  controls.querySelector<HTMLButtonElement>('[data-pan="-1"]')!.disabled=angle===-2;
  controls.querySelector<HTMLButtonElement>('[data-pan="1"]')!.disabled=angle===2;
  return {zoom,focus,eye:.5+close*.092};
}

export function renderInteriors(t:number,w:number,h:number,single:boolean,pan:number,dt:number,snap:boolean,route:Route) {
  for(const view of views){
    view.parentElement!.hidden=true;
    view.parentElement!.style.clipPath='';
    view.parentElement!.style.opacity='';
    view.parentElement!.style.maskImage='';
  }
  swing.hidden=true;
  const wide=Math.max(w,h/ratio);
  const center={span:wide,left:(w-wide)/2,top:(h-wide*ratio)/2,opening:w/2};
  const walk=segment(t-1);
  const tvFocus=788.5/1672;
  const lounge={...center,left:frame(w,wide,tvFocus)};
  gallery.style.opacity=String(smoothstep(t,.765,.91)*(1-smoothstep(walk,0,.13)));
  tv.style.opacity=String(smoothstep(walk,.65,.91));
  if(route==='outside' || (route==='terrace' && t>=2)){
    const travel=route==='outside'?t:t-2;
    if(travel<1){
      const u=segment(travel);
      if(route==='outside'){
        const turn=smoothstep(u,0,1);
        const span=wide*lerp(1.16,1,turn);
        const left=(w-span)/2-w*.85*(1-smoothstep(turn,0,.85));
        show(path,{span,left,top:(h-span*ratio)/2,opening:w/2});
      }else throughArch(w,h,living,path,lounge,center,terrace,.50,u);
      angle=viewAngle=0;
      return false;
    }
    const u=segment(travel-1);
    const {zoom,focus,eye}=panorama(sea,u,w,wide,dt,snap);
    const span=wide*zoom;
    const view={span,left:frame(w,span,focus),top:frame(h,span*ratio,eye),opening:w/2};
    throughArch(w,h,path,sea,center,view,roses,.52,u);
    return angle!==viewAngle;
  }
  if(walk<1){
    const width=single?clamp(6.25*w,1.95*h,3*h):Math.max(w,1.82*h);
    const focus=w/h>=1.3?clamp(.95-w/(2*width),.5,.59):.4059+pan*.1049;
    const start=width/(1+.27*(1-smoothstep(t,.49,.79)));
    const hall=approach(w,h,start,focus,single ? .53:.51,.8915,.55,Math.max(11.3*w,10*h),walk);
    show(foyer,hall);
    archButton.inert=!visible(hall.opening,w,32);
    title.style.left=(single?w/2:hall.left+.4059*hall.span)+'px';
    title.style.top=Math.max(h*.205,hall.top+.308*hall.span*ratio)+'px';
    const reveal=smoothstep(walk,.36,.97);
    const span=1/lerp(1/Math.max(.83*width,h/ratio),1/wide,reveal);
    const left=lerp(hall.opening-tvFocus*span,lounge.left,reveal);
    show(living,{span,left,top:(h-span*ratio)/2,opening:0});
    return false;
  }
  const turn=segment(t-2);
  const steps=atSteps(w,h,lounge,turn);
  if(turn<1){
    tv.style.opacity=String(1-smoothstep(turn,.52,.92));
    show(living,steps);
    return false;
  }
  if(route==='kitchen' || (route==='bathroom' && t>=4)){
    const u=segment(t-(route==='kitchen'?3:4));
    const node=branches[route];
    const {zoom,focus,eye}=panorama(node,u,w,wide,dt,snap);
    doorway(route,u,w,h,route==='kitchen'?steps:center,node,focus,zoom,eye);
    const back=node.querySelector<HTMLElement>('.return-hall');
    if(back)back.inert=!visible(frame(w,wide*zoom,focus)+.775*wide*zoom,w,53);
    return angle!==viewAngle;
  }
  angle=viewAngle=0;
  if(t<4){
    climb(w,h,steps,segment(t-3));
    return false;
  }
  const entry=segment(t-4);
  const cropped=wide*.826+80>w;
  const target=cropped?(story===1 ? .36:Number(pins[story].dataset.x)/2688):.541;
  gaze=snap||entry<1?target:MathUtils.damp(gaze,target,8,dt/1000);
  if(Math.abs(gaze-target)<.0002)gaze=target;
  doorway('bedroom',entry,w,h,center,bedroom,gaze,1,.69);
  if(entry===1){
    const left=frame(w,wide,gaze);
    lookAround.hidden=!cropped;
    deskPhoto.inert=!visible(left+.3288*wide,w);
    pins.forEach(pin=>pin.inert=!visible(left+wide*Number(pin.dataset.x)/2688,w));
  }
  return gaze!==target;
}

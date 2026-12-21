'use strict';
const $ = id => document.getElementById(id);
const prints = [
  {image:'orizaba',title:$('title').textContent,kind:$('kind').textContent,description:$('description').textContent,alt:$('plate').alt},
  {image:'brazil',title:'Brazil by population',kind:'Census cartogram',
   description:'On a conventional map of Brazil, Amazonas is hard to miss. On this one, São Paulo takes its place. I resized each state and the Federal District according to the 2022 census, keeping the same five region colors in both views.',
   alt:'A population cartogram of Brazil beside an equal-area map. São Paulo expands to just over a fifth of the country.'},
  {image:'chiapas',title:'The Four Guardians of the Confluence',kind:'Fantasy cartography',
   description:'I turned the mountains of Chiapas into an island and gave each of its four domains a guardian. The monarch butterfly, almost lost among the ridges, marks the beginning of a story about finding your way home.',
   alt:'A fantasy island inspired by Chiapas, with an air, fire, forest and water guardian, a pilgrim trail and a geographic locator.'},
  {image:'levant',title:'Levant Basin',kind:'Distance & direction',
   description:'I centered this map on the Leviathan gas field. Each ring adds 50 kilometers, so you can follow a bearing toward the coast and read the distance along the way. The smaller diagram compares the three fields using estimates from 2013.',
   alt:'A circular eastern Mediterranean map centered on Leviathan, with Tamar and Aphrodite offshore and places along the coast.'}
];
const choices = [...document.querySelectorAll('[data-i]')];
function exhibit(i, move=true) {
  const item=prints[i];
  $('number').textContent='0'+(i+1);
  for (const id of ['title','kind','description']) $(id).textContent=item[id];
  $('plate').src='maps/'+item.image+'.webp';
  $('plate').alt=item.alt;
  $('plate').classList.toggle('square',i===2);
  $('title').classList.toggle('long',i===2);
  $('art').setAttribute('aria-label','Enlarge '+item.title);
  $('try').href=$('browse').href='#'+item.image;
  choices.forEach((button,j)=>button.setAttribute('aria-pressed',j===i));
  if (move && window.innerWidth<=760) $('work').scrollIntoView({block:'start'});
}
choices.forEach((button,i)=>button.onclick=()=>exhibit(i));

// Each image fits the viewer first. Keep the patch under the cursor still while zooming.
const stage=$('stage'), full=$('full'), viewer=$('viewer'), fingers=new Map();
let scale=1, x=0, y=0, w=0, h=0;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
function position() {
  const dx=Math.max(0,(w*scale-stage.clientWidth)/2);
  const dy=Math.max(0,(h*scale-stage.clientHeight)/2);
  x=clamp(x,-dx,dx); y=clamp(y,-dy,dy);
  full.style.transform='translate(-50%,-50%) translate('+x+'px,'+y+'px) scale('+scale+')';
}
function fit() {
  if(!full.naturalWidth||!viewer.open)return;
  const r=Math.min(stage.clientWidth/full.naturalWidth,stage.clientHeight/full.naturalHeight);
  w=full.naturalWidth*r; h=full.naturalHeight*r;
  full.style.width=w+'px'; full.style.height=h+'px';
  scale=1; x=y=0; position();
}
function zoom(by,px=0,py=0) {
  const value=clamp(scale*by,1,10);
  x=px+(x-px)*value/scale; y=py+(y-py)*value/scale;
  scale=value; position();
}
function openMap() {
  $('viewTitle').textContent=$('title').textContent;
  full.alt=$('plate').alt;
  full.onload=fit; full.src=$('plate').src;
  viewer.showModal(); fit(); stage.focus();
}
$('enlarge').onclick=$('art').onclick=openMap;
$('close').onclick=()=>viewer.close();
viewer.onclose=()=>fingers.clear();
$('fit').onclick=stage.ondblclick=fit;
$('plus').onclick=()=>zoom(1.55);
$('minus').onclick=()=>zoom(1/1.55);
window.addEventListener('resize',()=>{if(viewer.open) fit()});
viewer.addEventListener('keydown',e=>{
  const actions={'+':()=>zoom(1.4),'=':()=>zoom(1.4),'-':()=>zoom(1/1.4),'0':fit,
    ArrowUp:()=>y+=60,ArrowDown:()=>y-=60,ArrowLeft:()=>x+=60,ArrowRight:()=>x-=60};
  if(Object.hasOwn(actions,e.key)){e.preventDefault();actions[e.key]();position()}
});
function point(e) {
  const rect=stage.getBoundingClientRect();
  return [e.clientX-rect.x-rect.width/2,e.clientY-rect.y-rect.height/2];
}
stage.addEventListener('wheel',e=>{
  e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-180,180)*.0025),...point(e));
},{passive:false});
stage.onpointerdown=e=>{
  stage.setPointerCapture(e.pointerId);fingers.set(e.pointerId,point(e));
};
stage.onpointermove=e=>{
  if(!fingers.has(e.pointerId))return;
  const before=fingers.get(e.pointerId), after=point(e);
  fingers.set(e.pointerId,after);
  if(fingers.size===2) {
    const other=[...fingers].find(([id])=>id!==e.pointerId)[1];
    const distance=a=>Math.hypot(a[0]-other[0],a[1]-other[1]);
    const ratio=distance(after)/Math.max(1,distance(before));
    zoom(ratio,(before[0]+other[0])/2,(before[1]+other[1])/2);
    x+=(after[0]-before[0])/2;y+=(after[1]-before[1])/2;
  }else{x+=after[0]-before[0];y+=after[1]-before[1]}
  position();
};
stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>fingers.delete(e.pointerId);

// Both sets of state outlines are drawn from the same layers as the printed plate.
const svg=$('map'), select=$('state'), codes=Object.keys(states).sort((a,b)=>states[a].name.localeCompare(states[b].name,'pt'));
const leaders={},paths={},labels={},tip=$('tip'), regions=new Map();
const shape=type=>document.createElementNS('http://www.w3.org/2000/svg',type);
let view='geo',selected='SP';
function tooltip(code) {
  const state=states[code], [,cx,cy]=state[view];
  tip.textContent=state.name; tip.hidden=false;
  tip.style.left=clamp(cx/7,21,79)+'%'; tip.style.top=cy/6.2+'%';
}
function hide(){tip.hidden=true}
for(const code of codes) {
  const s=states[code];
  select.add(new Option(s.name,code));
  regions.set(s.region,s.color);
  const p=paths[code]=shape('path'), label=labels[code]=shape('text');
  p.setAttribute('fill',s.color); p.setAttribute('role','button');
  p.setAttribute('tabindex','0'); p.setAttribute('aria-label',s.name);
  p.onpointerenter=()=>tooltip(code);p.onpointerleave=hide;
  p.onfocus=()=>tooltip(code);p.onblur=hide;
  p.onclick=()=>choose(code);
  p.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(code)}};
  label.textContent=code; label.setAttribute('aria-hidden','true');
  const light=['Northeast','Central-West'].includes(s.region);
  label.setAttribute('fill',light?'#142f30':'#fff');
  label.setAttribute('stroke',s.color);
  svg.append(p);
}
for(const code of codes) {
  leaders[code]=shape('line');svg.append(leaders[code]);
}
for(const code of codes)svg.append(labels[code]);
const offsets={
  geo:{RN:[58,-22],PB:[68,-4],PE:[106,10],AL:[55,14],SE:[46,32],ES:[52,7],RJ:[47,25]},
  cart:{AC:[-43,16],RR:[-36,-16],AP:[30,-23],MS:[-49,0]}
};
for(const region of ['North','Northeast','Central-West','Southeast','South']) {
  const chip=document.createElement('span'),swatch=document.createElement('i');
  swatch.style.background=regions.get(region);chip.append(swatch,region);$('regions').append(chip);
}
const fmt=n=>n.toLocaleString('en-US');
function choose(code) {
  selected=code;select.value=code;hide();
  const s=states[code];
  for(const k of codes)paths[k].setAttribute('aria-pressed',k===code);
  $('stateName').textContent=s.name;
  $('selection').textContent=s.name+' · '+(view==='geo'?fmt(s.area)+' km²':fmt(s.people)+' residents');
  $('region').textContent=s.region+' · '+code;
  $('land').textContent=fmt(s.area)+' km²';
  $('pop').textContent=fmt(s.people);
  $('density').textContent=(s.people/s.area).toFixed(1);
  for(const [key,value] of [['land',s.a],['pop',s.p]]) {
    $(key+'Share').textContent=value.toFixed(value<1?2:1)+'%';
    $(key+'Bar').style.width=value*4+'%';
  }
}
function redraw(mode) {
  view=mode;
  document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===view));
  for (const code of codes) {
    const [d,cx,cy]=states[code][view];
    paths[code].setAttribute('d',d);
    const label=labels[code];
    const [dx,dy]=offsets[view][code]||[0,0], leader=leaders[code];
    label.setAttribute('x',cx+dx);label.setAttribute('y',cy+dy);
    label.style.display=view==='geo'&&code==='DF'?'none':'';
    const outside=!!(dx||dy);
    label.classList.toggle('outside',outside);
    leader.style.display=outside?'':'none';
    if(outside){
      leader.setAttribute('x1',cx);leader.setAttribute('x2',cx+dx-Math.sign(dx)*14);
      leader.setAttribute('y1',cy);leader.setAttribute('y2',cy+dy);
    }
  }
  $('mapnote').textContent=view==='geo'?'Land area · Each shape shows its share of Brazil’s territory. Colors identify the five regions.':'Population · Shape size represents the number of people counted in 2022. Distances are distorted.';
  choose(selected);
}
select.onchange=()=>choose(select.value);
document.querySelectorAll('[data-code]').forEach(b=>b.onclick=()=>choose(b.dataset.code));
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>redraw(b.dataset.view));
redraw('geo');

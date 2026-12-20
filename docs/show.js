'use strict';
const $=id=>document.getElementById(id);
const truck=$('truck'), scene=$('scene'), spin=$('spin');
let angle=0, drag=null, playing=false, timer, warming=false;
const count=108, cache=new Map();
const wrap=n=>(n%count+count)%count;
function frame(n) {
  n=wrap(n);
  if (!cache.has(n)) {
    const im=new Image();
    im.src='media/orbit/'+String(n).padStart(3,'0')+'.webp?v=d21';
    cache.set(n,im);
  }
  return cache.get(n);
}
function show(n) {
  angle=wrap(n);
  const requested=angle;
  const im=frame(angle);
  const paint=()=>{
    if(requested!==angle)return;
    truck.src=im.src;
    scene.setAttribute('aria-valuenow',angle);
    const degrees=Math.round(angle*360/count);
    scene.setAttribute('aria-valuetext',degrees+' degrees from starting view');
    $('readout').textContent=degrees+'°';
  };
  if(im.complete&&im.naturalWidth)paint();else im.onload=paint;
  for(const step of [1,-1,2,-2])frame(angle+step);
}
function warm() {
  if(warming)return;
  warming=true;
  const start=angle;
  let step=0;
  const interval=setInterval(()=>{
    frame(start+step);frame(start-step);
    if(++step>count/2)clearInterval(interval);
  },45);
}
function auto(enable) {
  clearInterval(timer);playing=enable;
  spin.textContent=playing?'Ⅱ':'▶';
  spin.title=playing?'Pause rotation':'Start rotation';
  spin.setAttribute('aria-label',spin.title);
  if(playing){
    warm();
    timer=setInterval(()=>{if(frame(angle+1).naturalWidth)show(angle+1)},85);
  }
}
function manual(n){auto(false);show(n)}
spin.onclick=()=>auto(!playing);
$('prev').onclick=()=>manual(angle-1);
$('next').onclick=()=>manual(angle+1);
$('reset').onclick=()=>manual(0);
scene.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  auto(false);warm();
  scene.setPointerCapture(e.pointerId);
  drag={x:e.clientX,n:angle};
};
scene.onpointermove=e=>{
  if(drag&&e.isPrimary)show(drag.n+Math.round((drag.x-e.clientX)/scene.clientWidth*count));
};
scene.onlostpointercapture=()=>drag=null;
scene.onkeydown=e=>{
  const keys={ArrowLeft:angle-1,ArrowRight:angle+1,Home:0,End:107};
  if(e.key in keys){manual(keys[e.key]);e.preventDefault()}
  if(e.key===' '){auto(!playing);e.preventDefault()}
};
new IntersectionObserver(([e])=>{if(!e.isIntersecting)auto(false)}).observe(scene);
document.addEventListener('visibilitychange',()=>{if(document.hidden)auto(false)});
show(0);
const groups={
  Body:[['three','Front three-quarter'],['openAll','All four doors open'],['lamp','Headlamp and indicator'],['hub','Six-lug alloy wheel'],['gate-rear-down','Lowered tailgate'],['front','Front elevation'],['rear','Rear elevation'],['left','Driver side'],['right','Passenger side'],['cargo','Looking into the bed']],
  Cabin:[['driver','Behind the wheel'],['rear-left','Rear door opening'],['stack','Climate controls and cassette deck'],['master','Window switches'],['bench','Gray cloth bench'],['rider','From the passenger seat'],['glassMark','Tempered side glass'],['armPull','Driver’s door trim']],
  Details:[['visorRight', 'Passenger visor and warning label'], ['steerHub', 'Steering pad and emblem'], ['rearVision', 'Rearview mirror'], ['cupDeck21', 'Lined cupholders'], ['tiePost', 'Cargo hook'], ['caliperSpring', 'Pad spring and pins'], ['treadGroove', 'Tread blocks and sipes'], ['fillerSide', 'Recessed fuel door pull']],
  Chassis:[['brake','Front disc and upper control arm'],['springline','Rear leaf spring and damper'],['underall','Frame, drivetrain and spare']]
};
const picks=['openAll','driver','lamp','steerHub','gate-rear-down','bench','brake','springline'];
const all=Object.values(groups).flat();
let list=[], current=0;
const src=k=>'media/d21/'+k+'.webp';
const zoom=$('zoom');
function select(delta){
  current=(current+list.length+delta)%list.length;
  const [key,name]=list[current];
  $('large').src=src(key);$('large').alt=name;
  $('caption').textContent=name;
  $('index').textContent=(current+1)+' / '+list.length;
}
function render(tag){
  for(const b of $('tags').children)b.setAttribute('aria-pressed',b.textContent===tag);
  list=groups[tag]||picks.map(k=>all.find(([v])=>k===v));
  $('grid').replaceChildren();
  list.forEach(([k,name],i)=>{
    const fig=document.createElement('figure');
    if(i<2||list.length===10&&i<4||list.length===3&&i===2||list.length===6)fig.className='wide';
    if(['front','rear','left','right'].includes(k))fig.classList.add('elevation');
    if(list.length===3&&i===2)fig.style.gridColumn='1 / -1';
    fig.innerHTML='<button aria-label="Enlarge '+name+'"><img loading="lazy" alt="'+name+'" src="'+src(k)+'"></button><figcaption><em>'+String(i+1).padStart(2,'0')+'</em>'+name+'</figcaption>';
    fig.querySelector('button').onclick=()=>{current=i;select(0);zoom.showModal()};
    $('grid').append(fig);
  });
}
for(const label of ['Highlights',...Object.keys(groups)]){
  const b=document.createElement('button');b.textContent=label;b.onclick=()=>render(label);$('tags').append(b);
}
render('Highlights');
$('close').onclick=()=>zoom.close();
$('back').onclick=()=>select(-1);
$('ahead').onclick=()=>select(1);
zoom.onclick=e=>{if(e.target===zoom)zoom.close()};
zoom.onkeydown=e=>{if(e.key==='ArrowLeft')select(-1);if(e.key==='ArrowRight')select(1)};
for(const section of document.querySelectorAll('.cinema')){
const vid=section.querySelector('video'), chapters=[...section.querySelectorAll('[data-t]')];
vid.onplay=()=>{for(const other of document.querySelectorAll('video'))if(other!==vid)other.pause()};
if(section.closest('#comparison'))
document.querySelector('.go').addEventListener('click',()=>{
  if(vid.ended)vid.currentTime=0;
  vid.play().catch(()=>vid.focus());
});
chapters.forEach(b=>b.onclick=()=>{
  vid.currentTime=Number(b.dataset.t);
  vid.play().catch(()=>vid.focus());
  if(vid.getBoundingClientRect().top<0)vid.scrollIntoView({block:'center'});
});
vid.ontimeupdate=()=>{
  for(const [i,b] of chapters.entries()){
    b.setAttribute('aria-current',Number(b.dataset.t)<=vid.currentTime&&(!chapters[i+1]||Number(chapters[i+1].dataset.t)>vid.currentTime));
  }
};
}

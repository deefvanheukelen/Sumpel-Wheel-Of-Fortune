'use strict';
const $=id=>document.getElementById(id);
const {TAU,mod,clamp,winnerIndex,boundaryCount,angularDelta,decayStep}=WheelCore;
let config=WheelConfig.load();
let activeItems=WheelConfig.activeIndices(config).map(i=>config.items[i]);
function syncActiveItems(){activeItems=WheelConfig.activeIndices(config).map(i=>config.items[i]);invalidateLayer()}
function persist(){return WheelConfig.save(config)}
let rotation=-(TAU/activeItems.length)/2, spinning=false, gesture=null, raf=0, selected=-1;
let canvas=$('wheel'),ctx=canvas.getContext('2d'),wheelWrap=$('wheelWrap'),stage=document.querySelector('.stage');
const playResult=$('playResult');
let playMode=false,nativePlay=false,enteringNative=false;
const {contrast,drawPhoto,drawLabel}=WheelPhotoCore;
const C=400,R=380,OUT=357,INNER=79;
function sizeCanvas(){
  const rect=canvas.getBoundingClientRect(),pixels=Math.max(1,Math.round(rect.width*Math.min(3,window.devicePixelRatio||1)));
  if(canvas.width!==pixels||canvas.height!==pixels){canvas.width=pixels;canvas.height=pixels;}
  drawWheel();
}
// A measured square avoids grid/container-unit sizing inconsistencies in native fullscreen.
function sizePlayWheel(){
  if(!playMode){stage.style.removeProperty('--play-diameter');return}
  const {width,height}=stage.getBoundingClientRect();
  const diameter=Math.floor(Math.min(width,height));
  if(diameter>0)stage.style.setProperty('--play-diameter',diameter+'px');
}
function refreshPlayGeometry(){sizePlayWheel();sizeCanvas()}
function circle(x,y,r,fill){ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=fill;ctx.fill()}
function gradientRadial(r,stops){const g=ctx.createRadialGradient(0,0,r*.18,0,0,r);for(const [p,c] of stops)g.addColorStop(p,c);return g}
const photoImages=new Map();
let photoLoadGeneration=0,rotatingLayer=null,layerDirty=true;
function invalidateLayer(){layerDirty=true}
async function loadWheelPhotos(){
  const generation=++photoLoadGeneration;
  photoImages.clear();invalidateLayer();drawWheel();
  const ids=[...new Set(config.items.map(item=>item.photo?.id).filter(Boolean))];
  for(const id of ids){
    try{
      const blob=await WheelPhotos.get(id);
      if(!blob)continue;
      const image=await WheelPhotos.decode(blob);
      if(generation!==photoLoadGeneration)return;
      photoImages.set(id,image);
    }catch{}
  }
  if(generation===photoLoadGeneration){invalidateLayer();drawWheel()}
}
function drawSegments(target){
  const n=activeItems.length,slice=TAU/n;
  for(let i=0;i<n;i++){
    const start=-Math.PI/2+i*slice,end=start+slice,mid=(start+end)/2,item=activeItems[i];
    const path=()=>{target.beginPath();target.moveTo(0,0);target.arc(0,0,OUT,start,end);target.closePath()};
    path();target.fillStyle=item.color;target.fill();
    const gloss=target.createRadialGradient(0,0,INNER,0,0,OUT);gloss.addColorStop(0,'#00000022');gloss.addColorStop(.5,'#ffffff0d');gloss.addColorStop(1,'#00000016');target.fillStyle=gloss;target.fill();
    const image=item.photo&&photoImages.get(item.photo.id);
    if(image){target.save();target.rotate(mid);drawPhoto(target,image,n,item.photo);target.restore();path()}
    target.strokeStyle='#ffffff75';target.lineWidth=n>16?1.5:2.5;target.stroke();
    target.save();target.rotate(mid);drawLabel(target,item,n,!!image);target.restore();
  }
  const studs=Math.max(24,Math.min(48,n*4));
  for(let i=0;i<studs;i++){
    const a=i*TAU/studs,r=368,x=Math.cos(a)*r,y=Math.sin(a)*r;
    for(const [color,radius] of [['#a87524',5.1],['#fff0bd',3.8]]){target.beginPath();target.arc(x,y,radius,0,TAU);target.fillStyle=color;target.fill()}
  }
}
function drawRotatingLayer(){
  const wanted=Math.max(1,Math.min(2048,canvas.width));
  if(!rotatingLayer)rotatingLayer=document.createElement('canvas');
  if(rotatingLayer.width!==wanted||rotatingLayer.height!==wanted){rotatingLayer.width=wanted;rotatingLayer.height=wanted;layerDirty=true}
  const target=rotatingLayer.getContext('2d');
  if(!target){drawSegments(ctx);return}
  if(layerDirty){
    target.setTransform(wanted/800,0,0,wanted/800,0,0);target.clearRect(0,0,800,800);
    target.save();target.translate(C,C);drawSegments(target);target.restore();layerDirty=false;
  }
  ctx.drawImage(rotatingLayer,-C,-C,800,800);
}
function drawWheel(){
  if(!ctx)return;
  ctx.setTransform(canvas.width/800,0,0,canvas.height/800,0,0);ctx.clearRect(0,0,800,800);ctx.save();ctx.translate(C,C);
  circle(0,0,R+4,'#342b25');
  const rim=gradientRadial(R,[[0,'#e7b548'],[.91,'#b67a23'],[.94,'#f8d57b'],[.98,'#ffecb4'],[1,'#b77a27']]);
  circle(0,0,R,rim);circle(0,0,OUT+3,'#e6b24e');
  ctx.save();ctx.rotate(mod(rotation,TAU));
  drawRotatingLayer();
  ctx.restore();
  circle(0,0,INNER+5,'#76501e');circle(0,0,INNER+2,gradientRadial(INNER+2,[[0,'#ffdea0'],[.81,'#e7ad45'],[.96,'#fff3bd'],[1,'#b97d25']]));
  circle(0,0,INNER-8,gradientRadial(INNER-8,[[0,'#326fc4'],[.7,'#245aab'],[1,'#183b78']]));
  ctx.beginPath();ctx.arc(0,0,INNER-13,0,TAU);ctx.strokeStyle='#ffffff45';ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle='#fff';ctx.font='650 70px Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('S',0,3);
  ctx.restore();
}
let audio=null, noiseBuffer=null,lastTick=-1000,tickTimer=null;
function unlockAudio(){
  if(!config.sound)return;
  try{
    if(!audio){audio=new (window.AudioContext||window.webkitAudioContext)();noiseBuffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*.032),audio.sampleRate);const data=noiseBuffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/data.length,2.4)}
    if(audio.state==='suspended')audio.resume().catch(()=>{});
  }catch{}
}
function clickSound(){
  if(!config.sound||!audio||audio.state!=='running')return;
  try{
    const t=audio.currentTime;
    const source=audio.createBufferSource(),bp=audio.createBiquadFilter(),gain=audio.createGain();source.buffer=noiseBuffer;bp.type='bandpass';bp.frequency.value=1850+Math.random()*550;bp.Q.value=.7;gain.gain.setValueAtTime(.33,t);gain.gain.exponentialRampToValueAtTime(.001,t+.035);source.connect(bp).connect(gain).connect(audio.destination);source.start(t);source.stop(t+.04);
    const osc=audio.createOscillator(),og=audio.createGain();osc.type='triangle';osc.frequency.setValueAtTime(930,t);osc.frequency.exponentialRampToValueAtTime(510,t+.022);og.gain.setValueAtTime(.066,t);og.gain.exponentialRampToValueAtTime(.001,t+.024);osc.connect(og).connect(audio.destination);osc.start(t);osc.stop(t+.025);
  }catch{}
}
function tick(old,newR,now){
  if(boundaryCount(old,newR,activeItems.length)===0||now-lastTick<32)return;
  lastTick=now;clickSound();$('pointer').classList.add('tick');clearTimeout(tickTimer);tickTimer=setTimeout(()=>$('pointer').classList.remove('tick'),80);
}
function advance(delta,now){const old=rotation;rotation+=delta;tick(old,rotation,now);drawWheel()}
function setState(state){
  const busy=state==='Draait…'||state==='Loslaten om te draaien';
  stage.classList.toggle('spinning',busy);$('stageState').textContent=state;$('playState').textContent=state;$('spin').disabled=busy;$('playSpin').disabled=busy;$('playSpin').setAttribute('aria-label',busy?'Het rad draait':'Draai het rad');$('settings').disabled=busy;$('edit').disabled=busy;$('restartRound').disabled=busy;$('playRestart').disabled=busy;
  for(const id of ['spin','playSpin'])$(id).querySelector('span').textContent=state==='Draait…'?'Het rad draait…':'Draai het rad';
}
function renderOptions(){
  const reduced=config.eliminate&&activeItems.length<config.items.length;
  $('segmentCount').textContent=activeItems.length+' vakken';
  $('optionsSubtitle').textContent=config.eliminate?activeItems.length+' van '+config.items.length+' over':activeItems.length+' gelijke vakken';
  $('restartRound').hidden=$('playRestart').hidden=!reduced;
  const list=$('optionList');list.replaceChildren();
  activeItems.forEach((item,i)=>{const row=document.createElement('div');row.className='option'+(selected===i?' active':'');const dot=document.createElement('span');dot.className='swatch';dot.style.backgroundColor=item.color;const label=document.createElement('span');label.className='option-label';label.textContent=item.label;const check=document.createElement('span');check.className='check';check.textContent='✓';check.setAttribute('aria-hidden','true');row.append(dot,label,check);list.append(row)});
}
function resetResult(){
  selected=-1;const card=$('resultCard');card.classList.remove('winner');$('resultLabel').textContent='Uitkomst';$('resultText').textContent='Wat wordt het?';$('resultHint').textContent='Draai het rad en ontdek het!';renderOptions();
}
function showWinner(){
  selected=winnerIndex(rotation,activeItems.length);
  const item=activeItems[selected],card=$('resultCard');
  card.classList.add('winner');card.style.setProperty('--win-color',item.color);card.style.setProperty('--win-ink',contrast(item.color));
  $('resultLabel').textContent='Het resultaat';$('resultText').textContent=item.label;
  let hint='Het rad heeft gekozen!';
  if(WheelConfig.removeWinner(config,selected)){
    selected=-1;syncActiveItems();rotation=-TAU/activeItems.length/2;persist();drawWheel();
    hint=activeItems.length===2?'Dit vak valt weg. De laatste 2 blijven op het rad.':'Dit vak valt weg. Nog '+activeItems.length+' vakken over.';
  }else if(config.eliminate){
    hint='De laatste 2 vakken blijven op het rad.';
  }
  $('resultHint').textContent=hint;renderOptions();
  const active=$('optionList').querySelector('.active');if(active){const list=$('optionList');const r=active.offsetTop-list.offsetTop;if(r<list.scrollTop||r+active.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=clamp(r-list.clientHeight/2,0,list.scrollHeight-list.clientHeight)}
  celebrate(item.color);showPlayResult(item,config.eliminate?hint:'');
}
function restartRound(){
  if(spinning||gesture||!config.eliminate||activeItems.length===config.items.length)return;
  config.remaining=null;syncActiveItems();rotation=-TAU/activeItems.length/2;persist();resetResult();drawWheel();
  setState('Klaar om te draaien');
}
$('restartRound').addEventListener('click',restartRound);
$('playRestart').addEventListener('click',restartRound);
function startSpin(velocity){
  if(spinning)return;
  unlockAudio();resetResult();spinning=true;setState('Draait…');$('resultText').textContent='Even wachten…';$('resultHint').textContent='Het rad draait uit.';let speed=clamp(Math.abs(velocity),.9,24)*Math.sign(velocity||1),prev=performance.now();
  function frame(now){
    const dt=Math.max(0,(now-prev)/1000);prev=now;
    const remaining=Math.log(Math.abs(speed)/.12)/.58;const step=decayStep(speed,Math.min(dt,Math.max(0,remaining)),.58);advance(step.delta,now);speed=step.speed;
    if(Math.abs(speed)>.120001){raf=requestAnimationFrame(frame);return}
    rotation=mod(rotation,TAU);drawWheel();spinning=false;setState('Klaar om te draaien');showWinner();
  }
  raf=requestAnimationFrame(frame);
}
function randomSpin(){
  if(spinning||gesture)return;
  const buf=new Uint32Array(2);if(window.crypto?.getRandomValues)crypto.getRandomValues(buf);else{buf[0]=Math.random()*4294967296;buf[1]=Math.random()*4294967296}
  const v=10+buf[0]/4294967296*13;startSpin((buf[1]%2?1:-1)*v);
}
function position(e){return{x:e.clientX,y:e.clientY,t:performance.now()}}
canvas.addEventListener('pointerdown',e=>{
  if(spinning||gesture||e.button!==0)return;
  e.preventDefault();unlockAudio();const rect=canvas.getBoundingClientRect(),p=position(e);
  gesture={id:e.pointerId,first:p,last:p,center:{x:rect.left+rect.width/2,y:rect.top+rect.height/2},radius:rect.width/2,mode:null,travel:0,samples:[],startRotation:rotation,moved:false};
  try{canvas.setPointerCapture(e.pointerId)}catch{}
});
canvas.addEventListener('pointermove',e=>{
  if(!gesture||gesture.id!==e.pointerId)return;
  e.preventDefault();const g=gesture,p=position(e),dx=p.x-g.first.x,dy=p.y-g.first.y;
  if(!g.mode){
    if(Math.hypot(dx,dy)<7)return;
    const ax=g.first.x-g.center.x,ay=g.first.y-g.center.y,dist=Math.hypot(ax,ay);
    const tangency=Math.abs(ax*dy-ay*dx)/(Math.max(1,dist)*Math.hypot(dx,dy));
    g.mode=dist<g.radius*.28||tangency<.30?(Math.abs(dx)>=Math.abs(dy)?'linear-x':'linear-y'):'angular';
    g.moved=true;resetResult();setState('Loslaten om te draaien');
  }
  const da=angularDelta(g.last,p,g.center,g.mode,g.radius),dt=Math.max(1,p.t-g.last.t);
  const old=rotation;advance(clamp(da,-.8,.8),p.t);g.travel+=Math.hypot(p.x-g.last.x,p.y-g.last.y);
  g.samples.push({t:p.t,delta:rotation-old,dt});
  g.samples=g.samples.filter(s=>p.t-s.t<135);g.last=p;
});
function release(e,cancelled=false){
  if(!gesture||gesture.id!==e.pointerId)return;
  const g=gesture;gesture=null;
  try{if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId)}catch{}
  if(!g.moved){setState('Klaar om te draaien');return}
  if(cancelled){setState('Klaar om te draaien');return}
  let dt=0,dr=0;const now=performance.now();
  for(const s of g.samples){if(now-s.t<155){dt+=s.dt;dr+=s.delta}}
  let v=dt>0?dr/(dt/1000):0;
  if(now-g.last.t>120)v*=Math.exp(-(now-g.last.t-120)/110);
  const overall=rotation-g.startRotation;
  if(Math.abs(v)<.35)v=Math.sign(overall||dr||1)*.9;
  startSpin(v*1.3);
}
canvas.addEventListener('pointerup',e=>release(e));canvas.addEventListener('pointercancel',e=>release(e,true));canvas.addEventListener('lostpointercapture',e=>{if(gesture?.id===e.pointerId)release(e,true)});
canvas.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();randomSpin()}});
$('spin').addEventListener('click',randomSpin);
$('playSpin').addEventListener('click',randomSpin);
function updateSound(){
  const on=config.sound, label=on?'Geluid uitschakelen':'Geluid inschakelen';
  const markup=on?'<path d="M3 9v6h4l5 4V5L7 9H3z"/><path d="M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>':'<path d="M3 9v6h4l5 4V5L7 9H3z"/><path d="m16 9 6 6m0-6-6 6"/>';
  for(const [button,icon,text] of [['sound','soundIcon','soundText'],['playSound','playSoundIcon','playSoundText']]){
    $(button).setAttribute('aria-pressed',String(on));$(button).setAttribute('aria-label',label);
    $(text).textContent=on?'Geluid aan':'Geluid uit';$(icon).innerHTML=markup;
  }
}
function toggleSound(){config.sound=!config.sound;updateSound();persist();if(config.sound)unlockAudio()}
$('sound').addEventListener('click',toggleSound);
$('playSound').addEventListener('click',toggleSound);
function fullscreenElement(){return document.fullscreenElement||document.webkitFullscreenElement||null}
function setPlayMode(on){
  playMode=on;stage.classList.toggle('play-mode',on);document.body.classList.toggle('wheel-playing',on);
  for(const el of document.querySelectorAll('body > .topbar, .main > .intro, .main > footer, .game-layout > .side'))el.inert=on;
  if(!on&&playResult.open)playResult.close();
  if(!on){$('fullscreen').focus({preventScroll:true})}
  else {$('exitPlay').focus({preventScroll:true})}
  refreshPlayGeometry();requestAnimationFrame(refreshPlayGeometry);
}
async function enterPlay(){
  if(playMode||enteringNative)return;
  setPlayMode(true);
  const request=stage.requestFullscreen||stage.webkitRequestFullscreen;
  if(!request)return; // Fallback: the dark play area fills the available viewport.
  enteringNative=true;
  try{
    await request.call(stage);
    nativePlay=fullscreenElement()===stage;
  }catch{nativePlay=false}
  finally{enteringNative=false;requestAnimationFrame(refreshPlayGeometry)}
}
async function exitPlay(){
  if(!playMode)return;
  if(playResult.open)playResult.close();
  const exit=document.exitFullscreen||document.webkitExitFullscreen;
  try{if(fullscreenElement()===stage&&exit)await exit.call(document)}catch{}
  nativePlay=false;enteringNative=false;setPlayMode(false);
}
function fullscreenChanged(){
  if(fullscreenElement()===stage){nativePlay=true;if(!playMode)setPlayMode(true);refreshPlayGeometry();requestAnimationFrame(refreshPlayGeometry);return}
  if(nativePlay){nativePlay=false;if(playMode)setPlayMode(false)}
}
document.addEventListener('fullscreenchange',fullscreenChanged);
document.addEventListener('webkitfullscreenchange',fullscreenChanged);
$('fullscreen').addEventListener('click',enterPlay);
$('exitPlay').addEventListener('click',exitPlay);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&playMode&&!fullscreenElement()&&!playResult.open){e.preventDefault();exitPlay()}});
$('dismissPlayResult').addEventListener('click',()=>playResult.close());
playResult.addEventListener('click',e=>{if(e.target===playResult){const r=playResult.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)playResult.close()}});
function showPlayResult(item,hint){
  if(!playMode)return;
  $('playResultText').textContent=item.label;
  $('playResultHint').textContent=hint||'';$('playResultHint').hidden=!hint;
  playResult.style.setProperty('--win-color',item.color);
  playResult.style.setProperty('--win-ink',contrast(item.color));
  if(!playResult.open)playResult.showModal();
}
function openEditor(){
  if(spinning||gesture)return;
  location.href='./settings.html';
}
$('settings').addEventListener('click',openEditor);
$('edit').addEventListener('click',openEditor);
window.addEventListener('pageshow',event=>{
  if(!event.persisted)return;
  config=WheelConfig.load();syncActiveItems();
  rotation=-TAU/activeItems.length/2;resetResult();updateSound();invalidateLayer();loadWheelPhotos();
});
let confettiFrame=0;
function celebrate(color){
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  cancelAnimationFrame(confettiFrame);const cv=$('confetti'),r=stage.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);cv.width=r.width*dpr;cv.height=r.height*dpr;const c=cv.getContext('2d');c.scale(dpr,dpr);
  const palette=[color,'#ffd56c','#fff0ad','#fff','#31cbb3','#f46b86','#86b0f8'];
  const pieces=Array.from({length:65},()=>({x:r.width/2+(Math.random()-.5)*r.width*.22,y:r.height*.27,vx:(Math.random()-.5)*430,vy:-80-Math.random()*210,rot:Math.random()*TAU,vr:(Math.random()-.5)*10,w:4+Math.random()*6,h:5+Math.random()*9,c:palette[Math.floor(Math.random()*palette.length)]}));
  let start=performance.now(),prev=start;
  function loop(now){const dt=Math.min(.05,(now-prev)/1000),age=(now-start)/1000;prev=now;c.clearRect(0,0,r.width,r.height);for(const p of pieces){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=300*dt;p.rot+=p.vr*dt;p.vx*=Math.pow(.94,dt*30);c.save();c.translate(p.x,p.y);c.rotate(p.rot);c.globalAlpha=Math.min(1,Math.max(0,(2.3-age)*2));c.fillStyle=p.c;c.fillRect(-p.w/2,-p.h/2,p.w,p.h);c.restore()}
    if(age<2.3)confettiFrame=requestAnimationFrame(loop);else c.clearRect(0,0,r.width,r.height);
  }confettiFrame=requestAnimationFrame(loop);
}
updateSound();renderOptions();sizeCanvas();loadWheelPhotos();
if('ResizeObserver'in window){
  new ResizeObserver(sizeCanvas).observe(wheelWrap);
  new ResizeObserver(()=>{if(playMode)refreshPlayGeometry()}).observe(stage);
}
window.addEventListener('resize',refreshPlayGeometry);
window.visualViewport?.addEventListener('resize',refreshPlayGeometry);
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));

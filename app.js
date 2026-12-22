'use strict';
const $=id=>document.getElementById(id);
const {TAU,mod,clamp,winnerIndex,boundaryCount,angularDelta,decayStep}=WheelCore;
const PALETTE=['#e95157','#247bc5','#f2b83f','#129b8b','#8056c6','#ea7a36','#159cc0','#c74683','#3b9c50','#c43e60','#7476cb','#e2a722','#008ba3','#f06483','#4180cf','#6b9d37'];
const GIFTS=['Pakje kiezen','Pakje stelen','Wisselen','Nog eens','Geef een pakje','Kies iemand','Verrassing','Iedereen wisselt'];
const STORE='sumpel-wheel-settings-v1';
const makeItems=(labels)=>labels.map((label,i)=>({label,color:PALETTE[i%PALETTE.length]}));
function cleanItems(value){
  if(!Array.isArray(value)||value.length<2||value.length>32)return makeItems(GIFTS);
  return value.map((v,i)=>({label:String(v?.label??'').trim().slice(0,80)||'Vak '+(i+1),color:/^#[0-9a-f]{6}$/i.test(v?.color??'')?v.color:PALETTE[i%PALETTE.length]}));
}
let config={items:makeItems(GIFTS),sound:true};
try{const saved=JSON.parse(localStorage.getItem(STORE));if(saved)config={items:cleanItems(saved.items),sound:saved.sound!==false}}catch{}
function persist(){try{localStorage.setItem(STORE,JSON.stringify(config))}catch{}}
let rotation=-(TAU/config.items.length)/2, spinning=false, gesture=null, raf=0, selected=-1, draft=null;
let canvas=$('wheel'),ctx=canvas.getContext('2d'),wheelWrap=$('wheelWrap'),stage=document.querySelector('.stage');
const dialog=$('editor');
function contrast(hex){
  const c=[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)].map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});
  const l=.2126*c[0]+.7152*c[1]+.0722*c[2];
  return l>.31?'#17233b':'#ffffff';
}
const C=400,R=380,OUT=357,INNER=79;
function sizeCanvas(){
  const rect=canvas.getBoundingClientRect(),pixels=Math.max(1,Math.round(rect.width*Math.min(3,window.devicePixelRatio||1)));
  if(canvas.width!==pixels||canvas.height!==pixels){canvas.width=pixels;canvas.height=pixels;}
  drawWheel();
}
function circle(x,y,r,fill){ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=fill;ctx.fill()}
function gradientRadial(r,stops){const g=ctx.createRadialGradient(0,0,r*.18,0,0,r);for(const [p,c] of stops)g.addColorStop(p,c);return g}
function wrapText(text,maxWidth,maxLines){
  const words=text.split(/\s+/).filter(Boolean),lines=[];let line='';
  for(const word of words){
    const test=line?line+' '+word:word;
    if(ctx.measureText(test).width<=maxWidth){line=test;continue;}
    if(line){lines.push(line);line=''}
    if(ctx.measureText(word).width<=maxWidth)line=word;
    else{
      let part='';for(const char of word){if(ctx.measureText(part+char).width>maxWidth&&part){lines.push(part);part=char}else part+=char}line=part;
    }
  }
  if(line)lines.push(line);
  if(lines.length>maxLines){lines.length=maxLines;let t=lines[maxLines-1];while(t&&ctx.measureText(t+'…').width>maxWidth)t=t.slice(0,-1);lines[maxLines-1]=t+'…'}
  return lines;
}
function drawWheel(){
  if(!ctx)return;
  ctx.setTransform(canvas.width/800,0,0,canvas.height/800,0,0);ctx.clearRect(0,0,800,800);ctx.save();ctx.translate(C,C);
  circle(0,0,R+4,'#342b25');
  const rim=gradientRadial(R,[[0,'#e7b548'],[.91,'#b67a23'],[.94,'#f8d57b'],[.98,'#ffecb4'],[1,'#b77a27']]);
  circle(0,0,R,rim);circle(0,0,OUT+3,'#e6b24e');
  ctx.save();ctx.rotate(mod(rotation,TAU));
  const n=config.items.length,slice=TAU/n;
  for(let i=0;i<n;i++){
    const start=-Math.PI/2+i*slice,end=start+slice,mid=(start+end)/2,item=config.items[i];
    ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,OUT,start,end);ctx.closePath();ctx.fillStyle=item.color;ctx.fill();
    const gloss=ctx.createRadialGradient(0,0,INNER,0,0,OUT);gloss.addColorStop(0,'#00000022');gloss.addColorStop(.5,'#ffffff0d');gloss.addColorStop(1,'#00000016');ctx.fillStyle=gloss;ctx.fill();
    ctx.strokeStyle='#ffffff75';ctx.lineWidth=n>16?1.5:2.5;ctx.stroke();
    ctx.save();ctx.rotate(mid);const rr=(OUT+INNER)/2+7;
    ctx.translate(rr,0);
    // Flip the label on the left half to make the stationary result easy to read.
    if(Math.cos(mid+rotation)<0)ctx.rotate(Math.PI);
    const font=Math.min(34,Math.max(14,230/n+11));
    const maxW=OUT-INNER-52,maxH=Math.max(15,2*rr*Math.sin(slice/2)-14),maxLines=Math.max(1,Math.min(3,Math.floor(maxH/(font*1.12))));
    ctx.font='700 '+font+'px system-ui, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=contrast(item.color);
    let lines=wrapText(item.label,maxW,maxLines);
    if(lines.length===1&&ctx.measureText(lines[0]).width>maxW){lines=wrapText(item.label,maxW,1)}
    lines.forEach((s,j)=>ctx.fillText(s,0,(j-(lines.length-1)/2)*font*1.12,maxW));ctx.restore();
  }
  // Rim studs rotate with the wheel.
  const studs=Math.max(24,Math.min(48,n*4));
  for(let i=0;i<studs;i++){const a=i*TAU/studs;const r=368,x=Math.cos(a)*r,y=Math.sin(a)*r;circle(x,y,5.1,'#a87524');circle(x,y,3.8,'#fff0bd')}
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
  if(boundaryCount(old,newR,config.items.length)===0||now-lastTick<32)return;
  lastTick=now;clickSound();$('pointer').classList.add('tick');clearTimeout(tickTimer);tickTimer=setTimeout(()=>$('pointer').classList.remove('tick'),80);
}
function advance(delta,now){const old=rotation;rotation+=delta;tick(old,rotation,now);drawWheel()}
function setState(state){
  const busy=state==='Draait…'||state==='Loslaten om te draaien';
  stage.classList.toggle('spinning',busy);$('stageState').textContent=state;$('spin').disabled=busy;$('settings').disabled=busy;$('edit').disabled=busy;
  $('spin').querySelector('span').textContent=state==='Draait…'?'Het rad draait…':'Draai het rad';
}
function renderOptions(){
  $('segmentCount').textContent=config.items.length+' vakken';$('optionsSubtitle').textContent=config.items.length+' gelijke vakken';
  const list=$('optionList');list.replaceChildren();
  config.items.forEach((item,i)=>{const row=document.createElement('div');row.className='option'+(selected===i?' active':'');const dot=document.createElement('span');dot.className='swatch';dot.style.backgroundColor=item.color;const label=document.createElement('span');label.className='option-label';label.textContent=item.label;const check=document.createElement('span');check.className='check';check.textContent='✓';check.setAttribute('aria-hidden','true');row.append(dot,label,check);list.append(row)});
}
function resetResult(){
  selected=-1;const card=$('resultCard');card.classList.remove('winner');$('resultLabel').textContent='Uitkomst';$('resultText').textContent='Wat wordt het?';$('resultHint').textContent='Draai het rad en ontdek het!';renderOptions();
}
function showWinner(){
  selected=winnerIndex(rotation,config.items.length);const item=config.items[selected],card=$('resultCard');card.classList.add('winner');card.style.setProperty('--win-color',item.color);card.style.setProperty('--win-ink',contrast(item.color));$('resultLabel').textContent='Het resultaat';$('resultText').textContent=item.label;$('resultHint').textContent='Het rad heeft gekozen!';renderOptions();const active=$('optionList').querySelector('.active');if(active){const list=$('optionList');const r=active.offsetTop-list.offsetTop;if(r<list.scrollTop||r+active.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=clamp(r-list.clientHeight/2,0,list.scrollHeight-list.clientHeight)}
  celebrate(item.color);
}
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
function updateSound(){const on=config.sound;$('sound').setAttribute('aria-pressed',String(on));$('sound').setAttribute('aria-label',on?'Geluid uitschakelen':'Geluid inschakelen');$('soundText').textContent=on?'Geluid aan':'Geluid uit';$('soundIcon').innerHTML=on?'<path d="M3 9v6h4l5 4V5L7 9H3z"/><path d="M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>':'<path d="M3 9v6h4l5 4V5L7 9H3z"/><path d="m16 9 6 6m0-6-6 6"/>'}
$('sound').addEventListener('click',()=>{config.sound=!config.sound;updateSound();persist();if(config.sound)unlockAudio()});
if(!document.documentElement.requestFullscreen||!document.fullscreenEnabled)$('fullscreen').hidden=true;else{
  $('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}});
  document.addEventListener('fullscreenchange',()=>{const on=!!document.fullscreenElement;$('fullscreen').setAttribute('aria-label',on?'Volledig scherm verlaten':'Volledig scherm');$('fullscreen').title=on?'Volledig scherm verlaten':'Volledig scherm';$('fullscreen').querySelector('span').textContent=on?'Scherm verlaten':'Volledig scherm'});
}
function newItem(index){return{label:'Vak '+(index+1),color:PALETTE[index%PALETTE.length]}}
function openEditor(){
  if(spinning||gesture)return;draft=config.items.map(i=>({...i}));$('preset').value='';renderEditor();dialog.showModal();
}
function closeEditor(){if(dialog.open)dialog.close();draft=null}
$('settings').addEventListener('click',openEditor);$('edit').addEventListener('click',openEditor);
$('cancel').addEventListener('click',closeEditor);$('closeEditor').addEventListener('click',closeEditor);
dialog.addEventListener('close',()=>{draft=null});
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeEditor()}});
function updateCount(count){
  if(!draft)return;const n=clamp(Math.round(count),2,32);
  while(draft.length<n)draft.push(newItem(draft.length));if(draft.length>n)draft.length=n;renderEditor();
}
function renderEditor(){
  if(!draft)return;
  $('count').value=draft.length;$('minus').disabled=draft.length<=2;$('plus').disabled=$('addRow').disabled=draft.length>=32;
  const list=$('editorList');list.replaceChildren();
  draft.forEach((item,i)=>{
    const row=document.createElement('div');row.className='editor-row';
    const index=document.createElement('span');index.className='editor-index';index.textContent=i+1;
    const color=document.createElement('input');color.type='color';color.value=item.color;color.setAttribute('aria-label','Kleur vak '+(i+1));color.addEventListener('input',()=>{item.color=color.value});
    const text=document.createElement('input');text.type='text';text.value=item.label;text.maxLength=80;text.placeholder='Tekst vak '+(i+1);text.setAttribute('aria-label','Tekst vak '+(i+1));text.addEventListener('input',()=>{item.label=text.value});
    const del=document.createElement('button');del.className='delete-row';del.disabled=draft.length<=2;del.setAttribute('aria-label','Vak '+(i+1)+' verwijderen');del.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7m4 4v6m4-6v6"/></svg>';del.addEventListener('click',()=>{draft.splice(i,1);renderEditor()});
    row.append(index,color,text,del);list.append(row);
  })
}
$('minus').addEventListener('click',()=>updateCount(draft.length-1));
function addItem(){if(draft.length<32){updateCount(draft.length+1);$('editorList').lastElementChild?.querySelector('input[type=text]')?.focus()}}
$('plus').addEventListener('click',()=>updateCount(draft.length+1));$('addRow').addEventListener('click',addItem);
$('count').addEventListener('change',()=>{const n=Number($('count').value);updateCount(Number.isFinite(n)&&$('count').value!==''?n:draft.length)});
$('preset').addEventListener('change',()=>{switch($('preset').value){case'gifts':draft=makeItems(GIFTS);break;case'numbers':draft=makeItems(Array.from({length:8},(_,i)=>String(i+1)));break;case'yesno':draft=makeItems(['Ja','Nee']);break;default:return}renderEditor();$('preset').value=''});
function shuffled(arr){const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
$('randomize').addEventListener('click',()=>{const a=shuffled(PALETTE);const offset=Math.floor(Math.random()*a.length);draft.forEach((item,i)=>item.color=a[(i+offset)%a.length]);renderEditor()});
$('save').addEventListener('click',()=>{if(!draft)return;const next=cleanItems(draft);config.items=next;persist();rotation=-TAU/next.length/2;resetResult();drawWheel();closeEditor()});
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
updateSound();renderOptions();sizeCanvas();
if('ResizeObserver'in window)new ResizeObserver(sizeCanvas).observe(wheelWrap);else window.addEventListener('resize',sizeCanvas);
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));

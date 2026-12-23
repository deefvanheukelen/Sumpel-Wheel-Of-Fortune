'use strict';
const $=id=>document.getElementById(id);
const {clamp}=WheelCore;
const {PALETTE,GIFTS,makeItems,cleanItems}=WheelConfig;
const config=WheelConfig.load();
$('eliminate').checked=config.eliminate;
$('settingsSound').checked=config.sound;
let draft=config.items.map(i=>({...i,photo:i.photo?{...i.photo}:undefined}));
const pendingPhotos=new Map(),thumbnailUrls=new Map();
let saving=false;

function newItem(index){return{label:'Vak '+(index+1),color:PALETTE[index%PALETTE.length]}}
function updateCount(count){
  if(!draft)return;const n=clamp(Math.round(count),2,32);
  while(draft.length<n)draft.push(newItem(draft.length));if(draft.length>n)draft.length=n;renderEditor();
}
function renderEditor(){
  if(!draft)return;
  $('count').value=draft.length;$('minus').disabled=draft.length<=2;$('plus').disabled=$('addRow').disabled=draft.length>=32;
  const list=$('editorList');list.replaceChildren();
  for(const url of thumbnailUrls.values())URL.revokeObjectURL(url);
  thumbnailUrls.clear();
  draft.forEach((item,i)=>{
    const row=document.createElement('div');row.className='editor-row';
    const index=document.createElement('span');index.className='editor-index';index.textContent=i+1;
    const color=document.createElement('input');color.type='color';color.value=item.color;color.setAttribute('aria-label','Kleur vak '+(i+1));color.addEventListener('input',()=>{item.color=color.value});
    const text=document.createElement('input');text.type='text';text.value=item.label;text.maxLength=80;text.placeholder='Tekst vak '+(i+1);text.setAttribute('aria-label','Tekst vak '+(i+1));text.addEventListener('input',()=>{item.label=text.value});
    const del=document.createElement('button');del.className='delete-row';del.disabled=draft.length<=2;del.setAttribute('aria-label','Vak '+(i+1)+' verwijderen');del.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7m4 4v6m4-6v6"/></svg>';del.addEventListener('click',()=>{draft.splice(i,1);renderEditor()});
    const photoButton=document.createElement('button');photoButton.type='button';photoButton.className='photo-row-button'+(item.photo?' has-photo':'');
    photoButton.title=item.photo?'Foto aanpassen':'Foto toevoegen';photoButton.setAttribute('aria-label',(item.photo?'Foto aanpassen':'Foto toevoegen')+' vak '+(i+1));
    photoButton.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m3 17 6-5 4 4 3-3 5 4"/></svg><span>Foto</span>';
    photoButton.addEventListener('click',()=>openPhotoEditor(item,i));
    row.append(index,color,text,photoButton,del);list.append(row);
    if(item.photo)showThumbnail(photoButton,item.photo.id);
  })
}
$('minus').addEventListener('click',()=>updateCount(draft.length-1));
function addItem(){if(draft.length<32){updateCount(draft.length+1);$('editorList').lastElementChild?.querySelector('input[type=text]')?.focus()}}
$('plus').addEventListener('click',()=>updateCount(draft.length+1));$('addRow').addEventListener('click',addItem);
$('count').addEventListener('change',()=>{const n=Number($('count').value);updateCount(Number.isFinite(n)&&$('count').value!==''?n:draft.length)});
$('preset').addEventListener('change',()=>{switch($('preset').value){case'gifts':draft=makeItems(GIFTS);break;case'numbers':draft=makeItems(Array.from({length:8},(_,i)=>String(i+1)));break;case'yesno':draft=makeItems(['Ja','Nee']);break;default:return}renderEditor();$('preset').value=''});
function shuffled(arr){const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
$('randomize').addEventListener('click',()=>{const a=shuffled(PALETTE);const offset=Math.floor(Math.random()*a.length);draft.forEach((item,i)=>item.color=a[(i+offset)%a.length]);renderEditor()});
function returnToRad(){location.replace('./index.html')}
$('back').addEventListener('click',returnToRad);
$('cancel').addEventListener('click',returnToRad);
$('save').addEventListener('click',async()=>{
  if(!draft||saving)return;
  saving=true;$('save').disabled=true;$('save').textContent='Opslaan…';$('saveError').hidden=true;
  const previous=WheelConfig.load(),next={items:cleanItems(draft),sound:$('settingsSound').checked,eliminate:$('eliminate').checked,remaining:null};
  // Keep the ongoing round on a no-change save. Editing the wheel or disabling the mode starts fresh.
  if(next.eliminate&&previous.eliminate&&JSON.stringify(next.items)===JSON.stringify(previous.items))next.remaining=previous.remaining;
  const ids=new Set(next.items.map(item=>item.photo?.id).filter(Boolean));
  const entries=[...pendingPhotos].filter(([id])=>ids.has(id));
  try{
    await WheelPhotos.write(entries);
    if(!WheelConfig.save(next))throw new Error('Lokale instellingen kunnen niet opgeslagen worden.');
    const removed=[...new Set(previous.items.map(item=>item.photo?.id).filter(id=>id&&!ids.has(id)))];
    try{await WheelPhotos.remove(removed)}catch{}
    returnToRad();
  }catch{
    $('saveError').hidden=false;$('save').disabled=false;$('save').textContent='Opslaan';saving=false;
  }
});
function showThumbnail(button,id){
  const show=blob=>{
    if(!blob||!button.isConnected)return;
    const url=URL.createObjectURL(blob);thumbnailUrls.set(button,url);
    const img=document.createElement('img');img.className='photo-thumb';img.alt='';img.src=url;
    const icon=button.querySelector('svg');if(icon)icon.replaceWith(img);
  };
  if(pendingPhotos.has(id))show(pendingPhotos.get(id));
  else WheelPhotos.get(id).then(show).catch(()=>{});
}

const dialog=$('photoDialog'),cropCanvas=$('cropCanvas'),cropCtx=cropCanvas.getContext('2d');
const pointers=new Map();
let session=null,previewLayout=null;
function photoError(message){$('photoError').textContent=message||'';$('photoError').hidden=!message}
function setCropBusy(busy){
  if(session)session.busy=busy;
  $('cropBusy').hidden=!busy;$('applyCrop').disabled=busy;$('choosePhoto').disabled=busy;
  updateCropControls();
}
function updateCropControls(){
  const photo=session?.photo,enabled=!!(photo&&session.image&&!session.busy);
  $('cropEmpty').hidden=!!session?.image||!!session?.busy;
  $('cropZoom').disabled=$('zoomIn').disabled=$('zoomOut').disabled=$('resetCrop').disabled=$('photoText').disabled=!enabled;
  $('removePhoto').disabled=!photo||!!session?.busy;
  $('cropZoom').value=photo?.zoom||1;$('cropZoomValue').textContent=Math.round((photo?.zoom||1)*100)+'%';
  $('photoText').checked=photo?.showText!==false;
  $('choosePhoto').textContent=photo?'Andere foto kiezen':'Foto kiezen';
  if(enabled){$('zoomOut').disabled=photo.zoom<=1.0001;$('zoomIn').disabled=photo.zoom>=3.9999}
}
function drawCrop(){
  if(!session||!dialog.open)return;
  const rect=cropCanvas.getBoundingClientRect();
  if(rect.width<=0||rect.height<=0)return;
  const dpr=Math.min(3,window.devicePixelRatio||1),w=rect.width,h=rect.height;
  const pw=Math.max(1,Math.round(w*dpr)),ph=Math.max(1,Math.round(h*dpr));
  if(cropCanvas.width!==pw||cropCanvas.height!==ph){cropCanvas.width=pw;cropCanvas.height=ph}
  cropCtx.setTransform(pw/w,0,0,ph/h,0,0);cropCtx.clearRect(0,0,w,h);
  const b=WheelPhotoCore.bounds(draft.length),scale=Math.min((w-26)/b.w,(h-26)/b.h);
  if(!Number.isFinite(scale)||scale<=0)return;
  const ox=w/2-b.cx*scale,oy=h/2-b.cy*scale;
  previewLayout={scale,ox,oy};
  cropCtx.save();cropCtx.translate(ox,oy);cropCtx.scale(scale,scale);
  WheelPhotoCore.segmentPath(cropCtx,draft.length);cropCtx.fillStyle=session.item.color;cropCtx.fill();
  if(session.image&&session.photo)WheelPhotoCore.drawPhoto(cropCtx,session.image,draft.length,session.photo);
  WheelPhotoCore.segmentPath(cropCtx,draft.length);cropCtx.strokeStyle='#ffffffc9';cropCtx.lineWidth=1.5/scale;cropCtx.stroke();
  if(session.image&&session.photo?.showText!==false)WheelPhotoCore.drawLabel(cropCtx,{...session.item,label:session.item.label||'',photo:session.photo},draft.length,true);
  cropCtx.restore();
}
async function loadPhotoForSession(current){
  if(!current.photo)return;
  const seq=++current.seq;setCropBusy(true);
  try{
    const blob=pendingPhotos.get(current.photo.id)||await WheelPhotos.get(current.photo.id);
    const image=await WheelPhotos.decode(blob);
    if(session!==current||seq!==current.seq)return;
    current.image=image;
  }catch(err){
    if(session!==current||seq!==current.seq)return;
    photoError('De opgeslagen foto is niet beschikbaar. Kies indien nodig een andere foto.');
  }finally{
    if(session===current&&seq===current.seq){setCropBusy(false);drawCrop()}
  }
}
function openPhotoEditor(item,index){
  if(saving||dialog.open)return;
  session={item,photo:item.photo?{...item.photo}:null,image:null,blob:null,busy:false,seq:0};
  pointers.clear();photoError('');$('photoTitle').textContent='Foto · vak '+(index+1);
  dialog.showModal();setCropBusy(false);drawCrop();
  if(session.photo)loadPhotoForSession(session);else $('photoFile').click();
}
$('choosePhoto').addEventListener('click',()=>$('photoFile').click());
$('photoFile').addEventListener('change',async()=>{
  const file=$('photoFile').files?.[0];$('photoFile').value='';
  if(!file||!session)return;
  const current=session,seq=++current.seq;
  setCropBusy(true);photoError('');
  try{
    const {blob,image}=await WheelPhotos.prepare(file);
    if(session!==current||seq!==current.seq)return;
    current.photo={id:WheelPhotos.newId(),zoom:1,x:0,y:0,showText:current.photo?.showText!==false};
    current.blob=blob;current.image=image;
  }catch(err){if(session===current&&seq===current.seq)photoError(err.message||'De foto kan niet geopend worden.')}
  finally{if(session===current&&seq===current.seq){setCropBusy(false);drawCrop()}}
});
function setZoom(value,anchor){
  if(!session?.image||!session.photo||session.busy)return;
  const image=session.image;
  session.photo=WheelPhotoCore.zoomAt(draft.length,image.naturalWidth,image.naturalHeight,session.photo,value,anchor?.x,anchor?.y);
  updateCropControls();drawCrop();
}
function panCrop(dx,dy){
  if(!session?.image||!session.photo||!previewLayout||session.busy)return;
  const image=session.image;
  session.photo=WheelPhotoCore.pan(draft.length,image.naturalWidth,image.naturalHeight,session.photo,dx/previewLayout.scale,dy/previewLayout.scale);
  drawCrop();
}
function localAnchor(x,y){
  const rect=cropCanvas.getBoundingClientRect(),l=previewLayout;
  return {x:(x-rect.left-l.ox)/l.scale,y:(y-rect.top-l.oy)/l.scale};
}
$('cropZoom').addEventListener('input',()=>setZoom(Number($('cropZoom').value)));
$('zoomOut').addEventListener('click',()=>setZoom(session?.photo?.zoom-.15));
$('zoomIn').addEventListener('click',()=>setZoom(session?.photo?.zoom+.15));
$('photoText').addEventListener('change',()=>{if(session?.photo){session.photo.showText=$('photoText').checked;drawCrop()}});
$('resetCrop').addEventListener('click',()=>{if(session?.photo){Object.assign(session.photo,{zoom:1,x:0,y:0});updateCropControls();drawCrop()}});
$('removePhoto').addEventListener('click',()=>{if(session){session.seq++;session.photo=null;session.image=null;session.blob=null;photoError('');updateCropControls();drawCrop()}});
cropCanvas.addEventListener('pointerdown',e=>{
  if(!session?.image||session.busy||e.button!==0)return;
  e.preventDefault();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});try{cropCanvas.setPointerCapture(e.pointerId)}catch{}
});
cropCanvas.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId)||!session?.image||session.busy)return;
  e.preventDefault();
  const before=[...pointers.values()],old=pointers.get(e.pointerId),next={x:e.clientX,y:e.clientY};pointers.set(e.pointerId,next);
  if(before.length===1){panCrop(next.x-old.x,next.y-old.y);return}
  if(before.length===2&&previewLayout){
    const after=[...pointers.values()],dist=a=>Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),mid=a=>({x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2});
    const oldMid=mid(before),newMid=mid(after),oldDist=dist(before);
    if(oldDist>2)setZoom(session.photo.zoom*dist(after)/oldDist,localAnchor(oldMid.x,oldMid.y));
    panCrop(newMid.x-oldMid.x,newMid.y-oldMid.y);
  }
});
function releaseCrop(e){pointers.delete(e.pointerId)}
for(const type of ['pointerup','pointercancel','lostpointercapture'])cropCanvas.addEventListener(type,releaseCrop);
cropCanvas.addEventListener('wheel',e=>{if(!session?.image||!previewLayout)return;e.preventDefault();setZoom(session.photo.zoom*Math.exp(-e.deltaY*.002),localAnchor(e.clientX,e.clientY))},{passive:false});
cropCanvas.addEventListener('keydown',e=>{
  const delta={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[e.key];
  if(delta){e.preventDefault();panCrop(...delta)}else if(e.key==='+'||e.key==='-'){e.preventDefault();setZoom(session?.photo?.zoom+(e.key==='+'?.15:-.15))}
});
function closeCrop(){if(dialog.open)dialog.close()}
$('photoClose').addEventListener('click',closeCrop);$('cancelCrop').addEventListener('click',closeCrop);
dialog.addEventListener('close',()=>{session=null;previewLayout=null;pointers.clear();$('photoFile').value=''});
$('applyCrop').addEventListener('click',()=>{
  if(!session||session.busy)return;
  const {item,photo,blob}=session;
  if(photo){item.photo={...photo};if(blob)pendingPhotos.set(photo.id,blob)}else delete item.photo;
  closeCrop();renderEditor();
});
if('ResizeObserver'in window)new ResizeObserver(drawCrop).observe(cropCanvas);
window.addEventListener('resize',drawCrop);
window.addEventListener('pagehide',()=>{for(const url of thumbnailUrls.values())URL.revokeObjectURL(url);thumbnailUrls.clear()});
renderEditor();
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));

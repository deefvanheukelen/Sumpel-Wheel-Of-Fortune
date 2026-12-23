/* Photo blobs are kept in IndexedDB, separate from the small settings record. */
(function(root){
'use strict';
let dbPromise;
function open(){
  if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
    if(!root.indexedDB){reject(new Error('Lokale foto-opslag is niet beschikbaar.'));return}
    const request=indexedDB.open('sumpel-wheel-photos-v1',1);
    request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains('photos'))db.createObjectStore('photos')};
    request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();dbPromise=null};resolve(db)};
    request.onerror=()=>reject(request.error||new Error('Foto-opslag kan niet geopend worden.'));
    request.onblocked=()=>reject(new Error('Foto-opslag is tijdelijk bezet.'));
  }).catch(err=>{dbPromise=null;throw err});
  return dbPromise;
}
async function get(id){
  const db=await open();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('photos','readonly'),req=tx.objectStore('photos').get(id);
    req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>reject(req.error);tx.onabort=()=>reject(tx.error);
  });
}
async function write(entries){
  if(!entries.length)return;
  const db=await open();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('photos','readwrite'),store=tx.objectStore('photos');
    tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('Foto’s zijn niet opgeslagen.'));
    try{for(const [id,blob] of entries)store.put(blob,id)}catch(err){try{tx.abort()}catch{}reject(err)}
  });
}
async function remove(ids){
  if(!ids.length)return;
  const db=await open();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('photos','readwrite'),store=tx.objectStore('photos');
    tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
    for(const id of ids)store.delete(id);
  });
}
function decode(blob){
  return new Promise((resolve,reject)=>{
    if(!blob){reject(new Error('Foto niet gevonden.'));return}
    const url=URL.createObjectURL(blob),image=new Image();
    image.onload=()=>{URL.revokeObjectURL(url);resolve(image)};
    image.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('Deze afbeelding kan niet gelezen worden. Kies JPG, PNG of WebP.'))};
    image.src=url;
  });
}
async function prepare(file){
  if(!file||file.size>30*1024*1024)throw new Error('Kies een foto van maximaal 30 MB.');
  const image=await decode(file);
  const iw=image.naturalWidth,ih=image.naturalHeight;
  if(!iw||!ih)throw new Error('Deze afbeelding kan niet gelezen worden.');
  const scale=Math.min(1,1200/Math.max(iw,ih));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(iw*scale));canvas.height=Math.max(1,Math.round(ih*scale));
  const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,canvas.width,canvas.height);
  const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('De foto kan niet worden voorbereid.')),'image/webp',.84));
  return {blob,image:await decode(blob)};
}
function newId(){return 'p-'+(root.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)+'-'+Math.random().toString(36).slice(2))}
root.WheelPhotos={get,write,remove,decode,prepare,newId};
})(globalThis);

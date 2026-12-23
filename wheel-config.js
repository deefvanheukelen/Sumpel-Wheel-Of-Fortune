/* Shared settings storage; preserves configurations from version 0.1.0. */
(function(root){
'use strict';
const PALETTE=['#e95157','#247bc5','#f2b83f','#129b8b','#8056c6','#ea7a36','#159cc0','#c74683','#3b9c50','#c43e60','#7476cb','#e2a722','#008ba3','#f06483','#4180cf','#6b9d37'];
const GIFTS=['Pakje kiezen','Pakje stelen','Wisselen','Nog eens','Geef een pakje','Kies iemand','Verrassing','Iedereen wisselt'];
const STORE='sumpel-wheel-settings-v1';
const makeItems=(labels)=>labels.map((label,i)=>({label,color:PALETTE[i%PALETTE.length]}));
function cleanItems(value){
  if(!Array.isArray(value)||value.length<2||value.length>32)return makeItems(GIFTS);
  return value.map((v,i)=>{
    const item={label:String(v?.label??'').trim().slice(0,80)||'Vak '+(i+1),color:/^#[0-9a-f]{6}$/i.test(v?.color??'')?v.color:PALETTE[i%PALETTE.length]};
    const photo=root.WheelPhotoCore?.cleanPhoto(v?.photo);
    if(photo)item.photo=photo;
    return item;
  });
}
function load(){
  let config={items:makeItems(GIFTS),sound:true};
  try{const saved=JSON.parse(localStorage.getItem(STORE));if(saved)config={items:cleanItems(saved.items),sound:saved.sound!==false}}catch{}
  return config;
}
function save(config){try{localStorage.setItem(STORE,JSON.stringify(config));return true}catch{return false}}
root.WheelConfig={PALETTE,GIFTS,makeItems,cleanItems,load,save};
})(globalThis);

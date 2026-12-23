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
function cleanRemaining(value,count){
  if(!Array.isArray(value)||value.length<2||value.length>=count)return null;
  if(value.some((i,pos)=>!Number.isInteger(i)||i<0||i>=count||(pos>0&&i<=value[pos-1])))return null;
  return [...value];
}
// Keep the original wheel intact; a round only stores the indices still in play.
function activeIndices(config){
  return (config.eliminate===true&&cleanRemaining(config.remaining,config.items.length))||config.items.map((_,i)=>i);
}
function removeWinner(config,position){
  const indices=activeIndices(config);
  if(!config.eliminate||indices.length<=2||!Number.isInteger(position)||position<0||position>=indices.length)return false;
  config.remaining=indices.filter((_,i)=>i!==position);
  return true;
}
function load(){
  let config={items:makeItems(GIFTS),sound:true,eliminate:false,remaining:null};
  try{
    const saved=JSON.parse(localStorage.getItem(STORE));
    if(saved){
      config={items:cleanItems(saved.items),sound:saved.sound!==false,eliminate:saved.eliminate===true,remaining:null};
      if(config.eliminate)config.remaining=cleanRemaining(saved.remaining,config.items.length);
    }
  }catch{}
  return config;
}
function save(config){try{localStorage.setItem(STORE,JSON.stringify(config));return true}catch{return false}}
root.WheelConfig={PALETTE,GIFTS,makeItems,cleanItems,activeIndices,removeWinner,load,save};
})(globalThis);

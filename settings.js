'use strict';
const $=id=>document.getElementById(id);
const {clamp}=WheelCore;
const {PALETTE,GIFTS,makeItems,cleanItems}=WheelConfig;
const config=WheelConfig.load();
let draft=config.items.map(i=>({...i}));
function newItem(index){return{label:'Vak '+(index+1),color:PALETTE[index%PALETTE.length]}}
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
function returnToRad(){location.replace('./index.html')}
$('back').addEventListener('click',returnToRad);
$('cancel').addEventListener('click',returnToRad);
$('save').addEventListener('click',()=>{
  if(!draft)return;
  config.items=cleanItems(draft);
  // Preserve changes to the sound toggle if the app is open in another tab.
  config.sound=WheelConfig.load().sound;
  if(WheelConfig.save(config))returnToRad();else $('saveError').hidden=false;
});
renderEditor();
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));

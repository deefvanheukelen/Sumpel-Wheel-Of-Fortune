/* Shared crop geometry and rendering, in the wheel's original 800px coordinates. */
(function(root){
'use strict';
const INNER=84, OUT=357, LABEL_INNER=79;
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const finite=(v,f=0)=>Number.isFinite(Number(v))?Number(v):f;
function cleanPhoto(value){
  if(!value||typeof value.id!=='string'||!/^p-[a-zA-Z0-9-]{8,90}$/.test(value.id))return null;
  return {id:value.id,zoom:clamp(finite(value.zoom,1),1,4),x:clamp(finite(value.x),-1,1),y:clamp(finite(value.y),-1,1),showText:value.showText!==false};
}
function bounds(count){
  const half=Math.PI/clamp(Number(count)||2,2,32);
  const x0=INNER*Math.cos(half),x1=OUT,y=OUT*Math.sin(half);
  return {half,x:x0,y:-y,w:x1-x0,h:2*y,cx:(x0+x1)/2,cy:0};
}
function imageRect(count,iw,ih,photo){
  const b=bounds(count);
  const scale=Math.max(b.w/Math.max(1,iw),b.h/Math.max(1,ih))*clamp(finite(photo?.zoom,1),1,4);
  const w=iw*scale,h=ih*scale,overflowX=Math.max(0,(w-b.w)/2),overflowY=Math.max(0,(h-b.h)/2);
  return {x:b.cx-w/2+clamp(finite(photo?.x),-1,1)*overflowX,y:-h/2+clamp(finite(photo?.y),-1,1)*overflowY,w,h,overflowX,overflowY};
}
function pan(count,iw,ih,photo,dx,dy){
  const r=imageRect(count,iw,ih,photo);
  return {...photo,x:r.overflowX>.001?clamp(finite(photo.x)+dx/r.overflowX,-1,1):0,y:r.overflowY>.001?clamp(finite(photo.y)+dy/r.overflowY,-1,1):0};
}
function zoomAt(count,iw,ih,photo,zoom,ax,ay){
  const b=bounds(count),before=imageRect(count,iw,ih,photo);
  ax=finite(ax,b.cx);ay=finite(ay,b.cy);
  const next={...photo,zoom:clamp(finite(zoom,1),1,4)};
  const centered=imageRect(count,iw,ih,{...next,x:0,y:0});
  const left=ax-(ax-before.x)*centered.w/before.w,top=ay-(ay-before.y)*centered.h/before.h;
  next.x=centered.overflowX>.001?clamp((left-centered.x)/centered.overflowX,-1,1):0;
  next.y=centered.overflowY>.001?clamp((top-centered.y)/centered.overflowY,-1,1):0;
  return next;
}
function segmentPath(ctx,count){
  const {half}=bounds(count);
  ctx.beginPath();ctx.arc(0,0,OUT,-half,half);
  ctx.arc(0,0,INNER,half,-half,true);ctx.closePath();
}
function drawPhoto(ctx,image,count,photo){
  const iw=image.naturalWidth||image.width,ih=image.naturalHeight||image.height;
  if(!iw||!ih)return;
  const r=imageRect(count,iw,ih,photo);
  ctx.save();segmentPath(ctx,count);ctx.clip();ctx.drawImage(image,r.x,r.y,r.w,r.h);ctx.restore();
}
function contrast(hex){
  const c=[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)].map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});
  return .2126*c[0]+.7152*c[1]+.0722*c[2]>.31?'#17233b':'#ffffff';
}
function wrapText(ctx,text,maxWidth,maxLines){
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
function drawLabel(ctx,item,count,hasPhoto){
  if(hasPhoto&&item.photo?.showText===false)return;
  const rr=(OUT+LABEL_INNER)/2+7,font=Math.min(34,Math.max(14,230/count+11));
  const maxW=OUT-LABEL_INNER-52,maxH=Math.max(15,2*rr*Math.sin(Math.PI/count)-14),maxLines=Math.max(1,Math.min(3,Math.floor(maxH/(font*1.12))));
  ctx.save();ctx.translate(rr,0);
  ctx.font='700 '+font+'px system-ui, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle=hasPhoto?'#fff':contrast(item.color);
  if(hasPhoto){ctx.lineWidth=Math.max(3,font*.13);ctx.strokeStyle='#162035dd';ctx.lineJoin='round'}
  const lines=wrapText(ctx,item.label,maxW,maxLines);
  lines.forEach((s,j)=>{const y=(j-(lines.length-1)/2)*font*1.12;if(hasPhoto)ctx.strokeText(s,0,y,maxW);ctx.fillText(s,0,y,maxW)});
  ctx.restore();
}
const api={INNER,OUT,bounds,cleanPhoto,imageRect,pan,zoomAt,segmentPath,drawPhoto,drawLabel,contrast};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
root.WheelPhotoCore=api;
})(typeof globalThis!=='undefined'?globalThis:this);

/* Pure wheel maths, shared by the animation and tests. */
(function(root){
  const TAU=Math.PI*2;
  const mod=(a,n)=>((a%n)+n)%n;
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  function winnerIndex(rotation,count){return Math.floor(mod(-rotation,TAU)/(TAU/count))%count}
  function boundaryCount(a,b,count){const slice=TAU/count;return Math.abs(Math.floor(-a/slice)-Math.floor(-b/slice))}
  function angularDelta(prev,next,center,mode,radius){
    const dx=next.x-prev.x,dy=next.y-prev.y;
    if(mode==='linear-x')return dx*2.7/radius;
    if(mode==='linear-y')return dy*2.7/radius;
    const ax=prev.x-center.x,ay=prev.y-center.y,bx=next.x-center.x,by=next.y-center.y;
    if(Math.hypot(ax,ay)<radius*.10||Math.hypot(bx,by)<radius*.10)return (Math.abs(dx)>=Math.abs(dy)?dx:dy)*2.7/radius;
    return Math.atan2(ax*by-ay*bx,ax*bx+ay*by);
  }
  function decayStep(speed,seconds,friction=.48){const f=Math.exp(-friction*seconds);return{speed:speed*f,delta:speed*(1-f)/friction}}
  const api={TAU,mod,clamp,winnerIndex,boundaryCount,angularDelta,decayStep};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.WheelCore=api;
})(typeof globalThis!=='undefined'?globalThis:this);

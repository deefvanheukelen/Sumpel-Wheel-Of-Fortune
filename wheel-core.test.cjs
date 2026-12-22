const assert=require('node:assert/strict');
const {TAU,mod,winnerIndex,boundaryCount,angularDelta,decayStep}=require('./wheel-core.js');
for(let n=2;n<=32;n++){
 for(let i=0;i<n;i++){
  const center=-(i+.5)*TAU/n;
  for(let turn=-3;turn<=3;turn++)assert.equal(winnerIndex(center+turn*TAU,n),i,'winner index');
 }
}
assert.equal(boundaryCount(-.1,-TAU/4-.1,4),1);
assert.equal(boundaryCount(-.1,TAU-.1,8),8);
assert(Math.abs(angularDelta({x:10,y:0},{x:0,y:10},{x:0,y:0},'angular',10)-Math.PI/2)<1e-10);
assert(angularDelta({x:0,y:0},{x:20,y:0},{x:0,y:0},'linear-x',100)>0);
assert(angularDelta({x:20,y:0},{x:0,y:0},{x:0,y:0},'linear-x',100)<0);
assert(decayStep(10,1).speed<10);
assert(decayStep(-10,1).speed>-10);
const a=decayStep(12,.5),b=decayStep(a.speed,.5),c=decayStep(12,1);
assert(Math.abs(a.delta+b.delta-c.delta)<1e-10);
console.log('PASS: winner calculation, boundary crossings, swipe direction and decay.');

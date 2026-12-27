// Run with node tests/intake.cjs. The response is a teaching model, not a dyno fit.
const assert=require('node:assert/strict');
global.window=global;
const T=require('../assets/three.min.js');
for(const f of ['drivetrain','breathing','model-intake','model-gas','model-exhaust'])require('../'+f+'.js');
const D=ZXDrive,A=ZXAir,d={...D.create(),mode:'flow',playing:true};
const near=(x,y,tol=1e-7)=>assert.ok(Math.abs(x-y)<tol,x+' vs '+y);
const parts={},drivers=[],env={T,part:id=>parts[id]??=new T.Group(),drive:fn=>drivers.push(fn)};
for(const f of [makeIntakeFlow,makeCombustion,makeExhaustFlow])f(env);
const draw=()=>drivers.forEach(fn=>fn(d));
A.enter(d);near(A.steady(d.grip,d.load),6000);
const initial=d.butterfly;A.setGrip(d,1);D.advance(d,60);
assert.ok(d.butterfly>initial&&d.butterfly<A.angle(1));assert.ok(d.rpm>6000&&d.rpm<6300);
for(const load of [0,1,2]){
 d.load=load;
 for(const value of [1,.5,0]){
  A.setGrip(d,value);
  for(let j=0;j<100;j++)D.advance(d,250);
  near(A.steady(value,load),d.rpm,.05);
  if(load>0&&value>0)assert.ok(d.rpm<A.steady(value,load-1));
 }
}
const integrate=(step,slow)=>{
 const state={...D.create(),mode:'flow',playing:true,slow};
 A.enter(state);A.setGrip(state,.85);
 for(let t=0;t<1500;t+=step)D.advance(state,step);
 return state;
};
const fine=integrate(5,120),coarse=integrate(50,120),half=integrate(50,240);
near(fine.rpm,coarse.rpm,.1);near(fine.crank,coarse.crank,.001);
near(half.rpm,coarse.rpm);near(half.crank*2,coarse.crank);
d.playing=false;
const marker=parts.headers.getObjectByName('exhaustMarker');
const plates=[1,2,3,4].map(n=>parts.throttle.getObjectByName('butterfly-'+n));
const spray=[1,2,3,4].map(n=>parts.throttle.getObjectByName('fuel-'+n));
const cylinders=parts.block.getObjectByName('cylinder-sections').children;
for(const grip of [0,.48,1]){
 const before=d.crank;A.setGrip(d,grip);D.advance(d,400);
 near(d.crank,before);near(d.butterfly,A.angle(grip));
 const count=[0,0,0,0];
 for(let i=0;i<720;i++){
  d.crank=D.tau*i/360;draw();
  for(let n=0;n<4;n++){
   const phase=D.cycle(d,3-n);
   near(plates[n].rotation.z,d.butterfly*Math.PI/2);
   assert.equal(spray[n].visible,phase>=12&&phase<A.end(d));
   if(spray[n].visible){count[n]++;assert.ok(D.lift(phase,true)>0)}
  }
  assert.ok(spray.filter(o=>o.visible).length<=1);
 }
 assert.deepEqual(count,Array(4).fill(A.end(d)-12));
}
for(const n of [1,2,3,4]){
 d.airView='port';d.cylinder=n;d.crank=A.localAngle(d,30)*D.tau/360;draw();
 assert.equal(parts.throttle.getObjectByName('inlet-'+n).visible,true);
 assert.deepEqual(cylinders.filter(c=>c.visible).map(c=>c.userData.index),[4-n]);
 assert.equal(spray[n-1].visible,true);
 d.airView='outlet';d.crank=A.localAngle(d,630)*D.tau/360;draw();
 near(marker.position.z,(2.5-n)*72);
 d.crank=A.localAngle(d,1230)*D.tau/360;draw();
 assert.ok(marker.visible&&marker.position.x>750);
}
console.log('Grip response, load, slow motion, all four intake pulses and exhaust tracing passed.');

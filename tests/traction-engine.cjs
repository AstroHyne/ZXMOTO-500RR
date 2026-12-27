// Exercise the engine with deterministic per-cylinder decisions, independently
// of the wheel dynamics. Run from the project root with node tests/traction-engine.cjs.
const assert=require('node:assert/strict');
global.window=global;
const T=require('../assets/three.min.js');
for(const name of ['drivetrain','breathing','model-intake','model-gas'])require('../'+name+'.js');
const D=ZXDrive,A=ZXAir;
const d={...D.create(),mode:'tcs',tcs:{view:'engine',enabled:true},grip:1,butterfly:A.angle(.42)};
const delays=[0,5,17,25];
let cut=1;
global.ZXTCS={
 skip:(d,i)=>d.tcs.enabled&&i===cut,
 delay:(d,i)=>d.tcs.enabled?delays[i]:0
};
const parts={},drivers=[],env={T,part:id=>parts[id]??=new T.Group(),drive:f=>drivers.push(f)};
makeIntakeFlow(env);makeCombustion(env);
const draw=degrees=>{d.crank=degrees*D.tau/360;for(const update of drivers)update(d)};
const cylinders=parts.block.getObjectByName('cylinder-sections').children.map((b,i)=>{
 const n=4-i,port=parts.throttle.getObjectByName('inlet-'+n);
 return {
  b,port,plate:port.getObjectByName('butterfly-'+n),fuel:port.getObjectByName('fuel-'+n),
  gas:b.getObjectByName('charge').material.uniforms,spark:b.getObjectByName('spark'),
  flare:b.getObjectByName('flare'),arrows:b.children.filter(o=>o.name==='flow-arrow')
 };
});
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,x+' vs '+y);
function check(i,skip,delay){
 const {plate,fuel,gas,spark,flare,arrows}=cylinders[i],phase=D.cycle(d,i);
 near(plate.rotation.z,d.butterfly*Math.PI/2);
 assert.equal(fuel.visible,!skip&&A.injecting(d,phase));
 const firing=!skip&&phase>=360+delay&&phase<386+delay;
 assert.equal(spark.visible,firing);
 assert.equal(flare.visible,firing);
 assert.equal(flare.material.uniforms.intensity.value>0,firing);
 near(gas.ignition.value,skip?720:360+delay);
 near(gas.phase.value,phase);
 const bank=phase>=360&&phase<360+delay?1:Math.floor(phase/180);
 assert.equal(gas.pigment.value.getHex(),skip?0x69c1ee:new T.Color(D.colors[bank]).getHex());
 if(phase<180){
  for(const side of ['left','right']){
   const {segments,charge}=plate.userData[side];
   assert.equal(charge.material===segments.material,skip||phase<A.start);
   assert.equal(segments.visible,D.lift(phase,true)>.001);
  }
 }
 const volume=D.lift(phase,true)+D.lift(phase,false);
 assert.equal(arrows.filter(o=>o.visible).length,volume>.003?6:0);
}
for(const view of ['engine','signal']){
 d.tcs.view=view;cut=view==='engine'?1:2;
 const sprays=[0,0,0,0];
 for(let j=0;j<720;j++){
  draw(j);
  for(let i=0;i<4;i++){
   check(i,i===cut,delays[i]);
   sprays[i]+=Number(cylinders[i].fuel.visible);
  }
 }
 assert.deepEqual(sprays,sprays.map((_,i)=>i===cut?0:A.end(d)-A.start));
}
// Single-runner inspection, then return to ordinary intake/cycle playback.
d.tcs.view='throttle';
for(const n of [1,2,3,4]){
 d.cylinder=n;cut=4-n;
 draw(A.localAngle(d,42));
 for(const [i,c] of cylinders.entries()){
  assert.equal(c.b.visible,i===cut);
  assert.equal(c.port.visible,i===cut);
 }
 const c=cylinders[cut],top=c.gas.crown.value;
 assert.equal(c.fuel.visible,false);
 d.tcs.enabled=false;draw(A.localAngle(d,42));
 assert(c.fuel.visible);near(c.gas.crown.value,top);
 d.tcs.enabled=true;
}
d.mode='flow';d.airView='all';draw(A.localAngle(d,42));
assert(cylinders.every(c=>c.b.visible&&c.port.visible));
assert(cylinders[cut].fuel.visible);
d.mode='cycle';draw(A.localAngle(d,360));
assert(cylinders[cut].spark.visible);
assert.equal(cylinders[cut].gas.ignition.value,360);
console.log('TCS butterfly, skipped intake events, delayed spark, unburnt charge, four bores and return to standard cycle passed.');

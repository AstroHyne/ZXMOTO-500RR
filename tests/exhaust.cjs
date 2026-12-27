// Run with node tests/exhaust.cjs. Check propagation independently of rendering.
const assert=require('node:assert/strict');
global.window=global;
const T=require('../assets/three.min.js');
require('../drivetrain.js');
require('../model-engine.js');
require('../model-exhaust.js');
const D=ZXDrive,d={...D.create(),mode:'flow',butterfly:1},parts={};
let update;
const env={T,part:id=>parts[id]??=new T.Group(),drive:f=>update=f};
makePowerplant(env);
const tubes=[],arrows=[];
makeExhaustFlow(env);
for(const id of ['headers','silencer']){
  const additions=parts[id].children.filter(o=>o.userData.breathing);
  assert.equal(additions.length,1);
  additions[0].traverse(o=>{
    if(!o.isMesh)return;
    assert.equal(o.userData.dynamicMat,true);
    if(o.name==='exhaust-pulse')tubes.push(o);
    if(o.name==='exhaust-direction')arrows.push(o);
  });
}
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' vs '+y);
const port=tubes.filter(t=>t.userData.index!==-1);
const shared=tubes.filter(t=>t.userData.index===-1);
assert.equal(port.length,4);
assert.deepEqual(shared.map(t=>t.userData.delay),[[210,330],[330,420],[420,600],[600,660]]);
const point=(t,u)=>t.geometry.parameters.path.getPointAt(u);
for(const [i,t] of port.entries()){
  near(point(t,0).z,72*(i-1.5));
  near(point(t,1).distanceTo(point(shared[0],0)),0);
}
for(let i=1;i<shared.length;i++)near(point(shared[i-1],1).distanceTo(point(shared[i],0)),0);
const sample=(t,end=false)=>t.geometry.attributes.density.array.at(end?-1:0);
function set(degrees){
  d.crank=degrees*Math.PI/180;update(d);
}
for(let degrees=-360;degrees<=1080;degrees++){
  set(degrees);
  port.forEach((tube,i)=>near(sample(tube),D.lift(D.cycle(d,i),false)));
  near(port.reduce((sum,tube)=>sum+sample(tube,true),0),sample(shared[0]));
  for(let i=1;i<shared.length;i++)near(sample(shared[i-1],true),sample(shared[i]));
  // Every 180° a different cylinder's exhaust reaches peak lift. The same
  // maximum must arrive at the outlet 600° later, including after wraparound.
  if((degrees-90-600)%180===0)near(sample(shared[2],true),1);
  for(const obj of arrows)assert.ok(obj.count>0&&obj.count<=obj.instanceMatrix.count);
}
const snapshot=()=>[
  ...tubes.map(t=>t.geometry.attributes.density.array.slice()),
  ...arrows.map(o=>o.instanceMatrix.array.slice(0,o.count*16))
];
set(630);const open=snapshot();near(sample(port[3]),1);
d.butterfly=0;set(630);assert.ok(sample(port[3])>0&&sample(port[3])<1);
d.butterfly=1;set(1010);set(630);assert.deepEqual(snapshot(),open);
d.mode='cycle';set(65);assert.deepEqual(snapshot(),open);
console.log('Exhaust port timing, collector, outlet delay, throttle and scrubbing passed.');

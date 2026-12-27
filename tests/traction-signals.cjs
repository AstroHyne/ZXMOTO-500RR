// node tests/traction-signals.cjs
const assert=require('node:assert/strict');
global.window=global;
const T=require('../assets/three.min.js');
require('../model-traction-signals.js');
const lane={frontAngle:.19,rearAngle:2.3,active:true,throttleCut:.54,fuelCut:.22,retard:13};
const d={mode:'tcs',tcs:{view:'signal',enabled:true,time:.37,on:{...lane},off:{
 ...lane,active:false,throttleCut:0,fuelCut:0,retard:0,rearAngle:2.3+Math.PI/44
}}};
const t=d.tcs,wiring=new T.Group();
let update;
makeTractionSignals({T,part:key=>{assert.equal(key,'wiring');return wiring},drive:fn=>update=fn});
assert.equal(wiring.children.length,1);
const root=wiring.children[0],byName=name=>root.getObjectByName(name);
assert.equal(root.userData.tcs,true);
assert.doesNotThrow(()=>update({mode:'brake'}));
function draw(view='signal'){
 t.view=view;update(d);wiring.updateMatrixWorld(true);
}
function near(x,y,eps=1e-4){assert(Math.abs(x-y)<eps,x+' vs '+y)}
draw();
root.traverse(o=>{
 if(!o.isMesh)return;
 assert.equal(o.userData.dynamicMat,true);
 for(const attr of ['position','normal'])assert(o.geometry.attributes[attr].array.every(Number.isFinite));
 if(o.userData.tcsKey)assert(['frontSensor','rearSensor'].includes(o.userData.tcsKey));
 else assert.doesNotThrow(()=>o.raycast()); // decorative geometry never intercepts picking
});
const front=byName('frontSensor'),rear=byName('rearSensor'),paths=byName('signalPaths');
for(const [view,f,r,signals] of [['road',false,false,false],['sensor',false,true,false],
 ['contact',false,true,false],['signal',true,true,true],['engine',false,false,false],['throttle',false,false,false]]){
 draw(view);assert.deepEqual([front.visible,rear.visible,paths.visible],[f,r,signals]);
}
// The window annulus spans 40–50 mm. Check the tip gap, angular phase,
// fixed probe position and number of high/low transitions in one turn.
for(const [g,key,a,x,y,z,side,color] of [[front,'frontAngle',.19,-697.5,300,71.8,1,0x1476d3],
 [rear,'rearAngle',2.3,697.5,315,-93,-1,0xe76b12]]){
 const light=g.getObjectByName('sensorPulse'),tip=g.getObjectByName('pickupTip');
 const center=tip.getWorldPosition(new T.Vector3());
 near(Math.hypot(center.x-x,center.y-y),45);near(Math.atan2(center.y-y,center.x-x),a);
 near(side*(center.z-z)-tip.geometry.parameters.height/2,side===1?1.3:1.1);
 for(let i=0;i<44;i++){
  for(const [delta,lit] of [[-.042,false],[-.04,true],[.04,true],[.042,false]]){
   t.on[key]=a+i*2*Math.PI/44+delta;draw(g===rear?'sensor':'signal');
   assert.equal(light.material.color.getHex()===color,lit);
   near(tip.getWorldPosition(new T.Vector3()).distanceTo(center),0);
  }
 }
 t.on[key]=a;
}
draw();
const outputs=['throttleCommand','injectionCommand','ignitionCommand'];
const pathsList=['frontSpeed','rearSpeed',...outputs];
const arrows=name=>byName(name+'Arrows');
const snapshot=()=>pathsList.map(name=>Array.from(arrows(name).instanceMatrix.array));
const initial=snapshot(),high=outputs.map(name=>byName(name).material.opacity);
assert(initial.flat().every(Number.isFinite));
// Speed traces move towards the ECU and commands move away from it.
for(const name of pathsList){
 const path=byName(name).geometry.parameters.path;
 const toECU=path.points.at(-1).x===487;
 assert.equal(toECU,!outputs.includes(name));
 if(!toECU)assert.equal(path.points[0].x,305);
 const m=new T.Matrix4();
 arrows(name).getMatrixAt(1,m);
 const forward=new T.Vector3(0,1,0).transformDirection(m);
 const dist=toECU?(name==='frontSpeed'?.19:2.3)*112/(2*Math.PI):t.time*240;
 const tangent=path.getTangentAt(1/arrows(name).count+dist/path.getLength());
 near(forward.dot(tangent),1);
}
// The rear accelerates independently. Restore the exact frame by seeking.
t.on.rearAngle+=.9;draw();
const changed=snapshot();
for(const [i,matrices] of initial.entries()){
 if(i===1)assert.notDeepEqual(changed[i],matrices);
 else assert.deepEqual(changed[i],matrices);
}
t.on.rearAngle=lane.rearAngle;
t.enabled=false;draw();
assert.notEqual(rear.getObjectByName('sensorPulse').material.color.getHex(),0xe76b12);
for(const [i,name] of outputs.entries())assert(byName(name).material.opacity<high[i]);
t.enabled=true;draw();
assert.deepEqual(snapshot(),initial);
const fields=['throttleCut','fuelCut','retard'];
for(const [i,key] of fields.entries()){
 t.on[key]=0;draw();
 for(const [j,name] of outputs.entries())
  assert.equal(byName(name).material.opacity<high[j],i===j);
 t.on[key]=lane[key];
}
console.log('TCS signal paths, independent wheel angles, 44-slot pickup phase and replay OK');

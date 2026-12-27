// Run with node tests/selector.cjs. Uses the site's bundled Three.js.
const assert=require('node:assert/strict');
global.window=global;
const T=require('../assets/three.min.js');
require('../drivetrain.js');
require('../model-selector.js');
const D=ZXDrive,scene=new T.Scene(),parts={};
const part=id=>parts[id]??=new T.Group();
let update;
makeSelector({T,part,drive:fn=>update=fn});
scene.add(...Object.values(parts));
const node=name=>scene.getObjectByName(name);
const point=(name,...coords)=>node(name).localToWorld(new T.Vector3(...coords));
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b);
const station=n=>n===0?.5:n-1;
const ratio=[null,2.846,2.056,1.632,1.381,1.240,1.111];
const centers=[-65.5,.5,66.5];
const linkSpan=Math.hypot(111,180);
const tip=point('pedalTip');
const sensor=node('quickShiftLink').children.find(c=>c.userData.dynamicMat).material;
for(const [gear,rpm,to] of [[2,13500,1],[1,1500,2],[1,6000,-1],[6,6000,7],[3,6000,3.5]]){
 assert.equal(D.beginShift({...D.create(),gear,rpm},to),false);
}
scene.traverse(n=>{
 if(!n.isMesh)return;
 for(const key of ['position','normal'])assert.ok(n.geometry.attributes[key].array.every(Number.isFinite),n.name);
});
function checkModel(d){
 update(d);
 // The two ball joints always stay on the pedal and rocker.
 close(point('quickShiftLink').distanceTo(point('pedal',31,9,12)),0);
 close(point('quickShiftLink',linkSpan,0,0).distanceTo(point('shiftShaft',31,9,12)),0);
 const engaged=[];
 for(const [i,z] of centers.entries()){
  const sleeve=node('sleeve'+i);
  close(sleeve.rotation.z,d.output);
  close(node('fork'+i).position.z,sleeve.position.z);
  const delta=sleeve.position.z-z;
  // Each gear pair has 13 mm between faces. The dog ends 3.47 mm
  // from the sleeve centre. Only one sleeve may reach a face.
  if(Math.abs(delta)+3.47>6.5)engaged.push(2*i+(delta<0?1:2));
 }
 assert.deepEqual(engaged,d.gear?[d.gear]:[]);
}
function pose(d,p){
 D.seekShift(d,p);checkModel(d);
 return [...D.axes.map(k=>d[k]),d.rpm,node('shiftDrum').rotation.z,
  ...point('pedalTip').toArray(),...centers.map((_,i)=>node('fork'+i).position.z)];
}
let shifts=0;
for(let from=0;from<=6;from++)for(let to=0;to<=6;to++)for(const quick of [false,true]){
 const d={...D.create(),mode:'shift',gear:from,quick};
 D.turn(d,3.8);
 const before={...d},output=D.rates(d).output;
 const allowed=from!==to&&Math.abs(station(from)-station(to))<=1;
 assert.equal(D.beginShift(d,to),allowed);
 if(!allowed)continue;
 shifts++;
 const assisted=Boolean(quick&&from&&to);
 assert.equal(d.shift.quick,assisted);
 assert.equal(D.beginShift(d,from),false);
 const start=pose(d,0);
 close(node('shiftDrum').rotation.z,station(from)*D.tau/6);
 const middle=pose(d,.5);
 assert.equal(d.gear,0);
 assert.equal(d.coupled,assisted);
 assert.equal(sensor.emissive.getHex()!==0,assisted);
 for(let step=0;step<=100;step++){
  pose(d,step/100);
  if(from&&to)close(D.rates(d).output,output);
  if(step===70)assert.ok((point('pedalTip').y-tip.y)*Math.sign(station(to)-station(from))>9);
 }
 assert.equal(d.gear,to);
 assert.equal(d.coupled,true);
 close(d.rpm,from&&to?before.rpm*ratio[to]/ratio[from]:before.rpm);
 close(node('shiftDrum').rotation.z,station(to)*D.tau/6);
 close(point('pedalTip').distanceTo(tip),0);
 assert.deepEqual(pose(d,.5),middle);
 assert.deepEqual(pose(d,0),start);
 D.finishShift(d);
 assert.deepEqual(d,before);
}
console.log('Selector, ratios, neutral, two-way quickshift and reverse scrubbing passed.',{shifts});

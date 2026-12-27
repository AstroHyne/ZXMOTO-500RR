// Run with node tests/cooling.cjs. Exercise the 3-D model with the site's
// thermostat state and reversible flow integrals, without a WebGL context.
const assert=require('node:assert/strict');
global.window=global;
const T=require('../assets/three.min.js');
for(const file of ['drivetrain','breathing','thermal','model-cooling'])require('../'+file+'.js');
const D=ZXDrive,H=ZXHeat,d={...D.create(),mode:'cooling'};
H.enter(d);const h=d.thermal;
const parts={};let draw;
makeCooling({T,part:id=>parts[id]??=new T.Group(),drive:fn=>draw=()=>fn(d)});
const scene=new T.Group();scene.add(...Object.values(parts));
const find=name=>assertExists(scene.getObjectByName(name),name);
function assertExists(value,name){assert.ok(value,name);return value}
const near=(x,y,tol=1e-6)=>assert.ok(Math.abs(x-y)<tol,x+' vs '+y);
const path=name=>find(name).geometry.parameters.path;
const end=name=>path(name).getPoint(1),start=name=>path(name).getPoint(0);
const keys=new Set(),sleeves=[],coolingRows=[],borePaths=[];
for(const id of ['coolant','radiator','fan']){
 const container=parts[id].children;
 assert.equal(container.length,1);assert.equal(container[0].userData.fluids,'cooling');
 container[0].traverse(m=>{
  if(!m.isMesh)return;
  assert.equal(m.userData.dynamicMat,true);
  if(m.name.endsWith('Arrows'))assert.notEqual(m.raycast,T.InstancedMesh.prototype.raycast);
  else keys.add(m.userData.fluidKey||id);
  if(m.name==='radiatorChannel')coolingRows.push(m.geometry.parameters.path);
  if(m.name==='aroundBore')borePaths.push(m.geometry.parameters.path);
  if(m.name==='coolantJacket')sleeves.push(m);
 });
}
assert.deepEqual(keys,new Set(['thermostat','waterPump','waterJacket','bypass','coolant','radiator','fan']));
assert.equal(sleeves.length,4);assert.equal(borePaths.length,8);
for(const p of borePaths)assert.ok(p.getPoint(1).y>p.getPoint(0).y);
for(const [a,b] of [['radiatorInlet','hotTank'],['coldTank','radiatorOutlet'],['radiatorOutlet','pumpSuction'],
                     ['bypassHose','pumpSuction'],['pumpDischarge','supplyGallery']])near(end(a).distanceTo(start(b)),0);
assert.equal(coolingRows.length,5);
for(const p of coolingRows){
 near(p.getPoint(0).z,start('hotTank').z);near(p.getPoint(1).z,end('coldTank').z);
}
for(const p of path('pumpDischarge').getPoints(100))
 assert.ok(Math.hypot(p.x+110,p.y-383)>55,'discharge hose clear of the crankshaft');

const arrows=route=>find(route+'Arrows');
function active(route,on){
 const markers=arrows(route);assert.equal(markers.visible,on,route);assert.equal(markers.count>0,on,route);
 if(on)assert.ok(markers.instanceMatrix.array.every(Number.isFinite));
}
const matrix=route=>arrows(route).instanceMatrix.array.slice();
for(const temp of [25,85,90,95,103]){
 H.setStart(h,temp);draw();
 active('main',true);active('rad',h.opening>0);active('bypass',h.opening<1);
 active('fan',h.fan);active('wind',false);
 near(find('waxElement').position.y,-6*h.opening);
 near(find('returnSpring').scale.y*26,26-6*h.opening);
 const gap=find('thermostatGap');
 assert.equal(gap.visible,h.opening>0);near(gap.scale.y,h.opening);
 near(gap.position.y+3*gap.scale.y,8.8);
 near(find('radiatorInlet').material.uniforms.amount.value,h.opening);
 near(find('bypassHose').material.uniforms.amount.value,1-h.opening);
}
H.setStart(h,90);draw();
const before=['main','rad','bypass'].map(matrix);
d.crank=-1.7;H.pump(h,d.crank);draw();
near(find('waterPumpRotor').rotation.z,-d.crank/D.primary);
for(const [i,branch] of ['main','rad','bypass'].entries())assert.notDeepEqual(matrix(branch),before[i]);
H.pump(h,-d.crank);d.crank=0;draw();
for(const [i,branch] of ['main','rad','bypass'].entries())assert.deepEqual(matrix(branch),before[i]);
h.wind=1;draw();active('wind',true);active('fan',false);
const breeze=matrix('wind');
h.wind=2;h.windPhase+=.1;draw();active('wind',true);assert.notDeepEqual(breeze,matrix('wind'));
h.wind=0;h.fan=true;h.fanAngle=1.8;draw();active('wind',false);active('fan',true);
near(find('fanRotor').rotation.x,1.8);
const fan=matrix('fan');draw();assert.deepEqual(matrix('fan'),fan);
const hoses=find('radiatorHoses');
assert.equal(hoses.children.filter(o=>o.name==='collar').length,8);
for(const view of ['coolJacket','coolPump','coolValve','coolFan','coolAll']){
 d.fluidView=view;draw();assert.equal(hoses.visible,view!=='coolJacket');
 for(const key of ['radiatorInlet','radiatorOutlet'])assert.equal(find(key).parent,hoses);
 for(const key of ['pumpDischarge','headGallery','bypassHose'])assert.equal(find(key).parent,parts.coolant.children[0]);
}
d.mode='oil';h.fanAngle=2.8;draw();near(find('fanRotor').rotation.x,1.8);
console.log('Cooling cutaway, thermostat travel, reversible flow and independent fan / road air passed.');

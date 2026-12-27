// Run from the project root with node tests/oil.cjs.
const assert=require('node:assert/strict');
global.window=global;
const T=require('../assets/three.min.js');
for(const name of ['drivetrain','breathing','thermal','model-engine','model-oil'])require('../'+name+'.js');
const D=ZXDrive,d={...D.create(),mode:'oil',playing:false};
const parts={},drivers=[],env={T,part:id=>parts[id]??=new T.Group(),drive:f=>drivers.push(f)};
makePowerplant(env);makeOilFlow(env);
ZXHeat.enter(d);
const near=(x,y,tol=1e-8)=>assert.ok(Math.abs(x-y)<tol,x+' vs '+y);
const meshes=[],markers=[];
for(const id of ['sump','oilFilter','crankcase']){
  const roots=parts[id].children.filter(m=>m.userData.fluids==='oil');
  assert.equal(roots.length,1);
  roots[0].traverse(o=>{
    if(!o.isMesh)return;
    assert.equal(o.userData.dynamicMat,true);
    assert.ok(o.userData.fluidKey);
    if(o.name==='oil-direction'||o.name==='oil-drops'){
      assert.ok(o.isInstancedMesh);
      assert.notEqual(o.raycast,T.InstancedMesh.prototype.raycast);
      markers.push(o);
    }
    meshes.push(o);
  });
}
for(const key of ['oilPickup','oilPump','oilFilter','oilGallery','oilReturn','crank','rods','cams','sump']){
  assert.ok(meshes.some(o=>o.userData.fluidKey===key),key);
}
const draw=()=>{
  for(const fn of drivers)fn(d);
  for(const part of Object.values(parts))part.updateMatrixWorld(true);
};
const find=name=>parts.crankcase.getObjectByName(name);
const inner=find('oil-inner'),outer=find('oil-outer');
const shafts=parts.cams.children.filter(m=>m.userData.role==='camshaft');
const rods=parts.rods.children.filter(m=>m.userData.drive==='rod');
const tubes=meshes.filter(m=>m.geometry.type==='TubeGeometry'&&m.renderOrder===6);
const paths=key=>tubes.filter(o=>o.userData.fluidKey===key).map(o=>o.geometry.parameters.path);
assert.equal(shafts.length,2);assert.equal(rods.length,4);
assert.equal(paths('crank').length,4);assert.equal(paths('cams').length,10);
for(const curve of paths('cams')){
  const p=curve.getPoint(1);
  assert.ok(shafts.some(o=>Math.hypot(p.x-o.position.x,p.y-o.position.y)<1e-7));
}
const intake=meshes.find(o=>o.userData.fluidKey==='oilPickup'&&o.geometry.type==='TubeGeometry');
assert.ok(intake.geometry.parameters.path.getPoint(0).y<parts.sump.getObjectByName('oil-level').position.y);
// The rotor envelope must clear the adjacent teeth for every sampled angle.
const shape=inner.geometry.parameters.shapes.getPoints();
const cavity=outer.geometry.parameters.shapes.holes[0].getPoints();
const zero=new T.Vector2(),offset=new T.Vector2(outer.position.x,0);
function checkRotor(){
  const bounds=shape.map(p=>p.clone().rotateAround(zero,inner.rotation.z).sub(offset).rotateAround(zero,-outer.rotation.z));
  assert.ok(bounds.every(isInside));
}
function isInside(p){
  let inside=false;
  for(let j=0,k=cavity.length-1;j<cavity.length;k=j++){
    const a=cavity[k],b=cavity[j];
    if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
  }
  return inside;
}
for(let k=0;k<=72;k++){
  draw();
  near(inner.rotation.z,-d.crank/D.primary);near(outer.rotation.z*7,inner.rotation.z*6);
  checkRotor();
  for(const rod of rods){
    const i=rod.userData.index,film=find('big-end-'+(4-i));
    near(film.getWorldPosition(new T.Vector3()).distanceTo(rod.position),0);
    const passage=paths('crank')[i],pin=passage.points.at(-2).clone();
    near(find('crankDrillings').localToWorld(pin).distanceTo(rod.position),0);
  }
  D.turn(d,D.tau/36);
}
const snapshot=()=>markers.map(o=>Array.from(o.instanceMatrix.array));
draw();const before=snapshot();
assert.ok(before.length>3&&before.flat().every(Number.isFinite));
D.advance(d,360);draw();assert.deepEqual(snapshot(),before);
D.turn(d,1);draw();
const after=snapshot();
for(let i=0;i<markers.length;i++)assert.notDeepEqual(after[i],before[i]);
D.turn(d,-1);draw();assert.deepEqual(snapshot(),before);
d.mode='off';D.turn(d,1);draw();assert.deepEqual(snapshot(),before);
console.log('Oil circuit: rotor clearance, crankpin alignment, cam feeds, return and reversible flow passed.');

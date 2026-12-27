// Run with node tests/brake-rig.cjs. Dimensions are millimetres.
const assert=require('node:assert/strict');
global.window=global;
const T=require('../assets/three.min.js');
require('../drivetrain.js');require('../model-wheels.js');require('../brake-rig.js');
const registry=new Map(),scene=new T.Group(),drivers=[];
function part(id){
 if(!registry.has(id)){
  const group=new T.Group();group.name=id;scene.add(group);registry.set(id,{group});
 }
 return registry.get(id).group;
}
makeRunningGear({T,part,drive:fn=>drivers.push(fn)});
for(const key of ['lines','frame','barR','pegR','abs'])part(key);
const rig=makeBrakeRig({T,registry}),d=ZXDrive.create();
const b=d.brake={fork:0,extension:0,front:{angle:0},rear:{angle:0}};
function step(){
 for(const drive of drivers)drive(d);
 rig.update(d);scene.updateMatrixWorld(true);
}
const v=(...p)=>new T.Vector3(...p);
const world=(object,a)=>v(...a).applyMatrix4(object.matrixWorld);
const near=(n,target,tol=1e-8)=>assert.ok(Math.abs(n-target)<tol,n+' vs '+target);
const same=(p,q,tol)=>near(p.distanceTo(q),0,tol);
const front=[-697.5,300,0],rear=[697.5,315,0],pivot=[125,426,0],lower=[355,452,0],top=[183,627,0];
const forkDir=v(327.5,616,0).normalize(),z=v(0,0,1);
const shaft=part('shock').getObjectByName('shockRod'),spring=part('shock').getObjectByName('shockSpring');
const wire=spring.children[0].geometry.attributes.position;
const rest=wire.array.slice(),end=wire.count-1;
const rearGroup=id=>part(id).children.find(n=>n.userData.driveRole===id);
// Leave the drive wheels in a nonzero position before activating the brakes.
d.mode='whole';d.rear=3.2;step();near(rearGroup('rearDisc').rotation.z,3.2);
d.mode='brake';step();
for(const {group} of registry.values())assert.ok(group.matrix.equals(new T.Matrix4()));
for(const fork of [-5,0,12,45,79,96])for(const extension of [-5,0,17,34,60]){
 Object.assign(b,{fork,extension});
 b.front.angle+=.52;b.rear.angle+=.31;
 step();
 const f=rig.at('frontAxle',front),r=rig.at('rearAxle',rear);
 near(f.y,front[1]);near(r.y,rear[1]);near(f.x+r.x,0);
 for(const side of ['L','R']){
  const slider=part('fork'+side).getObjectByName('forkSlider');
  same(world(slider,front),f);
  same(rig.at('frontCaliper'+side,front),f);
  same(rig.at('fork'+side,front).addScaledVector(forkDir.clone().applyAxisAngle(z,rig.pitch),fork),f);
 }
 same(rig.at('fender',front),f);
 same(rig.at('rearCaliper',rear),r);
 same(rig.at('swingarm',pivot),rig.at('frame',pivot));
 near(r.distanceTo(rig.at('frame',pivot)),v(...rear).distanceTo(v(...pivot)));
 const relative=r.clone().sub(rig.at('frame',rear)).applyAxisAngle(z,-rig.pitch);
 near(relative.y,-extension);
 const hi=rig.at('frame',top),lo=rig.at('swingarm',lower);
 same(hi,world(part('shock'),top));same(lo,world(shaft,lower));
 near(hi.distanceTo(lo)-v(...lower).distanceTo(v(...top)),rig.shockTravel);
 near(new T.Vector3().fromBufferAttribute(wire,end).distanceTo(v(...rest.slice(-3))),Math.abs(rig.shockTravel),.0001);
 same(new T.Vector3().fromBufferAttribute(wire,0),v(...rest.slice(0,3)));
 for(const id of ['frontRim','frontDiscL','frontDiscR','frontTyre']){
  same(world(part(id),[-657.5,300,71]),f.clone().add(v(40,0,71).applyAxisAngle(z,b.front.angle)));
 }
 for(const id of ['rearRim','rearDisc','rearTyre']){
  same(world(rearGroup(id),[40,0,-92]),r.clone().add(v(40,0,-92).applyAxisAngle(z,b.rear.angle)));
 }
 same(rig.at('lines',pivot),v(...pivot));
 const matrix=part('rearDisc').matrixWorld.clone();
 step();assert.deepEqual(part('rearDisc').matrixWorld,matrix);
}
assert(rig.pitch>0&&rig.shockTravel>0);
// A workshop refresh can set exploded positions before the first normal draw.
d.mode='off';part('rearTyre').position.set(126,143,-12);step();
same(world(part('rearTyre'),[0,0,0]),v(126,143,-12));
near(rearGroup('rearDisc').rotation.z,d.rear);
for(const {group} of registry.values())assert(group.matrixAutoUpdate);
same(world(shaft,lower),v(...lower));assert.deepEqual(wire.array,rest);
for(const id of ['forkL','forkR'])same(world(part(id).getObjectByName('forkSlider'),front),v(...front));
console.log('Brake rig: fork telescoping, rear linkage, contact, wheel angles and workshop restoration passed.');

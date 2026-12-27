const assert=require('node:assert/strict');
global.window=global;
const T=require('../assets/three.min.js');
for(const f of ['drivetrain','breathing','traction','model-traction-road'])require('../'+f+'.js');

const lines=new T.Group();
let draw;
makeTractionRoad({T,part:id=>{assert.equal(id,'lines');return lines},drive:fn=>draw=fn});
const root=lines.children[0],get=name=>root.getObjectByName(name);
const road=get('tractionSurface'),spray=get('tractionSpray'),drift=get('slipVector');
const front=get('frontWitness'),rear=get('rearWitness');
const shaft=get('slipShaft'),tip=get('slipArrow');
assert.equal(root.userData.tcs,true);
root.traverse(o=>{
 if(!o.isMesh)return;
 assert.equal(o.userData.dynamicMat,true);
 const hits=[];o.raycast(new T.Raycaster(),hits);assert.deepEqual(hits,[]);
});

const d={mode:'tcs',tcs:ZXTCS.make({surface:1,view:'contact'})};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b);
function show(ms,enabled){
 d.tcs.enabled=enabled;
 ZXTCS.seek(d,ms);draw(d);
 const c=ZXTCS.lane(d.tcs);
 near(road.material.uniforms.distanceMm.value,1000*(c.distance%4));
 near(road.material.uniforms.surface.value,d.tcs.surface);
 near(front.rotation.z,c.frontAngle);near(rear.rotation.z,c.rearAngle);
 if(drift.visible){
  // The shaft begins at the tread and ends at the base of the arrowhead.
  shaft.updateMatrix();tip.updateMatrix();
  const box=mesh=>new T.Box3().setFromBufferAttribute(mesh.geometry.attributes.position).applyMatrix4(mesh.matrix);
  near(box(shaft).min.x,0);near(box(shaft).max.x,box(tip).min.x);
  assert.ok(box(shaft).max.x>box(shaft).max.y);
 }
 const drops=spray.instanceMatrix.array.slice(0,spray.count*16);
 assert.ok(drops.every(Number.isFinite));
 return {length:shaft.scale.x,drops};
}
ZXTCS.demo(d);show(0,true);
assert.ok(road.visible&&!drift.visible);
const on=show(1450,true);
assert.ok(drift.visible&&spray.visible);
const off=show(1450,false);
assert.ok(off.length>on.length);
assert.ok(off.drops.length>on.drops.length);
assert.notDeepEqual(show(1458,false).drops,off.drops);
assert.deepEqual(show(1450,true),on);
for(const [surface,view] of [[0,'road'],[2,'signal']]){
 ZXTCS.configure(d,{surface,view});show(1450,false);
 assert.ok(road.visible&&front.visible&&rear.visible);
 assert.equal(spray.visible,surface!==0);
}
for(const view of ['engine','throttle']){
 d.tcs.view=view;draw(d);
 assert.ok(root.children.every(c=>!c.visible));
}
draw({mode:'cycle'});
console.log('TCS road travel, tyre angles, relative slip arrow, spray, replay and view switching passed.');

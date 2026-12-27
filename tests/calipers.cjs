// Run from the project root using node tests/calipers.cjs.
const assert=require('node:assert/strict');
global.window=global;
const T=require('../assets/three.min.js');
require('../model-calipers.js');
const V=(...xyz)=>new T.Vector3(...xyz),groups={};
const state=()=>({pressure:0,travel:0,angle:0});
const d={mode:'brake',brake:{view:'circuit',front:state(),rear:state()}};
let draw;
makeCalipers({T,part:key=>groups[key]??=new T.Group(),drive:fn=>draw=()=>fn(d)});
const near=(a,b,tol=1e-5)=>assert(Math.abs(a-b)<tol,a+' vs '+b);
const byName=(g,name)=>{
 const found=[];g.traverse(o=>{if(o.name===name)found.push(o)});return found;
};
const locate=(g,o)=>g.worldToLocal(o.getWorldPosition(V()));
assert.deepEqual(Object.keys(groups),['frontCaliperL','frontCaliperR','rearCaliper']);
for(const [id,part] of Object.entries(groups)){
 const front=id.startsWith('front'),side=id.endsWith('L')?1:-1;
 const end=front?'front':'rear',c=d.brake[end],root=part.children[0];
 assert.equal(part.children.length,1);assert.equal(root.userData.brake,true);
 near(root.position.z,side*(front?64:85));
 const skin=root.getObjectByName('outerSkins'),seat=root.getObjectByName('hoseSeat');
 const pistons=byName(root,'piston'),pads=[root.getObjectByName('pad-1'),root.getObjectByName('pad1')];
 assert.equal(pistons.length,front?4:1);
 assert.equal(byName(root,'sensorPulse').length,id==='frontCaliperR'?0:1);
 root.traverse(o=>{
  if(!o.isMesh)return;
  assert.equal(o.userData.dynamicMat,true);
  assert(o.geometry.attributes.position.array.every(Number.isFinite));
  assert(o.geometry.attributes.normal.array.every(Number.isFinite));
 });
 d.brake.view=end;
 for(const travel of [0,.2,.5,.85,1,1,.5,0]){
  c.pressure=travel===1?.72:0;c.travel=travel;
  draw();part.updateMatrixWorld(true);
  assert.equal(skin.visible,false);
  const seatPoint=seat.getWorldPosition(V());
  const expected=front?V(-537.43,357.26,side*102):V(627.08,410.32,-135-4*travel);
  near(seatPoint.distanceTo(expected),0,.01);
  const gap=4*(1-travel);
  if(side===-1){
   const pad=locate(root,root.getObjectByName(end+'PadMark'));
   const piston=locate(root,root.getObjectByName(end+'PistonMark'));
   near(pad.z,(front?1:-1)*(gap+5));
   near(piston.z,(front?-1:1)*(gap+11+(front?8:9.5)));
  }
  for(const [i,pad] of pads.entries()){
   const direction=i===0?-1:1;
   near(direction*locate(root,pad).z,gap+2.6);
   const strips=byName(pad,'friction');assert.equal(strips.length,3);
   for(const mesh of strips){
    assert.equal(mesh.userData.brakeKey,end+'Pad');
    // Contact is with the 5.2 mm working faces, clear of rotor lips and buttons.
    const m=root.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
    const xyz=mesh.geometry.attributes.position;
    let min=Infinity;
    for(let j=0;j<xyz.count;j++){
     const p=V().fromBufferAttribute(xyz,j).applyMatrix4(m),r=Math.hypot(p.x,p.y);
     assert(r>(front?130.5:84.5)&&r<(front?157.5:107.5));
     min=Math.min(min,p.z*direction);
    }
    near(min,gap+2.6);
   }
  }
  for(const piston of pistons){
   const force=piston.getObjectByName('pistonForce'),chamber=piston.parent.getObjectByName('pressureChamber');
   assert.equal(piston.getObjectByName('pistonCup').userData.brakeKey,end+'Piston');
   near(Math.abs(locate(root,piston).z),2.6+gap+8.4);
   near(piston.position.z,15-travel*(front?4:8));
   near(chamber.position.z-chamber.scale.z*.5,piston.position.z+(front?16:19));
   near(chamber.position.z+chamber.scale.z*.5,front?39:45);
   assert.equal(force.visible,c.pressure>0);
   const direction=V(1,0,0).transformDirection(force.matrixWorld);
   assert(direction.z*(force.getWorldPosition(V()).z-root.position.z)<0);
  }
  if(!front){
   const finger=root.getObjectByName('reactionFinger');
   near(locate(root,finger).z+5.5,-gap-2.6-8.4);
  }
 }
 d.brake.view='circuit';draw();assert(skin.visible);
 const signal=root.getObjectByName('sensorPulse');
 if(signal){
  // Both the moving carrier angle and the wheel angle affect slot alignment.
  part.rotation.z=.074;part.updateMatrixWorld(true);
  c.angle=root.rotation.z+part.rotation.z;
  draw();signal.onBeforeRender();const on=signal.material.color.getHex();
  c.angle+=Math.PI/44;draw();signal.onBeforeRender();assert.notEqual(signal.material.color.getHex(),on);
  c.angle+=Math.PI/44;draw();signal.onBeforeRender();assert.equal(signal.material.color.getHex(),on);
 }
}
d.mode='off';d.brake=null;draw();
console.log('Pads, opposed and floating pistons, chamber lengths, pressure arrows and ABS pickup alignment passed.');

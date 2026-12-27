// Run from the project root with node tests/camshaft.cjs.
const assert=require('node:assert/strict');
global.window=global;
const T=require('../assets/three.min.js');
require('../drivetrain.js');
require('../model-engine.js');
const D=ZXDrive,d=D.create(),parts={};
let update;
makePowerplant({T,part:id=>parts[id]??=new T.Group(),drive:fn=>update=fn});
const close=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
const family=(id,role)=>parts[id].children.filter(g=>g.userData.role===role);
const cams=family('cams','camshaft'),valves=family('valves','valve');
const springs=family('valves','spring'),plugs=family('coils','sparkPlug');
assert.deepEqual([cams.length,valves.length,springs.length,plugs.length],[2,16,16,4]);
const electrodes=plugs.map(g=>g.position.clone());
const axis=new T.Vector3(0,0,1),up=new T.Vector3(0,1,0).applyAxisAngle(axis,.35);
const vertices=g=>g.children.flatMap(mesh=>{
  const attr=mesh.geometry.attributes.position;
  return Array.from({length:attr.count},(_,i)=>new T.Vector3().fromBufferAttribute(attr,i));
});
// Measure the rendered parts in their local frames, independent of the
// nominal cam radius and valve length used by the model builder.
const followers=valves.map(valve=>{
  const {index,intake,row}=valve.userData;
  const spring=springs.find(({userData:v})=>v.index===index&&v.intake===intake&&v.row===row);
  const cam=cams.find(g=>g.userData.intake===intake);
  const piston=parts.pistons.children.find(g=>g.userData.index===index);
  const rest=valve.position.clone(),stem=cam.position.clone().sub(rest).setZ(0).normalize();
  const points=vertices(valve);
  const head=Math.min(...points.map(p=>p.dot(up)));
  const bucket=Math.max(...points.map(p=>p.dot(stem)));
  const crown=Math.max(...vertices(piston).map(p=>p.dot(up)));
  const lobe=vertices(cam).filter(p=>Math.abs(p.z-rest.z)<=5.01);
  return {valve,spring,index,intake,rest,stem,cam,lobe,head,bucket,piston,crown};
});
const pins=parts.cams.getObjectByName('timingPins');
const pin=i=>new T.Vector3().fromArray(pins.instanceMatrix.array,16*(i%pins.count)+12);
const initial=Array.from({length:pins.count},(_,i)=>pin(i));
const pitch=initial[0].distanceTo(initial[1]);
let maxGap=0,minClearance=Infinity,maxPitchError=0;
for(let deg=0;deg<=720;deg++){
  d.crank=deg*D.tau/360;update(d);
  for(const cam of cams)close(cam.rotation.z,d.crank/2);
  for(const [i,plug] of plugs.entries())close(plug.position.distanceTo(electrodes[i]),0);
  for(const f of followers){
    // Column 3 is cylinder #1. Intake starts repeat the firing order.
    const phase=(deg+720-180*[1,3,4,2].indexOf(4-f.index))%720;
    close(D.cycle(d,f.index),phase);
    const stroke=phase-(f.intake?0:540);
    const lift=3.4*D.lift(phase,f.intake);
    assert.equal(lift>0,stroke>0&&stroke<180);
    if(stroke===90)close(lift,3.4);
    close(f.valve.position.distanceTo(f.rest.clone().addScaledVector(f.stem,-lift)),0);
    close(19.9*(1-f.spring.scale.y),lift);
    // Project the rotated lobe toward the bucket to find its contact point.
    const normal=f.stem.clone().negate().applyAxisAngle(axis,-f.cam.rotation.z);
    const reach=f.lobe.reduce((r,p)=>Math.max(r,p.dot(normal)),0);
    const span=f.cam.position.clone().sub(f.valve.position).dot(f.stem);
    maxGap=Math.max(maxGap,Math.abs(span-f.bucket-reach));
    const spacing=f.valve.position.clone().sub(f.piston.position).dot(up);
    minClearance=Math.min(minClearance,spacing+f.head-f.crown);
  }
  for(let j=0;j<pins.count;j++){
    const p=pin(j);
    maxPitchError=Math.max(maxPitchError,Math.abs(p.distanceTo(pin(j+1))-pitch));
    // Each complete crank revolution advances exactly 14 chain links.
    if(deg%360===0)close(p.distanceTo(initial[(j+14*deg/360)%pins.count]),0,.0001);
  }
}
assert.ok(maxGap<.02&&minClearance>.5&&maxPitchError<.02);
console.log('Cam timing, valve contact, piston clearance and timing chain passed.',{maxGap,minClearance,maxPitchError});

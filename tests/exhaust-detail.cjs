// Run with node tests/exhaust-detail.cjs. Check actual openings and shared
// geometry in the assembled 500RR and transparent gas-flow lesson.
const assert=require('node:assert/strict');
global.window=global;
const T=require('../assets/three.min.js');
for(const name of ['drivetrain','model-engine','model-exhaust'])require('../'+name+'.js');
const parts={},env={T,part:id=>parts[id]??=new T.Group(),drive:()=>{}};
makePowerplant(env);
const {headers,silencer}=parts;
const get=(id,name)=>id.getObjectByName(name);
const runners=get(headers,'headers.runners'),sleeve=get(silencer,'muffler-sleeve');
const V=(...p)=>new T.Vector3(...p);
for(const root of [headers,silencer]){
 root.updateMatrixWorld(true);
 root.traverse(o=>{
  if(o.isMesh)for(const attribute of Object.values(o.geometry.attributes)){
   assert(attribute.array.every(Number.isFinite),o.name+' contains non-finite vertices');
  }
 });
}
// Four hollow flange openings and the connecting tube.
const paths=runners.children.filter(o=>o.name==='formed-pipe').map(o=>o.geometry.parameters.path);
assert.equal(paths.length,5);
const [a,b,c,d,link]=paths;
for(const [i,path] of [a,b,c,d].entries()){
 const port=path.getPoint(0),dir=path.getTangent(0);
 assert.equal(port.z,(i-1.5)*72);
 const ray=new T.Raycaster(port.clone().addScaledVector(dir,-10),dir,0,28);
 assert.equal(ray.intersectObject(headers,true).length,0,'closed exhaust port '+i);
 // Keep the pipe outside the horizontal filter and sump drain.
 for(const p of path.getSpacedPoints(180)){
  const radial=Math.hypot(p.z+27,p.y-298);
  for(const [tip,r] of [[-220,29],[-225,24],[-228.5,10]]){
   const gap=Math.hypot(Math.max(0,tip-p.x),Math.max(0,radial-r));
   assert(gap>17.9,'filter clearance '+gap);
  }
  if(p.x> -130&&p.x< -87)assert(p.y<175);
 }
}
const start=link.getPoint(1),dir=link.getTangent(1);
const up=V(-dir.y,dir.x,0).normalize();
const outside=up.clone().cross(dir);
const shield=get(silencer,'vented-heat-shield');
function depth(t,u,mesh){
 const origin=start.clone().addScaledVector(dir,t-2).addScaledVector(up,u).addScaledVector(outside,120);
 const hits=new T.Raycaster(origin,outside.clone().negate()).intersectObject(mesh,true);
 return hits[0]?.distance??Infinity;
}
for(const t of [107,139]){
 assert.equal(depth(t,t===107?7:10,shield),Infinity,'vent must pass through the shield');
 assert(Number.isFinite(depth(t,8,sleeve)),'metal sleeve behind heat shield');
}
const guard=depth(166,21,shield);
assert(guard>0&&guard+4<depth(166,21,sleeve),'air space behind shield');
// Intake and exhaust must remain open on the detached can, with the dark
// baffle far enough inside to show real parallax around the mouth.
const inletRay=new T.Raycaster(start.clone().addScaledVector(dir,-60),dir,0,92);
assert.equal(inletRay.intersectObject(silencer,true).length,0);
const outletRay=new T.Raycaster(start.clone().addScaledVector(dir,510),dir.clone().negate());
const outlet=outletRay.intersectObject(silencer,true)[0];
assert(outlet&&outlet.distance>128);
const box=new T.Box3().setFromObject(silencer);
assert(box.max.z< -155,'lateral clearance at rear tyre');
makeExhaustFlow(env);
for(const [id,solid,transparent] of [
 [headers,'collector-skin','collector'],[headers,'converter-skin','converter'],
 [silencer,'muffler-sleeve','silencer-body'],[silencer,'slanted-end-cap','end-cap'],[silencer,'rolled-mouth','tail-lip']
]){
 assert.equal(get(id,solid).geometry,get(id,transparent).geometry,'cutaway contour '+solid);
}
console.log('Exhaust ports, filter routing, heat shield vents, tail opening and flow cutaway passed.');

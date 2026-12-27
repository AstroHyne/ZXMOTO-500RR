// Geometry checks in vehicle coordinates, +x rearward and +z rider's left.
const assert=require('node:assert/strict');
global.window=global;
const T=require('../assets/three.min.js');
const context=new Proxy({measureText:()=>({width:10}),createLinearGradient:()=>context},{get:(o,k)=>o[k]||(()=>{})});
global.document={createElement:()=>({getContext:()=>context})};
global.Path2D=function(){};
for(const name of ['drivetrain','throttle-grip','model-frame','model-body'])require('../'+name+'.js');
const groups={},env={T,part:id=>groups[id]??=new T.Group()};
makeFrame(env);makeFairings(env);
const box=o=>new T.Box3().setFromObject(o);
const named=(id,key)=>groups[id].children.filter(o=>o.name===key);
for(const id of ['saddle','pillion','tailL','tailR','tailLight','plateHolder','undertray']){
 const g=groups[id];
 g.updateMatrixWorld(true);
 g.traverse(o=>{
  if(!o.isMesh)return;
  for(const a of Object.values(o.geometry.attributes))assert(a.array.every(Number.isFinite),id);
  if(o.material.map)assert(o.geometry.attributes.uv,id);
 });
}
// Symmetry of the painted panels. The lock cylinder is only fitted on the left.
const a=box(named('tailL','tailPaint')[0]),b=box(named('tailR','tailPaint')[0]);
assert.equal(a.min.x,b.min.x);assert.equal(a.max.z,-b.min.z);
assert(a.max.x>830&&a.min.x<410);
assert(groups.tailL.children.length>groups.tailR.children.length);
for(const key of ['saddle','pillion']){
 const skins=groups[key].children.filter(m=>m.material.bumpMap);
 assert.equal(skins.length,2);
}
// Lens and luminous guide are separate surfaces. The centre drops below the tips.
for(const k of ['lampLens','lightGuide']){
 const halves=named('tailLight',k);
 assert.equal(halves.length,2);
 for(const m of halves){
  const p=m.geometry.attributes.position;
  let low=Infinity,tip=Infinity;
  for(let i=0;i<p.count;i++){
   if(Math.abs(p.getZ(i))<1)low=Math.min(low,p.getY(i));
   if(Math.abs(p.getZ(i))>94)tip=Math.min(tip,p.getY(i));
  }
  assert(Number.isFinite(tip)&&tip>low+45);
  const mat=m.material;
  if(k==='lampLens')assert(mat.transparent&&mat.opacity<.5);
  else assert(mat.emissive.r>mat.emissive.g&&mat.color.r>2*mat.color.g);
 }
}
assert.equal(named('undertray','rearLiner').length,2);
assert.equal(named('plateHolder','signalLens').length,2);
assert.equal(named('plateHolder','plateLamp').length,1);
// A ray through each mounting slot must miss the board, but hit adjacent stock.
const board=named('plateHolder','plateBoard')[0];
function hit(x,y){
 const p=new T.Vector3(x,y,30).applyMatrix4(board.matrixWorld);
 const n=new T.Vector3(0,0,-1).transformDirection(board.matrixWorld);
 return new T.Raycaster(p,n).intersectObject(board,false).length>0;
}
for(const x of [-65,65]){
 assert(!hit(x,36));assert(!hit(x,-33));assert(hit(x,0));
}
assert(!hit(0,-4));assert(hit(0,36));
console.log('Tail cowl symmetry, saddle surfaces, lamp profiles, indicators and plate openings passed.');

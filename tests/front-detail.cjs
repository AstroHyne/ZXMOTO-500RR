// Geometry checks for the assembled front end. See body.cjs for intersections.
const assert=require('node:assert/strict');
global.window=global;
const T=require('../assets/three.min.js');
const ctx=new Proxy({measureText:()=>({width:10}),createLinearGradient:()=>ctx},{get:(o,k)=>o[k]||(()=>{})});
global.document={createElement:()=>({getContext:()=>ctx})};
global.Path2D=function(){};
require('../model-body.js');
const groups={};
makeFairings({T,part:id=>groups[id]??=new T.Group()});
for(const id of ['headlamp','screen','nose','mirrorL','mirrorR','wingL','wingR']){
 const root=groups[id];
 root.updateMatrixWorld(true);
 root.traverse(o=>{
  if(!o.isMesh)return;
  const g=o.geometry;
  for(const [key,b] of Object.entries(g.attributes)){
   assert(b.array.every(Number.isFinite),id+' '+o.name+' '+key);
  }
  assert(o.matrixWorld.elements.every(Number.isFinite));
  if(g.index)assert(g.index.array.every(i=>i<g.attributes.position.count));
  if(o.material.map)assert.equal(g.attributes.uv.count,g.attributes.position.count);
 });
}
const bounds=id=>new T.Box3().setFromObject(groups[id]);
for(const id of ['mirror','wing']){
 const a=bounds(id+'L'),b=bounds(id+'R');
 assert(a.min.z>0&&b.max.z<0);
 for(const axis of ['x','y','z']){
  const gap=Math.abs(a.getSize(new T.Vector3())[axis]-b.getSize(new T.Vector3())[axis]);
  assert(gap<.1,id+' '+axis+' gap '+gap);
 }
 assert(Math.abs(a.max.z+b.min.z)<.1,id);
}
const lamps=groups.headlamp.children;
assert.equal(lamps.filter(o=>o.name==='headlamp.heatSink').length,14);
assert.equal(lamps.filter(o=>o.name==='headlamp.connector').length,2);
assert.equal(lamps.filter(o=>o.name==='headlamp.gusset').length,2);
assert(lamps.some(o=>o.material.transparent)&&lamps.some(o=>o.material.flatShading));
assert(groups.wingL.children.some(o=>o.material.map));
assert(groups.screen.children.some(o=>o.material.iridescence));
console.log('Front plastics, lights, optics, swept mirrors and winglets passed.');

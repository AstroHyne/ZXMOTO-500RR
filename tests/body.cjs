// Check the assembled bike, without the non-physical transparent teaching sections.
// Run with node tests/body.cjs. Tests crossing surfaces, not fit tolerances.
const assert=require('node:assert/strict');
global.window=global;
const T=require('../assets/three.min.js');
const ctx=new Proxy({measureText:()=>({width:10}),createLinearGradient:()=>ctx},{get:(o,k)=>o[k]||(()=>{})});
global.document={createElement:()=>({getContext:()=>ctx})};
global.Path2D=function(){};
for(const s of ['drivetrain','throttle-grip','model-engine','model-frame','model-body'])require('../'+s+'.js');
const groups={},env={T,part:id=>groups[id]??=new T.Group()};
for(const fn of [makeFrame,makePowerplant,makeFairings])fn(env);
const v=()=>new T.Vector3(),trees={};
// Recursively divide triangles along the longest extent of each bounding box.
function partition(triangles){
 const box=new T.Box3();
 for(const tri of triangles)box.union(tri.box);
 if(triangles.length<=16)return {box,triangles};
 const size=box.getSize(v()),axis=size.x>=size.y&&size.x>=size.z?'x':size.y>=size.z?'y':'z';
 const mid=triangles.length>>1;
 triangles.sort((a,b)=>a.box.min[axis]+a.box.max[axis]-b.box.min[axis]-b.box.max[axis]);
 return {box,left:partition(triangles.slice(0,mid)),right:partition(triangles.slice(mid))};
}
function tree(id){
 if(trees[id])return trees[id];
 const tris=[],g=groups[id];g.updateMatrixWorld(true);
 g.traverse(o=>{
  if(!o.isMesh)return;
  const geo=o.geometry,pos=geo.attributes.position;
  const vertices=Array.from({length:pos.count},(_,i)=>v().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld));
  const get=i=>vertices[geo.index?geo.index.getX(i):i];
  for(let i=0;i<(geo.index?.count||pos.count);i+=3){
   const p=get(i),q=get(i+1),r=get(i+2);
   tris.push({p,q,r,box:new T.Box3().setFromPoints([p,q,r])});
  }
 });
 assert.ok(tris.length>0,id);return trees[id]=partition(tris);
}
const ray=new T.Ray(),hit=v(),epsilon=1e-4;
function edge(p,q,t){
 ray.origin.copy(p);ray.direction.subVectors(q,p);
 const len=ray.direction.length();if(len<epsilon)return false;
 ray.direction.normalize();
 return !!ray.intersectTriangle(t.p,t.q,t.r,false,hit)&&p.distanceTo(hit)>epsilon&&q.distanceTo(hit)>epsilon&&p.distanceTo(hit)<len;
}
const crosses=(a,b)=>edge(a.p,a.q,b)||edge(a.q,a.r,b)||edge(a.r,a.p,b);
function overlap(a,b){
 if(!a.box.intersectsBox(b.box))return false;
 if(a.left)return overlap(a.left,b)||overlap(a.right,b);
 if(b.left)return overlap(a,b.left)||overlap(a,b.right);
 for(const t of a.triangles)for(const u of b.triangles){
  if(t.box.intersectsBox(u.box)&&(crosses(t,u)||crosses(u,t)))return true;
 }
 return false;
}
let count=0;
const failures=[];
for(const [id,neighbors] of Object.entries({
 headlamp:['nose','maskStay','screen','sideL','sideR','wingL','wingR'],
 nose:['screen','sideL','sideR','wingL','wingR'],
 sideL:['coverL','bellyL','sideR','trimL','wingL','frame','radiator','coolant','airbox','headers','wiring'],
 sideR:['coverR','bellyR','trimR','wingR','frame','radiator','coolant','airbox','headers','wiring'],
 bellyL:['coverL','sump','crankcase','frame','bellyR','headers','stand','pegL'],
 bellyR:['coverR','sump','crankcase','frame','headers','pegR'],
 tank:['frame','airbox','throttle','saddle','trimL','trimR','wiring','lines','sideL','sideR','yokes'],
 saddle:['wiring','frame','battery','ecu','trimL','trimR','pillion','tailL','tailR'],
 pillion:['tailL','tailR','tailLight','wiring','frame']
})){
 for(const other of neighbors){
  count++;
  if(overlap(tree(id),tree(other)))failures.push([id,other,...hit.toArray().map(Math.round)]);
 }
}
assert.deepEqual(failures,[]);
// The three louvres must go through the red skin and its lining, with
// separate ducting behind them. Check the usual view from each side.
for(const s of [1,-1]){
 const id=s>0?'sideL':'sideR',group=groups[id];
 const through=(x,y,target)=>new T.Raycaster(
  new T.Vector3((x-420)*2.72,(490-y)*2.72,320*s),new T.Vector3(0,0,-s)
 ).intersectObject(target,true);
 for(const [x,y] of [[316,211.4],[328,213.55],[340,215.5]]){
  for(const face of ['paint','inner']){
   const mesh=group.getObjectByName(id+'.'+face);
   assert(mesh);assert.equal(through(x,y,mesh).length,0,'occluded '+id+' louvre');
   assert(through(x,223,mesh).length,'missing wall below '+id+' louvre');
  }
  assert(through(x,y,group).length,'no return visible behind '+id+' louvre');
 }
 assert.equal(through(379,349,group).length,0);
}
// The lower edges must stay on their respective flanks. A single ray
// through the middle would also pass through the old narrow centre seam.
const skins=['sideL','sideR','bellyL','bellyR'].map(id=>{
 const panel=groups[id],box=new T.Box3().setFromObject(panel);
 assert(panel.getObjectByName(id+'.lowerRim'),id+' missing lower edge');
 assert(id.endsWith('L')?box.min.z>100:box.max.z< -100,id+' extends across the underside');
 return panel;
});
for(const name of ['bellyL.foil','bellyL.frontStay','bellyR.frontStay','bellyR.rearStay']){
 assert(groups[name.split('.')[0]].getObjectByName(name),'detached '+name);
}
for(const x of [-380,-210,-80,180])for(const z of [-75,-35,0,35,75]){
 const ray=new T.Raycaster(new T.Vector3(x,-50,z),new T.Vector3(0,1,0));
 assert.equal(ray.intersectObjects(skins,true).length,0,'blocked underside at '+[x,z]);
 if(x===-80&&Math.abs(z)===75)assert(ray.intersectObject(groups.sump,true).length);
 if(x===180||x===-210&&Math.abs(z)===35)assert(ray.intersectObject(groups.headers,true).length);
}
console.log('Fairing vents, open underside and assembled body, checked component pairs:',count);

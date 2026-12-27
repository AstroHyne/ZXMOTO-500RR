// Assembly constraints, per-occurrence catalogue links and screen pins.
const assert=require('node:assert/strict');
global.window=global;
for(const file of ['labels','pins','rear','data','assembly','catalog-power','catalog-body','catalog-frame',
 'fittings-power','fittings-frame','fittings-body','fittings-other','fittings-evap','fittings-panels','fittings',
 'mount-rules-body','mount-rules-mech','assembly-order','mounts-electric','mounts-motor','mounts-wheels','mount-progress','mount-layout'])require('../'+file+'.js');
const F=ZXFixings,ids=Object.keys(ASSEMBLY.parts),groups=ids.filter(id=>F.points(id).length);
global.byId=id=>({id,parts:PARTS[id].map(([num,cn],k)=>({num,cn,k}))});
const points=new Set(groups.flatMap(F.points));
assert.equal(points.size,F.all.length);
assert.equal(points.size,328);
assert.equal(groups.length,80);
assert.deepEqual(ids.filter(id=>!groups.includes(id)),['frame']);
assert.equal(F.points('sideR').length,9);
assert.equal(F.points('sideL').length,8);
assert.equal(F.points('frontDiscR').length,6);
assert.equal(F.points('frontDiscL').length,6);
for(const p of points){
 const {index,site}=p;
 assert.equal(F.at(site),p);
 assert.ok(!site.detached&&site.at.every(Number.isFinite));
 assert.equal(new Set(p.ids).size,p.ids.length);
 for(const id of p.ids){
   assert.ok(ZXOrder.names[id]);
   const {link,label}=F.describe(p,id);
   assert.ok(label);
   if(p.site.label){
     assert.equal(link,undefined);
     assert.ok(F.toggle(p));assert.ok(F.taken(p));F.undo();continue;
   }
   const [,plate,k,n,origin]=link.split('/');
   assert.equal(origin,id);
   const doc=byId(plate),joints=ZXJoints.session(doc,n);
   const j=joints.select(doc.parts[k]);
   assert.equal(j.site,site,link);
   assert.equal(j.index,index,link);
   assert.equal(j.st.removed,p.removed,link);
   assert.equal(F.toggle(p),true);
   assert.equal(joints.taken(site,index),true);
   assert.equal(F.pending(id).length,F.points(id).length-1);
   F.undo();assert.equal(joints.taken(site,index),false);
 }
}
for(const id of groups){
 const marks=F.points(id),pre=F.blockers(id).map(t=>t.id);
 if(pre.length){
   assert.equal(F.modify([id],true),false);
   F.modify(pre,true,{},true);
   assert.equal(F.blockers(id).length,0);
 }
 const prior=F.removed.slice();
 const remaining=F.pending(id);
 for(const p of remaining){
   assert.equal(F.modify([id],true),false,id+' should still be attached');
   assert.ok(F.toggle(p));
 }
 assert.equal(F.pending(id).length,0);
 assert.ok(F.modify([id],true));assert.ok(F.off(id));
 assert.ok(F.modify([id],false));assert.deepEqual(F.removed,prior);
 F.undo();assert.ok(F.off(id));
 F.undo();assert.deepEqual(F.removed,prior);
 for(const p of remaining)F.undo();
 if(pre.length)F.undo();
 assert.equal(F.changed,false);
 // Even very dense clusters have independent hit targets on small screens.
 const anchors=marks.map(({site:{at:[x,y]}})=>({x:160+x/20,y:90+y/50}));
 const placed=ZXMountLayout(anchors,320,185,32);
 for(const [i,p] of placed.entries()){
   assert.ok(p.x>=16&&p.x<=304&&p.y>=16&&p.y<=169,id);
   for(const q of placed.slice(0,i))assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>=31.99,id);
 }
}
const side=F.points('sideR'),seam=side.find(p=>p.ids.includes('wingR'));
F.toggle(side[1]);
assert.ok(!F.taken(side[0])&&F.taken(side[1])); // two holes, same callout
F.modify(['sideR'],true,{},true);
assert.equal(F.pending('wingR').length,2);
F.undo();assert.equal(F.pending('sideR').length,8);
F.modify(['sideR','wingR'],true,{},true);
assert.equal(F.toggle(seam),false);
F.resetPoint(seam);assert.ok(F.taken(seam));
F.modify(['sideR'],false);
assert.ok(F.taken(seam));
F.modify(['wingR'],false);
assert.ok(!F.taken(seam));
const ring=side.find(p=>p.site.items[1]?.[1]==='washer');
F.toggle(ring,1);assert.ok(!F.taken(ring));
F.modify([],false,{},false,true);assert.ok(!F.changed);
F.undo();assert.ok(ring.removed.has(1));
F.undo();assert.ok(!F.changed);
for(const layer of ASSEMBLY.layers)F.modify(layer.ids,true,{},true);
assert.equal(F.removed.length,81);
assert.ok(F.all.every(F.taken));
for(const layer of ASSEMBLY.layers)F.undo();
assert.ok(!F.changed);
console.log('Verified',groups.length,'assemblies,',points.size,'fixings and',F.all.filter(p=>p.ids.length>1).length,'shared locations.');

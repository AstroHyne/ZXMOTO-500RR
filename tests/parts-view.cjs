// The two disassembly modes share the motorcycle, but keep separate histories.
const assert=require('node:assert/strict');
global.window=global;
for(const file of ['labels','pins','rear','data','assembly','catalog-power','catalog-body','catalog-frame',
 'fittings-power','fittings-frame','fittings-body','fittings-other','fittings-evap','fittings-panels','fittings',
 'mount-rules-body','mount-rules-mech','assembly-order','mounts-electric','mounts-motor','mounts-wheels','mount-progress',
 'parts-view'])require('../'+file+'.js');

const F=ZXFixings,all=Object.keys(ASSEMBLY.parts),engine=[...ZXOrder.engine];
const outside=all.filter(id=>!ZXOrder.engine.has(id));
assert.equal(all.length,81);
assert.equal(engine.length,19);
function check(free,removed){
 const expected=new Set(removed);
 assert.equal(free.removed.length,expected.size);
 assert.deepEqual(new Set(free.removed),expected);
 assert.equal(free.changed,expected.size>0);
 for(const id of all)assert.equal(free.off(id),expected.has(id),id);
 assert.equal(free.off('engine'),engine.every(id=>expected.has(id)));
}

// Old links specify what is visible, including arbitrary combinations of layers.
check(new ZXFreeAssembly('engine'),outside);
check(new ZXFreeAssembly('none'),all);
check(new ZXFreeAssembly('all'),[]);
check(new ZXFreeAssembly('rods,pistons,pistons,unknown,__proto__'),
 all.filter(id=>id!=='rods'&&id!=='pistons'));
for(const {ids} of ASSEMBLY.layers){
 check(new ZXFreeAssembly(ids.join(',')),all.filter(id=>!ids.includes(id)));
}

// Every group, even the supporting frame, can come off or go back on its own.
const free=new ZXFreeAssembly();
check(free,[]);
assert.equal(free.canUndo,false);
// Each component appears once in the directory. The two engine layers form one group.
const {groups}=ZXFreeAssembly;
assert.deepEqual(groups.flatMap(group=>group.ids).sort(),[...all].sort());
assert.deepEqual(new Set(groups.find(group=>group.ids.includes('crankcase')).ids),ZXOrder.engine);
for(const {ids} of groups){
 free.modify(ids,true);
 check(free,ids);
 free.modify(ids,true);
 free.undo();
 check(free,[]);
 assert.equal(free.canUndo,false);
}
for(const id of all){
 free.modify([id],true);
 check(free,[id]);
 assert.equal(free.canUndo,true);
 free.undo();
 check(free,[]);
 assert.equal(free.canUndo,false);
}
assert.equal(F.changed,false);
assert.equal(F.canUndo,false);

// Keep real fastener progress in the ordered workshop during the free session.
assert.ok(F.modify(['sideR'],true,{},true));
const clip=F.points('pistons')[0];
assert.ok(F.toggle(clip));
const hardware=()=>F.all.map(p=>[...p.removed]);
const before=hardware();
assert.ok(F.blockers('frame').some(step=>step.id==='engine'));

// Removing the engine leaves the exhaust, wiring, frame and other groups in place.
free.modify(['engine'],true);
check(free,engine);
free.modify(['pistons'],false);
check(free,engine.filter(id=>id!=='pistons'));
free.undo();
check(free,engine);
free.modify(['engine'],false);
check(free,[]);
free.undo();
check(free,engine);

// Keeping a group restores any of its missing pieces in the same operation.
free.keep(['engine']);
check(free,outside);
free.modify(['crankcase','coverR'],true);
check(free,[...outside,'crankcase','coverR']);
free.keep(['pistons','rods','frame']);
check(free,all.filter(id=>!['pistons','rods','frame'].includes(id)));
free.undo();
check(free,[...outside,'crankcase','coverR']);
free.undo();
check(free,outside);
free.undo();
check(free,engine);
free.modify(all,true);
check(free,all);
free.reset();
check(free,[]);
free.undo();
check(free,all);

assert.deepEqual(F.removed,['sideR']);
assert.deepEqual(hardware(),before);
F.undo();
assert.ok(!F.taken(clip)&&F.off('sideR'));
F.undo();
assert.ok(!F.changed&&!F.canUndo);
check(free,all);
free.undo();
check(free,engine);
console.log('Verified independent free disassembly, engine and custom selections, reset, undo and legacy links.');

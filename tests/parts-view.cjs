// Display choices use the existing groups, independently of removal constraints.
const assert=require('node:assert/strict');
global.window=global;
for(const file of ['assembly','assembly-order','parts-view'])require('../'+file+'.js');
const {parts,layers}=ASSEMBLY,engine=ZXOrder.engine;
const all=Object.keys(parts),view=new ZXPartsView('engine');
assert.equal(view.ids.size,19);
assert.deepEqual(view.ids,engine);
assert.notEqual(view.ids,engine);
assert.ok(view.ids.has('crankcase')&&view.ids.has('gearbox')&&!view.ids.has('frame'));
view.toggle(['frame']);
assert.equal(view.ids.size,20);
assert.ok(!engine.has('frame'));
view.toggle(['frame']);
assert.equal(view.key,'engine');
view.toggle(layers[5].ids);
assert.deepEqual(view.ids,new Set(layers[6].ids));
view.toggle(layers[6].ids);
assert.equal(view.key,'none');
assert.equal(new ZXPartsView(view.key).ids.size,0);
view.toggle(['pistons']);
view.picked='pistons';
view.toggle(['rods']);
assert.equal(view.picked,'');
assert.equal(view.key,'pistons,rods');
assert.deepEqual(new ZXPartsView('rods,pistons,pistons,unknown,__proto__').ids,view.ids);
view.toggle(layers[6].ids);
assert.deepEqual(view.ids,new Set(layers[6].ids));
for(const layer of layers){
 const group=new ZXPartsView(layer.ids.join(','));
 assert.deepEqual(group.ids,new Set(layer.ids));
 assert.equal(group.open,layers.indexOf(layer));
}
for(const id of all){
 const single=new ZXPartsView(id);
 assert.equal(single.label,parts[id].name);
 assert.equal(single.open,parts[id].layer);
 view.toggle([id]);
 assert.deepEqual(new ZXPartsView(view.key).ids,view.ids);
}
view.toggle(layers[6].ids);
assert.equal(view.key,'all');
assert.deepEqual(new ZXPartsView('all').ids,new Set(all));
console.log('Verified engine, layer and custom visibility selections and their links.');

// Workshop transactions are shared with the catalogue. Exercise the real
// graph and stored fasteners without a renderer or a running browser.
const assert=require('node:assert/strict');
global.window=global;
for(const file of ['labels','pins','rear','data','assembly','catalog-power','catalog-body','catalog-frame',
 'fittings-power','fittings-frame','fittings-body','fittings-other','fittings-evap','fittings-panels','fittings',
 'mount-rules-body','mount-rules-mech','assembly-order','mounts-electric','mounts-motor','mounts-wheels','mount-progress'])require('../'+file+'.js');

const F=ZXFixings,{names,before,after,engine}=ZXOrder,ids=Object.keys(names);
const waiting=id=>F.blockers(id).map(step=>step.id);
const quick=(id,take=true)=>assert.ok(F.modify([id],take,{},true),id);
const inspect=()=>{
  const removed=[];
  for(const id of ids){
    if(!F.off(id))continue;
    if(id!=='engine')removed.push(id);
    if(F.carried(id))continue;
    for(const {id:k} of before[id])assert.ok(F.off(k),id+' detached with '+k+' in place');
    assert.equal(F.pending(id).length,0,id+' still attached');
  }
  assert.deepEqual(F.removed,removed);
};
// Every predecessor occurs once and precedes its dependent, including
// through shared paths. A cycle could otherwise look like a complete job.
for(const id of ids){
  const sequence=F.plan([id],true).map(step=>step.id);
  assert.equal(sequence.at(-1),id);
  assert.equal(new Set(sequence).size,sequence.length);
  for(const [i,key] of sequence.entries())for(const {id:k} of before[key]){
    assert.ok(sequence.slice(0,i).includes(k),key+' must follow '+k);
    assert.ok(after[k].some(step=>step.id===key));
  }
  quick(id);inspect();
  assert.equal(F.modify([id],true,{},true),false);
  F.undo();assert.ok(!F.changed);
}
assert.deepEqual(waiting('engine'),['sideL','sideR','bellyL','bellyR','silencer','headers','coolant',
  'pillion','saddle','battery','ecu','wiring','trimL','trimR','tank','airbox','throttle','lever','chain']);
const mounts=F.points('engine');
assert.equal(mounts.length,6);
for(const p of mounts)assert.ok(F.toggle(p));
assert.equal(F.modify(['engine'],true),false); // atlas cannot bypass the guards
quick('sideR');
assert.equal(waiting('engine').length,18);
F.modify(waiting('engine'),true,{},true);
assert.equal(F.removed.length,19);
assert.ok(F.modify(['engine'],true));
assert.equal(F.removed.length,38);
assert.ok([...engine].every(F.carried));
assert.equal(F.pending('pistons').length,8);
assert.ok(!F.modify(['coolant'],false));
assert.ok(!F.modify(['sideR'],false));
assert.deepEqual(waiting('pistons'),['engine']);
assert.ok(F.modify(['engine'],false));
assert.equal(F.removed.length,19);
assert.equal(F.pending('engine').length,6);
assert.ok(F.modify([],false,{},false,true));
assert.ok(!F.changed);

// Previously removed parts and individual clips stay out when a partly
// stripped engine is lifted, put back, and restored with undo.
quick('coverR');
const clip=F.points('pistons')[0];
F.toggle(clip);
const partial=F.removed.slice();
quick('engine');
assert.ok(!F.carried('coverR')&&F.carried('pistons'));
quick('engine',false);
assert.ok(F.off('coverR')&&F.taken(clip));
F.undo();F.undo();assert.deepEqual(F.removed,partial);assert.ok(F.taken(clip));
F.modify([],false,{},false,true);
quick('frame');assert.equal(F.removed.length,81);
assert.equal(waiting('sideR')[0],'frame');
quick('sideR',false);inspect();
assert.ok(!F.off('engine')&&!F.off('frame')&&F.off('sideL'));
F.modify([],false,{},false,true);
F.modify([...engine],true,{},true);
assert.ok(F.off('engine')&&!F.lifted);
quick('frame');
assert.equal(waiting('engine')[0],'frame');
quick('engine',false);inspect();
assert.ok([...engine].every(id=>!F.off(id)));

// Combinations spanning several layers, in both directions, including undo.
let seed=949;
for(let i=0;i<2500;i++){
  seed=Math.imul(seed,16807)>>>0;
  const id=ids[Math.floor(seed*ids.length/4294967296)];
  quick(id,!F.off(id));inspect();
  if(i%23===0){F.undo();inspect()}
}
console.log('Verified the access graph, engine transfer, undo and 2500 mixed jobs.');

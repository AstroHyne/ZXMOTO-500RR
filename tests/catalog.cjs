// Offline checks for drawing -> assembly -> geometry and the camera flight.
const assert=require('node:assert/strict');
global.window=global;
const T=require('../assets/three.min.js');
const ctx=new Proxy({measureText:()=>({width:10}),createLinearGradient:()=>ctx,createRadialGradient:()=>ctx},
 {get:(o,k)=>o[k]||(()=>{})});
global.document={createElement:()=>({getContext:()=>ctx})};
global.Path2D=function(){};
for(const file of ['labels','pins','rear','data','assembly','drivetrain','breathing','thermal','braking','throttle-grip',
 'model-frame','model-engine','model-cooling','model-oil','model-intake','model-selector','model-calipers',
 'model-wheels','model-body','catalog-body','catalog-frame','catalog-power','catalog-camera','catalog','fittings-frame','fittings-power','fittings-body',
 'fittings-other','fittings-evap','fittings-panels','model-fittings','fittings'])require('../'+file+'.js');

const {maps,resolve,connections}=ZXCatalog,plates=SYSTEMS.flatMap(s=>s[7].map(row=>String(row[0])));
assert.deepEqual(Object.keys(maps).sort(),plates.sort());
const scene=new T.Scene(),registry=new Map(),visible=[],materials=new Set(),covered=new Set();
function part(id){
 if(!registry.has(id)){
   const group=new T.Group();group.name=id;scene.add(group);
   registry.set(id,{group});
 }
 return registry.get(id).group;
}
const updates=[];
for(const build of [makeRunningGear,makeFrame,makePowerplant,makeCooling,makeOilFlow,makeFairings,makeSelector,makeIntakeFlow,makeCalipers])
 build({T,part,drive:f=>updates.push(f)});
const d=ZXDrive.create();
for(const update of updates)update(d);
scene.updateMatrixWorld(true);
for(const [id,{group}] of registry)for(const branch of group.children){
 if(branch.userData.brake||branch.userData.breathing||branch.userData.fluids)continue;
 branch.traverseVisible(m=>{if(m.isMesh){m.userData.key=id;visible.push(m)}});
}
const center=new T.Vector3(),session={xray:true};
let reduced=true;
const camera=ZXCatalogCamera({T,scene,registry,materials,session,center,request(){},limited:()=>reduced});
const start={yaw:-.57,elevation:.185,zoom:1,panX:30,panY:-40};
let rows=0,pins=0;
const seen=new Set(),levels={part:0,mount:0,group:0,near:0},available=new Set();
let detached=0;
function verify(plate,entry,n){
 const t=resolve(plate,entry,n),label=plate+' / '+(entry?.num||n||'-');
 assert.ok(t.ids.length&&t.ids.every(id=>ASSEMBLY.parts[id]),label);
 for(const id of t.ids)covered.add(id);
 assert.ok(['part','group','near'].includes(t.kind));
 assert.ok(connections(t.ids,t.meshes).length,label);
 for(const key of t.meshes){
   const found=t.ids.some(id=>part(id).getObjectByName(key));
   assert.ok(found,label+' missing '+key);
 }
 const signature=JSON.stringify([t.ids,t.meshes]);
 if(seen.has(signature))return;
 seen.add(signature);
 const hit=camera.mark(t,'',visible);
 assert.ok(hit.visible,label);
 assert.equal(hit.specific,t.meshes.length>0,label);
 for(const aspect of [.72,2.25]){
   camera.fly(start,aspect);
   const pos=camera.step(0);
   assert.ok(center.toArray().every(Number.isFinite)&&Number.isFinite(pos.zoom)&&pos.zoom>0,label);
   assert.ok(!camera.moving()&&!pos.panX&&!pos.panY);
 }
}
for(const plate of plates){
 const entries=(PARTS[plate]||[]).map(([num,cn])=>({num,cn}));
 for(const entry of entries){
   verify(plate,entry);rows++;
   const t=resolve(plate,entry),refs=ZXJoints.available(plate,entry);
   for(const r of refs)available.add(ZXJoints.sites.indexOf(r.site)+'.'+r.index);
   if(refs.some(r=>r.site.detached))detached++;
   levels[ZXCatalog.precision(t,{specific:t.meshes.length>0,mount:refs.length>0})]++;
 }
 for(const n of Object.keys(CALLOUTS[plate]||{})){
   const matches=entries.filter(p=>p.num.split(/, */).includes(n));
   verify(plate,matches.find(p=>p.num===n)||matches[0],n);pins++;
 }
 verify(plate);
}
assert.deepEqual([...covered].sort(),Object.keys(ASSEMBLY.parts).sort());
for(const a of Object.values(ASSEMBLY.parts)){
 if(!a.num)continue;
 assert.ok(PARTS[a.plate].some(([num,cn])=>num.split(/, */).includes(a.num)&&resolve(a.plate,{num,cn}).ids.includes(a.id)),a.id);
}
assert.deepEqual(resolve('7368',{num:'5, 12'}).ids,['rods']);
assert.deepEqual(resolve('7324',{num:'6, 8'}).ids,['barR']);
assert.deepEqual(resolve('7322',null,'2').ids,['frontTyre']);
assert.notDeepEqual(...PARTS[7355].filter(([n])=>n==='9').map(([num,cn])=>resolve('7355',{num,cn}).ids));
assert.equal(resolve('7351',{num:'3'}).kind,'near');
assert.equal(resolve('7368',{num:'2'}).kind,'group');
const t=resolve('7368',{num:'3'});
camera.mark(t,'rods',visible);
const onLayer=(id,k)=>visible.some(m=>m.userData.key===id&&m.layers.isEnabled(k));
assert.ok(onLayer('pistons',2)&&onLayer('rods',1));
reduced=false;
camera.fly(start,1);camera.step(0);camera.resize(start,.8);
assert.ok(camera.moving());assert.ok(camera.step(390).zoom>1);
camera.cancel();assert.ok(!camera.moving());
camera.mark(resolve('7344',{num:'1'}),'',visible);
assert.ok(onLayer('pistons',0)&&onLayer('rods',0)&&onLayer('sideR',2));
camera.fly(start,1);camera.step(1000);camera.step(1016);
assert.ok(Math.cos(camera.step(1900).yaw)<0);
camera.clear();
assert.ok(visible.every(m=>m.layers.mask===1));
console.log('Catalogue',plates.length,'plates,',rows,'rows,',pins,'callouts,',covered.size,'assemblies,',seen.size,'base selections.',levels,'including',detached,'standalone rows.');
// Exercise each individual occurrence, including stacked washers sharing one callout.
// Use the same geometry and camera path as the atlas. Confirm that no detached
// meshes survive a switch, and that we restore the instanced chain after removal.
const chain=part('chain').getObjectByName('plates'),before=chain.instanceMatrix.array.slice();
let count=0;
for(const [sid,site] of ZXJoints.sites.entries()){
 const label=site.plate+' joint '+sid;
 assert.ok(ASSEMBLY.parts[site.owner]&&(!site.mate||ASSEMBLY.parts[site.mate]),label);
 assert.ok(site.why?.length>5&&site.axis.some(Boolean),label);
 if(!site.surfaces)assert.ok(site.at.every(Number.isFinite),label);
 const st={spread:0,cut:false,removed:new Set()};
 for(const [index,[number]] of site.items.entries()){
   if(number==null)continue;
   count++;assert.ok(available.has(sid+'.'+index),label+' / '+number);
   const mount={site,index,st,refs:[{site,index}]};
   const select=(instant=true)=>camera.mark({ids:[site.owner],meshes:[],mount},'',visible,instant);
   const result=select();
   assert.ok(result.mount&&result.at.every(Number.isFinite),label);
   const mesh=camera.extras.find(m=>m.userData.key==='mount:'+index);
   assert.ok(mesh&&mesh.geometry.attributes.position.count>0,label+' missing '+index);
   const position=()=>mesh.getWorldPosition(new T.Vector3());
   const startAt=position();st.removed.add(index);st.cut=result.sectionable;
   const moved=select(false);assert.ok(camera.movingParts(),label);
   assert.ok(!moved.held.has(index),label+' removed part should not be marked as temporarily shifted');
   if(site.plate==7369&&number==2)assert.ok(moved.held.has(0),label+' washer must lift its bolt');
   camera.advance(260);const halfway=position();camera.advance(300);
   assert.ok(position().distanceTo(startAt)>.1,label+' stuck '+index);
   assert.ok(halfway.distanceTo(startAt)<position().distanceTo(startAt),label);
   st.spread=1;select();
   camera.fly(start,.82);const state=camera.step(0);
   assert.ok(state.zoom>0&&center.toArray().every(Number.isFinite),label);
   st.removed.clear();st.spread=0;st.cut=false;assert.equal(select().held.size,0,label);
   assert.ok(position().distanceTo(startAt)<.001,label+' did not return');
 }
 camera.clear();
 assert.equal(camera.extras.length,0);
}
assert.equal(count,available.size);
assert.deepEqual(chain.instanceMatrix.array,before);
assert.ok(visible.every(m=>m.layers.mask===1&&m.visible));
const record=(plate,num,cn)=>({num,cn:cn||PARTS[plate].find(([n])=>n===num)[1]});
const rearPump=ZXJoints.session({id:'7372',parts:[]});
assert.equal(rearPump.select(record('7372','4, 20'),'20').site.callout,'20');
assert.equal(ZXJoints.available('7322',record('7322','12')).length,12);
const ambiguous=PARTS[7355].filter(([n])=>n==='9').map(([num,cn])=>ZXJoints.available('7355',{num,cn}).length);
assert.ok(ambiguous.includes(0)&&ambiguous.some(n=>n>0));
console.log('Verified independent removal and restoration of',count,'instances in',ZXJoints.sites.length,'mounts.');

// Run with node tests/master.cjs. Check the 3-D controls and ABS valve
// states against the production simulation, including backward seeking.
const assert=require('node:assert/strict');
global.window=global;
const T=require('../assets/three.min.js');
require('../braking.js');require('../model-master.js');
const root=new T.Group(),parts={},part=id=>parts[id]??=new T.Group();
let animate;
makeBrakeHardware({T,part,drive:f=>animate=f});
const near=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<e,a+' != '+b);
const v=(...p)=>new T.Vector3(...p);
const name=n=>{const obj=root.getObjectByName(n);assert.ok(obj,n);return obj};
const at=n=>name(n).getWorldPosition(v());
for(const id of ['barR','pegR','abs']){
 const g=part(id);
 assert.equal(g.children.length,1);
 assert.equal(g.children[0].userData.brake,true);
 root.add(g);
 g.traverse(o=>{if(o.isMesh){
  assert.ok(o.userData.dynamicMat);
  assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
 }});
}
const d={mode:'brake',brake:ZXBrake.make()};
function draw(){animate(d);root.updateMatrixWorld(true)}
draw();
for(const [id,contact] of [['frontMasterPort',[-444.04,861.04,-93.28]],['rearMasterPort',[230,467,-184]],
 ['frontIntake',[57,617,-106]],['frontDelivery',[80,617,-106]],['rearIntake',[110,617,-106]],['rearDelivery',[133,617,-106]]]){
 near(at(id).distanceTo(v(...contact)),0,.01);
}
for(const [c,kind] of [['front','hand'],['rear','foot']]){
 const other=c==='front'?'rear':'front';
 const which=c+'MasterPiston',pin=kind+'LinkPin',pushrod=c+'MasterPushrod';
 const tip=kind==='hand'?'handLeverTip':'footPedalTip';
 assert.equal(name(tip).userData.brakeKey,kind==='hand'?'handLever':'footPedal');
 const idle=at(tip),opposite=at(other+'MasterPiston');
 const span=at(pushrod).distanceTo(at(pin));
 let x=9;
 for(let i=0;i<=100;i++){
  d.brake[c].input=i/100;d.brake[c].master=i/100;
  draw();
  near(at(pushrod).distanceTo(at(pin)),span);
  near(name(pushrod).localToWorld(v(span,0,0)).distanceTo(at(pin)),0);
  near(at(other+'MasterPiston').distanceTo(opposite),0);
  const next=name(which).position.x;
  assert.ok(next<=x+1e-7);x=next;
 }
 assert.ok(x<3&&x>0);
 if(kind==='foot')assert.ok(at(tip).y<idle.y-25);
 else{
  const grip=name('clipOn').localToWorld(v(200,0,0));
  assert.ok(at(tip).distanceTo(grip)<idle.distanceTo(grip)-30);
  assert.ok(at(tip).distanceTo(grip)>28);
 }
 d.brake=ZXBrake.make();draw();
 near(at(tip).distanceTo(idle),0);
}
const b=d.brake=ZXBrake.make({road:1});
ZXBrake.command(b,'front',1);ZXBrake.command(b,'rear',1);
const states={front:new Set(),rear:new Set()};
for(let i=0;i<250;i++){
 ZXBrake.next(b);draw();
 for(const c of ['front','rear']){
  const s=b[c];
  states[c].add(s.valve);
  near(name(c+'-in-poppet').position.x,s.valve==='build'?7:0);
  near(name(c+'-out-poppet').position.x,s.valve==='release'?7:0);
  near(name(c+'-pump').rotation.z,s.pumpAngle);
  assert.equal(name(c+'PumpArrow').visible,s.pump);
  assert.equal(name(c+'SupplyArrow').visible,s.valve==='build'&&Math.abs(s.flow)>.002);
  assert.equal(name(c+'ReliefArrow').visible,s.valve==='release'&&s.flow<-.002);
 }
}
for(const channel of Object.values(states))assert.deepEqual(channel,new Set(['build','hold','release']));
ZXBrake.seek(b,6);draw();
const tip=at('handLeverTip');
ZXBrake.seek(b,20);draw();assert(tip.distanceTo(at('handLeverTip'))>1);
ZXBrake.seek(b,6);draw();near(tip.distanceTo(at('handLeverTip')),0);
animate({mode:'off'});near(tip.distanceTo(at('handLeverTip')),0);
console.log('Front and rear brake linkage, hose ports, control valves, pump, ABS states and seeking passed.');

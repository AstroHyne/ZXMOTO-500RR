// Run from the project root with node tests/drive.cjs. No external dependencies.
const assert=require('node:assert/strict');
global.window=global;
const T=require('../assets/three.min.js');
require('../drivetrain.js');
require('../model-engine.js');
require('../model-wheels.js');
const D=ZXDrive, tau=D.tau;
const close=(actual,expected,tol=1e-8)=>assert.ok(Math.abs(actual-expected)<tol,actual+' vs '+expected);
const parts={},drivers=[];
const part=id=>parts[id]??=new T.Group();
const drive=fn=>drivers.push(fn);
for(const build of [makePowerplant,makeRunningGear])build({T,part,drive});
assert.equal(drivers.length,2);
const byRole=(id,role,n)=>part(id).children.find(o=>o.userData.drive===role&&o.userData.index===n);
const d={...D.create(),mode:'whole',playing:true},apply=()=>drivers.forEach(fn=>fn(d));
const axis=new T.Vector3(0,0,1),origin=new T.Vector3(-110,383,0);
const minH=Array(4).fill(1e4),maxH=Array(4).fill(-1e4);
const chain=part('chain').getObjectByName('rollers');
const roller=(i,vec)=>vec.setFromMatrixPosition(new T.Matrix4().fromArray(chain.instanceMatrix.array,16*i));
const p=new T.Vector3(),q=new T.Vector3(),v=new T.Vector3();
const initial=roller(0,p).distanceTo(roller(1,q));
let maxPitchError=0;
for(let step=0;step<=720;step++){
 apply();
 for(let i=0;i<4;i++){
  const piston=byRole('pistons','piston',i),rod=byRole('rods','rod',i);
  const pinY=(i===0||i===3)?21.5:-21.5;
  const pin=v.set(0,pinY,0).applyAxisAngle(axis,d.crank+.35).add(origin);
  pin.z=(i-1.5)*72;close(pin.distanceTo(rod.position),0);
  v.set(0,106,0).applyAxisAngle(axis,.35+rod.rotation.z).add(rod.position);
  close(v.distanceTo(piston.position),0);
  v.copy(piston.position).sub(origin).applyAxisAngle(axis,-.35);close(v.x,0);
  minH[i]=Math.min(minH[i],v.y);maxH[i]=Math.max(maxH[i],v.y);
 }
 for(let j=0;j<chain.count;j++){
  const gap=roller(j,p).distanceTo(roller((j+1)%chain.count,q));
  maxPitchError=Math.max(maxPitchError,Math.abs(gap-initial));
 }
 if(step<720)D.turn(d,tau/360);
}
for(let i=0;i<4;i++)close(maxH[i]-minH[i],43);
assert.ok(maxPitchError<.002);
for(const id of ['rearCaliper','rearAxle','swingarm','frontTyre'])close(part(id).rotation.z,0);
assert.equal(part('gearbox').children.filter(n=>n.userData.gear).length,12);
const speeds=[];
for(const [i,ratio] of [2.846,2.056,1.632,1.381,1.24,1.111].entries()){
 d.gear=i+1;const before={...d};
 D.advance(d,1200);apply();
 close(d.crank-before.crank,tau);
 close(d.input-before.input,-tau/1.949);
 close(d.output-before.output,tau/1.949/ratio);
 close(d.rear-before.rear,tau/1.949/ratio/3.142);
 close(byRole('gearbox','output').rotation.z,d.output);
 close(byRole('clutch','basket').rotation.z,d.basket);
 close(part('sprockets').getObjectByName('frontSprocket').rotation.z,d.output);
 for(const id of ['rearRim','rearDisc','rearTyre'])close(part(id).getObjectByName(id).rotation.z,d.rear);
 speeds.push(Math.round(D.rates(d).rear));
 D.turn(d,-tau);apply();for(const name of D.axes)close(d[name],before[name]);
}
assert.deepEqual(speeds,[344,477,600,709,790,882]);
d.coupled=false;const stopped={...d};const prior=chain.instanceMatrix.array.slice();
D.advance(d,800);apply();assert.notEqual(d.crank,stopped.crank);assert.notEqual(d.basket,stopped.basket);
for(const key of ['input','output','rear'])close(d[key],stopped[key]);
assert.deepEqual(chain.instanceMatrix.array,prior);
d.playing=false;const held={...d};D.advance(d,5000);assert.deepEqual(d,held);
console.log('Stroke, pin alignment, shaft speeds, clutch, pause and scrubbing passed.',{speeds,maxPitchError});

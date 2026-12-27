// Standalone regression of the throttle-driven thermal and flow models.
const assert=require('node:assert/strict');
global.window=global;
require('../drivetrain.js');require('../breathing.js');require('../thermal.js');
const D=ZXDrive,H=ZXHeat,A=ZXAir;
function fresh(){
 const d={...D.create(),mode:'cooling',playing:true};
 A.enter(d);H.enter(d);return d;
}
const near=(x,y,e=1e-7)=>assert(Math.abs(x-y)<e,x+' / '+y);
const run=(d,seconds,ms=50)=>{for(let t=0;t<1000*seconds;t+=ms)D.advance(d,ms)};
for(const [t,f] of [[25,0],[85,0],[90,.5],[95,1],[110,1]])near(H.opening(t),f);
{
 const d=fresh(),h=d.thermal;
 H.setStart(h,25);run(d,3);
 assert(h.temp>25&&h.temp<85);near(h.returnTemp,25);near(h.radiatorPhase,0);
 near(h.waterPhase,h.bypassPhase);assert(h.oilPhase>0);near(h.fanAngle,0);
 H.setStart(h,90);
 const old={...h};
 D.turn(d,Math.PI);
 near(h.bypassPhase-old.bypassPhase,.155);near(h.radiatorPhase-old.radiatorPhase,.155);
 D.turn(d,-Math.PI);
 for(const key of ['oilPhase','waterPhase','radiatorPhase','bypassPhase','seconds','temp'])near(h[key],old[key]);
 d.playing=false;run(d,2);
 assert.deepEqual(h,old);
 d.playing=true;H.setStart(h,99);
 const bypass=h.bypassPhase;
 while(!h.fan&&h.seconds<100)D.advance(d,10);
 assert(h.fan&&h.temp>=100);near(h.bypassPhase,bypass);
 const initialAngle=h.fanAngle;
 D.advance(d,10);near(h.fanAngle-initialAngle,.12);
 while(h.fan&&h.temp>=98)D.advance(d,10);
 assert(h.temp>95&&h.fan);
 while(h.fan&&h.seconds<200)D.advance(d,10);
 assert(!h.fan&&h.temp<=95);
 const stopped=h.fanAngle;run(d,.5);near(h.fanAngle,stopped);
 for(const mode of ['oil','flow','cooling']){
  const start=h.seconds,phase=h.oilPhase;d.mode=mode;H.enter(d);run(d,1);
  assert.equal(d.thermal,h);assert(h.oilPhase>phase);near(h.seconds-start,h.speed);
 }
 near(h.radiatorPhase+h.bypassPhase,h.waterPhase);
}
{
 const high=fresh(),low=fresh(),wind=fresh();
 for(const d of [low,high,wind]){
  A.setGrip(d,d===low?0:.9);
  H.setStart(d.thermal,90);
  d.thermal.wind=d===wind?2:0;
  run(d,30);
  const h=d.thermal;
  assert(h.history.length<=275);
  assert(h.history.every(s=>s.t>=25&&s.r>=25&&s.r<=s.t&&s.t<106));
 }
 assert(high.thermal.fanAngle>0&&high.thermal.temp>wind.thermal.temp);
 assert(high.thermal.oilPhase>low.thermal.oilPhase);
 assert(low.thermal.temp<90);
 near(wind.thermal.fanAngle,0);assert(wind.thermal.windPhase>0);
}
{
 const a=fresh(),b=fresh();
 a.slow=480;b.slow=30;
 for(const d of [a,b]){A.setGrip(d,.95);run(d,9)}
 near(a.thermal.temp,b.thermal.temp);near(b.thermal.waterPhase/a.thermal.waterPhase,16);
 const fast=fresh(),slow=fresh();fast.thermal.speed=60;slow.thermal.speed=1;
 run(fast,1);run(slow,1);near(fast.crank,slow.crank);assert(fast.thermal.temp>slow.thermal.temp);
}
console.log('Thermostat, fan hysteresis, branch balance, cooling, throttle, wind, pause and independent clocks passed.');

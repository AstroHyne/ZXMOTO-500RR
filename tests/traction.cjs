// node tests/traction.cjs — dual-lane traction model and cylinder events
const assert=require('node:assert/strict');
global.window=global;
for(const name of ['drivetrain','breathing','traction'])require('../'+name+'.js');
const T=ZXTCS,D=ZXDrive,A=ZXAir;
const near=(x,y,eps=1e-8)=>assert(Math.abs(x-y)<eps,x+' vs '+y);
const make=opts=>({...D.create(),mode:'tcs',tcs:T.make({rate:1,...opts})});
const run=(d,ms)=>{while(ms>0){T.advance(d,Math.min(100,ms));ms-=100}};
const gripTrace=t=>t.frames.map(f=>f.grip);
const peak=t=>t.frames.at(-1).on.peak;
function checkDrive(d){
 const c=T.lane(d.tcs);
 assert.equal(d.gear,2);assert(d.coupled);
 near(d.rpm,c.rpm);near(d.butterfly,c.plate);near(d.grip,d.tcs.grip);
 near(d.output,d.rear*D.final);near(d.basket,d.input);
 near(d.input,-d.output*D.gears[1]);near(d.crank,-d.basket*D.primary);
}
function checkRun(t){
 assert.equal(t.frames.length,T.end+1);
 assert.equal(t.first,t.frames.findIndex(f=>f.on.active));
 assert.equal(t.cutFrame,t.frames.findIndex(f=>f.on.mask));
 near(t.frames[t.peakFrame].on.slip,peak(t));
 const [power]=T.settings(t);
 for(let k=0;k<=T.end;k++){
  const {grip,on,off}=t.frames[k];
  assert(grip>=0&&grip<=1);
  near(on.nominal,off.nominal);near(off.nominal,off.airflow);
  assert(!off.active&&!off.mask&&!off.fuelCut&&!off.retard&&!off.throttleCut);
  assert(on.airflow<=off.airflow+1e-8);
  if(k===0||t.first<0||k<t.first)near(on.distance,off.distance);
  for(const [key,c] of [['on',on],['off',off]]){
   assert(c.v>0&&c.omega>0&&c.rpm<=13500);
   near(c.frontAngle*T.Rf,c.distance);
   near(c.rpm,c.omega*T.ratio*60/D.tau);
   const rear=c.omega*T.R;
   near(c.slip,Math.max(0,(rear-c.v)/Math.max(rear,c.v)));
   near(A.area(c.plate),c.airflow);
   assert(c.retard>=0&&c.retard<=12&&c.fuelCut>=0&&c.fuelCut<1);
   assert(c.throttleCut>=0&&c.throttleCut<=1);
   if(!k)continue;
   const p=t.frames[k-1][key];
   near(c.peak,Math.max(p.peak,c.slip));
   near(c.distance-p.distance,(c.v+p.v)*.0005);
   near(c.rearAngle-p.rearAngle,(c.omega+p.omega)*.0005);
   // Recover the command on each lane from the unrestricted throttle servo.
   const target=A.area(A.angle(grip))*[0,.65,.86,1][power];
   near(c.nominal,p.nominal+(target-p.nominal)/(target<p.nominal?96:64));
   // Road force accelerates the chassis and reacts against the rear wheel.
   const force=(c.v-p.v)*245000;
   near(2420*(c.omega-p.omega),c.torque*T.ratio*.93-force*T.R);
   const available=(46-14*((p.rpm-11500)/9200)**2)*Math.max(0,Math.min(1,(13500-p.rpm)/850));
   near(c.torque,available*c.airflow*(1-.012*c.retard)*(1-c.fuelCut));
  }
 }
}
const d=make();T.demo(d);
const baseline=d.tcs,trace=gripTrace(baseline);
assert(baseline.first>0&&baseline.cutFrame>baseline.first);
assert(baseline.frames.some(({on})=>on.throttleCut>0&&on.retard>0&&on.fuelCut>0));
assert(baseline.frames.at(-1).off.peak>2*peak(baseline));
for(const surface of [0,1,2]){
 const peaks=[];
 for(const mode of ['rain','road','sport']){
  T.seek(d,525.5);T.configure(d,{surface,mode});
  const t=d.tcs;
  assert.equal(t.clock,525.5);assert(!d.playing);
  assert.deepEqual(gripTrace(t),trace);
  checkDrive(d);checkRun(t);peaks.push(peak(t));
  if(!surface)assert.equal(t.first,-1);
  else assert(t.first>0&&peak(t)<t.frames.at(-1).off.peak);
 }
 assert(peaks[0]<peaks[1]&&peaks[1]<peaks[2]);
}
// Changing the mode must reproduce a fresh run, even after several switches.
T.configure(d,{surface:1,mode:'c1',custom:{c1:[2,2],c2:[1,1]}});
assert.deepEqual(d.tcs.frames,baseline.frames);
for(const enabled of [false,true]){
 d.tcs.enabled=enabled;
 for(const ms of [T.end+20,1345,0,baseline.cutFrame,1029,baseline.cutFrame,-10]){
  T.seek(d,ms);checkDrive(d);
  const k=Math.max(0,Math.min(T.end,ms));
  assert.equal(d.tcs.clock,k);assert(!d.playing);
  near(d.rear,baseline.frames[k][enabled?'on':'off'].rearAngle);
  assert.equal(d.grip,trace[k]);
 }
}
// Branch the recording at an earlier frame, then replay the same manual input
// from scratch at another playback rate. Prior markers must not survive a trim.
T.seek(d,100);T.input(d,.45);
assert(d.playing&&d.tcs.manual&&d.tcs.started);
assert.equal(d.tcs.frames.length,101);
assert.equal(d.tcs.first,-1);assert.equal(d.tcs.cutFrame,-1);assert.equal(d.tcs.peakFrame,0);
const slow=make({rate:.25});T.input(slow,0);run(slow,400);
for(const [grip,ms] of [[.45,120],[1.2,370],[.67,150],[-.1,330]]){
 for(const q of [slow,d]){
  T.input(q,grip);run(q,ms/q.tcs.rate);
  near(q.grip,Math.max(0,Math.min(1,grip)));checkDrive(q);
 }
 assert.deepEqual(d.tcs.frames,slow.tcs.frames);
}
T.input(d,.8);T.advance(d,.25);
const manualClock=d.tcs.clock;
T.configure(d,{surface:2});near(d.tcs.clock,manualClock);
near(d.grip,.8);T.advance(d,.75);near(d.tcs.frames.at(-1).grip,.8);
run(d,T.end);assert.equal(d.tcs.clock,T.end);assert(!d.playing);
T.input(d,.3);assert(d.playing&&d.tcs.clock===0&&d.tcs.frames.length===1);

// A single intake decision and a single compression-TDC decision per cycle.
// Fractional playback may cross either boundary between stored milliseconds.
const e=make({view:'engine'});T.demo(e);
const frames=e.tcs.frames;
const phase=(c,i)=>D.cycle({crank:c.rearAngle*T.ratio},i);
let skips=0,delays=0;
for(let k=1;k<frames.length;k++){
 const prev=frames[k-1].on,c=frames[k].on;
 for(let i=0;i<4;i++){
  const before=phase(prev,i),after=phase(c,i);
  if((prev.mask^c.mask)&(1<<i)){
   assert(after<before,'skip flag changed outside intake TDC');skips++;
  }
  if(prev.delays[i]!==c.delays[i]){
   assert(before<360&&after>=360,'spark delay changed outside compression TDC');
   near(c.delays[i],c.retard);delays++;
  }
 }
 for(const fraction of [0,.25,.5,.75,.95]){
  T.seek(e,k-1+fraction);
  for(let i=0;i<4;i++){
   const before=phase(prev,i),now=D.cycle(e,i);
   const intake=now<before?c:prev,fire=before<360&&now>=360?c:prev;
   assert.equal(T.skip(e,i),!!(intake.mask&(1<<i)),'intake at '+e.tcs.clock+' ms');
   near(T.delay(e,i),fire.delays[i]);
  }
 }
}
assert(skips>0&&delays>0);
e.tcs.enabled=false;T.seek(e,e.tcs.cutFrame);
for(let i=0;i<4;i++){
 assert.equal(T.skip(e,i),false);
 near(T.delay(e,i),0);
}
for(const surface of [0,1,2])for(const enabled of [false,true]){
 const z=make({surface,enabled});T.demo(z);
 const {i,delay,ms}=T.sparkEvent(z.tcs);T.seek(z,ms);
 assert.equal(T.skip(z,i),false);
 near(T.delay(z,i),delay);
 assert(D.spark(D.cycle(z,i)-delay)>.99);
 assert.equal(delay>0,enabled&&surface!==0);
}
console.log('TCS wheel dynamics, paired inputs, nine road/mode combinations, replay, throttle, fuel and spark timing passed.');

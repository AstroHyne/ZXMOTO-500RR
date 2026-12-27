// Fixed second gear, straight line, engaged clutch. In each millisecond the
// TCS and comparison bikes receive the same grip sample. SI except rpm and
// degrees of ignition delay. All tyre and controller constants are illustrative.
window.ZXTCS=(()=>{
 const D=ZXDrive,A=ZXAir,dt=.001,R=.315,Rf=.300,mass=245,g=9.81,ratio=D.primary*D.gears[1]*D.final;
 const order=[3,1,0,2]; // cylinder indices, starting with #1 intake
 const initial=40/3.6,end=4000,mu=[.96,.43,.235],hL=.59/1.395;
 const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
 const profiles={rain:[1,3],road:[2,2],sport:[3,1]};
 const settings=t=>profiles[t.mode]||t.custom[t.mode];
 const lane=t=>t[t.enabled?'on':'off'];
 const engine=t=>t.view==='engine'||t.view==='throttle';
 const rpm=w=>w*ratio*60/D.tau;
 const plateFor=a=>Math.acos(Math.cos(A.angle(0)*Math.PI/2)-clamp(a)*(Math.cos(A.angle(0)*Math.PI/2)-Math.cos(A.angle(1)*Math.PI/2)))*2/Math.PI;
 function bike(distance=0){
  return {v:initial,omega:initial/R,distance,frontAngle:distance/Rf,rearAngle:distance/R,
   rpm:rpm(initial/R),slip:0,sensed:0,integral:0,requested:0,active:false,
   airflow:0,nominal:0,plate:A.angle(0),throttleCut:0,retard:0,fuelCut:0,torque:0,
   accumulator:.6,mask:0,delays:[0,0,0,0],limiting:false,peak:0};
 }
 function make(opts={}){
  const {view='road',mode='road',custom={c1:[3,3],c2:[1,1]},surface=1,enabled=true,rate=.25}=opts;
  const t={view,mode,custom,surface,enabled,rate,time:0,clock:0,grip:0,started:false,manual:true,
   on:bike(),off:bike(),frames:[],first:-1,cutFrame:-1,peakFrame:0};
  t.frames.push({on:t.on,off:t.off,grip:0});
  return t;
 }
 // Force grows with positive slip up to a peak then decays towards kinetic
 // friction. F=mu(s)*(0.51*m*g + F*h/L) includes rearward load transfer.
 function gripForce(s,friction){
  const u=Math.abs(s)/.135;
  const k=Math.sign(s)*friction*(u<=1?u*(2-u):.63+.37*Math.exp(-.91*(u-1)));
  return k*.51*mass*g/(1-k*hL);
 }
 function controller(c,level,cmd){
  // Filter the wheel-speed ratio; a rising slip term anticipates overshoot.
  const ds=(c.slip-c.sensed)/.014;
  c.sensed+=ds*dt;
  const target=[0,.119,.087,.055][level],err=c.sensed-target;
  if(level&&cmd>.004){
   c.integral=clamp(c.integral+dt*19*err,0,.86);
   c.requested=clamp(c.integral+3.65*err+.091*ds,0,.93);
  }else c.integral=c.requested=0;
  const want=cmd*(1-c.requested);
  // Electric throttle has a finite response time. Ignition retard and
  // selective pulse suppression supply faster reductions during closure.
  c.airflow+=(want-c.airflow)*dt/(want<c.airflow?.096:.064);
  c.plate=plateFor(c.airflow);
  c.nominal+=(cmd-c.nominal)*dt/(cmd<c.nominal?.096:.064);
  c.active=level>0&&c.requested>.002;
  const gap=c.active&&c.nominal>.01?clamp(1-c.nominal*(1-c.requested)/Math.max(1e-7,c.airflow)):0;
  c.retard=clamp(gap/.012,0,12);
  c.fuelCut=clamp(1-(1-gap)/(1-.012*c.retard),0,.68);

  if(!c.active)c.accumulator=.6;
 }
 function update(p,cmd,level,friction){
  const c={...p};
  controller(c,level,cmd);
  c.throttleCut=level&&c.nominal>.004?clamp(1-c.airflow/c.nominal):0;
  const force=gripForce(c.slip,friction);
  const full=46-14*((c.rpm-11500)/9200)**2;
  // Smooth taper at the top of the illustrative speed range is common to
  // both runs. This prevents continued wheelspin from implying infinite rpm.
  const taper=clamp((13500-c.rpm)/850);
  c.limiting=taper<.999&&c.airflow>.01;
  c.torque=full*taper*c.airflow*(1-.012*c.retard)*(1-c.fuelCut);
  // Reflected engine inertia included in the equivalent rear wheel inertia.
  c.omega+=dt*(c.torque*ratio*.93-force*R)/2.42;
  c.v+=dt*force/mass;
  c.rpm=rpm(c.omega);
  c.distance+=dt*(c.v+p.v)*.5;c.frontAngle=c.distance/Rf;
  c.rearAngle+=dt*(p.omega+c.omega)*.5;
  // Front rolls freely; normalize by rear tread speed for driven slip.
  c.slip=Math.max(0,(R*c.omega-c.v)/Math.max(c.v,R*c.omega));
  c.peak=Math.max(c.peak,c.slip);
  // Latch the fuel decision on intake and the spark delay at compression
  // TDC, once per cylinder per 720 degrees. Torque above is cycle-averaged.
  const event=Math.floor(c.rearAngle*ratio/Math.PI);
  if(event!==Math.floor(p.rearAngle*ratio/Math.PI)){
   const i=order[event%4],f=order[(event+2)%4];
   c.accumulator+=c.fuelCut;
   const omit=c.accumulator>=1;
   if(omit)c.accumulator-=1;
   c.mask=omit?(c.mask|(1<<i)):(c.mask&~(1<<i));
   c.delays=p.delays.slice();c.delays[f]=c.retard;
  }
  return c;
 }
 const demand=(t,x)=>A.area(A.angle(x))*[0,.65,.86,1][settings(t)[0]];
 function append(t,x){
  const level=settings(t)[1],cmd=demand(t,x);
  const last=t.frames.at(-1),i=t.frames.length;
  const on=update(last.on,cmd,level,mu[t.surface]),off=update(last.off,cmd,0,mu[t.surface]);
  t.frames.push({on,off,grip:x});
  if(on.active&&t.first<0)t.first=i;
  if(on.mask&&t.cutFrame<0)t.cutFrame=i;
  if(on.slip>t.frames[t.peakFrame].on.slip)t.peakFrame=i;
 }
 function show(t,ms){
  t.clock=clamp(ms,0,t.frames.length-1);
  const f=t.frames[Math.floor(t.clock)];
  t.on=f.on;t.off=f.off;t.grip=f.grip;t.time=t.clock*dt;
 }
 function sync(d){
  const t=d.tcs,c=lane(t);
  // Interpolate the crank between adjacent 1 ms samples in close-up.
  const phase=t.clock%1;
  const next=t.frames[Math.floor(t.clock)+1]?.[t.enabled?'on':'off'];
  const rear=c.rearAngle+phase*(next?next.rearAngle-c.rearAngle:dt*c.omega);
  d.grip=t.grip;d.butterfly=c.plate;d.rpm=c.rpm;
  d.gear=2;d.coupled=true;d.rear=rear;d.output=rear*D.final;
  d.input=d.basket=-d.output*D.gears[1];d.crank=rear*ratio;
 }
 // Interpolated crank positions may cross TDC between stored samples.
 // Latch the pending event right at TDC, even in single-frame playback.
 function firing(d){
  const t=d.tcs,c=lane(t);
  if(Math.floor(d.crank/Math.PI)===Math.floor(c.rearAngle*ratio/Math.PI))return c;
  return t.frames[Math.floor(t.clock)+1]?.[t.enabled?'on':'off']||
   update(c,demand(t,t.grip),t.enabled?settings(t)[1]:0,mu[t.surface]);
 }
 const skip=(d,i)=>!!(firing(d).mask&(1<<i));
 const delay=(d,i)=>firing(d).delays[i];
 // Locate the strongest actual delayed spark. Resolve the instant within
 // its millisecond sample, skipping cylinders which received no fuel.
 function sparkEvent(t){
  const key=t.enabled?'on':'off';
  let best=null;
  for(let n=1;n<t.frames.length;n++){
   const a=t.frames[n-1][key].rearAngle*ratio,c=t.frames[n][key],b=c.rearAngle*ratio;
   const j=Math.floor(b/Math.PI),i=order[(j+2)%4],delay=c.delays[i];
   const spark=Math.PI*(j+delay/180);
   if(a<spark&&spark<=b&&!(c.mask&(1<<i))&&(!best||delay>best.delay)){
    best={i,delay,ms:Math.min(n,n-1+(spark-a)/(b-a)+.0001)};
   }
  }
  return best;
 }
 function seek(d,ms){d.tcs.pending=null;show(d.tcs,ms);d.playing=false;sync(d)}
 function configure(d,opts){
  // Recompute both lanes from the same recorded grip when changing road
  // surface or mode. Never transplant a wheel speed from a different run.
  const old=d.tcs,t=make({...old,...opts});
  t.started=old.started;t.manual=old.manual;t.frames[0]=old.frames[0];
  for(let i=1;i<old.frames.length;i++)append(t,old.frames[i].grip);
  show(t,old.clock);t.clock=old.clock;t.time=old.time;
  t.pending=old.pending;if(t.pending!=null)t.grip=t.pending;d.tcs=t;sync(d);
 }
 function demo(d){
  const t=d.tcs=make(d.tcs);
  t.manual=false;t.started=true;
  for(let i=1;i<=end;i++)append(t,clamp((i-150)/180)*clamp((3500-i)/400));
  show(t,0);d.playing=true;sync(d);
 }
 function input(d,value){
  if(d.tcs.clock>=end)d.tcs=make(d.tcs);
  const t=d.tcs,n=Math.floor(t.clock);
  if(n<t.frames.length-1){
   t.frames.length=n+1;
   if(t.first>n)t.first=-1;
   if(t.cutFrame>n)t.cutFrame=-1;
   if(t.peakFrame>n){
    t.peakFrame=0;
    for(let i=1;i<=n;i++)if(t.frames[i].on.slip>t.frames[t.peakFrame].on.slip)t.peakFrame=i;
   }
  }
  t.manual=t.started=true;t.grip=t.pending=clamp(value);
  d.playing=true;sync(d);
 }
 function advance(d,ms){
  const t=d.tcs;
  const elapsed=clamp(ms,0,300)*t.rate;
  if(!t.started){
   const dist=t.on.distance+initial*dt*elapsed;
   t.on=t.frames[0].on=bike(dist);t.off=t.frames[0].off=bike(dist);
   t.time+=dt*elapsed;
  }else{
   const to=Math.min(end,t.clock+elapsed);
   while(t.frames.length<=Math.floor(to)){append(t,t.pending??t.grip);t.pending=null}
   const f=Math.floor(to);
   t.clock=to;t.time=to*dt;t.on=t.frames[f].on;t.off=t.frames[f].off;t.grip=t.pending??t.frames[f].grip;
   if(to>=end)d.playing=false;
  }
  sync(d);
 }
 return {make,advance,settings,sync,lane,skip,delay,sparkEvent,input,seek,configure,demo,engine,end,R,Rf,ratio,plateFor};
})();

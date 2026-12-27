// Straight-line, two-wheel teaching model. SI units, angles relative to the
// road, relative pressures in [0,1]. No measured tyre curves or ECU maps.
window.ZXBrake=(()=>{
 const gravity=9.81,mass=170+75,height=.59,base=1.395,step=.0005;
 const clamp=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x));
 const wheels=['front','rear'];
 const roads=[.98,.53,.27],cutoff=10/3.6;
 const channel=(v,r,inertia,maxTorque)=>({
  radius:r,inertia,maxTorque,angle:0,omega:v/r,slip:0,input:0,target:0,travel:0,master:0,pressure:0,
  valve:'build',abs:false,pump:false,pumpAngle:0,age:0,previousSlip:0,cycles:0,flow:0,flowPhase:0,returnTime:0
 });
 function make(options={}){
  const {kmh=60,road=0,enabled=true,view='circuit',rate=.25}=options;
  const v=kmh/3.6;
  const b={kmh,v,road,enabled,view,rate,time:0,frame:0,decel:0,load:.49,fork:0,extension:0,
   forkSpeed:0,rearSpeed:0,front:channel(v,.300,.57,815),rear:channel(v,.315,.79,330),
   emergency:false,rest:0,history:[],cursor:0,remainder:0};
  b.history.push(save(b));return b;
 }
 function save(b){
  const {history,cursor,remainder,...state}=b;
  return {...state,front:{...b.front},rear:{...b.rear}};
 }
 function seek(b,i){
  b.cursor=clamp(i,0,b.history.length-1);
  const frame=b.history[b.cursor];
  // Inspection angle and playback rate are not part of the experiment.
  const {view,rate}=b;
  Object.assign(b,frame,{view,rate,front:{...frame.front},rear:{...frame.rear},remainder:0});
 }
 function branch(b){
  b.history.length=b.cursor+1;
  b.history[b.cursor]=save(b);
 }
 function command(b,side,x){
  b.emergency=false;
  b[side].target=clamp(x);
  b.rest=0;branch(b);
 }
 function stopTest(d){
  const b=d.brake=make(d.brake);
  b.emergency=true;b.front.target=b.rear.target=1;branch(b);d.playing=true;
 }
 function changeValve(c,next){
  if(c.valve===next)return;
  if(next==='release')c.cycles++;
  c.age=0;c.valve=next;
 }
 // Sample both wheel speeds at 5 ms intervals. Reapply in short increments
 // as each wheel recovers. The hold phase isolates *that* caliper from the lever.
 function regulate(c,allowed){
  const diff=c.slip-(c.previousSlip||0);
  c.previousSlip=c.slip;
  if(!allowed||c.master<.012||c.master<c.pressure-.004){
   c.abs=false;c.returnTime=0;changeValve(c,'build');return;
  }
  if(c.valve==='release'){
   if(c.age>=.015&&(c.slip<.12||diff<-.006||c.pressure<.003))changeValve(c,'hold');
  }else if((c.slip>.163||c.slip>.112&&diff>.014)&&c.age>=.01){
   c.abs=true;changeValve(c,'release');
  }else if(c.valve==='hold'){
   if(c.age>=.025&&c.slip<.13)changeValve(c,'build');
  }else if(c.abs&&c.master-c.pressure<.005&&c.slip<.14){
   c.abs=false;
  }
 }
 function hydraulic(c,allowed,tick,auto){
  const dt=step;
  c.input+=clamp(c.target-c.input,-8*dt,(auto?4:7)*dt);
  // First take up pad clearance, then build pressure. A closed inlet
  // isolates the hose downstream. Releasing the lever allows reverse flow.
  c.travel=clamp(c.input/.15);
  c.master=clamp((c.input-.15)/.85);
  c.age+=dt;
  if(tick||!allowed)regulate(c,allowed);
  const old=c.flowPhase;
  if(c.valve==='release'){
   c.pressure=Math.max(0,c.pressure-5.5*dt);
   c.returnTime=.105;
  }else if(c.valve==='build'){
   c.pressure+=clamp(c.master-c.pressure,-11*dt,(c.abs?1.8:12)*dt);
  }
  if(c.travel<1)c.pressure=0;
  c.pump=c.returnTime>0&&allowed;
  if(c.pump){c.pumpAngle+=dt*52;c.returnTime-=dt}
  c.flowPhase=.45*c.travel+.55*c.pressure;
  c.flow=clamp((c.flowPhase-old)/(dt*2),-1,1);
 }
 // Peak longitudinal force near 14% slip, falling towards locked-wheel friction.
 function traction(s){
  const x=Math.abs(s)/.14;
  return Math.sign(s)*(x<=1?x*(2-x):.68+.32*Math.exp(-.78*(x-1)));
 }
 function wheel(c,v,normal,mu){
  const f=normal*mu*traction(c.slip);
  const old=c.omega;
  c.omega=v===0?0:Math.max(0,old+step*(f*c.radius-c.pressure*c.maxTorque)/c.inertia);
  c.angle+=step*(old+c.omega)/2;
  return f;
 }
 function integrate(b,i){
  const allowed=b.enabled&&b.v>=cutoff;
  for(const name of wheels)hydraulic(b[name],allowed,i%10===0,b.emergency);
  const n=mass*gravity,mu=roads[b.road];
  const ff=wheel(b.front,b.v,b.load*n,mu),fr=wheel(b.rear,b.v,(1-b.load)*n,mu);
  const a=clamp((ff+fr)/mass,0,gravity);
  b.v=Math.max(0,b.v-a*step);
  if(b.v<.02)b.v=0;
  for(const name of wheels){
   const c=b[name];
   if(!b.v)c.omega=0;
   c.slip=(b.v-c.omega*c.radius)/Math.max(1.5,b.v);
   if(b.v<cutoff&&c.abs)regulate(c,false);
  }
  b.decel+=(a-b.decel)*step/.042;
  b.load=clamp(.49+b.decel*height/(base*gravity),.06,.97);
  // Sprung mass response follows filtered longitudinal load transfer.
  // Fork stroke and rear axle droop are in mm, not spring rates of this model.
  const g=b.decel/gravity;
  b.forkSpeed+=(19*19*(89*g-b.fork)-2*.72*19*b.forkSpeed)*step;
  b.rearSpeed+=(16*16*(54*g-b.extension)-2*.75*16*b.rearSpeed)*step;
  b.fork=clamp(b.fork+b.forkSpeed*step,-5,96);
  b.extension=clamp(b.extension+b.rearSpeed*step,-5,60);
 }
 // Store exact snapshots at 10 ms intervals. A new lever input after a seek
 // branches from that frame, otherwise play through the stored future.
 function next(b){
  if(b.cursor<b.history.length-1){
   const rest=b.remainder;seek(b,b.cursor+1);b.remainder=rest;return;
  }
  for(let i=0;i<20;i++)integrate(b,i);
  b.frame++;b.time=b.frame/100;
  if(b.v===0)b.rest+=.01;
  if(b.history.length>=1601)b.history.shift();
  b.history.push(save(b));b.cursor=b.history.length-1;
 }
 function advance(d,ms){
  const b=d.brake;
  b.remainder+=Math.min(400,Math.max(0,ms))*b.rate;
  while(b.remainder>=10){
   b.remainder-=10;next(b);
   if(b.rest>=.8&&b.cursor===b.history.length-1){d.playing=false;b.remainder=0;break}
  }
 }
 // A fresh, deterministic stop at the selected speed and adhesion.
 // Seek into the same recorded run so all views show the same instant.
 function locate(d,key,phase){
  if(!d.brake.enabled)return;
  stopTest(d);
  const b=d.brake;
  b.view='abs';
  while(b.rest<.8&&b.time<15)next(b);
  const i=b.history.findIndex(s=>s[key].abs&&s[key].valve===phase);
  if(i>=0){
   let j=i;
   while(j+1<b.history.length&&b.history[j+1][key].valve===phase)j++;
   seek(b,Math.floor((i+j)/2));
  }
  d.playing=false;
 }
 return {make,advance,next,seek,locate,command,branch,stopTest,cutoff,roads,wheels};
})();

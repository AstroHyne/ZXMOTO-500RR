// A dimensionless engine/load experiment. Actuator and speed response use
// display seconds. Slow motion stretches crank events, including fuel pulses.
window.ZXAir=(()=>{
 const D=ZXDrive,pi=Math.PI;
 const idle=1500,span=12000,friction=.48,drag=[.52,.96,1.82],inertia=.63;
 const lo=8/90,hi=88/90,closed=Math.cos(lo*pi/2),open=Math.cos(hi*pi/2);
 const clamp=t=>Math.max(0,Math.min(1,t));
 const angle=grip=>lo+(hi-lo)*clamp(grip);
 // Approximate projected clear area of a circular plate, net of idle air.
 const area=plate=>clamp((closed-Math.cos(plate*pi/2))/(closed-open));
 const resistance=(n,load)=>n*(friction+drag[load]*n);
 function steady(grip,load){
  const wind=drag[load],a=area(angle(grip));
  return idle+span*(Math.sqrt(friction*friction+4*wind*a)-friction)/(2*wind);
 }
 function enter(d){
  const n=clamp((d.rpm-idle)/span);
  const a=clamp(resistance(n,d.load));
  d.butterfly=Math.acos(closed-a*(closed-open))*2/pi;
  d.grip=clamp((d.butterfly-lo)/(hi-lo));
  d.airView='all';
 }
 function setGrip(d,value){
  d.grip=clamp(value);
  // A paused crank can be used to inspect the plate at any angle.
  if(!d.playing)d.butterfly=angle(d.grip);
 }
 function advance(d,elapsed){
  const dt=Math.min(.5,Math.max(0,elapsed/1000));
  const count=Math.max(1,Math.ceil(dt*120)),h=dt/count;
  let n=clamp((d.rpm-idle)/span),rot=0;
  const k=1-Math.exp(-h/.105),target=angle(d.grip);
  for(let i=0;i<count;i++){
   const previous=d.butterfly;
   d.butterfly+=(target-previous)*k;
   const drive=area((d.butterfly+previous)*.5);
   const mid=n+.5*h*(drive-resistance(n,d.load))/inertia;
   const next=clamp(n+h*(drive-resistance(mid,d.load))/inertia);
   rot+=h*(idle+span*(n+next)*.5);
   n=next;
  }
  d.rpm=idle+n*span;
  D.turn(d,rot*D.tau/(60*d.slow));
 }
 // One illustrative port-injection pulse per 720°, entirely within intake.
 // The angle reference is local to each cylinder's intake TDC.
 const start=12;
 const end=d=>start+42+Math.round(102*area(d.butterfly));
 const injecting=(d,phase)=>phase>=start&&phase<end(d);
 const localAngle=(d,phase)=>((phase-D.cycle({crank:0},4-d.cylinder))%720+720)%720;
 const views={
  all:{name:'全程',view:[-.49,.17],center:[84,454,-58],field:[845,1300]},
  inlet:{name:'进气与喷油',view:[1.18,.19],center:[-96,618,0],field:[428,605]},
  port:{name:'节气门特写',view:[-.34,.14],field:[206,309]},
  outlet:{name:'排气',view:[-.34,.18],center:[194,385,-96],field:[702,1440]}
 };
 function preset(d){
  const p=views[d.airView];
  if(d.airView!=='port')return p;
  return {...p,center:[-108,590,(2.5-d.cylinder)*72]};
 }
 return {enter,setGrip,area,angle,steady,advance,start,end,injecting,localAngle,views,preset};
})();

// Two thermal masses: engine + jacket and radiator. Seconds, kW and kJ/K.
// Illustrative heat rates, capacities and ECU hysteresis, not measured maps.
window.ZXHeat=(()=>{
 const active=d=>d.mode==='cooling'||d.mode==='oil';
 const controlled=d=>active(d)||d.mode==='flow';
 const ambient=25,fanOn=100,fanOff=95,start=85,full=95;
 const opening=t=>Math.max(0,Math.min(1,(t-start)/(full-start)));
 const airLoss=[.045,.117,.29];
 function sample(h){
  return {s:h.seconds,t:h.temp,r:h.returnTemp,fan:h.fan};
 }
 function setStart(h,temp){
  h.temp=temp;
  h.returnTemp=temp<=start?ambient:temp-5;
  h.opening=opening(temp);h.fan=temp>=fanOn;
  h.seconds=0;h.event='';h.eventTime=0;h.rate=0;
  h.history=[sample(h)];
 }
 function enter(d){
  if(!d.thermal){
   d.thermal={speed:10,wind:0,windPhase:0,fanAngle:0,waterPhase:0,oilPhase:0,radiatorPhase:0,bypassPhase:0};
   setStart(d.thermal,79);
  }
  d.fluidView=d.mode==='cooling'?'coolAll':d.mode==='oil'?'oilAll':'';
 }
 // Flow markers follow crank displacement, even when stepping backwards.
 // Temperature history advances only during playback, on its own clock.
 function pump(h,angle){
  const travel=.62*angle/ZXDrive.tau;
  h.waterPhase+=travel;h.oilPhase+=travel;
  h.radiatorPhase+=travel*h.opening;
  h.bypassPhase+=travel*(1-h.opening);
 }
 function heat(d,seconds){
  const h=d.thermal;
  const n=(d.rpm-1500)/12000,air=ZXAir.area(d.butterfly);
  const input=2.2+2*n+(11+4*n)*air*(.86+.14*d.load);
  const count=Math.max(1,Math.ceil(seconds/.1)),dt=seconds/count;
  for(let i=0;i<count;i++){
   const oldOpening=h.opening,oldFan=h.fan;
   if(h.fan)h.fanAngle+=12*dt/h.speed*(120/d.slow);
   const transfer=(.65+1.6*n)*h.opening*(h.temp-h.returnTemp);
   const rejected=(airLoss[h.wind]+(h.fan?.29:0))*(h.returnTemp-ambient);
   h.rate=(input-.017*(h.temp-ambient)-transfer)/28;
   h.temp+=dt*h.rate;
   h.returnTemp+=dt*(transfer-rejected)/4;
   h.opening=opening(h.temp);
   if(h.temp>=fanOn)h.fan=true;
   if(h.temp<=fanOff)h.fan=false;
   const before=h.seconds;
   h.seconds+=dt;
   const event=h.fan!==oldFan?(h.fan?'风扇启动':'风扇停止'):
    oldOpening===0&&h.opening>0?'节温器初开':
    oldOpening<1&&h.opening===1?'节温器全开':
    oldOpening>0&&h.opening===0?'节温器关闭':'';
   if(event){
    h.event=event+' · '+Math.round(h.temp)+' °C';
    h.eventTime=h.seconds;
   }
   if(event||Math.floor(before)<Math.floor(h.seconds)){
    h.history.push(sample(h));
    while(h.history[1].s<h.seconds-240)h.history.shift();
   }
  }
 }
 function advance(d,elapsed){
  const h=d.thermal;
  // Bound the step during a slow frame. Split at the same screen times as
  // the throttle, so a single long frame cannot skip the valve opening.
  let left=Math.min(500,elapsed);
  while(left>0){
   const ms=Math.min(left,1000/30);
   ZXAir.advance(d,ms);
   heat(d,ms*.001*h.speed);
   h.windPhase+=ms*.00046*h.wind*(120/d.slow);
   left-=ms;
  }
 }
 return {active,controlled,enter,pump,heat,advance,sample,setStart,opening,ambient,fanOn,fanOff,start,full};
})();

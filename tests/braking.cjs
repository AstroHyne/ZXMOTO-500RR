// node tests/braking.cjs — straight-line wheel dynamics, hydraulic controls, transport
const assert=require('node:assert/strict');
global.window=global;
require('../braking.js');
const B=ZXBrake;
const near=(x,y,eps=1e-7)=>assert(Math.abs(x-y)<eps,x+' vs '+y);
const run=(b,t)=>{for(let i=0;i<Math.round(100*t);i++)B.next(b)};
const coast=B.make();run(coast,2);
near(coast.v,60/3.6);near(coast.fork,0);near(coast.extension,0);
for(const k of B.wheels){
 const c=coast[k];
 near(c.angle*c.radius,coast.v*2);near(c.travel,0);near(c.master,0);near(c.slip,0);
 const b=B.make(),other=k==='front'?'rear':'front';
 B.command(b,k,.07);run(b,.05);assert(b[k].travel>0&&b[k].travel<1);near(b[k].pressure,0);
 B.command(b,k,.32);run(b,.35);
 assert(b[k].pressure>0);near(b[k].pressure,b[k].master);near(b[k].travel,1);near(b[other].pressure,0);
 near(b[k].flow,0);assert(!b[k].abs&&b.fork>0&&b.extension>0);
 B.command(b,k,0);B.next(b);assert(b[k].flow<0);run(b,1.2);
 near(b[k].travel,0);near(b[k].pressure,0);near(b.fork,0,.001);near(b.extension,0,.001);
}
for(const kmh of [30,60,90])for(const road of [0,1,2]){
 const d={brake:B.make({kmh,road})};B.stopTest(d);const b=d.brake;
 while(b.v&&b.time<15)B.next(b);
 assert.equal(b.v,0);
 for(const [i,h] of b.history.entries()){
  if(i)assert(h.v<=b.history[i-1].v);
  for(const k of B.wheels){
   const c=h[k];
   assert(c.pressure>=0&&c.pressure<=1&&c.omega>=0&&c.angle>=0);
   if(c.pressure)near(c.travel,1);
   if(h.v<B.cutoff)assert(!c.abs&&c.valve==='build');
   else assert(c.omega>0,'no lock while regulated');
   if(c.valve==='hold')near(c.flow,0);
   if(c.valve==='release')assert(c.flow<=0&&c.abs);
  }
 }
 const clipped=b.history.filter(h=>h.front.abs&&h.rear.abs&&h.front.valve!==h.rear.valve);
 assert(clipped.length>0);
 assert(b.history.some(h=>h.fork>10&&h.extension>6&&h.load>.55));
 assert(b.history.some(h=>h.v>0&&h.v<B.cutoff&&h.front.pressure>.85));
 run(b,.8);near(b.fork,0,.01);near(b.extension,0,.01);
 const dry={brake:B.make({kmh,road,enabled:false})};
 B.stopTest(dry);run(dry.brake,1);
 assert(dry.brake.history.some(h=>h.v>B.cutoff&&h.front.omega===0&&h.rear.omega===0));
 assert(!dry.brake.history.some(h=>h.front.abs||h.rear.abs));
 for(const k of B.wheels){
  let time=0;
  for(const phase of ['release','hold','build']){
   B.locate(d,k,phase);
   const c=d.brake[k];
   assert(c.abs&&c.valve===phase);
   assert(!d.playing&&d.brake.time>time);time=d.brake.time;
  }
 }
}
{
 const d={brake:B.make()};B.stopTest(d);const b=d.brake;
 run(b,1.65);
 const before={...b.front},speed=b.v,motion=b.fork;
 B.seek(b,40);run(b,1.25);assert.deepEqual(b.front,before);near(speed,b.v);near(motion,b.fork);
 B.seek(b,40);for(const k of B.wheels)B.command(b,k,0);
 assert.equal(b.history.length,41);
 run(b,1.25);assert(b.v>speed);near(b.fork,0,.001);
 const slow={brake:B.make({rate:.25})},fast={brake:B.make({rate:1})};B.stopTest(slow);B.stopTest(fast);
 for(let i=0;i<10;i++){B.advance(slow,120);B.advance(fast,30)}
 near(slow.brake.v,fast.brake.v);near(slow.brake.front.angle,fast.brake.front.angle);
}
console.log('Nine braking conditions, pressure phases for both channels, cutoff, no modulation, load transfer, suspension and replay passed.');

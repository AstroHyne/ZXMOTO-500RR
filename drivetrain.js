// ZX500GS-2 owner's manual, March 2026, printed pp. 121–124.
// Angles are cumulative radians seen from the rider's left, CCW positive.
// The model integrates shaft displacements, so changing ratio never resets a shaft.
window.ZXDrive=(()=>{
 const tau=2*Math.PI, primary=1.949, final=3.142;
 const gears=Object.freeze([2.846,2.056,1.632,1.381,1.240,1.111]);
 const axes=['crank','basket','input','output','rear'];
 // Cylinder 1 is at the rider's left (+Z). With #1 beginning intake
 // at zero, the illustrated firing sequence from 360° is 1, 3, 4, 2.
 const offsets=[360,540,180,0];
 const wrap=(x,n)=>((x%n+n)%n);
 function cycle(d,i){
   return wrap(Math.round((d.crank/tau*360+offsets[i])*1e8)/1e8,720);
 }
 function lift(phase,intake){
   const angle=phase-(intake?0:540);
   if(angle<=0||angle>=180)return 0;
   const a=Math.abs((angle-90)*Math.PI/360);
   const r=Math.max(0,(Math.cos(a)-Math.SQRT1_2)/(1-Math.SQRT1_2));
   return (r<.2?2.5*r*r:r-.1)/.9;
 }
 // A short, visible arc at the compression TDC. Teaching interval, not a spark map.
 const spark=phase=>phase<360?0:Math.max(0,1-(phase-360)/26)**1.4;
 const ratio=d=>gears[d.gear-1]??null;
 const strokes=['进气','压缩','做功','排气'];
 const colors=['#198bda','#8660ce','#ea552b','#728694'];
 const stage=(d,i)=>Math.floor(cycle(d,i)/180);
 const gearName=n=>n?n+' 挡':'N';
 const drumIndex=n=>n===0?1.5:n;
 function create(){
  return {mode:'off',playing:false,gear:3,coupled:true,rpm:6000,slow:120,
   shift:null,quick:true,tcs:null,brake:null,thermal:null,fluidView:'',grip:0,spring:false,butterfly:8/90,load:1,airView:"all",cylinder:1,closeUp:false,crank:0,basket:0,input:0,output:0,rear:0,labels:true,selectedOnly:false,inspect:''};
 }
 function rates(d){
  if(d.shift)return {...d.shift.rates};
  const crank=d.rpm,basket=-crank/primary,input=d.coupled?basket:0;
  const output=d.gear?-input/ratio(d):0;
  return {crank,basket,input,output,rear:output/final};
 }
 function turn(d,angle){
  const basket=-angle/primary;
  if(d.thermal&&ZXHeat.controlled(d))ZXHeat.pump(d.thermal,angle);
  d.crank+=angle;d.basket+=basket;
  if(d.coupled){
   d.input+=basket;if(d.gear)d.output-=basket/ratio(d);d.rear=d.output/final;
  }
 }
 // Fixed road speed during an adjacent gear change. We integrate a smooth
 // speed match analytically, so dragging the mechanism backwards restores
 // both selector position and all five shaft angles without accumulating error.
 const sat=x=>Math.min(1,Math.max(0,x));
 function blend(p,a,b){
   const x=sat((p-a)/(b-a));
   return [x*x*(3-2*x),(b-a)*x**3*(1-.5*x)+Math.max(0,p-b)];
 }
 // Relative speed change and its integral over the teaching timeline.
 const speedMatch=(p,quick)=>quick?blend(p,.455,.615):blend(p,.34,.74);
 function target(d,to){
   if(!d.gear||!to)return d.rpm;
   return d.rpm*gears[to-1]/ratio(d);
 }
 function beginShift(d,to,quick=d.quick){
   if(d.shift&&d.shift.p<1||!Number.isInteger(to)||to<0||to>6||to===d.gear)return false;
   if(Math.abs(drumIndex(to)-drumIndex(d.gear))>1)return false;
   const from=d.gear,initial=d.rpm,end=target(d,to),dir=Math.sign(drumIndex(to)-drumIndex(from));
   if(end>13500.001||end<1499.999)return false;
   d.shift={from,to,dir,p:0,quick:!!(quick&&from&&to),initial,end,
    start:Object.fromEntries(axes.map(k=>[k,d[k]])),
    // This is a normalized teaching timeline, not an ECU response time.
    turns:initial/1500,rates:{}};
   seekShift(d,0);return true;
 }
 function seekShift(d,p){
   const s=d.shift;if(!s)return;
   p=s.p=sat(p);
   const {from,to,quick,initial,end,start,turns}=s;
   const [f,integral]=speedMatch(p,true);
   const [engineF,engineArea]=quick?[f,integral]:speedMatch(p,false);
   const neutral=!from||!to;
   const rot=tau*turns,k=end/initial-1;
   const input0=-initial/primary,rate=initial+(end-initial)*f;
   d.rpm=initial+(end-initial)*engineF;
   const output=neutral?(!to?1-f:f)*(-input0/gears[(from||to)-1]):-input0/gears[from-1];
   d.crank=start.crank+rot*(p+k*engineArea);
   d.basket=start.basket-(d.crank-start.crank)/primary;
   d.input=start.input-rot*(p+k*integral)/primary;
   d.output=start.output+rot/primary/gears[(from||to)-1]*(neutral?(!to?p-integral:integral):p);
   d.rear=start.rear+(d.output-start.output)/final;
   d.coupled=quick||p<.2||p>=.84;
   d.gear=p<.455?from:p<.615?0:to;
   s.rates={crank:d.rpm,basket:-d.rpm/primary,input:-rate/primary,output,rear:output/final};
 }
 function finishShift(d){
   if(!d.shift)return;
   seekShift(d,d.shift.p<.5?0:1);d.shift=null;
 }
 function advance(d,elapsed){
  if(d.playing&&d.mode==='tcs')return ZXTCS.advance(d,elapsed);
  if(d.playing&&d.mode==='brake')return ZXBrake.advance(d,elapsed);
  if(d.playing&&d.thermal&&ZXHeat.controlled(d))return ZXHeat.advance(d,elapsed);
  if(d.playing&&d.mode==='flow')return ZXAir.advance(d,elapsed);
  if(d.playing&&d.mode==='shift'&&d.shift){
   seekShift(d,d.shift.p+elapsed/(40*d.slow));
   if(d.shift.p>=1)d.playing=false;
   return;
  }
  if(d.playing&&d.mode!=='off')turn(d,elapsed*d.rpm*tau/(60000*d.slow));
 }
 const degrees=d=>cycle(d,3);
 const train=['pistons','rods','crank','clutch','gearbox','sprockets','chain','rearDisc','rearRim','rearTyre'];
 // Each lesson uses the same moving nodes as the disassembly view.
 const modes={
  cycle:{name:'四缸循环',title:'四个气缸怎样交替做功',ids:['pistons','rods','crank','cams','valves','coils','block'],view:[-1.41,.09],center:[-151,506,0],field:[455,599],
   text:'选中行程表中的色块，可以停在该缸的行程中点。单缸完成四个行程，曲轴转两圈，凸轮轴转一圈。'},
  flow:{name:'进排气',title:'空气和燃油在哪里混合',ids:['pistons','rods','crank','cams','valves','coils','block','airbox','throttle','headers','silencer'],view:[-.58,.19],
   text:'空气穿过纸质滤芯和节气门。喷油器把燃油喷到进气门前，混合气通过打开的进气门进入气缸。做功后，废气经排气门进入头段，再流过催化器与消声器。'},
  cooling:{name:'冷却循环',title:'水温怎样控制流向',ids:['coolant','radiator','fan','pistons','rods','crank','cams','valves','coils'],
   text:'水泵将冷却液送入缸体和缸盖的水套。冷车时它经旁通管流回水泵。水温升高，节温器逐渐打开，越来越多的冷却液经过散热器再回到水泵。'},
  oil:{name:'机油润滑',title:'机油怎样到达轴承',ids:['sump','oilFilter','crankcase','pistons','rods','crank','cams','valves'],
   text:'机油泵从油底壳吸油。机油经机滤进入主油道，分路供给曲轴和缸盖。曲轴内部的油孔把机油从主轴颈引到连杆大头，另一支油路向凸轮轴供油。机油靠重力流回油底壳。'},
  motor:{name:'曲柄连杆',title:'活塞怎样带动曲轴',ids:train.slice(0,3),view:[-1.08,.23],center:[-133,433,0],field:[305,610],
   text:'两侧活塞一起上行时，中间两个活塞下行。连杆小头随活塞销上下移动，大头绕曲轴中心画圆。'},
  gearbox:{name:'离合与变速',title:'哪一对齿轮在传力',ids:['crank','clutch','gearbox','selector'],view:[.91,.63],center:[-9,397,-25],field:[387,620],
   text:'曲轴小齿轮驱动离合器外鼓。离合器接合后，内毂带动输入轴。六对齿轮常啮合，选中的一对把动力传给输出轴。'},
  shift:{name:'换挡与快排',title:'从换挡杆到接合套',ids:['lever','selector','gearbox'],view:[-1.32,.40],center:[86,397,33],field:[372,665],
   text:'换挡杆通过连杆带动换挡轴。换挡鼓转动时，沟槽推动拨叉和接合套沿轴向移动。齿轮始终啮合，接合套决定哪一对传力。'},
  chain:{name:'链条与后轮',title:'从小链轮到大链轮',ids:train.slice(5),view:[-.21,.09],center:[529,315,0],field:[812,1310],
   text:'盯住有颜色的链节。前链轮拉着上方链段向车头走，带动后链轮。后链轮与轮毂同转，车轴留在摇臂上。'},
  whole:{name:'完整传动',title:'从曲轴到后轮',ids:train,view:[-.46,.22],center:[380,331,0],field:[850,1670],
   text:'沿着曲轴、离合器、变速箱和链条看向后轮。保持发动机转速不变，切换一挡和六挡，比较后轮转速。'},
  tcs:{name:'TCS 牵引力控制',title:'后轮为什么会空转？',text:'驱动扭矩过大时，后轮胎面开始向后滑。ECU 从两轮的速度差判断打滑趋势，先降低发动机扭矩，等后轮重新抓地后再逐步恢复。'},
  brake:{name:'制动与 ABS',title:'从手柄和踏板到制动盘',text:'前后制动各有独立的液压回路。捏手柄或踩踏板时，总泵推动少量制动液，卡钳活塞带动制动片贴盘。继续施力，液压力上升，夹紧力增大。保持压力时，白色标记停在管内。'},
  bike:{name:'边拆边看',title:'整车中的动力传递',ids:train,view:[-.57,.185]}
 };
 const focused=d=>d.mode!=='off'&&d.mode!=='bike';
 const active=d=>d.mode!=='off';
 const exposes=(d,id)=>d.mode==='bike'&&(train.includes(id)||['coils','cams','valves','lever','selector'].includes(id));
 // Time step and rotation are intentionally independent of the rest of the UI.
 return {tau,cycle,lift,spark,strokes,colors,stage,gearName,speedMatch,target,beginShift,finishShift,seekShift,create,rates,ratio,turn,advance,degrees,primary,final,gears,axes,modes,active,focused,exposes};
})();

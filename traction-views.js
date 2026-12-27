// Wheel pulse frequencies refer to the 44 slots in the teaching model.
window.ZXTractionViews=(()=>{
 const T=ZXTCS,D=ZXDrive;
 const wheels=['frontDiscL','frontDiscR','frontTyre','frontRim','rearDisc','rearRim','rearTyre'];
 const engine=['block','valves','throttle','pistons','rods','cams','crank','coils'];
 const views={
  road:{name:'整车',view:[-.10,.175],center:[0,493,0],field:[1360,2380]},
  contact:{name:'后轮接地',view:[.32,.26],center:[683,250,0],field:[835,1050],ids:['lines','rearTyre','rearRim','rearDisc','rearCaliper','rearAxle','wiring','swingarm','chain','sprockets']},
  sensor:{name:'轮速传感器',view:[-2.86,.22],center:[683,329,-102],field:[158,236],ids:['rearDisc','wiring']},
  signal:{name:'ECU 信号',view:[2.92,.19],center:[0,460,0],field:[1060,2340],ids:[...wheels,...engine,'ecu','wiring','lines']},
  engine:{name:'四缸点火',view:[1.35,.10],center:[-140,510,0],field:[408,500],ids:engine},
  throttle:{name:'节气门与喷油',view:[-.34,.14],field:[206,309],ids:engine.slice(0,5)}
 };
 const parts={
  frontSensor:ZXBrakeViews.parts.frontSensor,
  rearSensor:{name:'后轮速传感器',plate:'rear',info:'齿圈跟着后轮旋转。模型中每转一圈有 44 个窗口经过探头，亮环标出窗口正对探头的时刻。单位时间的脉冲越多，后轮转得越快。'},
  ecu:{...ASSEMBLY.parts.ecu,name:'发动机控制器 ECU',info:'控制器用车轮半径把两路转速换成圆周速度，再根据滑移率及其变化请求降扭。图中三条输出线分别通向节气门电机、喷油嘴和点火线圈。'},
  rearTyre:{...ASSEMBLY.parts.rearTyre,info:'接地点的胎面会随车身向前，又因自转相对轮轴向后运动。两者刚好抵消时轮胎纯滚动。向后的速度更大时，橙色箭头标出胎面向后滑动。'},
  block:{...ASSEMBLY.parts.block,info:'跳喷时这一缸吸入空气，进排气门和活塞继续运动。模型用浅蓝色表示未燃烧的空气。正常燃烧的气缸在火花出现后转为橙色。'},
  coils:{...ASSEMBLY.parts.coils,info:'推迟点火会让燃烧压力峰值出现得更晚，从而降低做功冲程的有效扭矩。演示把压缩上止点设为点火基准。'},
  throttle:{...ASSEMBLY.parts.throttle,info:'转把给出驾驶者的请求，ECU 驱动电机调整蝶片角度。收小蝶片会减少进气。需要快速降扭时，模型还会短暂停掉部分气缸的喷油和点火。'}
 };
 function preset(d){
  const p=views[d.tcs.view];
  return d.tcs.view==='throttle'?{...p,center:[-108,590,(2.5-d.cylinder)*72]}:p;
 }
 const visible=(d,id)=>d.tcs.view==='road'?id!=='stand':views[d.tcs.view].ids.includes(id);
 const front='#1568C9',rear='#de6916',air='#00897f',fuel='#db4264',spark='#7c47cf';
 function labels(v,d){
  const at=(...p)=>()=>v(...p),port=(x,y)=>()=>v(x,y,(2.5-d.cylinder)*72);
  return {
   t_road:[
    ['frontTyre','前轮',.135,.16,at(-698,300,91),front],
    ['ecu','TCS',.5,.11,at(384,752,0),air],
    ['rearTyre','后轮',.86,.16,at(698,315,95),rear]],
   t_contact:[
    ['rearRim','后轮转速',.145,.22,at(697,315,105),rear],
    ['rearTyre','滑移率',.855,.22,at(885,130,64),air],
    ['rearTyre','向后滑动',.19,.82,at(698,11,74),rear]],
   t_sensor:[
    ['rearSensor','固定探头',.165,.19,at(668,349,-110),rear],
    ['rearDisc','后轮齿圈',.84,.78,at(736,335,-106),front]],
   t_signal:[
    ['rearSensor','后轮信号',.148,.127,at(564,658,-135),rear],
    ['ecu','TCS',.49,.099,at(385,751,0),air],
    ['frontSensor','前轮信号',.855,.127,at(-536,702,129),front],
    ['throttle','节气门',.156,.89,at(138,599,-163),air],
    ['throttle','跳喷比例',.5,.89,at(144,686,0),fuel],
    ['coils','推迟点火',.842,.89,at(137,781,45),spark]],
   t_engine:[1,2,3,4].map((n,i)=>['block',n+' 缸',.14+.24*i,i%2?.89:.11,at(-175,562,(2.5-n)*72),spark]),
   t_throttle:[
    ['throttle','节气门',.155,.215,port(-81,623),air],
    ['throttle','喷油嘴',.84,.24,port(-79,594),fuel],
    ['block','缸内状态',.17,.795,port(-170,538),front]]
  };
 }
 const speed=x=>(3.6*x).toFixed(1)+' km/h';
 const pct=x=>(x*100).toFixed(1)+'%';
 const rpm=w=>Math.round(w*60/D.tau);
 const light=d=>!d.tcs.enabled?'已关闭':T.lane(d.tcs).active?'限扭中':'待命';
 function phase(d,i){
  const p=D.cycle(d,i);
  if(T.skip(d,i))return '跳喷';
  if(ZXAir.injecting(d,p))return '喷油';
  if(p>=360&&p<360+T.delay(d,i))return '待点火';
  if(D.spark(p-T.delay(d,i)))return '点火';
  return D.strokes[D.stage(d,i)];
 }
 function reading(d,name){
  const t=d.tcs,c=T.lane(t);
  const hz=w=>Math.round(w*44/D.tau)+' Hz';
  switch(name){
   case 'TCS':return light(d);
   case '前轮':return speed(c.v);
   case '后轮':return speed(c.omega*T.R);
   case '后轮转速':case '后轮齿圈':return rpm(c.omega)+' r/min';
   case '向后滑动':return speed(Math.max(0,c.omega*T.R-c.v));
   case '滑移率':return pct(c.slip);
   case '前轮信号':return hz(c.v/T.Rf);
   case '固定探头':case '后轮信号':return hz(c.omega);
   case '节气门':return (90*c.plate).toFixed(1)+'°';
   case '跳喷比例':return pct(c.fuelCut);
   case '推迟点火':return c.retard.toFixed(1)+'°';
   case '喷油嘴':return T.skip(d,4-d.cylinder)?'跳喷':ZXAir.injecting(d,D.cycle(d,4-d.cylinder))?'喷油中':'关闭';
   case '缸内状态':return d.cylinder+' 缸 · '+phase(d,4-d.cylinder);
   default:return phase(d,4-parseInt(name));
  }
 }
 return {parts,views,preset,visible,labels,reading,phase,light,pct,rpm};
})();

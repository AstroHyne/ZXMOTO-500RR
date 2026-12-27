window.ZXBrakeViews=(()=>{
 const wheels=['frontDiscL','frontDiscR','frontCaliperL','frontCaliperR','rearDisc','rearCaliper','frontRim','rearRim','frontTyre','rearTyre','frontAxle','rearAxle'];
 const chassis=['forkL','forkR','yokes','swingarm','shock'];
 const channels=['barR','pegR','abs','lines'];
 const parts={
  handLever:['前制动手柄',7353,'手柄绕支点转动，短臂把力传给前总泵活塞。向下拖动手柄，松手后它会复位。'],
  footPedal:['后制动踏板',7329,'踏板绕轴转动，推杆推动后总泵活塞。向下拖动踏板，观察蓝色管路的压力。'],
  frontMaster:['前制动总泵',7353,'总泵活塞先封住补偿孔，再排出少量制动液。两侧前卡钳共用这条回路。'],
  rearMaster:['后制动总泵',7329,'脚踏板经推杆驱动总泵。制动液沿后制动管路经过 ABS 液压单元，作用在后卡钳的活塞上。'],
  frontPiston:['前卡钳活塞',7355,'压力作用在活塞端面，两侧活塞相向移动，把制动片压向制动盘。这里用每侧两个活塞示意。'],
  frontPad:['前制动片',7355,'两片摩擦材料夹住制动盘。夹紧后继续增加压力，夹紧力随之增加。'],
  rearPiston:['后卡钳单活塞','rear','活塞先把一侧制动片推向盘，反作用力带动钳体沿导销滑移，从另一侧夹紧制动盘。'],
  rearPad:['后制动片','rear','单活塞和滑动钳体分别推压两侧制动片。松开脚踏后压力下降，制动片解除夹紧。'],
  frontSensor:['前轮速传感器',7322,'传感器固定在前叉下端。前轮左侧的齿圈随轮毂旋转，齿槽经过探头的频率反映前轮转速。'],
  rearSensor:['后轮速传感器','rear','齿圈与后轮同转，传感器固定在支架上。急刹时后轮载荷变小，即使踏板位置不变，后轮也可能开始打滑。'],
  absIn:['进液阀',7354,'正常制动时进液阀打开。ABS 保压或减压时进液阀关闭，将卡钳与总泵隔开。'],
  absOut:['出液阀',7354,'减压时出液阀打开，少量制动液流入低压蓄液腔，卡钳压力下降。保压时两阀都关闭。'],
  absPump:['回液泵',7354,'回液泵把低压蓄液腔中的制动液送回进液阀上游。轮速恢复后，进液阀可再次打开。']
 };
 for(const [id,[name,plate,info]] of Object.entries(parts))parts[id]={name,plate,info};
 const views={
  circuit:{name:'液压回路',view:[-2.86,.155],center:[0,478,0],field:[1200,2330],ids:[...wheels,...chassis,...channels]},
  hand:{name:'前上泵',view:[1.07,1.21],center:[-393,850,-203],field:[227,356],anchor:'barR',ids:['barR','lines']},
  front:{name:'前卡钳',view:[1.72,.32],center:[-553.15,327.76,-64],field:[157,225],anchor:'frontCaliperR',ids:['frontCaliperR','frontDiscR','lines']},
  pedal:{name:'后上泵',view:[-3.05,.25],center:[193,407,-184],field:[298,410],anchor:'pegR',ids:['pegR','lines']},
  rear:{name:'后卡钳',view:[-1.74,.76],center:[632.87,387.33,-85],field:[133,215],anchor:'rearCaliper',ids:['rearCaliper','rearDisc','lines']},
  abs:{name:'ABS 阀体',view:[3.04,.10],center:[88,569,-108],field:[146,214],anchor:'abs',ids:['abs','lines']},
  fork:{name:'前叉',view:[2.86,.12],center:[-559,539,-100],field:[860,940],anchor:'forkR',ids:['frontRim','frontTyre','frontDiscR','frontDiscL','frontAxle','frontCaliperR','frontCaliperL','forkR','forkL','yokes','fender','barR']},
  shock:{name:'后减震',view:[.36,.16],center:[279,533,0],field:[420,602],anchor:'shock',ids:['swingarm','shock','frame','rearRim','rearTyre','rearAxle']},
  road:{name:'整车姿态',view:[-2.96,.075],center:[0,531,0],field:[1270,2380]}
 };
 const preset=d=>views[d.brake.view];
 const visible=(d,id)=>preset(d).ids?preset(d).ids.includes(id):!['chain','sprockets','stand'].includes(id);
 const pct=n=>Math.round(n*100)+'%';
 const speed=x=>(Math.max(0,x)*3.6).toFixed(1);
 const valve=c=>c.valve==='release'?'减压':c.valve==='hold'?'保压':c.abs?'再增压':!c.input?'松开':c.travel<1?'消隙':'直通';
 const input=c=>c.valve==='build'?'开':'关',output=c=>c.valve==='release'?'开':'关';
 const color={front:'#e77016',rear:'#157ce0',abs:'#7750c3',travel:'#0e8976'};
 function labels(rig,group){
  const at=(id,p)=>()=>rig.at(id,p);
  const node=(id,name,p)=>()=>group(id).getObjectByName(name)?.getWorldPosition(new THREE.Vector3())||rig.at(id,p);
  const {front:f,rear:r,abs:a,travel:t}=color;
  const hand=node('barR','handLeverTip',[-420,800,-279]),pedal=node('pegR','footPedalTip',[95,332,-218]);
  const fm=node('barR','frontMasterPiston',[-428,848,-139]),rm=node('pegR','rearMasterPiston',[246,419,-184]);
  const fp=node('frontCaliperR','frontPistonMark',[-550,356,-41]),rp=node('rearCaliper','rearPistonMark',[630,402,-109.5]);
  const fork=at('forkR',[-605,475,-100]),shock=at('shock',[269,539,0]);
  const inlet=x=>at('abs',[x,584,-111]),outlet=x=>at('abs',[x,552,-111]);
  return {
   b_circuit:[['rearCaliper','后卡钳',.295,.82,rp,r],['pegR','后上泵',.48,.92,rm,r],['frontCaliperR','前卡钳',.67,.81,fp,f],
    ['rearSensor','后轮速',.13,.2,at('rearCaliper',[668,349,-112]),r],['abs','ABS 单元',.43,.13,inlet(110),a],['barR','前上泵',.85,.16,fm,f]],
   b_road:[['rearAxle','后轮速',.13,.84,at('rearAxle',[697.5,315,0]),r],['frontAxle','前轮速',.86,.84,at('frontAxle',[-697.5,300,0]),f],
    ['shock','后减震',.095,.28,shock,t],['forkR','前叉',.91,.24,fork,t]],
   b_hand:[['handLever','前刹手柄',.87,.77,hand,f],['frontMaster','前上泵',.14,.23,fm,f]],
   b_pedal:[['footPedal','后刹踏板',.83,.77,pedal,r],['rearMaster','后上泵',.14,.22,rm,r]],
   b_front:[['frontPiston','对向活塞',.15,.2,fp,f],['frontPad','前制动片',.84,.75,node('frontCaliperR','frontPadMark',[-542,309,-73]),f]],
   b_rear:[['rearPiston','单活塞',.15,.22,rp,r],['rearPad','后制动片',.84,.79,node('rearCaliper','rearPadMark',[617,383,-76]),r]],
   b_abs:[['absIn','后进液阀',.14,.21,inlet(110),r],['absIn','前进液阀',.86,.21,inlet(57),f],
    ['absOut','后出液阀',.14,.76,outlet(133),r],['absOut','前出液阀',.86,.76,outlet(80),f],['absPump','回液泵',.5,.91,at('abs',[110,537,-111]),a]],
   b_fork:[['forkR','前叉',.82,.22,fork,t],['frontAxle','前轮速',.19,.77,at('frontAxle',[-697.5,300,0]),f]],
   b_shock:[['shock','后减震',.15,.25,shock,t],['swingarm','摇臂下摆',.83,.76,at('swingarm',[355,452,0]),t]]
  };
 }
 function reading(d,label,rig){
  const b=d.brake,c=label.startsWith('后')||label==='单活塞'?b.rear:b.front;
  if(label.endsWith('轮速'))return speed(c.omega*c.radius)+' km/h';
  if(label.endsWith('进液阀'))return input(c);
  if(label.endsWith('出液阀'))return output(c);
  if(label.endsWith('上泵'))return '压力 '+pct(c.master);
  if(label.endsWith('制动片'))return c.pressure?'夹紧':c.travel===1?'贴盘':'分离';
  if(label.endsWith('活塞'))return '消隙 '+pct(c.travel);
  if(label.endsWith('卡钳'))return valve(c)+' · '+pct(c.pressure);
  if(label==='回液泵')return b.front.pump||b.rear.pump?'运转':'停止';
  if(label==='ABS 单元')return !b.enabled?'无调压':b.v<ZXBrake.cutoff?'低速退出':b.front.abs||b.rear.abs?'调压中':'待命';
  if(label==='前叉')return '压缩 '+Math.max(0,b.fork).toFixed(1)+' mm';
  if(label==='后减震')return '伸长 '+Math.max(0,rig.shockTravel).toFixed(1)+' mm';
  if(label==='摇臂下摆')return '轴端 '+Math.max(0,b.extension).toFixed(1)+' mm';
  return '向下拖 · '+pct(c.input);
 }
 return {parts,views,preset,visible,labels,reading,valve,input,output,pct,speed};
})();

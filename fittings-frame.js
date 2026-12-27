// Mounts for plates 4–6. The reference drawing gives the stack order and
// nominal sizes. Attachment points follow the local teaching model in mm.
// Repeated positions are individual choices, not an OEM quantity list.
window.ZXFrameFittings=(()=>{
 const mounts=[],Z=[0,0,1],R=[0,0,-1],UP=[0,1,0],DOWN=[0,-1,0],FRONT=[-1,0,0];
 const {cos,sin,PI}=Math;
 function add(plate,owner,mate,at,axis,items,why,extra){
   const unit=axis.map(x=>x/Math.hypot(...axis));
   mounts.push({plate:String(plate),owner,...(mate?{mate}:{}),at,axis:unit,items,why,...extra});
 }
 // Keep the inclination and attachment ears used by makePowerplant.
 const rad=(x,y,z)=>[-376+x*cos(.38)-y*sin(.38),559+x*sin(.38)+y*cos(.38),z];
 const radFace=[-cos(.38),-sin(.38),0];
 for(const s of [1,-1]){
   add(7338,'radiator','frame',rad(-7,138,s*121),radFace,[[1,'bolt',6,20]],
    '上安装耳把散热器挂在车架前方。螺栓穿过安装耳中心的衬套，限制散热器前后晃动。');
 }
 add(7338,'coolant','radiator',[-324,601,-202],R,[[7,'screw',6,12]],
  '台阶螺栓穿过膨胀壶上部的安装耳，将壶体定位在散热器一侧。');
 add(7338,'coolant','radiator',[-304,523,-202],R,
  [[10,'screw',6,20],[9,'sleeve',6.2,9,8.5],[8,'grommet',9,19.5,9]],
  '金属衬套穿在工字形橡胶垫里。螺栓压住衬套的凸缘，橡胶垫卡住膨胀壶的耳板，减轻振动。');
 add(7338,'radiator','frame',rad(0,-132,121),[cos(.38),sin(.38),0],
  [[11,'bolt',6,16],[13,'bracket',55,16,3],[12,'nut',6,11.5,7.6]],
  '螺栓穿过支架和散热器下耳，在另一侧与自锁螺母配合，限制散热器下缘摆动。');
 for(const s of [1,-1]){
   add(7365,'coolant','head',[-182+20*s,548-11*s,155],Z,[[3,'bolt',6,20]],
    '盖板两端各有一枚螺栓，把节温器盖压在出水口的接合面上。');
 }
 // Pump centers match the two cutaways in model-oil and model-cooling.
 const wet=(r,a,z)=>[-149+r*cos(a),297+r*sin(a),z];
 add(7372,'crankcase','oilFilter',[-168,308,-85],Z,
   [[1,'sleeve',24,33,28],[2,'seal',18.7,24,16,-10]],
   '图示滤清器壳体与泵的进油口相接。油封围着插入泵体的接口，减少油路泄漏。');
 for(const a of [PI/3,PI,5*PI/3]){
   add(7372,'crankcase','coolant',wet(28.7,a,-94),Z,
    [[a===PI?'4, 20':3,'bolt',6,a===PI?30:35]],
    '机油泵的固定螺栓分布在转子外缘，夹住泵体和机体的接合面。',a===PI?{callout:'4'}:undefined);
 }
 for(const a of [0,PI*2/3]){
   add(7372,'crankcase','coolant',wet(26,a,-93),Z,[[5,'bush',6.3,8,12]],
    '空心定位销跨在机油泵与机体的结合面上，让两侧的油孔对齐。');
 }
 add(7372,'crankcase','clutch',[-149,297,-81.3],Z,
  [[10,'clip',20.4,24,1.2],[null,'sprocket',12.2,48,5,-1.2],[11,'washer',12.2,20,.5,-6.7]],
  '挡圈卡在机油泵传动端的槽内，垫圈隔在挡圈与链轮端面之间，限制链轮的轴向移动。');
 add(7372,'coolant','crankcase',[-149,297,-133],R,
  [[14,'pin',13.6,43],[13,'seal',13.8,34.5,9,-23]],
  '水泵轴与叶轮同轴。轴穿过泵壳一侧的密封件，密封唇贴着轴面，阻挡冷却液沿轴泄漏。');
 for(let i=0;i<3;i++){
   const a=i*2*PI/3-.45;
   const pieces=[['4, 20','bolt',6,30]];
   if(!i)pieces.push([19,'washer',6.2,12,1.4]);
   add(7372,'coolant','crankcase',wet(33,a,-129),R,pieces,
    i?'壳体螺栓压紧水泵周围的接合面，叶轮可以在泵腔内转动。':
     '图中这一处螺栓头下另有一片垫圈。它压在水泵壳体的安装耳上，分散接触面的压力。',{callout:'20'});
 }
 for(const a of [PI/2,PI*1.5]){
   add(7372,'coolant','crankcase',wet(27,a,-109),R,[[16,'pin',4,8]],
    '小定位销横跨水泵壳接合面，限制两侧的横向错位。');
 }
 add(7372,'coolant','crankcase',[-149,297,-108],R,[[17,'seal',52,64,1]],
  '水泵密封垫沿泵腔外围受压，把冷却液封在壳体内。这里用环形轮廓简化表示。');
 add(7372,'crankcase','wiring',[-168,323,-94],[-.1,.35,.93],
  [[22,'sensor',18,18,22,22],[21,'oring',10,1.5]],
  '机油压力传感器伸入压力油道，O 形圈环绕接口密封。传感器的信号经线束送往仪表。');

 // Drain seat, pickup passage and filter axis from the sump and oil section.
 for(const s of [1,-1]){
   for(const x of [-122,-52,21]){
     const long=x===-52;
     add(7374,'sump','crankcase',[x,261,98*s],DOWN,[[long?2:1,'bolt',6,long?30:25]],
      '沿油底壳边缘分布的螺栓将上缘压向曲轴箱，使两者之间的垫片受压密封。');
   }
 }
 for(const y of [273,323]){
   add(7374,'oilFilter','crankcase',[-222,y,-27],FRONT,[[3,'bolt',6,18]],
    '两侧螺栓把滤盖拉向壳体，盖上的密封圈隔开压力油道与外界。');
 }
 add(7374,'oilFilter','crankcase',[-216,298,-27],FRONT,
  [[5,'oring',42.3,2.64],[5,'oring',42.3,2.64,-5]],
  '两道密封圈套在滤盖的圆柱段上。盖子插入壳体后，密封圈压在孔壁与槽底之间。');
 add(7374,'sump','crankcase',[-117,266,-92],DOWN,[[8,'oring',18.6,1.9]],
  '密封圈围住油底壳上缘的吸油通道，封住它与机体之间的缝隙。');
 for(const s of [1,-1]){
   add(7374,'sump','crankcase',[-44+80*s,260,-86*s],DOWN,[[9,'bush',6.3,8,12]],
    '两处定位销让油底壳与曲轴箱的边缘对齐，垫片上的通孔也要与油道相通。');
 }
 add(7374,'sump','crankcase',[-44,266,0],DOWN,[[10,'gasket',186,207,1]],
  '这片垫沿油底壳上缘铺开，外圈由周围的螺栓压紧。中央开口让机油流回油底壳。');
 add(7374,'sump',null,[-104,203,20],DOWN,[[14,'bolt',12,17,20],[13,'washer',12.2,21,2.5]],
  '放油螺栓旋入油底壳底部。螺栓头把垫圈压在放油口的平面上，封住螺纹周围的渗油路径。',{hide:['drainPlug']});

 // The 64-link oil pump drive is illustrative. Its two axes follow the
 // clutch and pump; the plate shows the guide on one of the straight runs.
 {
   const from=[-149,297],to=[8,421],angle=Math.atan2(124,157),path=[];
   for(const [p,side] of [[from,1],[to,-1]])for(let k=0;k<=12;k++){
     const a=angle+PI*(side*.5+k/12);
     path.push([p[0]+24*cos(a),p[1]+24*sin(a),-85]);
   }
   add(7372,'crankcase','clutch',path[0],R,[[9,'chain',6,path.slice(1),64]],
    '短链绕过离合器侧的驱动链轮和机油泵轴上的小链轮。这里用两轴位置示意闭合链路，链轮大小和链线深度为近似值。');
   const x=-70.5-30*sin(angle),y=359+30*cos(angle);
   add(7372,'crankcase','clutch',[x,y,-91],R,[[8,'bolt',6,12],[7,'bracket',28,10,4]],
    '导板的固定螺栓拧入机体，导板靠近传动链的一侧，限制链条偏移。');
 }

 // Frame, fork, headstock and suspension.
 for(const s of [1,-1]){
   const out=[0,0,s];
   add(7350,'frame','tank',[-286,789,148*s],out,[[2,'grommet',10,27,8]],
    '橡胶护套嵌在车架安装孔内，隔开硬质连接件。这里只示意前部的一处接触点。');
   add(7350,'frame','tank',[-153,741,178*s],UP,[[3,'pad',38,21,11]],
    '油箱中部通过缓冲垫压在上梁附近，橡胶将油箱底部与车架隔开。');
   add(7350,'swingarm','frame',[125,426,126*s],out,[[4,'bush',26.2,34,25]],
    '衬套套在平叉轴外，位于摇臂枢轴端面和车架的支座之间。左右衬套共同限定摇臂的横向位置。');
 }
 add(7350,'frame','undertray',[637,867,73],DOWN,[[6,'bolt',6,12]],
  '图中的螺栓从下方拧入后车架的小支架，示意位置靠近座下底板的后端。');
 // Upright steering basis shared by model-frame and model-wheels.
 const hyp=Math.hypot(327.5,616),dx=327.5/hyp,dy=616/hyp;
 const headUp=[dx,dy,0],headDown=[-dx,-dy,0];
 const fork=(t,z=0,r=0)=>[-697.5+t*dx+r*dy,300+t*dy-r*dx,z];
 for(const s of [1,-1]){
   const leg=s===1?'forkL':'forkR';
   add(7339,leg,null,fork(187,100*s),headDown,
    [[3,'seal',41,51,8],[2,'seal',41,52,10,-8]],
    '防尘封位于外管开口处，先刮去滑管上的泥沙。内侧的油封贴着滑管，减少阻尼油外泄。');
   add(7337,'yokes',leg,fork(681,130*s,31),[0,0,s],[[13,'bolt',8,30]],
    '上联板的螺栓横跨夹口，收紧时带动夹口两边靠近，使联板抱住前叉上管。',{hide:['yokes.upperBolts']});
   for(const t of [478,493]){
     add(7337,'yokes',leg,fork(t,123*s,23),[0,0,s],[[18,'bolt',8,30]],
      '下联板通过上下两枚夹紧螺栓抱紧同一根叉管。与上联板相隔的这处支承限制前叉受力时的摆动。');
   }
 }
 // The Chinese twin-arm version has no separate steering damper.
 for(const z of [-94,-106]){
   add(7339,'forkR','frontAxle',[-680,285,z],[.47,-.883,0],[[8,'screw',8,25]],
    '右前叉底部的夹紧螺栓横跨轴座的开缝。两处螺栓共同收紧轴座，夹持前轮轴端。');
 }
 add(7337,'yokes','frame',fork(691,0,42),headUp,
  [[11,'bolt',16,25,30],[12,'washer',16.2,33,.5]],
  '垫圈夹在中央螺栓头与上联板之间。螺栓拧入转向柱上端，把上联板压在转向柱的支承面上。',{hide:['yokes.stemNut']});
 add(7337,'yokes','frame',fork(671,0,42),headUp,
  [[6,'nut',36.2,47,7,-7],[7,'seal',36.4,64,3,-7],[8,'bearing',36.4,61,15,-10]],
  '转向柱螺母压在上轴承一侧。防尘盖遮住轴承上方的缝隙，轴承支承转向柱并允许它转动。');
 add(7337,'yokes','frame',fork(510,0,42),headDown,
  [[10,'seal',36.4,65,3],[9,'bearing',36.4,62,15,-3]],
  '下防尘盖夹在下联板和下轴承之间。上下轴承分开布置，把前叉传来的弯矩传给车架头管。');
 add(7337,'yokes',null,fork(670,55,21),headDown,[[16,'screw',6,12],[15,'bracket',27,15,3]],
  '小支架装在上联板的下表面，随车把一起转动。螺钉外形按同系图示意。');

 // The upper eye has the washer on the nut side; the lower one takes a bush.
 add(7326,'shock','frame',[183,627,-21],R,
  [[4,'bolt',10,55],[2,'washer',10.5,25,2,-43],[1,'nut',10,16,10]],
  '上端螺栓横穿车架支耳和减震器吊耳。螺母在另一侧压住平垫圈，把夹紧力分散到支耳表面。');
 add(7326,'shock','swingarm',[355,452,-32],R,[[6,'bolt',10,70],[5,'bush',10.1,17,14,-12]],
  '下端螺栓穿过摇臂支耳和减震器的衬套。衬套支承螺栓，摇臂上下摆动时减震器可以改变倾角。');

 // Side stand in its folded position. The stays support only the left panel.
 add(7332,'stand','wiring',[79,309,127],R,
  [[2,'bolt',6,20],[3,'washer',6.3,18,1.5],[1,'sensor',22,28,11]],
  '垫圈把螺栓的压力分散到开关的安装面上。开关靠近支架转轴，感知侧支架收起或放下的状态。');
 add(7332,'stand','bellyL',[82,330,161],Z,
  [[4,'bolt',10,35],[6,'bracket',59,23,4]],
  '这枚螺栓穿过左中支架的安装耳。支架从侧支架安装座伸向左下护板，托住面板中段。');
 add(7332,'stand','bellyL',[92,304,161],Z,[[5,'bolt',10,55]],
  '左中支架的另一处螺栓穿过较厚的安装部位，两处固定点一起限制支架绕螺栓转动。');
 add(7332,'stand','frame',[112,323,159],Z,[[7,'bolt',10,30],[8,'bracket',53,41,9]],
  '安装座固定在车身左下方，侧支架转轴和回位弹簧的支点都由它支承。');
 add(7332,'stand','bellyL',[125,295,163],Z,[[14,'bolt',6,12],[13,'bracket',28,19,3]],
  '小支架向后支承左下护板。短螺栓把支架的安装片固定在侧支架座附近。');
 add(7332,'stand',null,[79,309,161],Z,[[15,'bolt',10,29]],
  '专用螺栓穿过安装座与支架上端的转孔。支架收放时，支架脚绕这条横向轴线转动。');
 add(7332,'stand',null,[105,295,170],Z,[[17,'screw',5,12]],
  '这枚小螺钉位于侧支架转轴附近，与承受停车载荷的主转轴分开。');
 add(7332,'stand',null,[186,286,185],[.979,-.12,.163],[[18,'spring',8,14,88]],
  '拉簧的两端分别挂在固定座与支架脚的挂点上。支架转动时两端距离改变，弹簧的拉力保持支架位置。');

 // Wheel seats and rotor screws follow calipers() and disc() in model-wheels.
 add('arm','rearAxle','swingarm',[697.5,315,174],Z,
   [[8,'nut',24,34,9]],'锁紧螺母压向左侧调节块，把后轴两端的连接件夹在摇臂上。轴承仍允许轮毂绕轴转动。',{hide:['rearAxleNut']});
 for(const s of [1,-1]){
   add('arm','swingarm','rearAxle',[744,315,150*s],[1,0,0],
    [[10,'nut',10,18,7,10],[10,'nut',10,18,7]],
    '内侧调节螺母抵着端盖，限定调节块的位置。外侧螺母与它相互顶紧，减小调节位置随振动改变的可能。',{hide:['adjusterNuts']});
   const out=[0,0,s],leg=s>0?'forkL':'forkR',disc=s>0?'frontDiscL':'frontDiscR';
   add(7322,'frontRim','frontAxle',[-697.5,300,67*s],out,
    [[s>0?4:9,'bush',24.3,32,18,13],[5,'seal',32,42,5],[6,'bearing',24.2,47,12,-5]],
    '衬套穿过油封，端面抵住轴承内圈。前轮轴支承内圈，外圈随轮毂转动，油封遮住轴承外侧的开口。',
    {hide:[s>0?'wheelSpacerL':'wheelSpacerR','hubSeals']});
   for(let j=0;j<6;j++){
     const a=.17+PI*j/3;
     add(7322,disc,'frontRim',[-697.5+105*cos(a),300+105*sin(a),69*s],out,
      [[12,'bolt',8,35,14]],
      '螺栓穿过制动盘的内盘，旋入轮毂安装座。制动时，内盘通过这圈连接点把扭矩传给轮毂。',{hide:['discBolts']});
   }
   const caliper=s>0?'frontCaliperL':'frontCaliperR';
   const p=(x,y,h)=>[-697.5+x*cos(.19)-y*sin(.19),300+x*sin(.19)+y*cos(.19),s*(64+h)];
   for(const end of [1,-1]){
     add(7355,caliper,leg,p(117,59*end*.82,45),out,[[8,'bolt',10,60,15]],
      '卡钳通过两处螺栓连接到前叉下端支座。制动片夹住制动盘时，卡钳受到的反作用力由支座传给前叉。',{hide:['caliperBolts']});
   }
   add(7355,caliper,null,p(167,-39,36),out,
    [[9,'cap',8,11],[null,'pin',5,17,0,-6]],
    '橡胶帽扣在放气螺钉的外端，遮住螺钉小孔。油压由螺钉与阀座的接触面密封。',{cn:'放气螺钉橡胶帽'});
   const head=p(174,59*.36,s>0?25:34);
   const copper=[1,'washer',10.2,15.5,1.4];
   // The right caliper receives the feed and the crossover. Copper washers
   // seal both outside faces and the interface between the two banjo eyes.
   if(s<0){
     add(7355,caliper,'lines',head,out,
       [[10,'banjo',10,34,16],copper,[null,'bush',10.3,18,8],[...copper,-9.4],
        [null,'bush',10.3,18,8,-9.4],[...copper,-18.8]],
       '双接头空心螺栓穿过进油管和跨接管的两个环形接头。外侧、中间与内侧各有一片铜垫圈，分别封住三个接触面。');
   }else{
     add(7355,caliper,'lines',head,out,
       [[12,'banjo',10,23,16],copper,[null,'bush',10.3,18,8],[...copper,-9.4]],
       '跨接管在左卡钳上以单个环形接头收尾。铜垫圈夹在接头两侧，制动液经过空心螺栓内部的油道。');
   }
 }
 for(let j=0;j<3;j++){
   const a=2*PI*j/3;
   add(7322,'frontDiscL','frontRim',[-697.5+28*cos(a),300+28*sin(a),71],Z,
    [[14,'bolt',5,8,8]],'小螺栓把 ABS 齿圈的内侧安装片固定在轮毂上。轮毂转动时，齿圈的小窗依次经过轮速传感器。',{hide:['toneRingBolts']});
 }

 add(7353,'barR',null,[-406,903,-180],DOWN,[[3,'screw',6,12]],
  '螺钉把储液壶的安装耳固定在总泵支承处。该项沿用同系图的安装结构。');
 for(const y of [851,868]){
   add(7353,'barR',null,[-401,y,-135],FRONT,[[4,'bolt',6,20]],
    '两枚螺栓收紧总泵夹座，把前制动总泵固定在右车把上。手柄受力时，夹座限制总泵绕车把转动。');
 }
 add(7355,'rearCaliper','lines',[697.5+124*cos(2.3)-14.76*sin(2.3),315+124*sin(2.3)+14.76*cos(2.3),-112],R,
  [[3,'banjo',10,23,16],[1,'washer',10.2,15.5,1.4],[null,'bush',10.3,18,8],[1,'washer',10.2,15.5,1.4,-9.4]],
  '后制动油管的环形接头夹在两片铜垫圈之间。空心螺栓压紧接头，并将油管与卡钳内的油道连通。');
 add(7355,'lines','forkR',[-518,457,-112],R,[[4,'bolt',6,16]],
  '螺栓固定前叉一侧的软管支点，支点之间仍留有能随前叉动作弯曲的管段。');
 add(7355,'lines','forkL',[-400,809,130],Z,[[13,'bolt',6,16],[14,'bracket',20,12,2]],
  '固定卡夹把前制动软管约束在车头支承点附近，减少转向时管身与周围零件的摩擦。');
 add(7355,'lines','swingarm',[410,423,-158],R,[[16,'screw',5,12],[14,'bracket',20,12,2]],
  '后制动管沿右摇臂走线。固定螺钉压住卡夹，卡夹托住油管并随摇臂摆动。');

 // Four hydraulic ports, as placed in the static frame model. The switch
 // occupies one pressure port; the other three use ordinary banjo bolts.
 for(let i=0;i<4;i++){
   const joint=[[3,'washer',10.2,15.5,1.4],[null,'bush',10.3,18,8],[3,'washer',10.2,15.5,1.4,-9.4]];
   if(!i)joint.unshift([1,'sensor',15,15,16,24.1],[null,'banjo',10,23,16]);
   else joint.unshift([2,'banjo',10,23,16]);
   add(7354,'abs','lines',[75+14*i,613,-108],UP,joint,
    i?'接头螺栓将制动油管压在液压模块的接口上。两片铜垫圈分别密封环形接头与螺栓头、模块端面之间的缝隙。':
    '图中前制动开关与液压接头同轴安装，前制动油压的变化使开关动作。两侧铜垫圈负责接头密封。');
 }
 for(const x of [73,118]){
   add(7354,'abs','frame',[x,524,-77],DOWN,
    [[5,'bolt',6,20],[6,'sleeve',6.2,9,8.5],[7,'grommet',9,19.5,9]],
    '金属衬套穿在橡胶垫中央。螺栓压在衬套凸缘上，橡胶垫的凹槽嵌住支架，减轻模块振动。');
 }
 add(7354,'abs','frame',[95,535,-77],UP,[[8,'bracket',98,81,4],[9,'pad',19,19,5,-4]],
  '支架从下方承托 ABS 液压模块。下方缓冲垫把支架和附近的车体结构隔开，减少直接碰撞。');
 for(const x of [69,123]){
   add(7354,'abs','frame',[x,534,-125],R,[[11,'screw',6,12],[10,'grommet',10,23,11]],
    '支架与车架安装点之间有橡胶隔振垫。台阶螺栓穿过垫圈中心，限制支架位置。');
 }

 // The foot pivot and spring attachment use the same local points as
 // the brake lesson. The cotter pin has conflicting catalogue numbers.
 for(const [x,y] of [[228,448],[252,419]]){
   add(7329,'pegR',null,[x,y,-177],R,[[3,'bolt',6,20]],
    '两处螺栓把后制动总泵固定在右脚踏支架内侧。踏板转动时，推杆推动活塞，泵体保持固定。');
 }
 for(const [x,y] of [[126,404],[119,326]]){
   add(7329,'pegR','frame',[x,y,-179],R,[[14,'screw',8,25]],
    '上下两枚螺栓将脚踏支架固定在右侧车架上。脚蹬与制动踏板的载荷由支架传给车架。',{hide:['pegR.carrierBolts']});
 }
 for(const [x,y] of [[244,374],[260,382]]){
   add(7329,'pegR',null,[x,y,-186],R,[[16,'screw',6,12.4]],
    '短螺钉穿过脚跟护板，拧入右侧脚踏支架。护板隔开鞋跟与制动机构。',{hide:['pegR.heelBolts']});
 }
 add(7329,'pegR',null,[253,394,-178],R,[[17,'bolt',6,10]],
  '固定螺栓在右侧支架上形成弹簧的固定端。踏板端随脚尖动作，改变弹簧的拉伸量。');
 add(7329,'pegR',null,[253,394,-178],[-31,41,6],[[18,'spring',6,10,51]],
  '踏板回位弹簧连接固定支架和踏板后臂。松开脚踏后，拉力带动踏板绕轴回到原位。');
 add(7329,'pegR',null,[245,353,-174],Z,
  [[19,'screw',8,32],[21,'bearing',8,22,7],[21,'bearing',8,22,7,-13],[24,'washer',8,16,1.2,-21.2]],
  '踏板轴孔的两侧各有一只轴承。螺栓穿过轴承内圈和端部垫圈，支承踏板绕轴转动。');
 return mounts;
})();

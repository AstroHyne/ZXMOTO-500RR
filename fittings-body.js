// Plates 7–8. Coordinates are in the assembled teaching model's mm frame.
// Positive Z is rider left. Multiple sites of the same callout are distinct.
// Diagrams show joint topology, not surveyed coordinates or a service sequence.
window.ZXBodyFittings=(()=>{
 const sites=[],up=[0,1,0],down=[0,-1,0],left=[0,0,1],right=[0,0,-1],rear=[1,0,0];
 const add=(plate,owner,mate,at,axis,items,why,hide=[])=>{
   sites.push({plate:String(plate),owner,...(mate?{mate}:{}),at,axis,items,why,hide});
 };
 // Starter and alternator use the same crank and idler axes as model-engine.js.
 // The British 7375 drawing calls the wired pickup a starter relay. It does
 // not agree with the component on 7356, so leave 7375-1/2 to the atlas.
 for(const s of [1,-1])
   add(7375,'starter','crankcase',[-75,461,s>0?155:129],s>0?left:right,
     [[4,'washer',12.2,20,.5]],'减速齿轮两侧各有一片止推垫圈，端面隔开转动的齿轮和固定支承。');
 add(7375,'starter','crank',[-110,383,154.5],left,[[7,'needle',22,30,11]],
   '滚针轴承位于起动离合器齿轮中心，支承齿轮并允许它相对曲轴转动。');
 add(7375,'starter','crank',[-110,383,143.5],right,[[10,'bolt',10,24],[9,'washer',10,37,2.5]],
   '大直径垫圈贴住齿轮端面，螺栓通过垫圈限制齿轮沿轴线窜动。');
 for(const [i,[x,y]] of [[-32,467],[-85,516]].entries())
   add(7375,'coverL','crankcase',[x,y,182],left,[[14,'bolt',6,25]],
     '上部螺栓穿过箱盖凸耳，压紧盖板和箱体之间的密封垫。',['coverL.lugBolt'+i]);
 for(let i=0;i<7;i++){
   const theta=.1+i*2*Math.PI/7;
   const x=-110+72*Math.cos(theta),y=383+72*Math.sin(theta);
   const long=i===0||i===3;
   add(7375,'coverL','crankcase',[x,y,192],left,[[long?17:14,'bolt',6,long?30:25]],
     '螺栓沿左箱盖周边分布，共同压住密封面。图示区分两种长度，具体孔位以实车为准。',['coverL.rimBolt'+i]);
 }
 for(const [x,y] of [[-60,498],[-110,312]])
   add(7375,'coverL','crankcase',[x,y,164],left,[[11,'sleeve',6.3,8,12]],
     '空心定位销跨过两个结合面，限制盖板沿密封面滑动，周边螺栓负责压紧。');
 // The upper lobe follows the starter boss, the lower arc surrounds the flywheel.
 const lidPath=[[-162,432],[-136,454],[-100,503],[-73,532],[-49,537],[-32,516],[-32,468],[-33,414],
   [-38,385],[-42,357],[-59,332],[-82,316],[-110,311],[-138,316],[-161,332],[-177,355],[-182,383],[-177,410],[-162,432]].map(([x,y])=>[x,y,160]);
 add(7375,'coverL','crankcase',lidPath[0],left,[[12,'gasket',7,lidPath.slice(1)]],
   '左箱盖密封垫沿上方的起动齿轮腔和下方的飞轮腔闭合。周边螺栓把它压在箱盖与箱体之间。');
 add(7376,'alternator','crank',[-110,383,193.5],left,[[7,'bolt',12,34],[6,'washer',12.5,32,4]],
   '飞轮中心螺栓沿曲轴轴线压住垫圈。垫圈把夹紧力分散到飞轮轮毂的端面。');
 add(7376,'alternator','coverL',[-147,437,179],right,[[2,'bolt',6,12],[3,'bracket',22,13,2]],
   '小支架把定子引线压在左箱盖内侧，避免导线垂到转子附近。');
 for(let j=0;j<3;j++){
   const a=j*2*Math.PI/3;
   add(7376,'alternator','coverL',[-110+21*Math.cos(a),383+21*Math.sin(a),173],right,
     [[4,'bolt',6,30]],'三颗螺栓穿过定子内缘，将定子固定在左盖上。外圈的飞轮随曲轴旋转。');
 }
 // Electrical hardware. Use the model's harness route, wheel pickups and
 // under-seat tray. Do not add British throttle cables to the electronic grip.
 add(7356,'wiring','barL',[-408,834,162],[-.6,.35,.7],
   [[6,'wire',6,[[-435,836,98],[-403,784,40],[-316,726,-88],[-191,674,-165],[-59,595,-180],[43,480,-195]]]],
   '拉索上端连接左手离合器手柄，外套沿转向头绕到发动机右侧，内芯牵动分离摇臂。走线为示意。');
 add(7356,'wiring','maskStay',[-403,784,40],[-.25,.8,.4],[[10,'grommet',6.3,13,7]],
   '橡胶线卡环抱拉索外套，隔开转向头附近的硬边。');
 add(7356,'wiring','undertray',[399,748,-76],[0,0,-1],[[4,'bolt',6,12],[null,'bracket',17,14,2]],
   '线束固定耳用螺栓锁在座下支承点，使分支绕开座垫下缘。');
 add(7356,'pegR','wiring',[222,456,-173],right,[[11,'sensor',17,26,13]],
   '制动开关固定在右脚踏的总泵一侧，踏板动作时向尾灯电路发出信号。');
 add(7356,'battery','wiring',[302,733,64],[.15,.98,.1],[[13,'box',32,30,28]],
   '起动继电器靠近蓄电池大电流端，接通时把电瓶电流送往起动电机。图中示意座下位置。');
 add(7356,'rearCaliper','swingarm',[660,355,-125],right,[[15,'screw',6,16]],
   '螺栓穿过后轮速探头的固定耳，保持探头与后轮齿圈之间的间隙。');
 add(7356,'rearCaliper','rearDisc',[684,364.6,-110.5],right,[[31,'oring',16,1.8]],
   '密封圈围住后轮速探头根部，减少水和灰尘从安装孔进入。');
 for(const p of [[421,414,-152],[270,448,-150]])
   add(7356,'rearCaliper','swingarm',p,[1,-.1,0],[[14,'clip',4.6,10,5]],
     '固定卡夹沿摇臂约束轮速探头的引线，让导线随悬挂运动，避开旋转中的后轮。');
 add(7356,'frontCaliperL','forkL',[-634,290,93],left,[[21,'bolt',6,16]],
   '探头安装耳靠螺栓固定在前轮左侧。齿圈随轮转动，探头停在支架上。');
 add(7356,'frontCaliperL','forkL',[-573,306,105],[.6,.8,0],[[20,'clip',5.4,11,5]],
   '卡夹限制前轮速探头引线的位置，给前叉运动留出弯曲余量。');
 add(7356,'ecu','undertray',[385,778,0],[-.21,.978,0],[[25,'pad',86,25,3]],
   '缓冲垫衬在控制器上缘，减小控制器和上方板件之间的碰撞。');
 add(7356,'ecu','undertray',[389,730,0],[.21,-.978,0],[[27,'pad',94,139,5]],
   '橡胶托座承托控制器底部，隔开金属外壳与座下托盘。');
 add(7356,'battery','undertray',[214,708,0],[-1,0,0],[[28,'pad',62,108,4]],
   '背胶泡棉贴在电瓶与托座的接触面上，固定带收紧后泡棉填补侧向间隙。');
 // Dashboard normal follows the actual display in model-frame.js.
 const face=[Math.cos(.54),Math.sin(.54),0],back=[-face[0],-face[1],0];
 const cluster=(height,z,depth)=>[-540+face[0]*depth-face[1]*height,895+face[1]*depth+face[0]*height,z];
 for(const z of [-54,54])for(const h of [28,-28])
   add(7325,'instruments','maskStay',cluster(h,z,-35),back,
     [[1,'screw',5,20],[2,'washer',5.5,16,1.5],[4,'sleeve',5.5,8.5,8.4],[3,'grommet',8.5,18,8.4,-1.6]],
     '螺栓头压住平垫圈。衬套穿过橡胶垫圈，限制压缩量，橡胶的凹槽夹在仪表安装孔边缘。');
 add(7349,'instruments','maskStay',cluster(55,0,-31),back,[[2,'pad',158,7,.6]],
   '胶带顺着围板的上缘贴合，隔开相接的两块薄板。');
 add(7349,'lines','maskStay',[-404,811,-125],right,[[8,'bracket',18,24,2.2]],
   '右侧支架约束前制动软管，使转向时的弯曲集中在预留的软管段。');
 // Lampholder, lock and seat release.
 add(7340,'tailL','pillion',[558,832,110],[.12,-.43,.9],
   [[11,'wire',4.5,[[569,842,94],[590,867,87],[624,899,79],[657,921,56],[660,921,8]]]],
   '左侧锁芯牵动拉索，另一端拉开后座垫下方的锁舌。拉索的弯曲走向为示意。');
 const lampAxis=[-.911,-.412,0];
 for(const s of [1,-1]){
   const flank=s>0?'L':'R',out=[0,0,s],inward=[0,0,-s];
   add(7340,'yokes','frame',[-333,876,s*17],[-.469,-.883,0],[[1,'screw',8,25]],
     '点火锁底部的两颗螺钉连接上联板，锁体随联板一起转向。');
   add(7340,'pillion','frame',[658,916,s*65],down,[[12,'bolt',6,12]],
     '锁扣支架用螺栓固定在座垫下的横梁附近，锁舌在支架内运动。');
   add(7346,'headlamp','maskStay',[-652.8,726.2,122*s],out,
     [[1,'bolt',6,25],[2,'sleeve',6.5,9,11.5],[3,'grommet',9,22,12.5,-1.6]],
     '灯体耳孔套住橡胶垫圈，带凸缘的衬套穿过中心。螺栓压紧衬套，橡胶隔开灯壳与支架。',['headlamp.sideBolt'+flank]);
   add(7346,'headlamp','maskStay',[-755.6,771.3,95*s],rear,
     [[1,'bolt',6,25],[2,'sleeve',6.5,9,11.5],[3,'grommet',9,22,12.5,-1.6]],
     '上方固定点由衬套承受螺栓预紧力，橡胶垫圈卡在灯壳耳孔周围。',['headlamp.topBolt'+flank]);
   add(7346,'headlamp','nose',[-707,784,63*s],up,[[4,'grommet',7,16,9]],
     '上端橡胶护套套住定位点，限制灯体与车头外罩直接碰撞。');
   add(7346,'headlamp','nose',[-728,693,s*83],down,[[5,'clipnut',5,10,14]],
     '簧片夹住灯壳安装边，给外罩的螺钉提供可重复拧入的金属孔。');
   add(7348,'tailLight','tail'+flank,[819,983,s*34],[-1,0,0],
     [[6,'screw',4.2,13]],'自攻螺钉沿车尾方向拧入塑料安装柱，把尾灯支架定位在车尾内侧。',['tailLight.rearBolt'+flank]);
   add(7348,'tailLight','tail'+flank,[773,970,s*38],up,[[8,'screw',5,13],[10,'clipnut',5,10,14,-6]],
     '螺钉穿过尾灯固定耳，旋入夹在支架边缘的簧片螺母。');
   add(7348,'tailLight','tail'+flank,[771,961,s*38],down,[[12,'screw',5,16]],
     '下方螺钉从灯体下侧穿过安装耳，将下支架连接到车尾内衬。');
   add(7347,'plateHolder','tailLight',[917.5,795,s*22],lampAxis,[[2,'bolt',5,10]],
     '两颗短螺栓从牌照架背面穿过支承片，把牌照灯固定在车牌上方。');
   add(7349,'instruments','nose',cluster(39,s*77,-30),back,[[s>0?1:3,'pad',14,37,3]],
     '软垫位于仪表围板与前护板的接触边，减少车头振动造成的相互摩擦。');
   for(const [x,y,z] of [[-342,816,18],[-410,780,20]])
     add(7349,'maskStay','frame',[x,y,s*z],out,[[5,'screw',8,25],[7,'sleeve',10.5,12.5,15]],
       '支架根部的两处安装耳与车架转向头相连，衬套支承孔壁，螺栓提供夹紧力。');
   // The same fixing sites are mirrored; the plate numbers are not.
   const side='side'+flank,belly='belly'+flank,wing='wing'+flank,bar='bar'+flank;
   const trim='trim'+flank,tail='tail'+flank,peg='peg'+flank,mirror='mirror'+flank;
   const l=s>0,sidePlate=l?7342:7344,bellyPlate=l?7359:7360,wingPlate=l?7343:7345;
   const sealSite=(x,y,z)=>[x,y,s*z];
   const shell=(plate,owner,mate,point,axis,items,why,hide)=>
     add(plate,owner,mate,sealSite(...point),sealSite(...axis),items,why,hide);
   // The existing 3-D shell has a continuous skin. The line of clips follows
   // the overlap of the two painted skins on 7342 / 7344, not the belly seam.
   add(sidePlate,side,'nose',[-525,739.8,187*s],up,[[l?6:2,'grommet',6,14,6]],
     '橡胶护套套住前端定位耳，护套宽端抵住孔边，减少两块护板在车头接缝处的摩擦。');
   for(const [x,y,z] of [[-438,746,201],[-370,762,210]])
     add(sidePlate,side,'nose',[x,y,s*z],up,[[l?7:3,'screw',5,10]],
       '短螺钉穿过侧壳上沿的折边，把护板上缘固定到相邻板件的安装耳。');
   for(const [x,y,z] of [[-114,691,231],[-24,642,223]])
     add(sidePlate,side,trim,[x,y,z*s],out,[[l?8:4,'clipnut',5,10,14,-6]],
       '簧片螺母夹住侧护板背面的薄耳，层叠的金属片给螺钉提供螺纹。');
   shell(sidePlate,side,'frame',[-10.6,566.2,215.3],[.14,.18,.97],
     [[l?9:10,'screw',5,13,14],[l?10:9,'washer',8,13,.8]],
     '盘头螺钉从外侧穿过垫圈和侧壳安装孔。垫圈分散螺钉头对塑料孔边的压力。',[side+'.mount416']);
   add(sidePlate,side,trim,[-207,715,243*s],out,[[l?11:6,'screw',5,16]],
     '台阶螺栓穿过侧护板后上方的连接耳，台肩限制薄板受压时的变形。');
   if(!l)add(7344,side,'nose',[-492,710,-220],out,[[5,'screw',5,13]],
     '短台阶螺栓固定右前护板与车头外罩相接处的薄边。');
   for(const [x,y,z] of [[-299,517,251],[-223,549,248],[-147,560,241]])
     add(sidePlate,side,'frame',[x,y,s*(z-3)],inward,
       [[l?12:7,'screw',4.8,12],[l?13:8,'clipnut',4.8,9,12.5,-4]],
       '自攻螺钉和卡扣沿上下护板的搭接边排列。卡扣夹在孔边，螺钉把两层薄板拉在一起。');
   // Coordinates and outward normals match the shell seats made in model-body.
   const seam=[[l?1:7,'screw',5,13,14],[l?2:6,'washer',8,13,.8]];
   shell(bellyPlate,belly,side,[35.5,372.7,218.3],[.06,.05,1],seam,
     '导流罩上缘与侧壳下缘搭接。盘头螺栓隔着垫圈压住外板，拉紧接缝。',[belly+'.mount433']);
   shell(bellyPlate,belly,side,[-299.2,153.9,169.1],[.01,-.48,.88],seam,
     '前端的螺栓和垫圈夹紧相邻罩板，下方仍是敞开的排气管区域。',[belly+'.mount310']);
   shell(bellyPlate,belly,'frame',[-173.9,293.3,220.8],[.06,-.21,.98],
     [[l?7:10,'screw',5,20],[l?8:9,'sleeve',6,9,8.5],[l?9:8,'grommet',9,19.5,9,-1.6]],
     '带凸缘的衬套穿进工字形胶垫。螺栓压住衬套端面，胶垫的凹槽抱住罩板孔边，减轻支架传来的振动。',[belly+'.mount356']);
   if(l)shell(7359,belly,'frame',[130.7,241.5,196.2],[.04,-.24,.97],
     [[5,'bolt',5,16],[6,'washer',6,14,1]],
     '六角台阶螺栓通过垫圈压紧罩板的后部固定耳。台阶限制罩板被继续压薄。',[belly+'.mount468']);
   else shell(7360,belly,'frame',[104.8,170.5,174.3],[.01,-.36,.93],
     [[7,'screw',5,13,14],[6,'washer',8,13,.8]],
     '后端螺钉穿过垫圈和导流罩，与右侧长支架的下端相接。',[belly+'.mount458.5']);
   add(bellyPlate,belly,'frame',[-144.2,296.5,166*s],out,
     [[l?12:1,'bolt',6,12]],'前支架内端由法兰螺栓固定，另一端的圆孔通过橡胶护套支承导流罩。',[belly+'.frontStayBolt']);
   // Fasteners near the wing's inner root and tapered outer foot.
   for(const [x,y,z] of [[-774,664,153],[-704,677,175]])
     add(wingPlate,wing,'nose',[x,y,z*s],up,[[l?1:12,'screw',5,12]],
       '翼片根部用短螺钉连接车头下沿，外端另有固定点连到侧护板。');
   for(const [x,y,z] of [[-533,566.6,212.6],[-495.8,585.2,224.3]])
     add(wingPlate,wing,side,[x,y,z*s],out,[[l?3:5,'screw',5,13]],
       '翼片下端的两个台阶螺钉穿过折边，将翼片根部固定在侧护板上。',[wing+'.bolts']);
   // Mirror socket normal, windscreen rails and the lower mask clips.
   for(const dx of [-10,10])
     shell(7312,mirror,'nose',[-587.5+dx,930.2,149+dx*.255],[.24,-.21,-.94],
       [[2,'bolt',6,16]],'螺栓从外罩背面锁入镜座，左右两颗共同抵抗镜臂传来的转矩。镜座与外罩之间另有软垫。');
   for(const p of [[-552.4,981.1,133.2],[-505,1010.1,138.2],[-456.6,1039.7,139.3]])
     shell(7313,'nose','screen',p,[-.42,.45,.79],
       [[9,'screw',4,12],[10,'washer',4,8,.5],[11,'grommet',4,9,9]],
       '风挡螺钉穿过薄垫圈，拧入橡胶护套内的螺纹芯。橡胶隔开金属螺杆和风挡孔壁。',['nose.screenBolts']);

   add(7313,'nose','maskStay',[-633,916,136*s],rear,[[1,'screw',5,13],[4,'clipnut',5,10,14,-6]],
     '台阶螺钉从内护板一侧拧入外罩边缘的簧片螺母，让内外罩相互贴合。');
   add(7313,'maskStay','nose',[-580,863,123*s],out,[[2,'screw',6,12]],
     '螺钉连接内护板和车头支架的横梁端部。');
   add(7313,'nose','headlamp',[-715,764,62*s],rear,[[5,'grommet',8,15,8]],
     '中部橡胶护套包住内护板定位孔边缘，隔开灯壳与护板。');
   add(7313,'nose','headlamp',[-706,660,98*s],down,[[7,'rivet',5,10,11]],
     '紧固钉由下向上穿入饰条和内护板的安装孔，弹性钉身扣住内侧孔边。');
   add(7314,'nose','maskStay',[-546,930,s*143],out,[[2,'screw',5,16]],
     '仪表外侧的上护板在车头外罩边缘定位，台阶螺栓压住上方连接耳。');
   add(7314,'maskStay','nose',[-468,852,s*90],out,[[3,'screw',5,13]],
     '短螺钉连接仪表侧护板下端和车头支承件，靠近侧壳的上边缘。');
   add(7314,'maskStay','nose',[-481,855,s*96],out,[[5,'rivet',5,11,10]],
     '弹性钉穿过仪表旁上下两片护板的搭接边，钉帽留在外侧。');
   add(7341,'nose',wing,[-730,673,s*156],down,[[5,'screw',5,16]],
     '车头下方的护板两端分别接到左右外罩。短螺栓从底部压住固定耳。');
   // Driver's and passenger's footrests use different mounting holes.
   const rearPlate=l?7330:7331;
   for(const [x,y,z] of [[370,687,112],[559,643,188]])
     add(rearPlate,peg,'frame',[x,y,z*s],out,[[9,'bolt',8,30]],
       '乘员脚踏支架上端有两个固定孔。两根法兰螺栓把脚踏承受的载荷传到后车架。');
   add(rearPlate,peg,'frame',[499,575,s*194],out,[[4,'bolt',10,24,15]],
     '脚蹬螺栓穿过支架叉口和脚踏根部，形成乘员脚踏的折叠支点。',[peg+'.rearBolt']);
   add(7324,bar,'fork'+flank,[-380,856,s*126],out,[[6,'bolt',8,30]],
     '螺栓收紧分离式手把的开口夹环，使把管与前叉上端保持相对固定。');
   // The shoulder of the front mudguard is shared by the brake hose clip.
   for(const [x,y] of [[-694,396],[-661,463]])
     add(7315,'fender','fork'+flank,[x,y,s*119],out,[[4,'screw',6,16]],
       '台阶螺栓穿过前挡泥板侧耳，连接到前叉下段。挡泥板随前轮上下移动。');
   add(7315,'fender','lines',[-628,523,98*s],out,[[3,'clip',9.5,16,7]],
     '线卡固定在挡泥板侧翼，把附近的管线约束在轮胎外侧。');
   // Tank surround and seat mounts.
   shell(7307,'tank','frame',[-269.3,867.7,127.4],[-.42,.03,.91],
     [[2,'screw',5,13,14],[3,'washer',8,13,.8]],
     '盘头螺栓通过垫圈压住油箱前护板的侧耳。垫圈让载荷分散在较宽的塑料表面。',['tank.frontBolt'+flank]);
   add(7307,'tank',trim,[-244,836,153*s],out,[[4,'screw',5,10],[5,'washer',5.3,12,1]],
     '较短的一组螺钉和垫圈固定前护板外缘，与油箱两侧饰板相接。');
   for(const [x,y,z] of [[-280,840,111],[-236,845,148]])
     add(7307,'tank',trim,[x,y,z*s],inward,[[7,'rivet',5,9,10]],
       '护板背面的卡扣用宽头抵住板面，钉身穿过相邻的定位孔。');
   add(7358,'pillion',null,[652,965,101*s],inward,
     [[3,'bolt',6,16],[2,'washer',6.5,20,2]],
     '拉带端部折到后座垫下方。法兰螺栓隔着大平垫圈压住带端，减轻孔边受力。');
   add(7358,'saddle','frame',[432.5,804,97*s],up,
     [[6,'screw',6,20],[7,'sleeve',6,9,8.5]],
     '衬套穿过前座垫底板的固定孔。盘头螺栓经衬套将座垫底板连接到车架。');
   for(const [x,y,z] of [[155,671.8,167],[389,739.8,144]])
     add(7316,trim,'frame',[x,y,z*s],out,[[4,'screw',5,13]],
       '侧饰板两端的螺栓把薄板固定在车架的安装耳上，中间另有卡扣定位。',[trim+'.bolts']);
   add(7316,trim,'tank',[-29,794,177*s],inward,[[2,'pad',108,8,2]],
     '长条背胶垫贴在油箱侧饰板的内缘，缓冲饰板与油箱接触时的振动。');
   add(7316,trim,'saddle',[250,701,151*s],out,[[5,'rivet',5,10,11]],
     '橡胶钉穿过安装耳的孔，限制座下饰板中段翘起。');
   add(7316,trim,'saddle',[152,738,138*s],inward,[[6,'pad',19,12,3]],
     '小块缓冲垫贴在座垫底板附近，隔开相邻的硬质外壳。');
   const tailPlate=l?7319:7320;
   for(const [p,n,k] of [
     [[550.4,846,132.2],[-.43,.4,-.81],6],[[586.7,868.1,125.2],[-.35,.38,-.86],8],
     [[648.6,906.1,115],[-.41,.47,-.78],10],[[747.4,966.4,109.2],[-.32,.51,-.8],12]
   ])shell(tailPlate,tail,null,p,n,[[3,'screw',4.2,13]],
     '螺钉从后侧板背面穿过内护板，拧入外板上的塑料螺柱，使两层护板贴合。',[tail+'.linerScrew'+k]);
   add(tailPlate,tail,'frame',[561,854,129*s],inward,[[4,'screw',5,13]],
     '内护板的连接耳靠台阶螺栓固定在后车架内侧。');
 }
 // The front trim opening follows the inclined barrel of the ignition switch.
 add(7307,'yokes','tank',[-280,925,0],[.469,.883,0],[[1,'grommet',54,68,8]],
   '油箱前护板中央为点火锁留出圆孔。橡胶护套沿开口包住孔边，减少护板与锁壳的摩擦。');
 // Separate stations for the shared 12/13/14 windscreen tape entry.
 for(const [pin,p,n,w] of [
   ['12',[-657,917,57],[-.65,.76,.12],42],
   ['13',[-688,913,0],[-.65,.76,0],59],
   ['14',[-657,917,-57],[-.65,.76,-.12],42]
 ]){
   add(7313,'screen','nose',p,n,[['12, 13, 14','pad',7,w,.6]],
     '三段透明胶带沿风挡下缘排列，隔开透明板和车头外罩，减少接触面的相互摩擦。');
   sites.at(-1).callout=pin;
 }
 add(7341,'nose','headlamp',[-749,661,0],down,[[7,'screw',5,16],[6,'clipnut',5,10,14,-6]],
   '下护板中间的螺钉从下方穿过格栅端部，旋入夹在孔边的簧片螺母。');
 for(const [x,y] of [[126,404],[119,326]])
   add(7310,'pegL','frame',[x,y,179],left,[[2,'screw',8,25]],
     '两颗圆头螺栓穿过左脚踏支架，将支架固定到车架侧面的安装座。',['pegL.carrierBolts']);
 for(const [x,y] of [[244,374],[260,382]])
   add(7310,'pegL',null,[x,y,186],left,[[3,'screw',6,12.4]],
     '短螺栓连接银色护踵板和左脚踏支架。护踵板把鞋跟挡在支架外侧。',['pegL.heelBolts']);
 add(7331,'pegR','silencer',[521,542,-245],right,
   [[13,'bolt',8,40],[null,'sleeve',8.5,12,22],[null,'grommet',12,27,22],[10,'nut',8,14,6.5]],
   '法兰螺栓穿过消声器吊耳和右乘员脚踏支架的缓冲套，另一侧的螺母压紧金属衬套。');
 for(const z of [124,140])
   add(7324,'barL',null,[-372,855,z],rear,[[7,'bolt',6,25]],
     '离合器手柄座的固定螺栓把夹座收紧在左把管上。手柄仍能绕外侧转轴摆动。');
 for(const z of [88,103])
   add(7319,'tailL','pillion',[629,950,z],up,[[5,'rivet',5,10,11]],
     '两颗弹性紧固钉从座垫饰板上方穿过安装孔，将饰板扣在左后内护板上。');
 for(const s of [1,-1])
   add(7320,s>0?'tailL':'tailR',s>0?'tailR':'tailL',[804,996,45*s],up,[[5,'screw',5,16]],
     '左右两个固定孔跨在尾部中央护板两侧，螺栓把它连接到两片内护板的安装耳上。');
 return sites;
})();

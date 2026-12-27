// Location examples in the assembled, crank-at-zero teaching model. Local engine
// coordinates use the same origin and lean as makePowerplant. The plates give
// stacking order and some fastener sizes, not measured factory hole positions.
window.ZXPowerFittings=(()=>{
 const groups=[];
 const L=[0,0,1],R=[0,0,-1],U=[0,1,0],D=[0,-1,0],A=[-1,0,0],B=[1,0,0];
 const cos=Math.cos(.35),sin=Math.sin(.35),top=[-sin,cos,0],intake=[cos,sin,0];
 const flip=v=>v.map(x=>-x);
 const E=(x,y,z)=>[-110+x*cos-y*sin,383+x*sin+y*cos,z];
 const move=(p,v,t)=>p.map((x,i)=>x+v[i]*t);
 const bores=[108,36,-36,-108],journals=[144,72,0,-72,-144];
 const hide=(...names)=>({hide:names});
 function fix(plate,owner,mate,at,axis,items,why,options){
   groups.push({plate:String(plate),owner,...(mate?{mate}:{}),at,axis,items,why,...options});
 }

 // 7368. In the drawing the grooved upper shells occur on the second
 // and fourth journals. Finish/clearance colours share the same location.
 for(const z of bores){
   const y=Math.abs(z)===108?21.5:-21.5;
   for(const s of [1,-1]){
     fix(7368,'pistons','rods',E(0,y+106,z+s*29.4),[0,0,s],[[2,'clip',15.5,17.5,1]],
      '卡簧嵌在活塞销孔端部的环槽内，挡住活塞销，防止销端擦到缸壁。');
     fix(7368,'rods','crank',E(s*15,y-12,z),flip(top),[[7,'bolt',7,20,10]],
      '连杆大头两侧各有一根螺栓，将大头盖拉向杆身，合拢包围曲柄销的轴瓦。',hide('rodBolts'));
   }
 }
 for(const z of journals){
   const grooved=Math.abs(z)===72;
   fix(7368,'crank','crankcase',[-110,383,z+7.5],L,
    grooved?[[8,'shell',31,35,15],[9,'shell',31,35,15]]:[[8,'shell',31,35,15]],
    grooved?'上半片带油槽，配合下半片围住主轴颈。标色代表选配规格，共用这处示意位置。':'上下两片轴瓦合在主轴颈周围，机油膜将曲轴和轴瓦表面隔开。');
 }
 // The three pairs of ears correspond to the matching frame bosses.
 for(const s of [1,-1]){
   fix(7334,'head','frame',[-218,641,s*190],[0,0,s],[[2,'bolt',10,35],[s>0?3:4,'bush',10.5,22,s>0?10:14.2,-7]],
    '缸盖安装耳和车架支座之间留有间隙。螺栓穿过衬套，夹紧后由金属端面传力。');
   fix(7334,'crankcase','frame',[53,587,s*174],[0,0,s],[[2,'bolt',10,35]],
    '这根短螺栓从车架外侧穿入发动机上安装耳，限制箱体相对车架移动。');
 }
 // The transverse illustration is narrower than the carrier in the
 // teaching model. Keep the catalogue length and centre the example.
 fix(7334,'crankcase','frame',[106,474,82.5],L,[[5,'bolt',10,165],[6,'nut',10,16,10]],
  '长螺栓穿过发动机后部的安装孔，另一端由螺母锁紧。模型按图册长度示意穿接方向。');

 // 7363. Cam supports, oil passages, intake flanges and the two head-bolt rows.
 fix(7363,'head','coolant',E(66,157,0),intake,[[3,'sensor',17,19,24,24],[2,'oring',10,1.5]],
  '传感器端部伸入缸盖水道，密封圈压在安装孔口，防止冷却液沿接缝漏出。');
 for(const z of bores){
   const p=E(68,183,z),v=[-61-p[0],654-p[1],0],unit=v.map(x=>x/Math.hypot(...v));
   fix(7363,'head','throttle',move(p,unit,18),unit,[[6,'bush',32,42,19]],
    '这段进气歧管把节气门出口接到缸盖进气口，内孔与对应气缸的进气道相通。');
   for(const s of [1,-1]){
     fix(7363,'head','throttle',E(72,183,z+26*s),intake,[[7,'bolt',6,16]],
      '固定螺栓在进气口两旁压住歧管法兰，使歧管贴紧缸盖。');
     fix(7363,'headers','head',E(-85,183,z+26.7*s),flip(intake),[[8,'pin',6,30]],
      '双头螺柱的一端旋入缸盖，另一端伸出排气法兰，供排气管螺母压紧法兰。',hide('exhaustStuds'));
   }
 }
 for(const s of [1,-1]){
   fix(7363,'head','cams',E(0,217,72*s),[0,0,s],[[12,'oring',5.5,1.5,0,1.5],[13,'bush',4,7.8,14.8]],
    '短油管连通凸轮轴支承部位的油道，端部密封圈阻止机油从座孔旁漏走。');
   fix(7363,'head','cams',E(18,231,72*s),top,[[17,'bush',8.5,10,14]],
    '空心定位销跨过缸盖和凸轮轴支承件的接合面，保持两半轴承孔对正。');
   for(const z of journals){
     fix(7363,'head','block',E(s*42,221,z),top,[[27,'bolt',8,30,14.8],[26,'washer',8.1,17,1.25]],
      '垫圈在螺栓头与缸盖座面之间分散压力。两排螺栓共同压紧缸盖与缸体间的密封垫。',hide('headBolts'));
     for(const edge of [1,-1]){
       const outer=s===edge;
       fix(7363,'head','cams',E(37*s+14*edge,244,z),top,[[outer?19:18,'bolt',6,outer?35:30]],
        '螺栓将凸轮轴支承件压在缸盖上。两侧的安装面高度不同，图中用两种长度区分。');
     }
   }
 }
 for(const x of [-42,42])fix(7363,'head','block',E(x,161,-157),top,[[22,'bolt',6,30]],
  '缸盖端部的辅助螺栓在正时链一侧补充夹紧力。');
 fix(7363,'head','cams',E(-10,211,146),top,[[23,'plug',9,23]],
  '这只小滤芯位于缸盖油道入口，在机油流向凸轮轴支承部位前拦下颗粒。');

 // Valve retainers follow the axes of the 16 stems, whose lifts are zero
 // in the catalogue's initial pose.
 for(const s of [1,-1])for(const z of bores)for(const dz of [-13.4,13.4]){
   const span=Math.hypot(23.9,85.6),dir=[(23.9*s*cos-85.6*sin)/span,(23.9*s*sin+85.6*cos)/span,0];
   const p=E(13.1*s,151.4,z+dz);
   fix(7364,'valves','head',move(p,dir,68.3),dir,[[6,'shell',4.5,7.8,3.8],[9,'seal',4.5,9.8,4.6,-20.3]],
    '两半锁夹扣在气门杆末端，固定弹簧上座。下方的油封留在导管口，控制沿杆进入导管的机油。');
 }

 // Timing guide profiles follow the two straight runs on z = −160.
 for(const s of [-1,1]){
   const pivot=E(s*26,25,-160);
   fix(7367,'cams','crank',pivot,R,[[s<0?1:4,'bolt',6,19,11,8],
    [s<0?2:5,'rail',12,[E(s*40,91,-160),E(s*54,156,-160),E(s*68,221,-160)]]],
    s<0?'导板沿正时链前侧布置，底部的螺栓把导板固定在链条腔内。':'张紧导板以下端螺栓为支点小幅摆动，上部受张紧器推动，压向链条。');
 }
 fix(7367,'head','cams',E(73,163,-160),intake,[[11,'plug',25,35,0,35],[6,'gasket',36,41,1.2]],
  '张紧器从缸体后侧顶住活动导板，薄垫片封住张紧器座和链条腔的接缝。');
 for(const d of [-1,1])fix(7367,'head','cams',E(78,163+16*d,-160),intake,[[8,'bolt',6,25]],
  '这两根螺栓夹紧张紧器的安装法兰，让推杆沿导板方向受力。');

 // Cam cover. The six cast pads and their washers are already present
 // as batches in the engine mesh; suppress only those matching batches.
 for(const s of [-1,1]){
   for(const z of [-140,0,140])fix(7362,'headCover','head',E(s*39,265,z),top,[[10,'bolt',6,26,13.2,2],[11,'grommet',6.5,17,2,2]],
    '螺栓头压住橡胶垫圈，垫圈贴合盖罩孔口，兼顾缓冲和密封。',hide('headCoverBolts','headCoverWashers'));
   for(const x of [-21,21])fix(7362,'headCover','head',E(x,264,s*72),top,[[9,'bolt',6,16]],
    '盖罩顶上的一对小螺栓压紧通气腔盖，限制机油从接缝溅出。');
   fix(7362,'headCover','coils',E(17,261,s*72),top,[[12,'bolt',6,12]],
    '这根螺栓把两支点火线圈上方的限位片固定在盖罩上。');
 }
 fix(7362,'headCover','head',E(0,232,0),flip(top),[[2,'gasket',68,280,1.6]],
  '内盖板与盖罩之间的薄垫围住通气腔，和外缘的周边密封垫分开布置。');
 for(const [x,z] of [[-30,-130],[30,-130],[-30,130],[30,130],[30,0]])fix(7362,'headCover','head',E(x,229,z),flip(top),[[4,'bolt',5,12]],
  '小螺栓从盖罩内侧穿过内盖板，把内侧垫片压在接合面之间。');

 // 7379. The base gasket follows the outside of the lower cylinder deck;
 // the case split passes through the shaft centres.
 for(const s of [1,-1]){
   fix(7379,'block','crankcase',E(37*s,75,s*144),top,[[1,'bush',8.5,10,14]],
    '空心销插入上下两侧的定位孔，让缸体、底垫和上曲轴箱的孔位对齐。');
   fix(7379,'crankcase','block',[s>0?60:-175,390,84*s],U,[[4,'bush',6.3,8,12]],
    '这根定位销跨过曲轴箱分合面，限制上、下箱体合拢时的横向错位。');
 }
 const deck=[[-48,68,-159],[48,68,-159],[56,68,-151],[56,68,151],[48,68,159],[-48,68,159],[-56,68,151],[-56,68,-151],[-48,68,-159]].map(p=>E(...p));
 fix(7379,'block','crankcase',deck[0],top,[[3,'gasket',4,deck.slice(1)]],
  '沿四个缸孔周边的轮廓观察，底垫夹在气缸体底面与上箱体之间，封住接缝。');
 // The exploded view places these seals on the split and the sight glass
 // on the outside. The body of the teaching model has no internal drillings.
 for(const [x,z] of [[-174,-116],[16,87]])fix(7379,'crankcase',null,[x,389,z],U,[[7,'pin',8,12]],
  '实心定位销从下箱体的孔中伸出，对准上箱体的销孔，限制两片箱体横向错位。');
 fix(7379,'crankcase',null,[80,383,0],U,[[6,'oring',28.5,2.5]],
  '圆形密封圈夹在上下箱体的接合面之间。这里示意它围住通道口的方式。');
 fix(7379,'crankcase',null,[30,383,0],U,[[26,'oring',39,1.5]],
  '图中较细的密封圈也位于箱体接合面。目录只给出线径，圈径和孔位为示意。');
 fix(7379,'crankcase',null,[-41,367,-157],R,
  [[9,'washer',12.5,20,1.4],[10,'oring',12,1.5]],
  '堵头垫圈在外侧承压，密封圈贴近孔口，阻止液体沿堵头周围的间隙渗出。');
 fix(7379,'crankcase','sump',[-20,302,-116],R,[[13,'clip',30.3,32.3,1],[12,'cap',31.5,6,0,-1]],
  '观察窗嵌入箱体的圆孔中，挡圈卡入孔口的环槽，限制观察窗向外移动。');
 for(const z of journals){
   for(const x of [-139,-81]){
     const stack=[[15,'bolt',8,90]];
     if(Math.abs(z)===144)stack.push([30,'washer',8.2,18,2]);
     fix(7379,'crankcase','crank',[x,302,z],D,stack,
      stack.length>1?'最外侧的长螺栓穿过下箱体，夹紧主轴承座。头部垫圈将压力分散到箱体座面。':
       '曲轴两侧的长螺栓穿过下箱体，夹紧主轴承座，维持对主轴颈的支承。');
   }
 }
 for(const z of [-104,104])fix(7379,'block','crankcase',E(48,104,z),top,[[14,'bolt',6,30]],
  '气缸体外侧这两根较短的辅助螺栓从上方压向底部接合面。');
 for(const [x,y,z] of [[-194,335,140],[-194,335,84],[-194,335,28],[-194,335,-28],[-194,335,-84],[-194,335,-140],[89,334,-70]]){
   fix(7379,'crankcase',null,[x,y,z],D,[[14,'bolt',6,30]],
    '这组短螺栓沿箱体外缘分布，帮助上下箱体的边缘贴合。');
 }
 for(const z of [-82,82]){
   fix(7379,'crankcase','gearbox',[23,312,z],D,[[17,'bolt',8,70]],
    '变速箱一侧的长螺栓夹住两半箱体，支承齿轮轴两端的轴承座。');
   if(z===82)fix(7379,'crankcase','gearbox',[-11,315,z],D,[[19,'bolt',6,65],[20,'washer',6.2,12,1.4]],
    '垫圈套在螺栓杆上，夹在头部和下箱体之间。螺栓穿过较高的安装柱连接上箱体。');
   for(const x of [52,67,82])fix(7379,'crankcase','gearbox',[x,x===82?324:307,z],D,[[21,'bolt',8,55]],
    '这组螺栓夹紧输出轴附近的箱体支承部位，保持两侧轴承孔同轴。');
 }
 for(const z of [-24,24])fix(7379,'crankcase','gearbox',[78,314,z],D,[[22,'bolt',6,35]],
  '后端中间的短螺栓压住箱体边缘，补充两侧安装点之间的夹紧力。');
 fix(7379,'crankcase','headers',[106,286,19],L,[[27,'bracket',31,46,38]],
  '支架位于排气集气腔的两个吊耳之间。横向螺栓贯穿吊耳和支架，把前段载荷传到箱体。');
 for(const s of [1,-1])fix(7379,'crankcase','headers',[106,286,s*22],[0,0,s],[[28,'sleeve',8.5,12,21.5],[29,'grommet',12,22,19.5,-1.6]],
  '支架孔内的橡胶衬套缓冲排气管振动。带凸缘的金属衬套承受轴向夹紧力，避免压扁橡胶。');

 // 7377. The cam inspection opening and the oil filler are on different domes.
 fix(7377,'coverR','clutch',[12,499,-158],U,
  [[1,'bracket',40,17,12,13],[null,'pin',13.8,47,0,11],[2,'seal',14,24,6],[3,'needle',14,20,12,-6],[4,'spring',16,23,15,-20]],
  '分离摇臂带动轴转动，轴承支承这根轴，油封贴住轴颈。弹簧在拉索放松后使摇臂回位。');
 fix(7377,'coverR','clutch',[39,466,-181],R,[[5,'cap',29,15,0,3.6],[6,'oring',19,3]],
  '旋盖封住离合器一侧的加油口，密封圈位于盖缘和加油口座面之间。');
 fix(7377,'coverR','crank',[-110,383,-217],R,[[9,'cap',36,6,0,1.44],[10,'oring',28.5,2.5]],
  '曲轴端部外侧的大圆盖封住右盖开口，密封圈在圆盖边缘受压。');
 fix(7377,'coverR','crank',[-110,424,-215],R,[[11,'plug',17,10,0,2.4],[12,'oring',12,1.5]],
  '正时检查孔位于曲轴端盖上方，螺塞和小密封圈一起封住孔口。');
 for(const [cx,cy,r,n,start,face,key] of [[-110,383,72,7,.1,-192,'rimBolt'],[8,421,82,10,0,-181,'clutchBolt']]){
   for(let i=0;i<n;i++){
     const a=i*Math.PI*2/n+start,x=cx+r*Math.cos(a),y=cy+r*Math.sin(a);
     if(cx<0?x>-63&&y>395:x<-43&&y<433)continue;
     fix(7377,'coverR','crankcase',[x,y,face],R,[[7,'bolt',6,25]],
      '螺栓从右侧穿过盖板凸耳，沿盖板周边夹紧密封垫。',hide('coverR.'+key+i));
   }
 }
 const rim=[[-181,383],[-150,442],[-97,453],[-39,486],[8,502],[56,487],[89,422],[69,368],[13,339],[-52,337],[-110,311],[-166,339],[-181,383]].map(([x,y])=>[x,y,-159]);
 fix(7377,'coverR','crankcase',rim[0],R,[[13,'gasket',4,rim.slice(1)]],
  '沿曲轴端和离合器外缘的轮廓观察，右盖密封垫夹在盖板与箱体之间。');
 for(const [x,y] of [[-150,442],[56,487],[69,368]])fix(7377,'coverR','crankcase',[x,y,-165],R,[[14,'bush',6.3,8,12]],
  '空心定位销一端嵌进箱体，另一端伸入右盖定位孔，帮助两片接合面对齐。');

 // 7309. Match the two front shoes and the transverse pin below the seat.
 for(const s of [1,-1]){
   fix(7309,'tank','frame',[-263.84,833.6,s*111],U,[[2,'sleeve',6.2,9,9.5],[3,'bush',9,20,10,-1.6]],
    '小衬套穿入外层衬套，凸缘压在油箱安装耳外侧。螺栓穿过两者中央。');
   fix(7309,'tank','frame',[-269.28,867.68,s*127.4],[-.42,.03,.91*s],[[5,'grommet',20,27,8]],
    '橡胶护套隔开油箱侧缘与相邻覆盖件，减小两片表面之间的摩擦。');
 }
 fix(7309,'tank','frame',[171.36,718.08,32.5],L,
  [[6,'bolt',6,75],[8,'sleeve',6.5,11.5,60,-2.5],[7,'grommet',11.5,20,22,-5],[7,'grommet',11.5,20,22,-38],[9,'washer',6.3,18,1.5,-65.4],[10,'nut',6,11,7.6]],
  '长螺栓横穿后安装耳和金属套管，另一端由垫圈和自锁螺母夹紧。两端橡胶衬套缓冲振动。',hide('tank.sleeve','tank.bushing'));
 for(let i=0;i<6;i++){
   const a=i*Math.PI/3;
   fix(7309,'tank',null,[-165+39*Math.cos(a),772,39*Math.sin(a)],D,[[19,'bolt',5,12]],
    '六颗螺栓沿油泵法兰分布，将法兰压在油箱底部的密封面上。',hide('tank.pumpBolts'));
 }
 fix(7309,'tank',null,[-124,756,49],D,[[14,'bracket',30,15,3]],
  '油管支架位于油泵接头附近，约束管路，减小振动对接头的拉扯。');
 fix(7309,'tank',null,[149,740,-53],R,[[12,'hose',8,[[154,699,-75],[137,620,-97],[130,520,-115],[145,435,-119],[150,332,-127],[141,259,-110]]]],
  '排水管从油箱底部向下引出，把加油口周围的积水导到车下。这里只示意向下排水的路径。');

 // 7323. Air cleaner, two incoming branches and four bellmouths. The UK
 // list uses 0 for both unnumbered pieces, so the item name is significant.
 for(const z of bores){
   fix(7323,'airbox','throttle',[-61,665,z],U,[[0,'sleeve',37,47,16]],
    '进气喇叭口位于空滤盒底部，入口接收过滤后的空气，下端接节气门体。',{cn:'进气喇叭口'});
   fix(7323,'airbox','throttle',[-61,651,z],D,[[0,'oring',41,2]],
    '这只密封圈沿喇叭口底部一周压紧，减少空气从接口旁漏过。',{cn:'O 形密封圈'});
 }
 for(const s of [1,-1]){
   fix(7323,'airbox','nose',[-236,774,s*30],A,[[s>0?1:2,'hose',37,[[-298,772,s*47],[-378,782,s*58],[-518,791,s*65],[-610,788,s*46]]]],
    '车头两侧的进气道向后汇合，将来流送到空滤盒。走向按进气口和空滤盒之间的空间示意。');
   fix(7323,'airbox','nose',[-236,774,s*30],A,[[3,'oring',36,3]],
    '密封圈夹在前后两段进气道的接缝中，减少接口漏气。');
   for(const z of [22,48])fix(7323,'airbox','nose',[-233,795,z*s],U,[[4,'screw',5,13]],
    '台阶螺栓穿过进气道接缝的安装耳，限制两段进气道分离。');
 }
 fix(7323,'airbox','nose',[-237,775,0],A,[[5,'hose',46,[[-190,775,0],[-153,759,0],[-105,745,0],[-64,740,0]]]],
  '进气道后段接到空滤盒上方，空气沿弯管转向滤芯。');
 fix(7323,'airbox','frame',[88,718,145],U,[[9,'bolt',6,20],[8,'sleeve',6,10,10.5]],
  '法兰螺栓穿过带凸缘的衬套，金属套管限制空滤盒安装耳的压缩量。');
 fix(7323,'airbox','throttle',[58,650,87],D,[[10,'sensor',16,22,16,13]],
  '传感器固定在空滤盒下部，探头伸入进气腔，测量经过滤芯后空气的温度。');

 // Throttle bodies, MAP pressure tap and rail.
 fix(7352,'throttle','airbox',[-50,627,149],L,
  [[1,'bolt',6,12],[2,'bracket',37,21,2.5]],
  '短螺栓把进气压力传感器的支架夹在节气门体侧面的安装耳上。');
 fix(7352,'throttle',null,[-34,625,146],L,
  [[4,'sensor',21,26,14,13]],
  '压力传感器靠近节气门体，侧边插头接线束，取压口接通气道。');
 fix(7352,'throttle',null,[-34,613,140],L,
  [[3,'hose',7,[[-44,594,143],[-66,584,127],[-79,593,114]]]],
  '细管把节气门下游的压力变化传到传感器，不承担主进气流量。');
 fix(7352,'throttle',null,[-40,614,157],L,[[5,'bolt',6,20]],
  '螺栓穿过传感器的安装耳，将传感器锁在支架上。');
 fix(7352,'throttle',null,[-74,628,108],U,[[6,'hose',8,[[-67,642,99],[-67,642,46],[-74,628,36]]]],
  '短弯管跨过相邻进气通道，连通两个小接口。');
 fix(7352,'throttle',null,[-83,627,108],U,[[7,'hose',8,[[-90,644,100],[-90,644,-100],[-83,627,-108]]]],
  '较长的弯管横跨节气门体，连通相距较远的通气口。这里按图示意连接走向。');
 for(const z of bores){
   fix(7352,'throttle',null,[-41,602,z],B,[[12,'clip',12,20,3]],
    '挡夹嵌在喷油器入口附近的槽里，防止喷油器从燃油导轨接口中退出。');
   fix(7352,'throttle',null,[-25,603,z+Math.sign(z)*13],B,[[14,'screw',5,17]],
    '台阶螺栓固定燃油导轨，让导轨的四个出油口分别对准喷油器。');
 }
 // Header flange seats, paired collector ears and the actual screw at
 // the pierced end of the tapered heat shield.
 for(const z of bores){
   for(const s of [-1,1])fix(7336,'headers','head',E(-76,183,z+s*26.7),flip(intake),
    [[1,'nut',6,12.6,6.7],[null,'pin',6,30,0,9]],
    '螺母旋在缸盖伸出的双头螺柱上，经法兰压紧排气口密封垫。',hide('exhaustNuts'));
   fix(7336,'headers','head',E(-68,183,z),flip(intake),[[2,'washer',31,40,4,-4]],
    '密封垫夹在排气口座面与头管端部之间。法兰压紧后，废气沿头管流向集气腔。',hide('exhaustGaskets'));
 }
 fix(7336,'headers','crankcase',[106,286,-28],R,
  [[8,'bolt',8,65],[6,'sleeve',8.5,12,21.5],[7,'grommet',12,22,19,-1.5],
   [7,'grommet',12,22,19,-36],[6,'sleeve',8.5,12,21.5,-35],[5,'nut',8,15,7]],
  '螺栓横穿集气腔顶部的吊耳与支架，另一侧由螺母锁紧。金属衬套传递夹紧力，橡胶衬套缓冲振动。');
 fix(7336,'headers','crankcase',[106,270,31],L,[[9,'grommet',6,15,10]],
  '蘑菇头卡入安装孔，橡胶端面隔开相邻金属件，减轻振动时的碰撞。');
 const can=(t,u,f)=>{
   const len=Math.hypot(381,250,17),flat=Math.hypot(381,250);
   const axis=[381/len,250/len,-17/len],n=[-250/flat,381/flat,0],out=[-17*381/len/flat,-17*250/len/flat,-flat/len];
   return move(move(move([363,321,-236],axis,t),n,u),out,f);
 };
 fix(7336,'silencer',null,can(4,1,50),[-.031,-.02,-.999],[[13,'screw',5,13,14]],
  '台阶螺栓穿过防烫罩靠前的圆孔，把护罩固定在消声器外侧的支座上。');
 for(const [t,u,f] of [[171,26,63],[97,-23,59]])fix(7336,'silencer',null,can(t,u,f),R,
  [[12,'pad',16,15,5]],'橡胶垫位于防烫罩背面和消声器支座之间，减轻两者随车身振动产生的敲击。');

 // 7371. Plate 5 is shown in the clutch pack but listed as a retaining
 // ring. Leave that ambiguous item at assembly level.
 fix(7371,'clutch','crankcase',[8,421,-88],R,[[8,'sprocket',26,52,6]],
  '链轮与离合器外鼓同轴，由外鼓带动机油泵短链。这里沿用油泵传动图的示意链线。');
 fix(7371,'clutch','gearbox',[8,421,-180],R,
  [[14,'nut',20,31,10,3.4],[13,'washer',21.4,30.7,3.4]],
  '防松垫圈位于中央螺母下方。螺母经垫圈压在离合器毂的端面上，限制毂沿轴移动。');
 fix(7371,'clutch','gearbox',[8,421,-153],R,[[9,'needle',30,37,15.8]],
  '轴承位于外鼓中心孔内，离合器分离时，外鼓仍可相对变速箱输入轴旋转。');
 fix(7371,'clutch','coverR',[8,421,-193],R,[[16,'clip',10.1,12.1,1.1],[15,'pin',10,43,0,-1.1]],
  '挡圈限制推杆端部的轴向位置。推杆沿离合器轴线传力，让压盘离开片组。');

 // Shafts. The model puts the clutch at −Z and the drive sprocket at +Z.
 fix(7378,'gearbox','crankcase',[8,421,107],L,
  [[3,'needle',17,34,18,-3]],
  '细长的滚针沿输入轴周围排列，在较小的径向空间内支承齿轮载荷。');
 fix(7378,'gearbox','crankcase',[8,443,107],L,[[2,'bolt',6,16],[1,'plate',20,19,3]],
  '螺栓把压板固定在箱体上，压板另一侧覆盖轴承外圈的边缘。');
 fix(7378,'gearbox','crankcase',[8,421,-106],R,[[5,'bearing',25,62,17]],
  '较大的轴承位于输入轴靠近离合器的一端，支承来自初级传动的载荷。');
 for(const s of [1,-1])fix(7378,'gearbox','crankcase',[8+s*30,421,-109],R,[[7,'bolt',6,16]],
  '压板两端分别用螺栓紧固在箱体上，挡住轴承外圈端面。');

 // 7369. Keep the sprocket as the surrounding model rather than drawing
 // a second gear at the UK plate's 16-tooth specification.
 fix(7369,'sprockets','gearbox',[60,366,122],L,[[1,'bolt',10,24],[2,'washer',10.2,30,2.5]],
  '螺栓旋入输出轴端，垫圈压在前链轮外侧，限制链轮向外滑动。驱动扭矩经花键传递。');
 fix(7369,'gearbox','sprockets',[60,366,114],L,
  [[4,'seal',31.6,45,8],[5,'bush',25,32,11.48],[6,'bearing',25,62,17,-11.48]],
  '靠近前链轮的轴承支承输出轴。衬套套在轴上，油封唇口贴住衬套外圆，挡住箱内机油。');
 fix(7369,'gearbox','crankcase',[60,396,94],U,[[8,'pin',6,12]],
  '定位销插入输出轴承外圈的定位部位，限制外圈相对轴承座移动。');
 fix(7369,'gearbox','crankcase',[60,366,-110],R,[[10,'clip',18.5,23,1.2],[9,'bearing',20,34,16,-1.2]],
  '输出轴另一端的挡圈卡在环槽里，从外侧挡住轴承内圈。');

 // Shift shaft, drum and detent roller.
 fix(7370,'lever','selector',[58,498,137],L,
  [[1,'clip',12.9,16.9,1],[2,'washer',14.1,30,1,-2],[3,'seal',14,24,6,-2],[4,'needle',14,20,12,-8]],
  '换挡轴从箱体伸出，轴承支承轴颈，油封围住轴身。垫圈与挡圈限制轴向移动。');
 fix(7370,'selector','gearbox',[104,456,-95],R,
  [[27,'sensor',29,33,9,9]],'挡位传感器面向换挡鼓的端面，从鼓的转角判断挡位。');
 for(const s of [-1,1])fix(7370,'selector','gearbox',[104+s*16,456,-102],R,[[7,'screw',4,18]],
  '小螺钉把挡位传感器固定在换挡鼓轴端附近，保持传感器与鼓端对正。');
 fix(7370,'selector','gearbox',[104,456,96],L,[[14,'bearing',25,47,8]],
  '轴承位于换挡鼓装有凸轮的一端，让换挡鼓在拨叉的反作用力下仍可转动。');
 fix(7370,'selector',null,[117,456,103],L,[[13,'pin',4,8]],
  '定位销对准换挡鼓和端部凸轮，保持凸轮凹槽与鼓面拨叉轨道的相对角度。');
 fix(7370,'selector',null,[104,456,109],L,[[18,'bolt',6,20]],
  '中央螺栓将换挡凸轮压紧在鼓端，定位销限制凸轮和鼓的相对转角。');
 for(const s of [-1,1])fix(7370,'selector','crankcase',[104,456+s*25,99],L,[[16,'bolt',6,16]],
  '螺栓把鼓端轴承压板固定到箱体，压板挡住轴承外圈。');
 const detentAngle=Math.atan2(42,-46)+Math.PI;
 fix(7370,'selector',null,[104+48*Math.cos(detentAngle),456+48*Math.sin(detentAngle),106],L,
  [[26,'bolt',6,15],[23,'bush',6,12.8,6]],
  '螺栓夹住衬套，定位臂在衬套外侧摆动，让滚轮沿换挡凸轮的轮廓起伏。');
 // 7333. Raw UK catalogue 11 = drawing callout 12 (pedal bearing).
 for(const p of [[89,507,205],[200,327,205]])fix(7333,'lever',null,p,L,[[1,'bolt',6,20]],
  '螺栓穿过杆端轴承内圈，连接连杆和短摇臂。球面轴承允许两者改变夹角。');
 fix(7333,'lever',null,[126,474,193],L,[[7,'grommet',4,10,8]],
  '橡胶线卡约束快排传感器引线，连杆摆动时可减少线束与周围金属边缘的摩擦。');
 fix(7333,'lever','pegL',[169,318,193],L,
  [[10,'screw',8,32],[14,'washer',8.4,17,1.5],[11,'bearing',8,22,7],[11,'bearing',8,22,7,-9]],
  '踏板支点两侧各有一只轴承。螺栓经垫圈夹住内圈，踏板随轴承外圈转动。');
 fix(7335,'sprockets','chain',[60,366,146],L,[[1,'plate',76,88,6]],
  '前链轮护盖位于链条啮合处外侧，遮住链轮和链条的入口。这里简化了护盖外形。');
 for(const [x,y] of [[29,397],[29,335],[89,399]])fix(7335,'sprockets','crankcase',[x,y,148],L,[[2,'bolt',6,25]],
  '螺栓从左侧穿过前链轮护盖，固定到箱体上的支座。');
 for(const [x,y] of [[390,446],[523,456]])fix(7335,'chain','swingarm',[x,y,152],L,[[4,'screw',5,13]],
  '螺栓穿过护链板的侧面安装耳，把护板固定在随摇臂运动的支架上。');


 return groups;
})();

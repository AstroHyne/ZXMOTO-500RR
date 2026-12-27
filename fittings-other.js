// Independent British-catalogue details. These coordinates belong to the
// isolated viewer only; owner provides a category, never a mounting datum.
window.ZXOtherFittings=(()=>{
 const groups=[],quarter=Math.PI/2;
 function detail(plate,owner,items,why){
   groups.push({plate:String(plate),owner,detached:true,at:[0,0,0],axis:[0,0,1],items,
    why:why+' 本图仅示意英版部件，不表示国内版的安装位置。'});
   return groups.at(-1);
 }

 // 7337. The short end bolt and the barrel's longer mounting bolt have
 // perpendicular axes. The bush enters from the O-ring side.
 const length=180,eye=.58*length;
 detail(7337,'yokes',[
   [1,'bolt',8,45,15,5],
   [3,'screw',8,25,14,0,[eye,26,0],[-quarter,0,0]],
   [2,'damper',24,length,0,0,[eye,20,0],[0,quarter,0],-.42],
   [4,'oring',11.8,2.7,0,-5,null,null,-.75],
   [5,'sleeve',8.4,11.8,14.4,0,[0,0,-9.4],[Math.PI,0,0],1.25]
 ],'长螺栓穿过筒体安装耳的衬套，橡胶圈套在衬套外。短螺栓穿过活塞杆端的孔，两个连接点相对运动时，阻尼器随之伸缩。');

 // 7356. Keep the horn ear and the two rectifier bolt axes aligned with
 // the procedural parts. Dimensions without catalogue sizes are illustrative.
 const diameter=76;
 detail(7356,'wiring',[
   [2,'bolt',6,12,11,0,[0,.66*diameter,0]],
   [3,'horn',diameter,27]
 ],'螺栓穿过喇叭上端的安装耳，将壳体固定在支点上。喇叭通电后，内部振膜振动发声。');
 const width=108;
 detail(7356,'wiring',[
   [24,'bolt',6,30,11,0,[-.43*width,0,0]],
   [24,'bolt',6,30,11,0,[ .43*width,0,0]],
   [23,'rectifier',width,62,20]
 ],'稳压整流器两侧各有一枚固定螺栓，压紧壳体安装耳。散热片向空气散热，电路将发电机输出的交流电整流并稳压。');

 // Generic relay bodies and the mating socket envelope. No pin assignment
 // or loom routing is inferred from a parts illustration.
 for(const [n,owner,why] of [
   [12,'wiring','闪光继电器通过插接端与线束相连，控制转向灯的闪烁节奏。'],
   [17,'ecu','图中两只 ECU 继电器以同一图号列出。这里放大其中一只，观察继电器与供电插座的配合。']
 ]){
   const unit=detail(7356,owner,[
     [n,'box',24,25,22,0,null,null,1],
     [null,'pad',18,13,10]
   ],why+' 插接面采用通用外形，触点数量和接线顺序未标出。');
   unit.build=({i,T,g,mesh})=>{
     const box=(x,y,z,w,h,d,c)=>mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z);
     if(!i){
       box(0,0,13,24,25,22,0x384452);
       box(0,0,2,25,26,2,0x202937);
       box(0,0,-3,13.5,8,8,0x807359);
       box(0,12.8,15,13,1,6,0x92a1b4);
     }else{
       box(0,0,-9,18,13,2,0x192531);
       for(const sign of [-1,1]){
         box(sign*8,0,-3.5,2,13,9,0x546071);
         box(0,sign*5.5,-3.5,14,2,9,0x546071);
       }
     }
     return true;
   };
 }
 // Only the body and covered face of a generic charging port are shown.
 const usb=detail(7356,'wiring',[[7,'cap',29,32,0,0,null,null,1],[null,'washer',26,43,2,-5]],
   '充电座以通用外形表示。外缘抵住面板开孔，后方的筒体容纳供电接口。圆环仅示意面板孔缘，图中未区分插口制式。');
 usb.build=({i,g,ring,solid})=>{
   if(i)return false;
   solid(g,0x36465a,12,-30,28);
   ring(g,0x273243,11.8,15,-3,3);
   for(let j=0;j<7;j++)ring(g,0x697382,11.8,12.7,-18+j*2,1);
   solid(g,0x273243,14,0,4);
   solid(g,0x6e7d92,11,4,1);
   solid(g,0x394456,7,-35,5);
   return true;
 };
 // Known hardware with ambiguous mounting locations. A plain cut-out tab is
 // only a reference for the axis and head, not a fabricated point on the bike.
 detail(7355,'rearCaliper',[[18,'bolt',8,20],[null,'plate',23,18,5,0,null,null,0]],
   '18 号螺栓位于英版后卡钳一侧。带孔薄片仅示意承压面，双摇臂版的制动结构请看后轮图。');
 detail(7375,'starter',[[2,'bolt',5,16],[null,'plate',19,15,3,0,null,null,0]],
   '螺栓穿过图中 1 号件的固定耳。图示外形和起动继电器的目录名称存在疑点，此处仅用薄片表示固定耳。');
 const tapping=detail(7356,'wiring',[[5,'screw',4.8,12]],
   '图中可以确认螺钉规格。这里展示自攻螺钉的锥形端部和粗牙，具体固定点未标出。');
 tapping.build=({T,g,solid,mesh})=>{
   solid(g,0x9faaba,1.9,-9,9);
   solid(g,0xa2adba,.25,-12,3,32,1.9);
   solid(g,0x9faaba,4.45,0,2.25,44,3.35);
   const path=[];
   for(let i=0;i<=200;i++){
     const t=i/200,r=2.04*Math.min(1,t*4);
     path.push(new T.Vector3(r*Math.cos(16*Math.PI*t),r*Math.sin(16*Math.PI*t),-11.8+11.5*t));
   }
   mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(path),200,.36,8),0xc9d3df);
   for(const a of [0,Math.PI/2])mesh(g,new T.BoxGeometry(4.85,.85,.12),0x222c39,0,0,2.24).rotation.z=a;
   return true;
 };
 const cables=detail(7356,'barR',[[18,'cable',0,0,0,0,null,null,.7],[19,'cable',0,0,0,0,null,null,-.7]],
   '两根油门拉索配对工作，分别传递开油与回油动作。这里按图示意线芯和外套，国内版的电子油门没有这对拉索。');
 cables.build=({T,g,i,mesh})=>{
   const x=i?12:-12;
   const points=[[x-25,-108,0],[x-23,-61,0],[x-16,-15,4],[x-10,59,8],[x,94,0],[x+15,108,0],[x+31,98,0],[x+42,20,0],[x+49,-70,0]].map(p=>new T.Vector3(...p));
   mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(points),88,2.8,10),0x242c38);
   for(const j of [0,8]){
     const p=points[j],dir=p.clone().sub(points[j?7:1]).normalize();
     for(const [r,len,z,c] of [[4.3,11,0,0xb5bec8],[1.1,15,11,0x8795a5],[2.8,4,26,0x64758a]]){
       const m=mesh(g,new T.CylinderGeometry(r,r,len,18),c,...p.clone().addScaledVector(dir,z+len/2).toArray());
       m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir);
     }
   }
   return true;
 };
 const guide=detail(7349,'maskStay',[[6,'cableGuide']],
   '折弯的支架从安装孔旁伸出，约束拉索的横向摆动。这里单独显示支架轮廓。');
 guide.build=({T,g,cast,mesh})=>{
   const s=new T.Shape();
   s.moveTo(-10,-8);s.lineTo(11,-8);s.lineTo(7,8);s.lineTo(-10,8);s.closePath();
   const h=new T.Path();h.absarc(0,0,4.4,0,2*Math.PI,false);s.holes.push(h);
   cast(g,0x475361,s,-2,2);
   const path=[[9,-5,-1],[14,-7,0],[17,-4,9],[16,1,14],[12,7,14],[10,9,10]].map(p=>new T.Vector3(...p));
   mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(path),42,1.5,10),0x45515e);
   return true;
 };
 return groups;
})();

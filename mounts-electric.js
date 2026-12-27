// The drawing identifies the top cushion separately from the ECU cradle.
window.ZXElectricReuse=site=>site.plate==='7356'&&site.owner==='ecu'&&site.items[0][0]===25?['ecu']:[];

// Representative joints at the existing model's attachment faces. The
// first item moves, unnumbered items show the mating surface in close-up.
window.ZXElectricSteps=(()=>{
 const sites=[],up=[0,1,0],dark=0x303740,steel=0xa2aab2,brass=0xd6943e;
 const add=(owner,plate,at,axis,items,label,why,action,restore,build,hide)=>
   sites.push({owner,plate:String(plate),at,axis,items,label,why,action,restore,build,hide});
 const box=({T,g,mesh},color,w,h,d,x,y,z)=>mesh(g,new T.BoxGeometry(w,h,d),color,x,y,z);

 // End of the release cable on 7340. The tongue slides out of a striker
 // loop, leaving the latch housing and its two mounting screws in place.
 add('pillion',7340,[660,921,8],[0,0,1],[[1,'tongue',9,48],[null,'loop']],
   '后座垫锁舌','拉索带动锁舌横向退出锁环，座垫便能向上抬起。锁扣支架留在车架上。','解锁','锁止',ctx=>{
     if(ctx.i===0){
       box(ctx,steel,11,6,32,0,0,-2);box(ctx,dark,17,10,8,0,0,14);
     }else{
       for(const s of [-1,1])box(ctx,steel,5,60+2*s,6,10*s,23+s,-8);
       box(ctx,steel,25,5,6,0,-7,-8);
       box(ctx,dark,34,4,15,0,54,-8).rotation.z=.216;
     }
     return true;
   });

 // Existing rear carrier root fasteners, separated from its lamp screws.
 for(const s of [1,-1])for(const [x,y] of [[652,824],[674,836]]){
   add('plateHolder',7347,[x,y,57*s],[0,0,s],[[1,'bolt',5.6,16],[null,'washer',6,11.2,3.9]],
     (s>0?'左':'右')+'侧牌照架'+(x===652?'前':'后')+'固定螺栓',
     '螺栓穿过牌照架根部的侧板和安装垫，连接车尾下方的支承片。','拆下','装回',null,
     ['plateHolder.rootBolt'+x+(s>0?'L':'R')]);
 }

 // Terminal colours, heights and the strap envelope match model-frame.js.
 for(const s of [-1,1]){
   add('battery',7356,[244,774,58*s],up,[[1,'lug',13,15],[null,'pin',5,8,0,6]],
     s<0?'负极线耳':'正极线耳',s<0?'搭铁线的环形接头套在负极端子上。':'红色导线的环形接头连接正极端子。',
     '移开','接回',ctx=>{
       if(ctx.i)return false;
       ctx.ring(ctx.g,brass,2.9,6.9,0,2);
       box(ctx,brass,9,6,2,-9.5,0,1);
       box(ctx,s>0?0xbc2526:dark,9,9,7,-16,0,1);
       return true;
     });
 }
 add('battery',7356,[258,764,0],up,[[1,'strap',20,116]],
   '蓄电池固定带','固定带跨过电池上盖，两端扣在托架上，限制电池上下移动。','松开','扣回',ctx=>{
     box(ctx,dark,20,160,4,0,0,-2);
     for(const s of [-1,1]){
       box(ctx,dark,20,4,93,0,78*s,-49);
       box(ctx,steel,22,6,5,0,78*s,-96);
     }
     return true;
   },['battery.strap']);

 // Front face of the controller socket, rotated 0.21 radians about Z.
 const c=Math.cos(.21),t=Math.sin(.21);
 add('ecu',7356,[325-21*c,739-21*t,0],[-c,-t,0],
   [[1,'connector',60,47,0,0,null,[0,0,.21]],[null,'socket',0,0,0,0,null,[0,0,.21]]],
   '控制器线束插头','插头沿插座轴线退出，露出控制器端的针脚。针脚排列仅示意插接关系。','拔开','插回',ctx=>{
     const {T,g,cast}=ctx;
     const rect=(x,y,w,h)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>new T.Vector2(x+a*w/2,y+b*h/2));
     const face=new T.Shape(rect(0,0,62,21));
     for(const y of [-4,4])for(let n=-5;n<=5;n++){
       if(ctx.i===0)face.holes.push(new T.Path(rect(5*n,y,2.8,2.8)));
       else box(ctx,brass,2,2,7,n*5,y,5.5);
     }
     if(ctx.i===0){
       cast(g,dark,face,2,16,.18);box(ctx,steel,17,3,13,0,11,9);
       for(const s of [-1,1])box(ctx,dark,17,13,8,15*s,0,22);
     }else{
       box(ctx,dark,66,23,3,0,0,.5);
     }
     return true;
   });

 // 7350 item 7 shows a pair of hooked ends. Item 6 fixes a different part.
 for(const s of [1,-1]){
   add('undertray',7350,[625,844,s*81],[0,-1,0],[[1,'hook',14,25],[null,'seat']],
     (s>0?'左':'右')+'侧底板定位钩','定位钩挂住座下支承片。图中将钩口与支承片分开，展示两者的搭接。','脱开','挂回',ctx=>{
       if(ctx.i===0){
         box(ctx,dark,13,3,19,0,7*s,-6);
         box(ctx,dark,13,16,3,0,.5*s,3);
         box(ctx,dark,13,3,5,0,-6*s,0);
       }else box(ctx,steel,26,9,16,0,0,-7);
       return true;
     });
 }

 // The four fan stays meet the inclined radiator at local x=16.
 const x=Math.cos(.38),y=Math.sin(.38),r=129/Math.SQRT2;
 for(const v of [1,-1])for(const s of [1,-1]){
   const h=15+v*r;
   add('fan',7338,[-376+16*x-h*y,559+16*y+h*x,s*r],[x,y,0],
     [[1,'grommet',8,18,6,6],[null,'pin',7.6,11,0,7]],
     (s>0?'左':'右')+(v>0?'上':'下')+'风扇安装耳',
     '风扇支臂末端贴合散热器背面。放大后可以看到安装耳与定位柱怎样配合。','脱开','套回');
 }
 return sites;
})();

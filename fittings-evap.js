// The UK drawings show hose ends and fasteners, but no vehicle datums.
// Keep these subassemblies local. All lengths and bends here are illustrative.
window.ZXEvapFittings=(()=>{
 const rubber=0x29313e,dark=0x202935,grey=0x465467,steel=0x94a2b3;
 function build({T,g,item,mesh,solid,cast}){
   const [num,k,d,points]=item;
   const vec=p=>new T.Vector3(...p);
   function rod(a,b,r,c=grey){
     const p=vec(a),q=vec(b),mid=p.clone().lerp(q,.5),axis=q.sub(p);
     const part=mesh(g,new T.CylinderGeometry(r,r,axis.length(),24),c,...mid.toArray());
     part.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
   }
   function tab(x,y,w,h,depth,z,c=grey,r=2,hole=false){
     const s=new T.Shape(),l=x-w/2,u=x+w/2,a=y-h/2,b=y+h/2;
     s.moveTo(l+r,a);s.lineTo(u-r,a);s.quadraticCurveTo(u,a,u,a+r);
     s.lineTo(u,b-r);s.quadraticCurveTo(u,b,u-r,b);s.lineTo(l+r,b);
     s.quadraticCurveTo(l,b,l,b-r);s.lineTo(l,a+r);s.quadraticCurveTo(l,a,l+r,a);
     if(hole){
       const p=new T.Path();p.absarc(0,0,3.5,0,2*Math.PI,false);s.holes.push(p);
     }
     cast(g,c,s,z,depth,.22);
   }
   if(k==='pipe'){
     const path=new T.CatmullRomCurve3(points.map(vec));
     mesh(g,new T.TubeGeometry(path,64,d/2,22,false),rubber);
     for(const t of [0,1]){
       const p=path.getPoint(t),axis=path.getTangent(t).multiplyScalar(t===0?1:-1);
       const at=f=>p.clone().addScaledVector(axis,d*f).toArray();
       rod(at(.16),at(.41),d*.57,steel);
       rod(at(0),at(.18),d*.51,rubber);
       rod(at(-.01),at(.02),d*.34,0x111720);
     }
     if(num===14){
       rod([-24,-57,0],[-24,-74,0],7,dark);
       for(const y of [-60,-72])rod([-24,y,0],[-24,y-2,0],7.5,grey);
     }
   }else if(k==='junction'){
     rod([0,-35,0],[0,14,0],4,dark);
     for(const y of [14,-14]){
       rod([-26,y,0],[26,y,0],3.4,dark);
       for(const s of [-1,1]){
         rod([s*10,y,0],[s*17,y,0],4.35,grey);
         rod([s*22,y,0],[s*24,y,0],3.9,grey);
       }
     }
     rod([0,-24,0],[0,-27,0],4.8,grey);
   }else if(k==='valve'){
     tab(-26,0,25,35,25,-17,dark,5);
     tab(-26,22,16,18,16,-13,grey);
     tab(-26,30,18,5,19,-14,dark);
     solid(g,grey,10,8,3,36,10,-26,0);
     solid(g,dark,8,11,1,36,8,-26,0);
     for(const [x,y] of [[-48,10],[-48,-18],[-4,-18]]){
       rod([-26,y,-5],[x,y,-5],5,dark);
       const s=Math.sign(x+26);
       rod([x-s*9,y,-5],[x-s*7,y,-5],6.7,grey);
     }
   }else if(k==='valveTab'){
     tab(0,0,16,14,2.5,-2.5,grey,2,true);
     tab(-7,0,2,14,15,-17,grey,.6);
     tab(-16,0,20,14,2.5,-19.5);
   }else if(k==='can'){
     tab(0,-47,94,52,48,-24,rubber,9);
     for(const x of [-42,-35,-18,18,35,42]){
       tab(x,-47,Math.abs(x)===42?5:2,54,51,-25.5,dark,1);
     }
     for(const z of [9,-9]){
       rod([43,-34,z],[64,-34,z],3.3,dark);
       rod([47,-34,z],[51,-34,z],5,grey);
       rod([60,-34,z],[62,-34,z],3.9,grey);
       rod([64,-34,z],[64.1,-34,z],2,0x111720);
     }
   }else if(k==='carrier'){
     tab(0,-1,20,17,2.5,-2.5,grey,2,true);
     tab(0,-10,20,2,26,-26,grey,.5);
     for(const x of [-16,16])tab(x,-45,7,65,3,-27);
     for(const y of [-14,-48,-79])tab(0,y,39,7,3,-27);
     for(const y of [-18,-76])tab(0,y,34,3,24,-25,grey,.8);
     for(const y of [-16,-78])tab(0,y,12,4,5,-4,steel,1);
   }else if(k==='strap'){
     tab(0,-47,18,49,3,24,rubber);
     for(const s of [-1,1]){
       const y=-47+s*26;
       tab(0,y,18,3,20,7,rubber,.7);
       for(const x of [-9,9])rod([x,y,10],[x,y+5*s,-2],1,steel);
       rod([-9,y+5*s,-2],[9,y+5*s,-2],1,steel);
     }
   }else return false;
   // Keep the assembled coordinates in drawing space. The parent rotates
   // each group's +Z onto its extraction direction after this callback.
   if(item[7]){
     const back=new T.Quaternion().setFromEuler(new T.Euler(...item[7])).invert();
     for(const m of g.children){
       m.position.applyQuaternion(back);
       m.quaternion.premultiply(back);
     }
   }
   return true;
 }
 function site(owner,items,why,plate='7351'){
   const half=Math.PI/2;
   for(const item of items){
     const [num,k]=item;
     if(k==='valve')item[8]=0;
     if(k==='strap')item[8]=1;
     if(k==='can'){
       item[7]=[0,half,0];item[8]=1.22;
     }
     if(k==='pipe'&&plate==='7351'&&num!==6){
       const left=[1,2,8,9].includes(num);
       const yaw=half-([9,12].includes(num) ? .2 : 0);
       item[7]=num===14?[half,0,0]:[0,left?-yaw:yaw,0];
       item[8]=1;
     }
   }
   return {plate,owner,items,at:[0,0,0],axis:[0,0,1],detached:true,build,
     why:'英国版图册局部示意。'+why};
 }
 return [
   site('airbox',[
     [4,'bolt',6,12],[5,'valveTab'],[null,'valve'],
     [1,'pipe',13,[[-41,10,-5],[-60,10,-5],[-87,39,0],[-122,40,3],[-156,-11,7],[-171,-11,7]]],
     [2,'pipe',13,[[-41,-18,-5],[-61,-18,-5],[-83,-30,1],[-85,-52,4]]],
     [7,'pipe',13,[[-11,-18,-5],[11,-18,-5],[22,-28,-3],[22,-57,7]]]
   ],'1 号管从空滤盒接入电磁阀，2、7 号管通往左右两侧的补气口。4 号螺栓穿过 5 号支架的安装孔。'),
   site('crankcase',[
     [6,'pipe',17,[[-53,-31,-11],[-53,-15,-11],[-49,1,-10],[-32,15,-5],[-12,18,2],[30,16,3],[47,5,4],[49,-15,7],[48,-24,19]]]
   ],'这里只展示曲轴箱通气管的外形。图中未标出两端的连接位置。'),
   site('throttle',[
     [10,'junction'],
     [8,'pipe',8,[[-18,-14,0],[-68,-14,0],[-90,-5,0],[-109,55,5],[-108,72,5]]],
     [9,'pipe',8,[[-18,14,0],[-37,14,0],[-47,25,1],[-47,69,6]]],
     [12,'pipe',8,[[18,14,0],[37,14,0],[47,25,1],[47,69,6]]],
     [13,'pipe',8,[[18,-14,0],[68,-14,0],[90,-5,0],[107,55,5],[116,68,5]]],
     [14,'pipe',8,[[0,-28,0],[0,-41,0],[-23,-55,0],[-24,-65,0],[-24,-78,0],[-38,-116,5]]]
   ],'14 号总管接在 10 号五通管下方，另外四个接口分别接 8、9、12 和 13 号支管。两根长管位于外侧。'),
   site('tank',[[16,'screw',6,16],[15,'carrier'],[17,'can'],[18,'strap']],
     '16 号螺栓穿过 15 号支架的安装孔。18 号固定带绕过 17 号活性炭罐，两端挂在支架上。'),
   site('tank',[[11,'pipe',8,[[0,84,0],[0,45,0],[-10,26,6],[-1,11,8],[11,21,1],[8,35,-5],[-2,26,-8],[2,10,-8],[5,-45,0],[-17,-83,0]]]],
     '11 号管把油箱里的燃油蒸气引向碳罐。图中只展示软管的弯折，具体走向和罐端接口待核对。','7309')
 ];
})();

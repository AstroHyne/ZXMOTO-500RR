// The two starter ears are part of the existing teaching mesh. Plate 7375
// does not give their bolt sizes. Keep them separate from the numbered parts.
window.ZXMotorSteps=[-69,-41].map((x,i)=>({
 owner:'starter',mate:'crankcase',plate:'7375',
 at:[x,478,-40.5],axis:[0,0,-1],items:[[1,'bolt',6,20,14]],
 label:'起动电机'+(i?'后':'前')+'安装耳螺栓',
 why:'两处安装耳把起动电机固定在箱体上。螺栓沿电机轴线从右侧穿入安装耳。',
 action:'拆下',restore:'装回',hide:['starter.bolt'+i]
}));

window.ZXMotorReuse=(()=>{
 // Both halves share one drawing callout and one removal state. Keep the
 // stem bore cylindrical and taper the outside towards the spring.
 function keepers({i,T,g,item,cast}){
   if(i!==0)return false;
   const [,,bore,outer,h]=item,ri=bore/2,ro=outer/2;
   for(const turn of [Math.PI,0]){
     const half=new T.Shape();
     half.absarc(0,0,ro,.021,Math.PI-.021,false);
     half.absarc(0,0,ri,Math.PI-.021,.021,true);
     half.closePath();
     const m=cast(g,0x9da6b2,half,-h,h,.06);
     const vertices=m.geometry.attributes.position;
     for(let j=0;j<vertices.count;j++){
       const x=vertices.getX(j),y=vertices.getY(j),r=Math.hypot(x,y);
       const depth=-(vertices.getZ(j)+m.position.z)/h;
       const scale=1-.35*(r-ri)*depth/r;
       vertices.setXY(j,x*scale,y*scale);
     }
     m.geometry.computeVertexNormals();
     m.rotation.z=turn;
   }
   return true;
 }
 function separate(piece){
   if(piece.k!=='shell')return;
   const lift=piece.g.position.z-piece.home.z;
   const opening=Math.max(0,Math.min(1,(lift-1.3)/4));
   const shift=3.2*opening*opening*(3-2*opening);
   const [a,b]=piece.g.children;
   a.position.y=-shift;
   b.position.y=shift;
 }
 return site=>{
   const {owner,plate,items}=site,num=items[0][0];
   if(site.detached)return [];
   if(owner==='valves'&&plate==='7364'&&num===6){
     site.build=keepers;
     site.pose=separate;
     return [owner];
   }
   if(owner==='pistons'&&plate==='7368'&&num===2)return [owner];
   // This group includes the starter reduction and the crank's one-way gear.
   if(owner==='starter'&&plate==='7375'&&num===10)return [owner];
   return [];
 };
})();

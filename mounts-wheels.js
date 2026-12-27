// Workshop contact points in the rest pose of model-wheels.js. The rear
// hardware follows the local double-sided model, not the UK brake drawing.
window.ZXWheelReuse=site=>site.plate==='7322'&&site.owner==='frontRim'&&
  [4,9].includes(site.items[0][0])?['frontRim']:[];
window.ZXWheelSteps=(()=>{
 const out=[],rear=[697.5,315],{sin,cos,PI}=Math;
 const polar=([x,y],a,r,z)=>[x+r*cos(a),y+r*sin(a),z];

 // A short curved section represents the continuous bead. Its withdrawal
 // axis points inward across the rim, not outward like a threaded fixing.
 function bead(side,a){
   return ({T,g,mesh})=>{
     const angle=Math.atan2(sin(a),-side*cos(a)),span=.17;
     const section=[[214,1],[216,0],[224,-5.5],[227,-6],[228,-3],
       [223,1],[221,7],[218,8],[215,7],[214,4]].map(p=>new T.Vector2(...p));
     const arc=new T.LatheGeometry([...section,section[0]],18,angle+PI/2-span/2,span);
     const dx=-216*cos(angle),dy=-216*sin(angle);
     mesh(g,arc.rotateX(PI/2),0x29313e,dx,dy,0);
     for(const end of [angle-span/2,angle+span/2]){
       const face=new T.ShapeGeometry(new T.Shape(section));
       mesh(g,face.rotateX(PI/2).rotateZ(end),0x30343b,dx,dy,0);
     }
     // Slightly protruding wire ends make the bead bundle visible in section.
     for(let j=0;j<7;j++){
       const r=218.4+(j?1.45*cos(j*PI/3):0),z=3.8+(j?1.45*sin(j*PI/3):0);
       const wire=new T.TorusGeometry(r,.65,8,18,span+.002);
       mesh(g,wire.rotateZ(angle-span/2-.001),0xddd2bb,dx,dy,z);
     }
     return true;
   };
 }
 for(const s of [1,-1]){
   const side=s>0?'左':'右',a=s>0?.41:PI-.41;
   for(const front of [true,false]){
     out.push({owner:front?'frontTyre':'rearTyre',plate:front?'7322':'rear',
       at:polar(front?[-697.5,300]:rear,a,216,s*(front?44:70)),axis:[0,0,-s],
       items:[[1,'bead',216,36]],build:bead(s,a),label:side+'侧胎圈截面',
       action:'压离',restore:'复位',
       why:'胎圈沿整圈贴合轮辋。用一小段截面示意'+side+'侧胎圈向轮辋中部移动，离开胎圈座。'});
   }
   out.push({owner:'rearRim',plate:'rear',at:[...rear,100.5*s],axis:[0,0,s],
     items:[[1,'bush',24.3,32,11]],hide:[s>0?'rearSpacerL':'rearSpacerR'],
     label:'后轮'+side+'侧隔套',action:'抽出',restore:'装回',
     why:'隔套套在后轮轴上，内端靠近轮毂轴承。两侧隔套共同限定车轮的横向位置。'});
   const t=s*41*.7,b=2.3;
   out.push({owner:'rearCaliper',plate:'rear',axis:[0,0,-1],
     at:[rear[0]+76*cos(b)-t*sin(b),rear[1]+76*sin(b)+t*cos(b),-132],
     items:[[1,'bolt',8,24,14]],hide:['rearCaliper.mount'+s],
     label:'后卡钳支架连接螺栓',action:'拆下',restore:'装回',
     why:'后卡钳通过支架承受制动力。模型用两处连接点表示钳体和支架的连接。'});
 }
 for(let j=0;j<6;j++)out.push({owner:'rearDisc',plate:'rear',
   at:polar(rear,.45+PI*j/3,67,-90),axis:[0,0,-1],
   items:[[1,'bolt',8,24,16]],hide:['rearDisc.mount'+j],
   label:'后制动盘固定螺栓',action:'拆下',restore:'装回',
   why:'螺栓穿过制动盘内缘的安装孔，旋入轮毂右侧的安装座。制动盘随轮毂一起转动。'});
 return out;
})();

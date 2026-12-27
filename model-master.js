// 500RR brake controls. The front/rear master cylinders share a sectioned
// model. Passages inside the modulator illustrate a conventional two-channel
// system. Port positions, lever ratios and internal dimensions are schematic.
window.makeBrakeHardware=function({T,part,drive}){
 const V=(...a)=>new T.Vector3(...a),X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1);
 const {sin,cos,PI}=Math,tau=2*PI;
 const point=a=>Array.isArray(a)?V(...a):a;
 const mat=(color,metalness=.46,roughness=.36,extra={})=>new T.MeshStandardMaterial({color,metalness,roughness,...extra});
 const silver=mat(0xc7d1df,.72,.28),steel=mat(0x687589,.7),anodised=mat(0x384254,.64),
  dark=mat(0x202732,.42),black=mat(0x12161d,.09,.55),bronze=mat(0xc68f4c,.66,.28),
  red=mat(0xc91b20,.18),white=mat(0xf5f8ff,.1),rubber=mat(0x171e25,.04,.71);
 const transparent=(color,opacity)=>mat(color,.1,.23,{transparent:true,depthWrite:false,opacity,side:T.DoubleSide});
 const glass=transparent(0xb0d6eb,.19),shell=transparent(0xf4f7fa,.28),oil=transparent(0xf0b13a,.57);
 const group=(parent,name,p=[0,0,0],key)=>{
  const g=new T.Group();g.name=name;g.position.copy(point(p));
  g.userData.brakeKey=key||parent.userData.brakeKey;parent.add(g);return g;
 };
 function section(id){
  const g=group(part(id),id+'-brake');g.userData.brake=true;return g;
 }
 function mesh(g,geo,m,p,tag){
  const o=new T.Mesh(geo,m);o.position.copy(point(p));
  o.userData.dynamicMat=true;
  const key=tag||g.userData.brakeKey;if(key)o.userData.brakeKey=key;
  g.add(o);return o;
 }
 function box(g,p,wh,m,tag){return mesh(g,new T.BoxGeometry(...wh),m,p,tag)}
 function cylinder(g,p,axis,r,len,m,n=28,tag,top=r){
  const o=mesh(g,new T.CylinderGeometry(top,r,len,n),m,p,tag);
  o.quaternion.setFromUnitVectors(Y,axis);return o;
 }
 function sphere(g,p,r,m,tag){return mesh(g,new T.SphereGeometry(r,24,14),m,p,tag)}
 function rod(g,a,b,r,m,n=18,tag){
  const dir=point(b).clone().sub(point(a)),len=dir.length();
  return cylinder(g,point(a).clone().lerp(point(b),.5),dir.normalize(),r,len,m,n,tag);
 }
 function path(g,points,r,m,tag){
  const curve=new T.CatmullRomCurve3(points.map(point),false,'catmullrom',.35);
  return mesh(g,new T.TubeGeometry(curve,points.length*5,r,10),m,[0,0,0],tag);
 }
 function plate(g,profile,z,len,m,bevel=1,hole){
  const shape=new T.Shape(profile.map(p=>new T.Vector2(...p)));
  if(hole)shape.holes.push(new T.Path(hole.map(p=>new T.Vector2(...p))));
  const geo=new T.ExtrudeGeometry(shape,{depth:len,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3});
  return mesh(g,geo,m,[0,0,z-len/2]);
 }
 function bolt(g,p,axis,r){
  const q=point(p);
  cylinder(g,q,axis,r,.33*r,silver);
  cylinder(g,q.clone().addScaledVector(axis,.32*r),axis,.78*r,.42*r,steel,6);
  cylinder(g,q.clone().addScaledVector(axis,.54*r),axis,.36*r,.1*r,dark,6);
 }
 function spring(g,p,length,r,wire,turns,m=silver){
  const n=turns*22;
  const pts=Array.from({length:n+1},(_,i)=>V(length*i/n,r*sin(tau*turns*i/n),r*cos(tau*turns*i/n)));
  return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts),n,wire,8),m,p);
 }
 function reservoir(parent,pos,r,h,key){
  const g=group(parent,key+'Tank',pos,key);
  cylinder(g,[0,0,0],Y,r,h,shell,42);
  cylinder(g,[0,-.12*h,0],Y,r-1.5,.66*h,oil,42);
  cylinder(g,[0,-.5*h,0],Y,r,4,silver,42);
  cylinder(g,[0,.46*h,0],Y,r+1,4,anodised,42);
  const cap=new T.LatheGeometry([[0,0],[r+2,0],[r+2,5],[r+1,7],[r-3,7],[r-4,6],[0,6]].map(a=>new T.Vector2(...a)),48);
  mesh(g,cap,black,[0,h*.5,0]);
  cylinder(g,[0,.5*h+6,0],Y,r*.67,1.3,dark,38);
  for(const n of [-.3,.22]){
   const level=new T.TorusGeometry(r+.25,.7,8,40,1.65);
   const mark=mesh(g,level,steel,[0,n*h,0]);mark.rotation.x=PI/2;mark.rotation.z=-2.4;
  }
  cylinder(g,[0,-h*.5-4,0],Y,5,9,steel);
 }
 const channelColor=[0xed7115,0x157ce0];
 function fluid(index){
  const color=new T.Color(channelColor[index]);
  const m=mat(color,.13,.32,{emissive:color,emissiveIntensity:.15});
  const set=p=>{m.color.copy(color).multiplyScalar(.49+.51*p);m.emissiveIntensity=.06+p*.44};
  return {m,set};
 }

 // Local +X points from the outlet to the pushrod. Both plungers are
 // constrained to the cylinder centreline; a fixed length rod pivots
 // between the displaced lever pin and the moving end of each plunger.
 function master(parent,pos,basis,index){
  const key=index?'rearMaster':'frontMaster',c=group(parent,key+'Body',pos,key);
  c.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(...basis));
  const press=fluid(index),ax=(x,r,h,m,n)=>cylinder(c,[x,0,0],X,r,h,m,n);
  ax(-38.5,7.4,7,silver,6);ax(-33,6.8,4,bronze);
  ax(-29,13,6,anodised);ax(-26,13.6,2,silver);
  ax(30,13.5,5,anodised);ax(34,11.5,4,dark);
  const cut=1.11;
  const profile=[[9,-26],[13,-26],[13,27.5],[9,27.5],[9,-26]];
  const bore=new T.LatheGeometry(profile.map(t=>new T.Vector2(...t)),38,cut,tau-cut*2);
  mesh(c,bore,steel,[0,0,0]).rotation.z=-PI/2;
  const glassWall=new T.CylinderGeometry(12.8,12.8,53,28,1,true,-cut,cut*2);
  mesh(c,glassWall,glass,[.5,0,0]).rotation.z=-PI/2;
  const piston=group(c,key+'Piston',[9,0,0]);
  cylinder(piston,[2.9,0,0],X,8.5,14,silver);
  cylinder(piston,[-3,0,0],X,8.95,2.6,black);
  cylinder(piston,[8,0,0],X,8.95,2.6,black);
  cylinder(piston,[0,0,0],X,8.65,3,bronze);
  cylinder(piston,[11,0,0],X,6.4,4,steel);
  const chamber=ax(-14,8.75,1,transparent(channelColor[index],.44));
  const springCoil=spring(c,[-25,0,0],29,6,.75,5);
  const rodEnd=group(c,key+'Pushrod');
  const thrust=cylinder(rodEnd,[0,0,0],X,3.4,1,silver);
  ax(37,9.5,3,black);
  const dust=spring(c,[36,0,0],8,6.65,1.5,4,black);
  ax(-32,7.6,1.8,press.m);
  ax(-42,4.6,1,press.m).name=key+'Port';
  // Replenishment line from the vented reservoir enters behind the
  // pressure seal once the plunger starts its stroke.
  const sign=index?-1:1;
  cylinder(c,[4.3,sign*13.5,0],Y,4.5,8,steel);
  const nipple=V(4.3,sign*17,0).applyQuaternion(c.quaternion).add(c.position);
  let span=0;
  function update(pin,state){
   const q=pin.clone().sub(c.position).applyQuaternion(c.quaternion.clone().invert());
   const lateral=q.y*q.y+q.z*q.z;
   if(!span)span=Math.hypot(q.x-21,q.y,q.z);
   const at=q.x-Math.sqrt(span**2-lateral);
   piston.position.x=at-12;
   rodEnd.position.set(at,0,0);rodEnd.quaternion.setFromUnitVectors(X,q.clone().sub(rodEnd.position).normalize());
   thrust.scale.y=span;thrust.position.x=span*.5;
   const gap=piston.position.x-4.3+25;
   springCoil.scale.x=gap/29;
   chamber.scale.y=gap;chamber.position.x=-25+gap/2;
   chamber.material.opacity=.17+.42*state.master;
   dust.scale.x=Math.min(1,Math.max(.28,(q.x-37)/8));

   press.set(state.master);
  }
  return {update,nipple};
 }

 // Right clip-on: a low, swept lever runs parallel to the throttle grip.
 const bar=section('barR');
 const fore=V(.35,-.28,-1).normalize(),up=V().crossVectors(fore,V(-1,-.3,-.266)).normalize();
 const across=V().crossVectors(up,fore);
 const clip=group(bar,'clipOn',[-387,863.4,-120]);
 clip.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(fore,across,up));
 const handWorld=p=>p.clone().applyQuaternion(clip.quaternion).add(clip.position);
 const front=master(clip,[0,47,0],[X,Y,Z],0);
 const clamp=group(bar,'barClamp',[-396,862,-100]);
 clamp.quaternion.setFromUnitVectors(Y,V(327.5,616,0).normalize());
 const profile=[[26.2,-16],[32.5,-16],[33,-15.5],[33,15.5],[32.5,16],[26.2,16],[26.2,-16]];
 mesh(clamp,new T.LatheGeometry(profile.map(t=>new T.Vector2(...t)),48,.04,tau-.08),anodised,[0,0,0]);
 for(const offset of [-13,13]){
  const sleeve=new T.LatheGeometry([[26.3,-1],[33.15,-1],[33.15,1],[26.3,1]].map(t=>new T.Vector2(...t)),48,.04,tau-.08);
  mesh(clamp,sleeve,steel,[0,offset,0]);
 }
 box(clamp,[0,0,32],[17,20,10],anodised);
 bolt(clamp,[8.4,0,32],X,6.1);
 cylinder(clip,[46.5,0,0],X,12,65,anodised);
 cylinder(clip,[21.5,0,0],X,17.5,15,anodised);
 cylinder(clip,[56,0,0],X,24.5,34,dark);
 cylinder(clip,[39,0,0],X,23,4,black);
 cylinder(clip,[71,0,0],X,24,2.5,black);
 cylinder(clip,[76,0,0],X,21,6,black);
 box(clip,[56,0,23],[22,16,8],red).rotation.y=.17;
 box(clip,[55,0,27.3],[11,2,1],white).rotation.y=.17;
 if(window.ZXGrip&&typeof document!=='undefined'){
  const {mount}=ZXGrip.build(T);
  mount.position.x=81;mount.scale.x=1.02;
  mount.traverse(o=>{if(o.isMesh)o.userData.dynamicMat=true});
  clip.add(mount);
 }else{
  cylinder(clip,[142,0,0],X,17,122,rubber);
  cylinder(clip,[219,0,0],X,16,32,steel);
 }
 const pivot=V(58,76,0),lever=group(clip,'handLever',pivot,'handLever');
 plate(clip,[[12,2],[23,0],[25,24],[32,35],[8,35]],0,20,anodised,1.5);
 plate(clip,[[21,48],[30,47],[45,61],[64,68],[67,79],[59,84],[42,78],[24,63]],-6.5,7,anodised,1.3);
 plate(lever,[[-7,-5],[-6,-19],[5,-19],[9,-9],[20,-5],[40,-5],[65,-.7],[118,1.5],[143,5],
  [145,14],[117,11.5],[64,11],[38,9],[19,10],[-2,9],[-9,6]],0,9,silver,1.7);
 plate(lever,[[-5,-15],[-6,-29],[-3,-34],[4,-34],[7,-29],[6,-14]],0,7,steel,1);
 const handTip=sphere(lever,[144,10,0],10.4,silver);handTip.name='handLeverTip';
 cylinder(lever,[0,-29,0],Z,4.6,11,bronze).name='handLinkPin';
 cylinder(clip,pivot,Z,7.5,17,steel);bolt(clip,pivot.clone().addScaledVector(Z,8.5),Z,6.8);
 cylinder(lever,[17,1,6],Z,8,7,anodised);
 cylinder(lever,[17,1,10],Z,5.7,2,bronze,10);
 box(lever,[17,1,11.2],[6.5,1.4,.7],dark);
 const tank=V(-432,930,-181);
 reservoir(bar,tank,22,40,'frontMaster');
 path(bar,[handWorld(front.nipple),[-462,854,-149],[-459,884,-161],[-437,896,-181],[-432,904,-181]],3.9,black,'frontMaster');
 path(bar,[[-382,866,-135],[-395,906,-166],[-428,914,-181]],3.8,anodised);
 bolt(bar,[-395,906,-166],Z,4.7);
 const handPin=V(0,-29,0);
 function hand(state){
  lever.rotation.z=-.277*state.input;
  front.update(handPin.clone().applyQuaternion(lever.quaternion).add(pivot),state);
 }

 // Pedal and master. The short arm behind the pivot moves upward when
 // the toe pad descends. A clevis accommodates the small lateral motion.
 const peg=section('pegR'),outer=V(0,0,-1);
 const pedalPivot=V(245,353,-184);
 const pedal=group(peg,'footPedal',pedalPivot,'footPedal');
 const rodAxis=V(.315,-.949,0).normalize();
 const rear=master(peg,V(230,467,-184).addScaledVector(rodAxis,42),
  [rodAxis,outer.clone().cross(rodAxis),outer],1);
 plate(peg,[[100,430],[145,443],[245,394],[299,438],[359,439],[345,404],[259,339],[217,339],[105,382]],-160,14,steel,1.7,
  [[140,418],[211,389],[203,374],[132,397]]);
 for(const [x,y] of [[126,404],[246,356]])bolt(peg,[x,y,-169],outer,10);
 rod(peg,[245,353,-161],[245,353,-247],9.5,anodised);
 for(let i=0;i<9;i++)cylinder(peg,[245,353,-191-i*6],Z,14,3,steel,20);
 cylinder(peg,[245,353,-249],Z,12.6,6,anodised);
 bolt(peg,[245,353,-252],outer,7.2);

 plate(pedal,[[-153,-14],[-96,-8],[-35,3],[-14,8],[0,13],[12,5],[34,5],[41,6],[45,0],
  [41,-6],[33,-6],[11,-7],[1,-13],[-19,-12],[-93,-23],[-152,-28]],0,9,anodised,1.5,
  [[-109,-17],[-52,-7],[-23,-1],[-19,-6],[-61,-13]]);
 cylinder(pedal,[0,0,0],Z,12.2,13,silver);

 cylinder(pedal,[-150,-21,-19],Z,9.5,48,black);
 const footTip=cylinder(pedal,[-150,-21,-35],Z,10.3,4,silver);footTip.name='footPedalTip';
 for(let i=0;i<6;i++)cylinder(pedal,[-150,-21,-4-i*5],Z,10.5,3,rubber);
 cylinder(pedal,[39,0,0],Z,5,16,bronze).name='footLinkPin';
 bolt(pedal,[39,0,-8],outer,4);
 cylinder(peg,[253,394,-169],Z,9,19,anodised);
 reservoir(peg,[286,499,-181],15,32,'rearMaster');
 path(peg,[rear.nipple,[275,423,-184],[289,446,-184],[286,478,-181]],3.75,black,'rearMaster');
 rod(peg,[300,425,-157],[290,496,-160],4.5,anodised);
 rod(peg,[290,496,-160],[286,496,-175],5,steel);
 const footPin=V(39,0,0);
 function foot(state){
  pedal.rotation.z=.219*state.input;
  rear.update(footPin.clone().applyQuaternion(pedal.quaternion).add(pedalPivot),state);
 }
 hand({input:0,master:0});foot({input:0,master:0});

 // Hydraulic block seen through the right-hand cover. Inlet and dump
 // valves, the low pressure chamber and return pump are separate for
 // each line. The pump discharges UPSTREAM of its respective inlet.
 const abs=section('abs'),teal=mat(0x12a890,.18,.28,{emissive:0x034a43});
 box(abs,[95,569,-75],[112,87,49],steel);
 box(abs,[95,569,-47],[118,95,16],black);
 box(abs,[95,569,-34],[98,73,13],dark);
 cylinder(abs,[22,568,-72],X,29,37,anodised,38);
 cylinder(abs,[3,568,-72],X,28,4,silver,38);
 cylinder(abs,[0,568,-72],X,22,4,steel,38);
 for(const x of [40,95,150])box(abs,[x,569,-106],[3,91,20],silver);
 for(const y of [524,612])box(abs,[95,y,-106],[114,3,20],silver);
 for(const x of [40,150])for(const y of [524,612])bolt(abs,[x,y,-116],outer,3.7);

 function gate(parent,x,y,openMat,kind){
  const key=kind==='in'?'absIn':'absOut';
  const g=group(parent,parent.name+'-'+kind,[x,y,-110],key);
  const shutter=group(g,g.name+'-poppet');
  // Conical valve tip enters the seat horizontally. Both sides of the
  // bore stay open to view, including at zero pressure.
  for(const s of [-1,1]){
   box(g,[0,s*7.8,0],[12,2.5,11],silver);
   box(g,[.2,s*5.7,0],[5,1.8,9],steel);
   box(g,[.2,s*4.1,0],[3,1.2,8],bronze);
  }
  box(g,[-4,0,0],[3.2,14,9],anodised);
  cylinder(g,[0,0,0],Y,2.5,14,openMat);
  cylinder(g,[9.6,0,0],X,5.7,9,glass);
  for(const j of [6,8.7,11.4,14.1])cylinder(g,[j,0,0],X,5.6,1.4,bronze);
  cylinder(shutter,[4,0,0],X,1.9,15,silver);
  cylinder(shutter,[.1,0,0],X,3.8,6,dark,24,undefined,3.5);
  cylinder(shutter,[.4,0,0],X,4.1,1.4,silver);
  cylinder(shutter,[-3.3,0,0],X,2.4,1,black);
  return isOpen=>{shutter.position.x=isOpen?7:0};
 }
 function lane(name,x,index){
  const g=group(abs,name);
  const inlet=fluid(index),delivery=fluid(index),returnMat=mat(0x426467,.36);
  const pipe=(start,end,m,tag,r=2.65)=>rod(g,...[start,end].map(([a,b])=>[a,b,-110]),r,m,20,tag);
  const arrow=(a,b,y,r,m,tag)=>cylinder(g,[a,b,-113],y,r,4.3,m,12,tag,.1);
  const out=x+23;
  for(const [p,m,key] of [[x,inlet.m,'absIn'],[out,delivery.m,'absOut']]){
   cylinder(g,[p,617,-106],Y,7.3,10,silver,6,key).name=name+(p===x?'Intake':'Delivery');
   cylinder(g,[p,620,-106],Y,7.8,1.8,m,24,key);
   cylinder(g,[p,609,-106],Y,6.7,4,anodised,24,key);
   rod(g,[p,609,-106],[p,604,-110],3.1,m,22,key);
  }
  const openIn=gate(g,x,584,inlet.m,'in');
  const openOut=gate(g,out,552,delivery.m,'out');
  pipe([x,605],[x,591],inlet.m,'absIn');
  pipe([x,577],[x,568],delivery.m,'absIn');
  pipe([x,568],[out,568],delivery.m,'absOut');
  pipe([out,559],[out,605],delivery.m,'absOut');
  for(const p of [x,out])sphere(g,[p,568,-110],2.7,delivery.m,'absOut');
  // Low pressure side descends to the accumulator then goes to the
  // eccentric pump. A second gallery bypasses the closed inlet valve.
  pipe([out,545],[out,537],returnMat,'absOut');
  cylinder(g,[out,534,-110],Y,5.4,11,glass,30,'absOut');
  cylinder(g,[out,529,-110],Y,5.6,1.6,silver,30,'absOut');
  const buffer=cylinder(g,[out,536,-110],Y,4.7,2.8,steel,28,'absOut');
  pipe([out,540],[x,540],returnMat,'absPump',2.25);
  pipe([x,540],[x-10,540],returnMat,'absPump',2.25);
  pipe([x-10,540],[x-10,600],returnMat,'absPump',2.25);
  pipe([x-10,600],[x,600],returnMat,'absPump',2.25);
  for(const y of [540,600])sphere(g,[x-10,y,-110],2.25,returnMat,'absPump');
  cylinder(g,[x,537,-112],outer,9.4,6,silver,36,'absPump');
  const motor=group(g,name+'-pump',[x,537,-116],'absPump');
  cylinder(motor,[0,0,0],Z,8,2,dark,34);
  cylinder(motor,[2,0,-1.3],Z,5.2,1.5,bronze);
  cylinder(motor,[0,0,-2.3],Z,2.2,2,silver);
  cylinder(motor,[5.6,0,-2.6],Z,1.25,1.6,white);
  const indicator=cylinder(g,[x+13,530,-109],Z,2.5,5,steel,20,'absPump');
  indicator.name=name+'PumpIndicator';
  const down=V(0,-1,0),toWheel=arrow(x+10,568,X,3,white,'absIn');
  const release=arrow(out,543,down,3,white,'absOut');
  const pump=arrow(x-10,572,Y,3,white,'absPump');
  pump.name=name+'PumpArrow';release.name=name+'ReliefArrow';
  const supply=arrow(x,597,down,3,white,'absIn');
  supply.name=name+'SupplyArrow';
  const exit=arrow(out,585,Y,3,white,'absOut');
  return state=>{
   inlet.set(state.master);delivery.set(state.pressure);
   const build=state.valve==='build',dump=state.valve==='release';
   openIn(build);openOut(dump);
   motor.rotation.z=state.pumpAngle;
   indicator.material=state.pump?teal:steel;
   returnMat.color.setHex(state.pump||dump?0x0dafa7:0x426467);
   buffer.position.y=dump?532:535;
   const dir=state.flow>0?1:-1;
   toWheel.visible=supply.visible=build&&Math.abs(state.flow)>.002;
   toWheel.quaternion.setFromUnitVectors(Y,dir>0?X:V(-1,0,0));
   toWheel.position.x=x+7+9*state.flowPhase;
   supply.quaternion.setFromUnitVectors(Y,dir>0?down:Y);
   exit.visible=toWheel.visible||dump&&state.flow<-.002;
   exit.quaternion.setFromUnitVectors(Y,dump||dir<0?down:Y);
   exit.position.y=578+17*state.flowPhase;
   release.visible=dump&&state.flow<-.002;
   pump.visible=state.pump;
   pump.position.y=550+(state.pumpAngle%tau)/tau*41;
  };
 }
 const first=lane('front',57,0),second=lane('rear',110,1);
 drive(d=>{
  if(d.mode!=='brake')return;
  hand(d.brake.front);foot(d.brake.rear);
  first(d.brake.front);second(d.brake.rear);
 });
};

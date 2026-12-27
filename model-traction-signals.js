// Teaching overlay in mm. The routes and arrows represent signal flow, not
// harness routing, electrical propagation speed or a particular ECU pinout.
window.makeTractionSignals=function({T,part,drive}){
 const V=p=>new T.Vector3(...p),Y=V([0,1,0]),tau=Math.PI*2;
 const group=(parent,name)=>{
  const o=new T.Group();o.name=name;parent.add(o);return o;
 };
 const root=group(part('wiring'),'tractionSignals'),network=group(root,'signalPaths');
 root.userData.tcs=true;
 const metal=(color,metalness=.52)=>new T.MeshStandardMaterial({color,metalness,roughness:.38});
 const rubber=metal(0x172432,.08),gun=metal(0x344250),steel=metal(0xa2b1bd),bright=metal(0xd7e3eb);
 const flat=color=>new T.MeshBasicMaterial({color});
 const ignore=()=>{};
 function put(g,o,key){
  o.userData.dynamicMat=true;
  if(key)o.userData.tcsKey=key;
  else o.raycast=ignore;
  g.add(o);return o;
 }
 function mesh(g,geo,mat,p,key){
  const o=put(g,new T.Mesh(geo,mat),key);o.position.set(...p);return o;
 }
 const curve=points=>new T.CatmullRomCurve3(points.map(V),false,'catmullrom',.38);
 function pipe(g,line,r,mat,key){
  return mesh(g,new T.TubeGeometry(line,12*line.points.length,r,10),mat,[0,0,0],key);
 }
 // Match the fixed brake pickups and rotating window geometry in
 // model-calipers.js and model-wheels.js. Local +z points outboard.
 function pickup(front,color){
  const key=front?'frontSensor':'rearSensor',g=group(root,key);
  const a=front?.19:2.3,s=front?1:-1;
  g.position.set((front?-697.5:697.5)+45*Math.cos(a),(front?300:315)+45*Math.sin(a),front?64:-85);
  g.rotation.z=a;g.rotateX(front?0:Math.PI);
  function drum(x,z,r,h,m,n=32){
   const o=mesh(g,new T.CylinderGeometry(r,r,h,n),m,[x,0,z],key);
   o.rotation.x=Math.PI/2;return o;
  }
  // The pickup tip clears the tone ring surface by at least 1.1 mm.
  drum(0,16.5,5.8,14.8,rubber).name='pickupTip';
  drum(0,11.2,6,1.4,steel);drum(0,21,7.8,6.4,gun);
  drum(0,25.5,4,3,rubber);
  const plate=new T.Shape([[-4,-5],[1,-7],[16,-7],[21,-4],[20,4],[4,7],[-4,5]].map(p=>new T.Vector2(...p)));
  mesh(g,new T.ExtrudeGeometry(plate,{depth:4.5,bevelThickness:.7,bevelSize:.7,bevelSegments:3}),steel,[0,0,17.5],key);
  drum(14,22.8,5.2,.9,gun);drum(14,25,4.3,3.6,bright,6);drum(14,26.9,2.2,.35,rubber,6);
  const pulse=mesh(g,new T.TorusGeometry(5.65,1.45,10,40),flat(color),[0,0,24.65]);
  pulse.name='sensorPulse';
  // The local lead is also visible with the disc isolated.
  const exit=front?[-623,441,129]:[621,477,-142];
  g.updateMatrix();
  const inverse=g.matrix.clone().invert(),local=p=>V(p).applyMatrix4(inverse).toArray();
  const lead=curve([[0,0,26],[0,0,32],local(front?[-648,326,105]:[662,365,-124]),local(exit)]);
  const cable=pipe(g,lead,2.7,rubber,key);
  for(const z of [28,30,32])drum(0,z,3.55,1,gun);
  const port=[g.position.x,g.position.y,g.position.z+33*s];
  return {g,port,exit,update(angle,isContact=false){
   cable.visible=!isContact;
   pulse.material.color.setHex(Math.cos(44*(angle-a))>Math.cos(44*.041)?color:0x52647a);
  }};
 }
 const blue=0x1476d3,orange=0xe76b12;
 const front=pickup(true,blue),rear=pickup(false,orange);
 const arrow=new T.LatheGeometry([[0,-15],[4.4,-15],[4.4,-5],[11,-5],[0,16]].map(p=>new T.Vector2(...p)),12);
 const dummy=new T.Object3D(),tangent=V([0,0,0]);
 // Use arc length so the arrow spacing and speed are comparable on both leads.
 function route(name,points,color,input=false){
  const path=curve(points),length=path.getLength(),count=Math.max(2,Math.round(length/(input?134:115)));
  const line=flat(color),ink=flat(color);
  line.transparent=true;line.depthWrite=false;
  const trunk=pipe(network,path,input?4.2:3.6,line);trunk.name=name;
  const arrows=put(network,new T.InstancedMesh(arrow,ink,count));
  arrows.name=name+'Arrows';arrows.frustumCulled=false;
  // The two pickups sit on opposite sides of the bike. Keep both signal
  // traces readable across the tyres in the overview, leaving hardware solid.
  if(input){
   line.depthTest=false;trunk.renderOrder=4;
   ink.transparent=true;ink.depthTest=ink.depthWrite=false;arrows.renderOrder=5;
  }
  arrows.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const base=new T.Color(color),muted=new T.Color(0x93a2b1);
  function move(distance,amount){
   const strength=input?1:Math.min(1,Math.sqrt(amount));
   line.opacity=input?.74:.29+.62*strength;
   ink.color.copy(base).lerp(muted,(1-strength)*.54);
   for(let i=0;i<count;i++){
    const u=i/count+distance/length;
    const f=u-Math.floor(u);
    path.getPointAt(f,dummy.position);
    dummy.quaternion.setFromUnitVectors(Y,path.getTangentAt(f,tangent));
    dummy.scale.setScalar((.72+.36*strength)*Math.min(1,f*length/20,(1-f)*length/20));
    dummy.updateMatrix();arrows.setMatrixAt(i,dummy.matrix);
   }
   arrows.instanceMatrix.needsUpdate=true;
  }
  return {move,line};
 }
 // The two inputs terminate at the rear plug on the existing ECU.
 const frontPath=route('frontSpeed',[front.port,front.exit,[-536,702,129],[-325,857,100],
  [-70,880,90],[318,880,90],[471,846,71],[487,793,29]],blue,true);
 const rearPath=route('rearSpeed',[rear.port,rear.exit,[564,658,-135],[536,761,-80],[487,793,-29]],orange,true);
 // Outputs from the forward plug. Reuse the motor and four connector positions
 // in model-intake.js and the four coil connectors in model-engine.js.
 const plate=route('throttleCommand',[[305,735,-35],[248,661,-121],[138,599,-163],
  [-16,599,-163],[-64,623.4,-163]],0x00897f);
 const fuel=route('injectionCommand',[[305,735,0],[232,706,-12],[60,666,0],
  [-9,651,0],[-36,633,0]],0xdb4264);
 const coil=route('ignitionCommand',[[305,735,35],[231,773,48],[32,781,33],
  [-119,754,0],[-169,696,0]],0x7c47cf);
 for(const side of [-1,1]){
  for(const [path,x,y,ex,ey] of [[fuel,-36,633,-52.75,612],[coil,-169,696,-181,654]]){
   pipe(network,curve([[x,y,0],[x,y,108*side]]),2.25,path.line);
   for(const z of [36*side,108*side])
    pipe(network,curve([[x,y,z],[ex+7,ey+8,z],[ex,ey,z]]),2.25,path.line);
  }
 }
 drive(d=>{
  if(d.mode!=='tcs')return;
  const t=d.tcs,c=t[t.enabled?'on':'off'];
  network.visible=front.g.visible=t.view==='signal';
  rear.g.visible=network.visible||t.view==='sensor'||t.view==='contact';
  if(rear.g.visible)rear.update(d.rear??c.rearAngle,t.view==='contact');
  if(!network.visible)return;
  front.update(c.frontAngle);
  // Slow down the 44 real slot passages per revolution into a readable stream.
  frontPath.move(c.frontAngle*112/tau);
  rearPath.move((d.rear??c.rearAngle)*112/tau);
  const intervene=t.enabled&&c.active;
  plate.move(t.time*240,intervene?c.throttleCut:0);
  fuel.move(t.time*240,intervene?c.fuelCut:0);
  coil.move(t.time*240,intervene?c.retard/12:0);
 });
};

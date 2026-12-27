// Cutaways on the engine and radiator axes of model-engine.js. Tube routing,
// pump ratio and coolant travel are illustrative. All geometry is in mm.
window.makeCooling=function makeCooling({T,part,drive}){
 const D=ZXDrive,{PI,sin,cos}=Math,TAU=2*PI;
 const v=(...xyz)=>new T.Vector3(...xyz),X=v(1,0,0),Y=v(0,1,0),Z=v(0,0,1);
 const direction=a=>new T.Quaternion().setFromUnitVectors(Y,a);
 const around=(p,axis,t)=>p.clone().addScaledVector(axis,t);
 const curve=points=>new T.CatmullRomCurve3(points,false,'centripetal');
 function group(parent,name,center=v(),axis=Y){
  const g=new T.Group();g.name=name;g.position.copy(center);g.quaternion.copy(direction(axis));parent.add(g);return g;
 }
 function section(id){
  const g=group(part(id),id+'-cooling');g.userData.fluids='cooling';return g;
 }
 const water=section('coolant'),rad=section('radiator'),fan=section('fan');
 function mount(parent,name,obj,key,order=0){
  obj.name=name;obj.userData.dynamicMat=true;
  if(key)obj.userData.fluidKey=key;
  obj.renderOrder=order;parent.add(obj);return obj;
 }
 function put(g,name,geometry,material,point=v(),axis=Y,key,order){
  const m=mount(g,name,new T.Mesh(geometry,material),key,order);
  m.quaternion.copy(direction(axis));m.position.copy(point);return m;
 }
 function lathe(profile,sides=40){
  return new T.LatheGeometry(profile.map(pt=>new T.Vector2(...pt)),sides);
 }
 function ring(g,m,p,axis,r,thick,len,key,n=40){
  const d=Math.min(.48,.27*len,.4*thick),h=len*.5;
  const shape=lathe([[r-thick,-h],[r-d,-h],[r,d-h],[r,h-d],[r-d,h],[r-thick,h],[r-thick,-h]],n);
  return put(g,'collar',shape,m,p,axis,key);
 }
 function cylinder(g,m,p,axis,r,len,key,n=26){
  return put(g,'casting',new T.CylinderGeometry(r,r,len,n),m,p,axis,key);
 }
 function bar(g,m,a,b,r,key){
  return cylinder(g,m,a.clone().lerp(b,.5),b.clone().sub(a).normalize(),r,b.distanceTo(a),key,12);
 }
 function pipe(g,m,points,r,key){
  return put(g,'hose',new T.TubeGeometry(curve(points),32,r,10,false),m,v(),Y,key);
 }
 function box(g,m,p,w,h,d,key){
  return put(g,'frame',new T.BoxGeometry(w,h,d),m,p,Y,key);
 }
 function series(n,fn){for(let i=0;i<n;i++)fn(TAU*i/n,i)}
 function repeat(g,name,geo,material,poses){
  const batch=new T.InstancedMesh(geo,material,poses.length);
  const unit=v(1,1,1),q=new T.Quaternion(),matrix=new T.Matrix4();
  for(const [i,[position,rotation=q]] of poses.entries())batch.setMatrixAt(i,matrix.compose(position,rotation,unit));
  return mount(g,name,batch);
 }
 const metal=(color,metalness=.65,roughness=.32)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const steel=metal(0x637182),satin=metal(0xa0adbc),silver=metal(0xd3dae4,.81,.24);
 const graphite=metal(0x222f41,.42,.34),gun=metal(0x394858),rubber=metal(0x112037,.11,.53);
 const gold=metal(0xe29a38),brass=metal(0xb97228),blue=metal(0x1175b4,.36);
 const cold=new T.Color(0x0080e6),hot=new T.Color(0xf45124),bypass=new T.Color(0x8157dc);
 const fanAir=new T.Color(0x019090),wind=new T.Color(0x55bafd);
 // Two-pass glass and liquid. The narrow rim retains the cross-section from
 // oblique angles, with a clear centre to see the rotor, piston or valve.
 const vertexShader=`
  varying vec3 norm,eye;
  varying vec2 st;
  void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   eye=-p.xyz;norm=normalMatrix*normal;st=uv;
   gl_Position=projectionMatrix*p;
  }`;
 const glass=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader,fragmentShader:`
  varying vec3 norm,eye;
  void main(){
   vec3 n=normalize(norm);
   float edge=pow(1.-abs(dot(n,normalize(eye))),1.35);
   float stripe=pow(max(0.,dot(n,normalize(vec3(-.65,.42,.64)))),30.);
   vec3 color=mix(vec3(.55,.71,.85),vec3(.032,.075,.135),edge);
   gl_FragColor=vec4(mix(color,vec3(1.),stripe),.07+.62*edge+.22*stripe);
   #include <colorspace_fragment>
  }`});
 const route={main:{gain:{value:1}},rad:{gain:{value:0}},bypass:{gain:{value:1}}};
 const warmth={value:0},returnWarmth={value:0};
 function liquid(from,to,branch,opacity,vertical=false){
  const heat=color=>branch==='rad'&&color===cold?returnWarmth:warmth;
  return new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader,
   uniforms:{fromHeat:heat(from),toHeat:heat(to),fromTint:{value:from},toTint:{value:to},
     alpha:{value:opacity},amount:route[branch].gain},
   fragmentShader:`
    varying vec3 norm,eye;
    varying vec2 st;
    uniform vec3 fromTint,toTint;
    uniform float alpha,amount,fromHeat,toHeat;
    void main(){
     float edge=1.-abs(dot(normalize(norm),normalize(eye)));
     float t=smoothstep(.03,.97,${vertical?'st.y':'st.x'});
     vec3 c=mix(fromTint,toTint,t);
     c=mix(c,vec3(.57,.79,1.),.18*(1.-mix(fromHeat,toHeat,t)));
     float lit=.20+.80*sqrt(amount);
     c=mix(vec3(.45,.53,.65),c,lit);
     gl_FragColor=vec4(c*(1.-.33*edge),alpha*lit*(.71+.29*edge));
     #include <colorspace_fragment>
    }`});
 }
 const coldPipe=liquid(cold,cold,'main',.45),headPipe=liquid(hot,hot,'main',.46);
 const sleeveWater=liquid(cold,hot,'main',.29,true),ascending=liquid(cold,hot,'main',.50);
 const outPipe=liquid(hot,hot,'rad',.57),returnPipe=liquid(cold,cold,'rad',.57);
 const transfer=liquid(hot,cold,'rad',.67),shortPipe=liquid(bypass,bypass,'bypass',.61);
 const streams=[];
 // Short arrows use a common mesh and an independent phase for each branch.
 function flow(g,key,name,points,r,mat,branch,from,to=from,options={}){
  const path=curve(points),steps=Math.max(16,Math.ceil(path.getLength()/6));
  const tube=put(g,name,new T.TubeGeometry(path,steps,r*.89,12),mat,v(),Y,key,2);
  tube.userData.branch=branch;
  if(options.wall!==false)put(g,name+'-wall',new T.TubeGeometry(path,steps,r,14),glass,v(),Y,key,4);
  const count=options.count||Math.max(1,Math.round(path.getLength()/(r*4.8)));
  streams.push({path,count,branch,from,to,size:options.size||r*.82,offset:options.offset||0});
  if(options.clamps)for(const at of options.clamps){
   const p=path.getPointAt(at),dir=path.getTangentAt(at);
   ring(g,silver,p,dir,r+1.65,2.25,6,key,30);
   ring(g,gun,around(p,dir,3.5),dir,r+1.05,1.2,1.6,key,30);
  }
  return path;
 }
 // Engine jacket: a lower supply gallery, four pairs of paths around the wet
 // sides of the bores, and a common head outlet. The liners remain visible.
 const C=v(-110,383,0),engine=(x,y,z)=>v(x,y,z).applyAxisAngle(Z,.35).add(C);
 const deck=Y.clone().applyAxisAngle(Z,.35),jacket='waterJacket',pumpKey='waterPump';
 const pump=v(-149,297,-118),inlet=v(-149,297,-165);
 const lower=z=>engine(39,90,z),upper=z=>engine(-38,173,z);
 const columns=[-108,-36,36,108];
 const valve=v(-182,548,172),openAxis=v(-.70,.709,.085).normalize();
 const chamber=around(valve,openAxis,-8);
 flow(water,pumpKey,'pumpDischarge',[
   v(-144,319,-118),v(-101,318,-118),v(-64,331,-119),v(-48,372,-119),
   v(-49,410,-119),v(-69,454,-121),lower(-130),lower(-108)
 ],10.8,coldPipe,'main',cold,cold,{clamps:[.13,.79]});
 flow(water,jacket,'supplyGallery',[lower(-108),lower(0),lower(108)],9.4,coldPipe,'main',cold);
 flow(water,jacket,'headGallery',[upper(-108),upper(0),upper(108),upper(139),chamber],10.6,headPipe,'main',hot,hot,{size:7.4});
 for(const [i,z] of columns.entries()){
  const sleeve=put(water,'coolantJacket',new T.CylinderGeometry(35.25,35.25,80,48,1,true),sleeveWater,engine(0,110,z),deck,jacket,2);
  sleeve.userData.index=i;
  put(water,'liner',new T.CylinderGeometry(30.4,30.4,80,48,1,true),glass,engine(0,110,z),deck,jacket,3);
  for(const y of [70,150])ring(water,satin,engine(0,y,z),deck,35.6,5.2,2.1,jacket);
  for(const s of [-1,1]){
   const p=[lower(z)];
   for(let j=1;j<10;j++){
    const a=PI*j/10;
    p.push(engine(33.6*cos(a),90+60*j/10,z+s*33.4*sin(a)));
   }
   p.push(engine(-35,154,z+s*6),upper(z));
   flow(water,jacket,'aroundBore',p,2.55,ascending,'main',cold,hot,{count:3,size:4.7,wall:false,offset:.14*i});
  }
 }
 // Pump impeller and cutaway volute. Crank drives the primary reduction.
 const rotor=group(water,'waterPumpRotor',pump);
 const atPump=z=>around(pump,Z,z);
 ring(water,steel,pump,Z,31,3,22,pumpKey,48);
 for(const z of [-11,11]){
  ring(water,silver,atPump(z),Z,32,5,2.8,pumpKey);
  cylinder(water,glass,atPump(z),Z,28,2,pumpKey,40).renderOrder=4;
 }
 const involute=new T.Shape();
 involute.moveTo(5,2);involute.bezierCurveTo(12,1,23,6,23,13);
 involute.lineTo(24,11);involute.bezierCurveTo(22,4,14,-1,5,-.65);involute.closePath();
 const vane=new T.ExtrudeGeometry(involute,{depth:13,bevelSegments:2,bevelThickness:.33,bevelSize:.29});
 vane.translate(0,0,-6.5);
 series(7,(a,i)=>{put(rotor,'waterPumpVane',vane,i===0?gold:blue,v(),Y,pumpKey).rotation.z=a});
 cylinder(rotor,satin,v(),Z,7.8,20,pumpKey);
 cylinder(rotor,steel,v(0,0,10),Z,4.5,4,pumpKey,6);
 cylinder(rotor,steel,v(0,0,-10),Z,4.5,4,pumpKey,6);
 series(3,a=>{
  const lug=pump.clone().add(v(33*cos(a-.45),33*sin(a-.45),0));
  cylinder(water,gun,lug,Z,6,22,pumpKey);
  for(const s of [-1,1])cylinder(water,silver,around(lug,Z,12*s),Z,4.8,4,pumpKey,6);
 });
 flow(water,pumpKey,'pumpSuction',[inlet,atPump(-31),atPump(-12)],12,coldPipe,'main',cold,cold,{count:1,clamps:[.69]});
 // Wax thermostat. The fixed pushrod is reacted by the bridge. The moving
 // element retracts the poppet 6 mm from its seat while compressing the spring.
 const thermostat='thermostat',stat=group(water,'thermostat',valve,openAxis);
 const moving=group(stat,'waxElement');
 const jacketWall=lathe([[13.5,-26],[21.5,-21],[21.5,8],[20.5,10],[20.5,15],[13.5,27],[11.9,34]]);
 put(stat,'thermostatCover',jacketWall,glass,v(),Y,thermostat,4);
 ring(stat,steel,v(0,-20,0),Y,22.6,4.3,3,thermostat);
 ring(stat,silver,v(0,10,0),Y,22.6,9.2,2.4,thermostat);
 ring(stat,gun,v(0,11.6,0),Y,21.3,3,1.6,thermostat);
 ring(stat,satin,v(0,29,0),Y,15,3,3.2,thermostat);
 for(const s of [-1,1]){
  bar(stat,silver,v(16*s,10,0),v(7*s,22,0),1.35,thermostat);
  bar(stat,silver,v(7*s,22,0),v(0,22,0),1.35,thermostat);
  bar(stat,steel,v(s*11,-20,0),v(s*4,-24,0),2,thermostat);
  cylinder(stat,steel,v(22*s,9.6,0),Y,4.8,4,thermostat);
  cylinder(stat,silver,v(22*s,12.4,0),Y,3.6,2.8,thermostat,6);
 }
 cylinder(stat,silver,v(0,-24,0),Y,5.4,2,thermostat);
 cylinder(stat,silver,v(0,13,0),Y,1.8,19,thermostat);
 cylinder(moving,brass,v(0,1.4,0),Y,5.7,16,thermostat);
 cylinder(moving,gold,v(0,-6.4,0),Y,4.8,4,thermostat);
 cylinder(moving,gold,v(0,7.4,0),Y,15.6,2.8,thermostat);
 cylinder(moving,rubber,v(0,6.1,0),Y,14.8,1,thermostat);
 cylinder(moving,silver,v(0,9,0),Y,4.1,3,thermostat);
 const coil=curve(Array.from({length:121},(_,i)=>v(10.7*cos(i*TAU/24),26*i/120,10.7*sin(i*TAU/24))));
 const spring=put(stat,'returnSpring',new T.TubeGeometry(coil,144,1.03,8),silver,v(0,-20.7,0),Y,thermostat);
 // The orange annulus fills only the gap between the moving poppet and seat.
 const gap=ring(stat,outPipe,v(0,8.8,0),Y,15.8,2.9,6,thermostat);
 gap.name='thermostatGap';gap.renderOrder=2;
 const throat=put(stat,'thermostatOutlet',new T.CylinderGeometry(10.7,12.4,19,32,1,true),
   outPipe,v(0,18.4,0),Y,thermostat,2);
 for(const s of [-1,1]){
  const p=y=>v(0,y,s*8).applyQuaternion(stat.quaternion).add(valve);
  streams.push({path:curve([p(9),p(20),p(30)]),count:1,offset:s*.18,branch:'rad',from:hot,to:hot,size:2.5});
 }
 const sidePort=v(18,-8,4).applyQuaternion(stat.quaternion).add(valve);
 flow(water,'bypass','bypassHose',[
  sidePort,v(-136,541,185),v(-82,483,195),v(-44,417,193),v(-34,328,184),
  v(-69,276,143),v(-111,260,44),v(-129,258,-104),v(-143,269,-152),inlet
 ],9,shortPipe,'bypass',bypass,bypass,{clamps:[.051,.92]});
 // Sloped radiator. One hot side tank supplies the parallel channels,
 // the opposite side tank collects the cooled flow and feeds the pump.
 const radOrigin=v(-376,559,0),R=(x,y,z)=>v(x,y,z).applyAxisAngle(Z,.38).add(radOrigin);
 const head=R(0,98,165),foot=R(0,-102,-165);
 // The isolated jacket view omits the radiator and its long hoses together.
 const hoses=group(water,'radiatorHoses');
 flow(hoses,'coolant','radiatorInlet',[
  around(valve,openAxis,28),v(-233,602,178),v(-271,636,181),v(-318,690,177),v(-362,681,173),head
 ],12.4,outPipe,'rad',hot,hot,{clamps:[.075,.84]});
 flow(hoses,'coolant','radiatorOutlet',[
  foot,v(-289,455,-167),v(-246,401,-167),v(-221,321,-166),v(-191,300,-165),inlet
 ],12.4,returnPipe,'rad',cold,cold,{clamps:[.15,.86]});
 const frame=group(rad,'radiatorFrame',radOrigin);frame.rotation.z=.38;
 for(const s of [-1,1]){
  box(frame,glass,v(0,0,s*165),37,273,29).renderOrder=4;
  box(frame,steel,v(0,129*s,0),35,10,326);
  for(const t of [-1,1]){
   box(frame,satin,v(0,129*t,s*165),39,14,32);
   box(frame,gun,v(2,132*s,t*121),23,25,21);
   cylinder(frame,rubber,v(2,138*s,t*121),X,11,26);
   cylinder(frame,silver,v(2,138*s,t*121),X,6,31,undefined,6);
  }
 }
 // Thin translucent cross fins leave the coolant visible as it cools.
 const aluminum=new T.MeshStandardMaterial({color:0x606f85,metalness:.45,roughness:.35,transparent:true,depthWrite:false,opacity:.53});
 repeat(frame,'fins',new T.BoxGeometry(23,1.32,305),aluminum,
  Array.from({length:40},(_,i)=>[v(0,(i-19.5)*6.25,0)]));
 repeat(frame,'stays',new T.BoxGeometry(2,247,2.3),steel,
  Array.from({length:11},(_,i)=>[v(-13.8,0,(i-5)*30)]));
 cylinder(frame,satin,v(0,142,-165),Y,15,24,undefined,14);
 cylinder(frame,steel,v(0,154,-165),Y,23,8,undefined,16);
 cylinder(frame,gold,v(0,159,-165),Y,16,3,undefined,16);
 const bottle=group(rad,'expansionTank',v(-314,560,-188));bottle.rotation.z=.24;
 const profile=new T.Shape();
 profile.moveTo(-19,-55);profile.lineTo(19,-55);profile.lineTo(19,42);
 profile.lineTo(8,54);profile.lineTo(-8,54);profile.lineTo(-19,42);profile.closePath();
 const shell=new T.ExtrudeGeometry(profile,{depth:14,bevelSegments:5,bevelThickness:7,bevelSize:7});
 shell.translate(0,0,-7);
 put(bottle,'reservoirWall',shell,glass,v(),Y,undefined,4);
 const reservoir=new T.MeshStandardMaterial({color:0x51b8e4,transparent:true,opacity:.45,depthWrite:false});
 box(bottle,reservoir,v(0,-24,0),48,72,24);
 for(const y of [-22,15])for(const s of [-1,1])box(bottle,steel,v(0,y,s*14),25,2,1);
 cylinder(bottle,gun,v(0,66,0),Y,14,12,undefined,12);
 pipe(rad,rubber,[v(-336,609,-183),v(-363,644,-184),v(-385,698,-170),R(0,149,-165)],4.1);
 flow(rad,'radiator','hotTank',[head,R(0,0,165),R(0,-102,165)],11,outPipe,'rad',hot,hot,{wall:false});
 flow(rad,'radiator','coldTank',[R(0,98,-165),R(0,0,-165),foot],11,returnPipe,'rad',cold,cold,{wall:false});
 for(let i=0;i<5;i++){
  const y=98-i*50;
  flow(rad,'radiator','radiatorChannel',[R(0,y,165),R(0,y,0),R(0,y,-165)],5.4,transfer,'rad',hot,cold,
   {count:5,size:6.5,offset:i*.027,wall:false});
 }
 // Puller fan behind radiator. Rotor and fixed stays are separate so the
 // motor and its four attachments remain stationary while the blades turn.
 const shroud=group(fan,'fanFrame',radOrigin);shroud.rotation.z=.38;
 const blades=group(shroud,'fanRotor',v(36,15,0));
 const center=v(36,15,0);
 ring(shroud,graphite,center,X,91,4.6,29,undefined,64);
 ring(shroud,gun,v(50,15,0),X,92,6,3.6,undefined,64);
 cylinder(shroud,rubber,v(42,15,0),X,29,44);
 cylinder(shroud,gun,v(65,15,0),X,22,8);
 const lamp=metal(0x728099,.2);
 cylinder(shroud,lamp,v(69.5,15,0),X,14,2);
 const blade=new T.Shape();
 blade.moveTo(19,-7);blade.bezierCurveTo(40,-8,60,3,80,21);
 blade.lineTo(70,45);blade.bezierCurveTo(56,25,33,12,15,10);blade.closePath();
 const airfoil=new T.ExtrudeGeometry(blade,{depth:2.9,bevelSegments:2,bevelThickness:.7,bevelSize:.6});
 airfoil.rotateX(.26);airfoil.translate(0,0,-6);
 series(8,(a,i)=>{
  put(blades,'fanBlade',airfoil,i?graphite:blue).rotation.set(a,PI/2,0);
 });
 series(4,a=>{
  const c=cos(a+PI/4),s=sin(a+PI/4),q=v(55,15+88*c,88*s);
  bar(shroud,graphite,v(55,15+22*c,22*s),q,4.6);
  bar(shroud,gun,q,v(8,129*Math.sign(c),120*Math.sign(s)),5.3);
  cylinder(shroud,satin,q,X,5,13,undefined,6);
 });
 series(6,(a,i)=>{
  const p=x=>R(x,15+56*cos(a),56*sin(a));
  streams.push({path:curve([p(-107),p(0),p(130)]),count:3,offset:.19*i,
    branch:'fan',from:fanAir,to:fanAir,size:6.4});
 });
 // Road airflow continues through the outer part of the core with the fan off.
 for(const z of [-117,117])for(const y of [-80,0,80]){
  const p=x=>R(x,y,z);
  streams.push({path:curve([p(-105),p(0),p(80)]),count:2,offset:y/410+z/520,
   branch:'wind',from:wind,to:wind,size:6.25});
 }
 // One instanced arrow batch per route. All phase values are supplied by
 // the simulation, so pause, speed changes and replay have no clock drift.
 const marker=lathe([[0,-1.56],[.32,-1.56],[.32,.10],[.89,.10],[0,1.60]],12);
 const airMarker=lathe([[0,-3.3],[.22,-3.3],[.22,.94],[.72,.94],[0,2.95]],10);
 const pos=v(),axis=v(),scale=v(),quaternion=new T.Quaternion(),matrix=new T.Matrix4(),tint=new T.Color();
 function batch(parent,branch){
  const flows=streams.filter(s=>s.branch===branch),total=flows.reduce((n,s)=>n+s.count,0);
  const air=branch==='fan'||branch==='wind';
  const arrows=new T.InstancedMesh(air?airMarker:marker,new T.MeshBasicMaterial({transparent:true,depthWrite:false}),total);
  arrows.visible=false;arrows.frustumCulled=false;arrows.raycast=()=>{};
  arrows.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mount(parent,branch+'Arrows',arrows,undefined,3);
  for(const s of flows)s.rate=235/Math.max(56,s.path.getLength());
  return (phase,amount)=>{
   arrows.visible=amount>0;
   arrows.count=arrows.visible?total:0;
   if(!arrows.visible)return;
   const gain=.62+.38*Math.sqrt(amount);
   arrows.material.opacity=gain*(air?.82:1);
   let index=0;
   for(const {path,count,rate,size,offset,from,to} of flows){
    const shift=offset+phase*rate;
    for(let i=0;i<count;i++){
     const u=shift+i/count,t=u-Math.floor(u);
     path.getPointAt(t,pos);path.getTangentAt(t,axis);
     quaternion.setFromUnitVectors(Y,axis);
     scale.setScalar(size*gain*Math.min(1,t*count*5,(1-t)*count*5));
     arrows.setMatrixAt(index,matrix.compose(pos,quaternion,scale));
     arrows.setColorAt(index++,tint.copy(from).lerp(to,t));
    }
   }
   arrows.instanceMatrix.needsUpdate=arrows.instanceColor.needsUpdate=true;
  };
 }
 const mainFlow=batch(water,'main'),radFlow=batch(rad,'rad'),bypassFlow=batch(water,'bypass');
 const fanFlow=batch(fan,'fan'),windFlow=batch(rad,'wind');
 drive(d=>{
  if(d.mode!=='cooling')return;
  const h=d.thermal,open=h.opening;
  hoses.visible=d.fluidView!=='coolJacket';
  warmth.value=T.MathUtils.clamp((h.temp-20)/80,0,1);
  returnWarmth.value=T.MathUtils.clamp((h.returnTemp-20)/80,0,1);
  route.rad.gain.value=open;route.bypass.gain.value=1-open;
  moving.position.y=-6*open;spring.scale.y=(26-6*open)/26;
  gap.visible=throat.visible=open>0;
  gap.scale.y=open;gap.position.y=8.8-3*open;
  rotor.rotation.z=-d.crank/D.primary;
  blades.rotation.x=h.fanAngle;
  lamp.color.setHex(h.fan?0x08cedc:0x728099);
  mainFlow(h.waterPhase,1);radFlow(h.radiatorPhase,open);bypassFlow(h.bypassPhase,1-open);
  fanFlow(h.fanAngle/TAU,h.fan?1:0);
  windFlow(h.windPhase,h.wind>0?h.wind/2:0);
 });
};

// Sectioned version of the four intake runners, port injectors and airbox.
// Same head outlets and fuel rail as the enclosed parts in model-engine.js.
window.makeIntakeFlow=function({T,part,drive}){
 const D=ZXDrive,A=ZXAir,V=(...p)=>new T.Vector3(...p),Y=V(0,1,0),pi=Math.PI;
 const material=(color,metalness=.42,roughness=.37,props={})=>new T.MeshStandardMaterial({color,metalness,roughness,...props});
 const steel=material(0x8995a5,.7),alloy=material(0xc1cbd5,.74,.28),gun=material(0x374151),dark=material(0x182434,.18),rubber=material(0x172531,.06,.61);
 const brass=material(0xe99e3a,.62,.25),trim=material(0x157896),ceramic=material(0xbe3327),paper=material(0xe7b36a,.05,.72,{side:T.DoubleSide});
 const shell=material(0x84bed8,.05,.19,{transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide});
 const duct=material(0x539fcd,.04,.21,{transparent:true,opacity:.21,depthWrite:false,side:T.DoubleSide});
 const cold=new T.MeshBasicMaterial({color:0x0b92e2}),mint=new T.MeshBasicMaterial({color:0x15aba5});
 const gold=new T.MeshBasicMaterial({color:0xff8812});
 const ducts=[],stacks=[],nozzles=[],runners=[];

 function group(parent,name,position=[0,0,0]){
  const g=new T.Group();g.name=name;g.position.set(...position);parent.add(g);return g;
 }
 const plenum=group(part('airbox'),'cutawayFilter'),bank=group(part('throttle'),'cutawayManifold');
 plenum.userData.breathing=bank.userData.breathing=true;
 function put(parent,geo,mat,xyz=[0,0,0],name=''){
  const o=new T.Mesh(geo,mat);o.position.set(...xyz);o.name=name;
  o.userData.dynamicMat=true;parent.add(o);return o;
 }
 function block(g,p,dim,m){return put(g,new T.BoxGeometry(...dim),m,p)}
 function rod(g,m,a,b,r,ends=r,n=24){
  const start=V(...a),diff=V(...b).sub(start);
  const o=put(g,new T.CylinderGeometry(ends,r,diff.length(),n),m,start.addScaledVector(diff,.5).toArray());
  o.quaternion.setFromUnitVectors(Y,diff.normalize());return o;
 }
 function lathe(g,m,coords,p=[0,0,0]){
  return put(g,new T.LatheGeometry(coords.map(x=>new T.Vector2(...x)),44),m,p);
 }
 function collar(g,m,y,r,w,t){
  return lathe(g,m,[[r-t,y-w/2],[r-.33,y-w/2],[r,y-w/2+.35],[r,y+w/2-.35],[r-.33,y+w/2],[r-t,y+w/2],[r-t,y-w/2]]);
 }
 const path=vs=>new T.CatmullRomCurve3(vs.map(p=>V(...p)),false,'catmullrom',.44);
 function pipe(g,shape,r,m){
  const tube=put(g,new T.TubeGeometry(shape,30,r,18,false),m);
  tube.renderOrder=3;return tube;
 }
 function outline(g,corners,r,m){
  const loop=new T.CatmullRomCurve3(corners.map(p=>V(...p)),true,'catmullrom',.04);
  put(g,new T.TubeGeometry(loop,64,r,8,true),m);
 }
 // Thin injection cloud with deterministic droplet positions for reverse scrubbing.
 const small=new T.SphereGeometry(1,6,5),trail=new T.LatheGeometry([[0,-7],[1.8,-6],[1.8,1],[4,1],[0,8]].map(t=>new T.Vector2(...t)),10);
 const tmp=new T.Object3D(),v=V(),tangent=V();
 function particles(g,name,geo,mat,n){
  const batch=new T.InstancedMesh(geo,mat,n);batch.frustumCulled=false;batch.name=name;
  batch.raycast=()=>{};batch.userData.dynamicMat=true;batch.renderOrder=2;g.add(batch);return batch;
 }
 function set(o,i,size){
  tmp.scale.setScalar(size);tmp.updateMatrix();o.setMatrixAt(i,tmp.matrix);
 }
 function arrows(g,curve,mat,count,size,i=-1){
  const obj=particles(g,'airflow',trail,mat,count);
  ducts.push({curve,obj,size,i,count});
 }
 // Filter box with a pleated paper cartridge. Sidewalls are translucent so the
 // clean plenum, flared bell mouths and streamlines remain visible when orbiting.
 const corners=[[-111,-117],[-100,-143],[60,-143],[104,-97],[104,97],[60,143],[-100,143],[-111,117]];
 const frame=(y,s=1)=>corners.map(([x,z])=>[x*s,y,z*s]);
 function wall(a,b,m){
  const pts=[];
  for(let i=0;i<8;i++){const j=(i+1)%8;pts.push(...a[i],...a[j],...b[j],...a[i],...b[j],...b[i])}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.computeVertexNormals();
  const face=put(plenum,geo,m);face.renderOrder=4;
 }
 wall(frame(651,.95),frame(704),shell);wall(frame(712),frame(754,.86),shell);
 for(const [y,r,m,s] of [[651,2.5,gun,.95],[701,3.2,gun,1],[713,3.3,dark,1],[754,2.2,steel,.86]])outline(plenum,frame(y,s),r,m);
 const ribs=material(0x354051,.28,.38,{transparent:true,opacity:.62,depthWrite:false});
 for(const [x,z] of [[-109,-113],[-109,113],[59,141],[59,-141],[102,-91],[102,91]]){
  rod(plenum,ribs,[x*.95,652,z*.95],[x,702,z],2);
  rod(plenum,ribs,[x,712,z],[x*.86,754,z*.86],1.8);
 }
 for(const sign of [-1,1]){
  for(let j=0;j<3;j++)rod(plenum,steel,[-84,753,sign*(17+32*j)],[80,753,sign*(17+32*j)],1.2);
 }
 const folds=[],steps=45;
 for(let j=0;j<=steps;j++){
  const x=-102+j*197/steps,h=704+(j%2)*9,w=134-Math.max(0,x-55);
  folds.push(x,h,-w,x,h,w);
 }
 const filter=new T.BufferGeometry(),idx=[];
 for(let j=0;j<steps*2;j+=2)idx.push(j,j+1,j+2,j+1,j+3,j+2);
 filter.setAttribute('position',new T.Float32BufferAttribute(folds,3));filter.setIndex(idx);filter.computeVertexNormals();
 const pleats=put(plenum,filter.toNonIndexed(),paper,[0,0,0],'paperElement');pleats.geometry.computeVertexNormals();filter.dispose();
 for(const s of [-1,1])for(const x of [-90,49]){
  block(plenum,[x,708,144*s],[11,22,6],steel);rod(plenum,alloy,[x,717,144*s],[x,721,144*s],4,4,6);
 }
 for(let j=1;j<steps;j+=2){
  const x=-102+j*197/steps,w=134-Math.max(0,x-55);
  rod(plenum,brass,[x,713,-w],[x,713,w],.62,.62,6);
 }
 const snorkel=path([[-251,777,0],[-190,775,0],[-153,759,0],[-105,745,0],[-64,740,0]]);
 pipe(plenum,snorkel,22,shell);
 for(const x of [-245,-234,-223,-212,-201]){
  const ring=collar(plenum,x===-245?gun:steel,0,24,x===-245?6:2,2);
  ring.rotation.z=-pi/2;ring.position.set(x,777+.027*(-245-x),0);
 }
 arrows(plenum,snorkel,cold,5,1.6);
 // Inlet X,Y = engine local (66,183), same inclination as the four bores.
 const E=(x,y,z)=>[-110+x*Math.cos(.35)-y*Math.sin(.35),383+x*Math.sin(.35)+y*Math.cos(.35),z];
 const [px,py]=E(66,183,0),dx=-61-px,dy=654-py,L=Math.hypot(dx,dy),az=-Math.atan2(dx,dy);
 const along=(x,y,z)=>[px+x*Math.cos(az)-y*Math.sin(az),py+x*Math.sin(az)+y*Math.cos(az),z];
 const axle=L*.60,common=group(bank,'rail');
 const mist=new T.MeshBasicMaterial({color:0xffae32,transparent:true,opacity:.25,depthWrite:false,side:T.DoubleSide});
 const draft=new T.MeshBasicMaterial({color:0x1688ea,transparent:true,depthWrite:false,opacity:.145});

 for(const [i,z] of [-108,-36,36,108].entries()){
  const unit=group(bank,'inlet-'+(4-i));runners.push(unit);
  const g=group(unit,'runner-'+(4-i),[px,py,z]);g.rotation.z=az;g.userData.index=i;
  const air=path([[-83,743,0],[-39,739,z*.78],[-32,721,z],[-32,704,z],[-42,685,z],along(0,L+15,z)]);
  arrows(plenum,air,cold,6,1.24,i);
  const plume=pipe(plenum,air,9.5,draft);
  plume.raycast=()=>{};ducts[ducts.length-1].plume=plume;
  const sleeve=put(g,new T.CylinderGeometry(18.7,18.7,L,42,1,true),duct,[0,L/2,0]);sleeve.renderOrder=3;
  for(const [y,r,m,w] of [[2.8,21,gun,5],[10,21.4,steel,2],[39,20,steel,1.8],[70,20,steel,1.8],[79,21,gun,4],[83,21,steel,2]]){
   collar(g,m,y,r,w,r-17.7);
  }
  lathe(g,alloy,[[17.9,L-4],[18,L+4],[20,L+9],[24,L+12],[27,L+13],[27,L+15],[24,L+15],[20,L+13],[17,L+8],[16.8,L-4],[17.9,L-4]]);
  const plate=group(g,'butterfly-'+(4-i),[0,axle,0]);stacks.push(plate);
  rod(plate,brass,[0,-.88,0],[0,.88,0],17.4,17.4,48);
  rod(plate,steel,[0,0,-20],[0,0,20],2.6);
  for(const u of [-8,8])rod(plate,alloy,[0,-3,u],[0,3,u],2,2,8);
  // The spindle is across Z. Place the two arrows on opposite sides of the disk.
  for(const s of [-1,1]){
   rod(g,gun,[0,axle,17*s],[0,axle,23*s],5.1);
   const fork=path([E(66,183,z),E(52,182,z+11*s),E(36,177,z+20*s),E(23.5,165,z+21*s)]);
   pipe(unit,fork,7.5,duct);
  }
  // Injector ring, solenoid, red connector, tip and twin-jet port spray.
  const start=along(13,24,z),stop=[-31,603,z],mix=t=>start.map((a,k)=>a+(stop[k]-a)*t);
  rod(unit,gun,mix(.02),mix(.35),7.7);
  rod(unit,alloy,mix(-.075),mix(.02),3.5,5.1);
  rod(unit,brass,mix(.14),mix(.24),8.5);
  rod(unit,ceramic,mix(.34),mix(.79),9.1);
  rod(unit,gun,mix(.76),mix(.98),8.7);
  block(unit,mix(.61).map((v,j)=>v+(j===1?7:0)),[16,15,13],dark);
  const glow=material(0xfe9123,.3,.27);
  rod(unit,glow,mix(.33),mix(.42),9.4);
  const spray=particles(unit,'fuel-'+(4-i),small,gold,54);
  const tip=V(...mix(-.075)),end=V(...E(45,180,z));
  const cones=[];
  for(const s of [-1,1]){
   const target=end.clone();target.z+=s*10;
   const jet=rod(unit,mist,tip.toArray(),target.toArray(),.55,4.4);
   jet.renderOrder=3;jet.raycast=()=>{};cones.push(jet);
  }
  const stub=group(unit,'fuelStub');
  rod(stub,steel,[-31,603,z-25],[-31,603,z+25],8);
  for(const s of [-1,1])rod(stub,gun,[-31,603,z+s*21],[-31,603,z+s*24],8.6);
  rod(stub,gun,[-31,603,z-4],[-31,603,z+4],10,10,12);
  nozzles.push({spray,tip,end,glow,cones,stub});
  for(const sign of [-1,1]){
   const segments=particles(g,'stream-'+(4-i),trail,cold,4);
   const charge=particles(g,'mixture-'+(4-i),trail,mint,2);
   stacks[stacks.length-1].userData[sign<0?'left':'right']={segments,charge};
  }
 }
 const spindle=along(0,axle,0);
 for(const z of [-144,-72,0,72,144]){
  rod(common,steel,[spindle[0],spindle[1],z-16],[spindle[0],spindle[1],z+16],3.8);
 }
 block(common,[spindle[0],spindle[1],-163],[34,36,28],gun);
 rod(common,dark,[spindle[0],spindle[1],-177],[spindle[0],spindle[1],-182],16);
 rod(common,steel,[-31,603,-130],[-31,603,130],8,8,32);
 for(const z of [-124,-108,-36,36,108,124]){
  rod(common,gun,[-31,603,z-4],[-31,603,z+4],10,10,12);
 }
 for(const z of [-126,126])rod(common,brass,[-31,603,z-3],[-31,603,z+3],10);
 const wrap=x=>x-Math.floor(x);
 drive(d=>{
  const tcs=d.mode==='tcs';
  if(d.mode!=='flow'&&!(tcs&&['throttle','engine','signal'].includes(d.tcs.view)))return;
  const a=A.area(d.butterfly),rotation=d.crank/D.tau;
  const isolated=tcs?d.tcs.view==='throttle':d.airView==='port';
  common.visible=!isolated;
  const scale=.64+.5*Math.sqrt(a);
  for(const {obj,curve,count,i,size,plume} of ducts){
   const lift=i<0?1:D.lift(D.cycle(d,i),true);
   obj.visible=i<0||lift>.001;
   if(plume)plume.visible=obj.visible;
   if(!obj.visible)continue;
   for(let n=0;n<count;n++){
    const t=wrap((n+rotation*(i<0?5:12))/count);
    curve.getPointAt(t,tmp.position);curve.getTangentAt(t,tangent);
    tmp.quaternion.setFromUnitVectors(Y,tangent);
    set(obj,n,size*scale*Math.min(1,12*t,12*(1-t),lift*4));
   }
   obj.instanceMatrix.needsUpdate=true;
  }
  for(const [i,plate] of stacks.entries()){
   const phase=D.cycle(d,i),lift=D.lift(phase,true),theta=d.butterfly*pi/2;
   plate.rotation.z=theta;
   const {tip,end,spray,glow,cones,stub}=nozzles[i];
   const skip=tcs&&ZXTCS.skip(d,i),fuel=!skip&&A.injecting(d,phase);
   runners[i].visible=!isolated||i===4-d.cylinder;
   stub.visible=isolated;
   for(const jet of cones)jet.visible=fuel;
   spray.visible=fuel;
   glow.emissive.setHex(fuel?0xff7406:0x1c0b00);
   if(fuel){
    tmp.quaternion.identity();
    for(let k=0;k<spray.count;k++){
     const t=wrap(k*.61803+(phase-A.start)/19),angle=k*2.4;
     v.lerpVectors(tip,end,t);
     v.x+=t*Math.sin(angle)*1.7;v.y+=t*Math.cos(angle)*3;
     v.z+=t*((k%2?1:-1)*10+Math.sin(2.3*angle)*3);
     tmp.position.copy(v);set(spray,k,(.42+.56*wrap(.754*k))*Math.min(1,(1-t)*6));
    }
    spray.instanceMatrix.needsUpdate=true;
   }
   for(const sign of [-1,1]){
    const {segments,charge}=plate.userData[sign<0?'left':'right'];
    // A skipped port pulse still admits air through the moving butterfly.
    charge.material=(skip||(tcs&&phase<A.start))?cold:mint;
    segments.visible=charge.visible=lift>.001;
    if(!segments.visible)continue;
    tmp.quaternion.setFromAxisAngle(V(0,0,1),pi);
    for(let j=0;j<4;j++){
     const t=wrap((j+phase/48)/4);
     const y=L+14-t*(L-13);
     const margin=(18.6-17.4*Math.cos(theta))*.5;
     const near=Math.max(0,1-Math.abs(y-axle-17.4*sign*Math.sin(theta))/21);
     const gap=8+near*(10.6-margin);
     tmp.position.set(sign*gap,y,1.2*sign);
     set(segments,j,scale*Math.min(1,lift*4,.25*margin+1-near));
    }
    segments.instanceMatrix.needsUpdate=true;
    for(let j=0;j<2;j++){
     const t=wrap((j+phase/38)/2);
     tmp.position.set(4-14*t,28-35*t,sign*(5+t*5));
     tmp.quaternion.setFromAxisAngle(V(0,0,1),pi-.48);
     set(charge,j,.69*scale*Math.min(1,lift*4));
    }
    charge.instanceMatrix.needsUpdate=true;
   }
  }
 });
};

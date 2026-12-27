// ZXMOTO brake lesson, coordinates in mm. The model faces -X. Compression
// and rear wheel droop are inputs in the frame coordinate system. Solve the
// vehicle pitch so both tyre contact patches remain on the same road.
window.makeBrakeRig=function({T,registry}){
 const V=(...a)=>new T.Vector3(...a);
 const group=id=>registry.get(id).group;
 const F=V(-697.5,300,0),R=V(697.5,315,0),pivot=V(125,426,0);
 const forkDir=V(327.5,616,0).normalize();
 const top=V(183,627,0),lower=V(355,452,0);
 const shockDir=lower.clone().sub(top),shockLength=shockDir.length();
 shockDir.normalize();
 const arm=R.clone().sub(pivot),armLengthSq=arm.lengthSq();
 const baseArm=Math.atan2(arm.y,arm.x),baseShock=Math.atan2(shockDir.y,shockDir.x);
 const sliders=['forkL','forkR'].map(id=>group(id).getObjectByName('forkSlider'));
 const shaft=group('shock').getObjectByName('shockRod');
 const coil=group('shock').getObjectByName('shockSpring');
 // Translate each ring of wire along the rod in proportion to its distance
 // from the upper seat. The helix changes pitch without scaling the wire.
 const geometry=coil.children[0].geometry,position=geometry.attributes.position;
 const steps=coil.userData.springSteps,stride=position.count/(steps+1);
 const rest=position.array.slice();
 position.setUsage(T.DynamicDrawUsage);
 let travel=0;
 function strut(distance){
  if(distance===travel)return;
  travel=distance;
  shaft.position.copy(shockDir).multiplyScalar(distance);
  for(let i=0,n=0;i<=steps;i++){
   const shift=distance*i/steps,dx=shift*shockDir.x,dy=shift*shockDir.y;
   for(let j=0;j<stride;j++,n+=3){
    position.array[n]=rest[n]+dx;
    position.array[n+1]=rest[n+1]+dy;
   }
  }
  position.needsUpdate=true;
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
 }
 const body=new T.Matrix4(),frontFoot=new T.Matrix4(),swing=new T.Matrix4();
 const frontWheel=new T.Matrix4(),rearWheel=new T.Matrix4(),damper=new T.Matrix4();
 const world=new T.Matrix4();
 const transforms={
  frontRim:frontWheel,frontTyre:frontWheel,frontDiscL:frontWheel,frontDiscR:frontWheel,
  rearRim:rearWheel,rearTyre:rearWheel,rearDisc:rearWheel,
  frontAxle:frontFoot,fender:frontFoot,frontCaliperL:frontFoot,frontCaliperR:frontFoot,
  swingarm:swing,rearAxle:swing,rearCaliper:swing,shock:damper,lines:world
 };
 const members=Array.from(registry,([id,{group}])=>({group,map:transforms[id]||body,auto:group.matrixAutoUpdate}));
 const front=V(),rear=V(),lo=V(),hi=V();
 let engaged=false,spinning=false,pitch=0;
 const frontParts=members.filter(item=>item.map===frontWheel);
 // Rigid transform mapping anchor a to world point (x,y) while rotating by z.
 function place(m,z,a,x,y){
  const c=Math.cos(z),s=Math.sin(z);
  m.set(c,-s,0,x-c*a.x+s*a.y,s,c,0,y-s*a.x-c*a.y,0,0,1,0,0,0,0,1);
 }
 function update(d){
  if(d.mode!=='brake'){
   if(!engaged){
    if(d.mode==='tcs'){
     place(frontWheel,ZXTCS.lane(d.tcs).frontAngle,F,F.x,F.y);
     for(const {group} of frontParts){
      group.matrixAutoUpdate=false;group.matrix.copy(frontWheel);group.matrixWorldNeedsUpdate=true;
     }
     spinning=true;
    }else if(spinning){
     for(const {group,auto} of frontParts){group.matrixAutoUpdate=auto;group.updateMatrix()}
     spinning=false;
    }
    return;
   }
   engaged=spinning=false;pitch=0;
   for(const node of sliders)node.position.set(0,0,0);
   strut(0);
   // The workshop has already populated the normal disassembly transforms.
   for(const {group,auto} of members){
    group.matrixAutoUpdate=auto;group.updateMatrix();
   }
   if(d.mode==='tcs')update(d);
   return;
  }
  const b=d.brake;
  engaged=true;
  front.copy(F).addScaledVector(forkDir,b.fork);
  const y=arm.y-b.extension;
  const x=Math.sqrt(armLengthSq-y*y);
  rear.set(pivot.x+x,pivot.y+y,0);
  const armTurn=Math.atan2(y,x)-baseArm;
  // Rotate the line between the axles until its vertical component is
  // the difference in tyre radii. Keep its midpoint centred in the viewer.
  const dx=rear.x-front.x,dy=rear.y-front.y,rise=R.y-F.y;
  const half=Math.sqrt(dx*dx+dy*dy-rise*rise)/2;
  pitch=Math.atan2(rise,2*half)-Math.atan2(dy,dx);
  place(body,pitch,front,-half,F.y);
  place(frontFoot,pitch,F,-half,F.y);
  place(swing,pitch+armTurn,R,half,R.y);
  place(frontWheel,b.front.angle,F,-half,F.y);
  place(rearWheel,b.rear.angle,R,half,R.y);
  for(const node of sliders)node.position.copy(forkDir).multiplyScalar(b.fork);
  hi.copy(top).applyMatrix4(body);
  lo.copy(lower).applyMatrix4(swing).sub(hi);
  place(damper,Math.atan2(lo.y,lo.x)-baseShock,top,hi.x,hi.y);
  strut(lo.length()-shockLength);
  for(const {group,map} of members){
   group.matrixAutoUpdate=false;
   group.matrix.copy(map);group.matrixWorldNeedsUpdate=true;
  }
 }
 function at(id,xyz){
  const m=engaged?(transforms[id]||body):group(id).matrix;
  return V(...xyz).applyMatrix4(m);
 }
 return {update,at,get pitch(){return pitch},get shockTravel(){return travel}};
};

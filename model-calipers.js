// Local +X points radially outwards, +Z goes away from the wheel.
// The disc in model-wheels.js spans -2.6 ... +2.6 mm. Only the running
// clearance is exaggerated here. Axial dimensions and castings are schematic.
window.makeCalipers=function({T,part,drive}){
 const pi=Math.PI,V=(...p)=>new T.Vector3(...p),sides=[-1,1];
 const metal=(color,m=.58,r=.32)=>new T.MeshStandardMaterial({color,metalness:m,roughness:r});
 const steel=metal(0xaeb9c7),chrome=metal(0xd8e0ee,.7,.24),shell=metal(0x535e70),
       alloy=metal(0x303b4b),rubber=metal(0x151b24,.12,.62),cast=metal(0x8794a2),
       bronze=metal(0xc99252,.30,.5),backing=metal(0x553721,.35,.55);
 const discHalf=2.6,gap=4,padWidth=8.4,updates=[];
 function group(parent,name,x=0,y=0,z=0){
  const g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;
 }
 function put(g,mat,geo,x=0,y=0,z=0,name=''){
  const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.name=name;
  o.userData.dynamicMat=true;g.add(o);return o;
 }
 function drum(g,m,x,y,z,r,w,n=32){
  return put(g,m,new T.CylinderGeometry(r,r,w,n).rotateX(pi/2),x,y,z);
 }
 function bolt(g,x,y,z,r){
  drum(g,chrome,x,y,z,r*1.18,1.3,24);
  drum(g,steel,x,y,z+2,r,3.3,20);
  drum(g,rubber,x,y,z+3.68,r*.5,.12,6);
 }
 function tube(g,m,points,r){
  const path=new T.CatmullRomCurve3(points.map(p=>V(...p)));
  return put(g,m,new T.TubeGeometry(path,Math.max(8,points.length*4),r,10));
 }
 function arc(r,R,a,b){
  const shape=new T.Shape();
  shape.absarc(0,0,R,a,b,false);shape.absarc(0,0,r,b,a,true);shape.closePath();
  return shape;
 }
 function slab(g,m,shape,x,y,z,w,bevel=.4){
  if(Array.isArray(shape))shape=new T.Shape(shape.map(([a,b])=>new T.Vector2(a,b)));
  const geom=new T.ExtrudeGeometry(shape,{depth:w-2*bevel,bevelEnabled:bevel>0,bevelSegments:2,bevelThickness:bevel,bevelSize:bevel,curveSegments:15});
  return put(g,m,geom,x,y,z+bevel-w/2);
 }
 function collar(g,m,x,y,z,r,w){
  const pts=[[r-1,-w/2],[r-.3,-w/2],[r,.3-w/2],[r,w/2-.3],[r-.3,w/2],[r-1,w/2],[r-1,-w/2]];
  return put(g,m,new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),36).rotateX(pi/2),x,y,z);
 }
 // Ordinary details in each rigid subassembly of like finish render together.
 // The named contact surfaces remain independently inspectable.
 function batch(g,key){
  key=g.userData.brakeKey||key;
  const groups=new Map();
  for(const m of g.children){
   if(!m.isMesh){batch(m,key);continue}
   if(key)m.userData.brakeKey=key;
   if(m.name)continue;
   if(!groups.has(m.material))groups.set(m.material,[]);
   groups.get(m.material).push(m);
  }
  for(const [mat,items] of groups){
   if(items.length<2)continue;
   const vertices=[],normals=[],indices=[];
   for(const mesh of items){
    mesh.updateMatrix();const geo=mesh.geometry.applyMatrix4(mesh.matrix);
    const start=vertices.length/3;
    vertices.push(...geo.attributes.position.array);normals.push(...geo.attributes.normal.array);
    if(geo.index)for(const i of geo.index.array)indices.push(start+i);
    else for(let i=0;i<geo.attributes.position.count;i++)indices.push(start+i);
    g.remove(mesh);geo.dispose();
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
   geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
   geo.setIndex(indices);const mesh=put(g,mat,geo);
   if(key)mesh.userData.brakeKey=key;
  }
 }
 const circuits={};
 for(const end of ['front','rear']){
  const color=end==='front'?0xed7115:0x157ce0;
  const fluid=metal(color,.08,.23);
  fluid.emissive.setHex(color);
  const line=metal(color,.24,.39);
  line.emissive.setHex(color);
  updates.push(brake=>{
   const {pressure}=brake[end];
   fluid.emissiveIntensity=.06+.55*pressure;
   line.emissiveIntensity=.02+.4*pressure;
   fluid.color.setHex(color).multiplyScalar(.32+.68*pressure);
   line.color.setHex(color).multiplyScalar(.5+.5*pressure);
  });
  const force=new T.MeshBasicMaterial({color:end==='front'?0xc94908:0x114fbf});
  circuits[end]={line,fluid,force};
 }
 function assemble(front,side){
  const end=front?'front':'rear',key=front?'frontCaliper'+(side===1?'L':'R'):'rearCaliper';
  const {line,fluid,force}=circuits[end],alpha=front?.19:2.3,R=front?160:110;
  const root=group(part(key),key+'-cutaway',front?-697.5:697.5,front?300:315,side*(front?64:85));
  root.rotation.z=alpha;root.scale.z=side;root.userData.brake=true;
  const body=group(root,front?'fixedBody':'slidingBody');
  const cover=group(body,'outerSkins');
  const bore=front?14.25:16,x=front?143:96;
  // A six-sided inlet nut and a cross-over passage occupy the bridge, beyond
  // the edge of the running track. Only the opposed front bank has a cross-feed.
  const inlet=front?[168,26,38]:[118,-11,50];
  const [ix,iy,iz]=inlet;
  drum(body,steel,ix,iy,iz,6.1,8,6).name='hoseSeat';
  drum(body,alloy,ix,iy,iz+4,4.1,1.3);
  drum(body,line,ix,iy,iz+4.6,2.5,.5);
  if(front){
   for(const z of sides){
    const w=36*z;
    tube(body,line,[[143,-20,w],[146,0,w],[143,20,w]],2.2);
    tube(body,line,[[151,20,w],[163,26,w],[170,28,w],[176,33,33*z],[177,37,24*z]],2.25);
    drum(body,cast,177,37,16*z,3.1,3);
    tube(body,cast,[[177,37,16*z],[175,40,16*z],[172,42,16*z]],1.8);
   }
   tube(body,line,[[177,37,-24],[177,37,0],[177,37,24]],2.25);
  }else{
   tube(body,line,[[107,0,40],[114,-3,41],[118,-11,45],[118,-11,50]],2.65);
  }
  const slider=front?44:30,guide=R+9;
  for(const s of sides){
   const y=slider*s;
   // Outer bridge tie bars are clear of the rotor. Rear pins stay on the
   // carrier as the caliper body slides along them.
   const support=front?body:root;
   drum(support,chrome,guide,y,front?0:9,3.45,front?77:88);
   bolt(support,guide,y,front?38:52,5.4);
   drum(support,steel,guide,y,front?-38:-35,5.1,2.8,6);
   const bridge=[[R+3,-4],[R+9,-6],[R+14,-5],[R+15,2],[R+11,6],[R+3,5]];
   slab(body,shell,bridge,0,y,front?0:8,front?60:61,1.15);
   for(const k of sides){
    const z=front?k*30:k===1?39:-23;
    drum(body,cast,guide,y,z,7.6,10);
    drum(body,alloy,guide,y,z+k*5.4,6.6,2);
    if(!front)for(let j=0;j<3;j++)drum(body,rubber,guide,y,z+k*(7+j*1.8),5.3,1.45);
    const mount=group(body,'rib',0,0,z);
    mount.scale.y=s;
    slab(mount,shell,front?[[125,18],[131,16],[151,29],[171,38],[169,49],[148,47],[122,35]]:
                           [[79,5],[93,2],[121,25],[119,35],[102,31],[83,24]],0,0,0,8,1.3);
   }
   if(front){
    const lug=group(body,'anchor');lug.scale.y=s;
    slab(lug,cast,[[109,44],[117,25],[135,23],[144,41],[122,55],[115,56]],0,0,30,13,1.3);
    drum(lug,shell,117,48,28,10,23);
    bolt(lug,117,48,40,7.5);
   }
  }
  if(!front){
   // Stationary carrier around the axle. The inboard reaction finger is
   // attached to the moving bridge, not to the wheel axle or piston.
   slab(root,alloy,[[4,-14],[30,-21],[71,-29],[105,-39],[119,-37],[124,-28],
     [101,-21],[75,-16],[52,-9],[31,-7],[9,13],[-8,10]],0,0,35,9,1.7);
   slab(root,alloy,[[48,0],[77,12],[102,20],[116,23],[124,29],[121,36],[100,37],
     [71,27],[21,19],[-7,10],[-7,-6],[31,-16]],0,0,35,9,1.7);
   for(const s of sides)bolt(root,74,23*s,40,5.6);
   drum(body,shell,x,0,-20.5,19.7,11).name='reactionFinger';
   drum(body,cast,x,0,-26,18.5,2);
   drum(body,alloy,x,0,-27,12,1);
  }
  // Pads are annular sectors that stay between the two machined lips of
  // the existing disc. The two 4 mm animated gaps close at the same time.
  const pads=[],bores=[];
  for(const k of sides){
   const pad=group(root,'pad'+k);
   pad.userData.brakeKey=end+'Pad';pad.scale.z=k;pads.push({k,pad});
   const half=front?.246:.245,lower=front?132:86,upper=R-4;
   slab(pad,backing,arc(lower,upper,-half,half),0,0,4.55,1.1,.14);
   for(const i of [-1,0,1]){
    const a=half*i*2/3;
    slab(pad,bronze,arc(lower,upper,a-half/3+.004,a+half/3-.004),0,0,2,4,.26).name='friction';
   }
   const lip=front?3:7;
   slab(pad,alloy,arc(lower-lip,upper+lip,-half-.025,half+.025),0,0,6.75,3.3,.53);
   // Local label anchors ride on the cut face instead of the fixed carrier.
   if(side===-1&&k===(front?1:-1)){
    const theta=front?-.13:.14;
    group(pad,end+'PadMark',upper*Math.cos(theta),upper*Math.sin(theta),2.4);
   }
   if(!front&&k<0)continue;
   for(const y of front?[-20,20]:[0]){
    const socket=group(body,'bore',x,y);socket.scale.z=k;
    const skin=group(cover,'shell',x,y);skin.scale.z=k;
    const length=front?16:19,cap=front?39:45,depth=cap-17;
    const split=arc(bore+.3,bore+4.9,pi/2,3*pi/2);
    slab(socket,cast,split,0,0,cap-depth/2,depth,.32);
    slab(skin,shell,arc(bore+.45,bore+4.9,-pi/2,pi/2),0,0,cap-depth/2,depth,.35);
    for(const z of [18.5,22.5])slab(socket,rubber,arc(bore,bore+2.4,pi/2,3*pi/2),0,0,z,2,.1);
    drum(socket,shell,0,0,cap+2.8,bore+4.9,5.6);
    drum(socket,cast,0,0,cap+5.7,bore+3,1.7);
    collar(socket,steel,0,0,cap+6.6,bore+1.4,1.4);
    drum(socket,alloy,0,0,cap+6.4,bore-2,.7);
    const cup=group(socket,'piston');cup.userData.brakeKey=end+'Piston';
    if(side===-1&&(front?k===-1&&y===20:true)){
     const dy=front?7:-8;
     group(cup,end+'PistonMark',Math.sqrt(bore*bore-dy*dy),dy,length*.5);
    }
    // Closed hydraulic face on the fluid side, hollow mouth against the shim.
    const profile=[[0,length-2.7],[bore-3,length-2.7],[bore-3,.35],
     [bore-2.65,0],[bore-.45,0],[bore,.45],[bore,length-.5],[bore-.5,length],[0,length]];
    put(cup,chrome,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),48).rotateX(pi/2),0,0,0,'pistonCup');
    collar(cup,alloy,0,0,2,bore+.04,1.9);
    collar(cup,steel,0,0,length-1.7,bore+.06,2.6);
    const chamber=drum(socket,fluid,0,0,0,bore-.02,1,48);chamber.name='pressureChamber';
    chamber.userData.brakeKey=end+'Piston';
    // These static arrows indicate the force on the pistons. The sealed
    // circuit has no continuous oil flow when the lever is held steady.
    const arrow=slab(cup,force,[[-6,-1.6],[.3,-1.6],[.3,-4.1],[6.1,0],[.3,4.1],[.3,1.6],[-6,1.6]],
     bore+.8,0,0,.55,.1);
    arrow.name='pistonForce';arrow.rotation.y=pi/2;arrow.position.z=length/2;
    bores.push({cup,chamber,length,cap,arrow});
   }
  }
  // The front pickup is on the left. The rear pickup is on the right.
  // A small teaching indicator follows the 44 windows in model-wheels.js.
  let signalAngle;
  if(!front||side===1){
   const pickup=group(root,end+'SpeedSensor',45,0,0);
   pickup.userData.brakeKey=end+'Sensor';
   drum(pickup,rubber,0,0,16.5,5.8,14.8);
   drum(pickup,cast,0,0,11.2,6,1.4);
   drum(pickup,alloy,0,0,21,7.8,6.4);
   drum(pickup,rubber,0,0,25.5,4,3);
   const signal=new T.MeshBasicMaterial({color:0x607080});
   const light=collar(pickup,signal,0,0,24.5,5.5,1.8);
   light.name='sensorPulse';
   signalAngle=0;
   light.onBeforeRender=()=>{
    // Include the carrier angle after the fork/swingarm pose is applied.
    const m=root.matrixWorld.elements,azimuth=Math.atan2(m[1],m[0]);
    const slot=Math.cos(44*(signalAngle-azimuth))>Math.cos(44*.041);
    signal.color.setHex(slot?0x10dac5:0x29585d);
   };
   slab(pickup,shell,[[-5,-5],[0,-8],[16,-8],[21,-4],[19,4],[5,7],[-4,4]],0,0,20,5,.8);
   bolt(pickup,14,0,23,4.2);
   tube(pickup,alloy,[[14,0,20],[14,-9,21],[11,-15,26],[9,-16,34]],3);
  }
  batch(root);
  updates.push(brake=>{
   const {travel,angle,pressure}=brake[end],motion=travel*gap,face=discHalf+gap-motion;
   cover.visible=brake.view!==end;
   body.position.z=front?0:motion;
   for(const {pad,k} of pads)pad.position.z=k*face;
   for(const {cup,chamber,length,cap,arrow} of bores){
    cup.position.z=face+padWidth-body.position.z;
    const base=cup.position.z+length;
    chamber.scale.z=cap-base;chamber.position.z=(cap+base)*.5;
    arrow.visible=brake.view===end&&pressure>0;
    arrow.scale.setScalar(.42+.58*Math.sqrt(pressure));
   }
   signalAngle=angle;
  });
 }
 assemble(true,1);assemble(true,-1);assemble(false,-1);
 drive(d=>{if(d.mode==='brake')for(const fn of updates)fn(d.brake)});
};

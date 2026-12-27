// Frame, controls and electrics. Axes in mm, +x rearward, +z rider's left.
window.makeFrame=function({T,part,drive}){
 const V=xyz=>new T.Vector3(...xyz),Y=V([0,1,0]);
 const mat=(color,metalness=.32,roughness=.42,props={})=>new T.MeshStandardMaterial({color,metalness,roughness,...props});
 const gun=mat(0x262930,.69,.39),steel=mat(0x494c54,.73,.32),alloy=mat(0xc6c8ca,.84,.26),
  black=mat(0x16191f,.15,.56),rubber=mat(0x101217,.08,.75),gold=mat(0xdbac59,.72,.35),
  red=mat(0xd61c1c,.16),copper=mat(0xab6340,.65),ceramic=mat(0xf0e5c6,.06,.32),
  orange=mat(0xff7829,.07,.21,{emissive:0x873309}),tail=mat(0xc90615,.25,.22);
 function put(id,geo,m,p=[0,0,0]){
  const obj=new T.Mesh(geo,m);obj.position.copy(V(p));part(id).add(obj);return obj
 }
 // Name consecutive details without changing their transforms or existing mesh names.
 function describe(id){
  const children=part(id).children;
  let start=children.length;
  return key=>{
   while(start<children.length){
    const mesh=children[start++];
    if(key&&!mesh.name)mesh.name=id+'.'+key;
   }
  };
 }
 function box(id,p,d,m,r=0){const b=put(id,new T.BoxGeometry(...d),m,p);b.rotation.z=r;return b}
 function axle(id,a,b,r,m,n=16,rb=r){
  const delta=V(b).sub(V(a));
  const mesh=put(id,new T.CylinderGeometry(rb,r,delta.length(),n),m,V(a).lerp(V(b),.5).toArray());
  mesh.quaternion.setFromUnitVectors(Y,delta.normalize());return mesh
 }
 function pipe(id,pts,r,m,n=10){
  const line=new T.CatmullRomCurve3(pts.map(V),false,'catmullrom',.28);
  return put(id,new T.TubeGeometry(line,pts.length*4,r,n,false),m)
 }
 function sheet(id,points,z,t,m,holes=[],bevel=2){
  const shape=new T.Shape(points.map(p=>new T.Vector2(...p)));
  holes.forEach(path=>shape.holes.push(new T.Path(path.map(p=>new T.Vector2(...p)))));
  put(id,new T.ExtrudeGeometry(shape,{depth:t,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2}),m,[0,0,z-t/2]);
 }
 function endbolt(id,x,y,z,r){
  const s=Math.sign(z);
  axle(id,[x,y,z],[x,y,z+4*s],r,alloy,16);
  axle(id,[x,y,z+4*s],[x,y,z+7*s],r*.74,steel,6);
  axle(id,[x,y,z+7*s],[x,y,z+8*s],r*.36,black,6);
 }
 function point(x,y,z,r,id,m){put(id,new T.SphereGeometry(r,14,10),m,[x,y,z])}
 function badge(id,p,w,h,angle,draw){
  const c=document.createElement('canvas');c.width=512;c.height=Math.round(h/w*512);
  const ctx=c.getContext('2d');draw(ctx,c.width,c.height);
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
  const panel=put(id,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,toneMapped:false}),p);
  panel.rotation.y=Math.PI/2;panel.rotateX(angle);
 }
 // Steering head and the two yokes are coaxial with the front end.
 axle('frame',[-416,738,0],[-342,879,0],40,gun,32);
 // The upper bridge is machined in the plane perpendicular to the fork tubes.
 const forkAxis=V([327.5,616,0]).normalize(),rearward=V([forkAxis.y,-forkAxis.x,0]),across=V([0,0,1]);
 const forkPoint=(t,z=0)=>V([-697.5,300,z]).addScaledVector(forkAxis,t);
 const upper=forkPoint(681);
 const upperPt=(z,r,h)=>upper.clone().addScaledVector(across,z).addScaledVector(rearward,r).addScaledVector(forkAxis,h).toArray();
 function bevelPlate(id,outline,holes,depth,bevel,m,o,x,y,n){
  const shape=new T.Shape(outline.map(p=>new T.Vector2(...p)));
  for(const hole of holes)shape.holes.push(new T.Path(hole.map(p=>new T.Vector2(...p))));
  const plate=put(id,new T.ExtrudeGeometry(shape,{depth,steps:1,bevelSegments:3,bevelSize:bevel,bevelThickness:bevel}),m,o);
  plate.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,n));
  return plate;
 }
 const opening=(x,y,r)=>Array.from({length:44},(_,i)=>[x+r*Math.cos(i*Math.PI/22),y+r*Math.sin(i*Math.PI/22)]);
 const mirrorPoints=(list,s)=>list.map(([x,y])=>[x*s,y]);
 const bridgeHalf=[[0,-10],[59,-10],[82,-29],[95,-34],[105,-34],[120,-29],[129,-20],[135,-7],[135,12],[130,24],[117,34],[107,36],[68,36],[44,41],[33,48],[22,65],[10,72]];
 const pocket=[[18,2],[22,0],[56,0],[62,3],[65,16],[62,22],[36,27],[27,26],[19,17]];
 const bridgeHoles=[opening(0,42,21.3)];
 for(const s of [-1,1])bridgeHoles.push(opening(100*s,0,28.8),mirrorPoints(pocket,s));
 bevelPlate('yokes',[...bridgeHalf,[0,74],...mirrorPoints(bridgeHalf.slice(1),-1).reverse()],bridgeHoles,16.5,1.8,mat(0xa0a4a8,.77,.39),upperPt(0,0,-8),across,rearward,forkAxis).name='machinedBridge';
 const yokeDetail=describe('yokes');
 axle('yokes',upperPt(0,42,-188),upperPt(0,42,18),18,steel,36);
 yokeDetail('stem');
 for(const [bottom,top,r,n,m] of [[9.5,12,24,56,alloy],[12,13.5,21,48,steel],[13.5,23,20.5,6,alloy],[23,25,17.8,6,alloy],[25,25.4,8.5,36,steel],[25.4,25.8,6.4,32,alloy]]){
  axle('yokes',upperPt(0,42,bottom),upperPt(0,42,top),r,m,n);
 }
 yokeDetail('stemNut');
 for(const s of [-1,1]){
  box('yokes',upperPt(100*s,31.6,10.4),[10,.58,1.12],gun,-.489);
  axle('yokes',upperPt(107*s,31,0),upperPt(130*s,31,0),7,alloy,24);
  for(const [a,b,r,n,m] of [[129,132,6,24,steel],[132,134,5,24,alloy],[134,134.4,2.9,6,gun]]){
   axle('yokes',upperPt(a*s,31,0),upperPt(b*s,31,0),r,m,n);
  }
 }
 yokeDetail('upperBolts');
 // Lower clamp and steering damper, with a separate polished sliding rod.
 box('yokes',[-455,720,0],[63,23,197],gun,-.489);
 axle('yokes',[-441,699,0],[-423,734,0],32,gun,24);
 for(const s of [-1,1]){
  axle('yokes',forkPoint(470,100*s).toArray(),forkPoint(501,100*s).toArray(),34,gun,32);
  endbolt('yokes',-456,720,s*123,7);
 }
 yokeDetail('lower');
 const damper=(a,b,r,m)=>axle('yokes',upperPt(a,-45,-15),upperPt(b,-45,-15),r,m,28);
 damper(-112,120,4,alloy);damper(-58,75,12,black);
 for(const s of [-1,1]){
  damper(-2+(s>0?75:-58),2+(s>0?75:-58),10.2,steel);
  axle('yokes',upperPt(111*s,-45,-15),upperPt(98*s,-26,-10),6,steel,20);
 }
 yokeDetail('damper');
 // Separate key cylinder, recessed shutter and lacquered surround ahead of the tank.
 const lockPt=(z,r,h)=>upperPt(z,r-15,h+23);
 const lock=(a,b,r,m,n=44,r2=r)=>axle('yokes',lockPt(0,86,a),lockPt(0,86,b),r,m,n,r2);
 axle('yokes',upperPt(0,60,7),upperPt(0,60,29),10,black,36,13);
 axle('yokes',upperPt(0,60,26),lockPt(0,86,37),13,gun,36,17);
 lock(35,60,17,red,48,27);
 lock(60,63,27,red,48,26);
 lock(63,65,23,black);lock(65,66,21,gun);
 lock(66,66.4,14,rubber);lock(66.3,67.5,11,steel);
 box('yokes',lockPt(0,86,67.75),[15,.7,3],rubber,-.489);
 const yokeAngle=-Math.atan2(forkAxis.x,forkAxis.y);
 for(let i=-2;i<=2;i++){
  const a=i*.84;
  box('yokes',lockPt(18*Math.sin(a),86-18*Math.cos(a),66.3),[2,.52,1.6],ceramic,yokeAngle);
 }
 yokeDetail('lock');
 for(const s of [1,-1]){
  const pointAt=([x,y,z])=>[x,y,z*s];
  function tube(p,r,m=gun,id='frame'){
   return p.length===2?axle(id,pointAt(p[0]),pointAt(p[1]),r,m):pipe(id,p.map(pointAt),r,m)
  }
  // Main rails sweep around the cylinder head and narrow into two pivot plates.
  tube([[-360,828,21],[-286,789,129],[-153,719,188],[27,640,173],[93,580,152],[125,426,145]],20);
  tube([[-391,774,26],[-301,706,122],[-189,624,184],[-45,566,178],[105,539,150]],14);
  tube([[-289,787,126],[-198,624,184]],13);
  tube([[-195,624,183],[-32,672,179]],13);
  tube([[-23,666,178],[-35,574,179]],12);
  tube([[25,643,174],[145,597,148],[241,621,126],[458,736,106],[624,875,81],[755,934,49]],17);
  tube([[122,492,148],[194,565,139],[466,732,108],[622,880,81]],13);
  tube([[137,540,143],[167,681,131],[288,718,116],[451,782,104],[612,894,81]],13);
  tube([[343,685,110],[329,727,110]],11);
  tube([[137,607,147],[172,632,48],[184,627,27]],13);
  sheet('frame',[[75,586],[125,592],[156,519],[156,421],[140,390],[99,397],[100,466]],s*143,16,gun,[],5);
  axle('frame',[125,426,126*s],[125,426,163*s],28,steel,20);
  endbolt('frame',125,426,s*163,18);
  for(const [x,y,z] of [[-218,641,177],[53,587,161],[106,474,145]]){
   tube([[x,y,z+13],[x,y,z-42]],17,steel);
   endbolt('frame',x,y,s*(z+14),11);
  }
  tube([[-342,816,18],[-468,852,90],[-585,865,131],[-713,751,119]],9,gun,'maskStay');
  tube([[-410,780,20],[-564,772,125],[-706,750,118]],8,gun,'maskStay');
  tube([[-561,777,122],[-582,864,129]],8,gun,'maskStay');
  // Clip-ons, controls and levers.
  const handle=s===1?'barL':'barR',barDetail=describe(handle);
  tube([[-405,846,100],[-387,878,100]],33,black,handle);
  const bar=z=>[-394+(z-100)*.35,869-(z-100)*.28,z];
  const collar=(l,h,r,m)=>tube([bar(l),bar(h)],r,m,handle);
  if(s===-1){
   const {mount,twist}=ZXGrip.build(T);
   // The fixed housing and bar end flank the rotating sleeve in its local X axis.
   for(const mesh of mount.children)if(mesh.isMesh&&!mesh.name)mesh.name=mesh.position.x>0?'barR.end':'barR.housing';
   const origin=V(pointAt(bar(194))),axis=V(pointAt(bar(329))).sub(origin);
   mount.position.copy(origin);mount.scale.x=axis.length()/145;
   mount.quaternion.setFromUnitVectors(V([1,0,0]),axis.normalize());part(handle).add(mount);
   collar(100,195,12,gun);
   barDetail('clip');
   drive?.(d=>{twist.rotation.x=d.mode==='off'?0:d.grip*1.5});
  }else{
   collar(100,329,12,gun);barDetail('clip');
   collar(197,316,16,rubber);
   for(let i=0;i<18;i++)collar(201+i*6,203+i*6,16.8,black);
   collar(194,198,22,black);barDetail('grip');
   collar(315,335,18,gun);collar(335,338,13,steel);barDetail('end');
  }
  // Switch pods stay with each clip-on. The grip remains free to rotate.
  collar(148,150,22,gun);collar(150,154,24,black);
  collar(154,186,27,black);collar(185,190,26,gun);collar(190,194,23,rubber);
  const controlPt=(z,x,y)=>pointAt([bar(z)[0]+x,bar(z)[1]+y,z]);
  const keyPad=(z,x,y,a,b,c,m)=>{
   const button=box(handle,controlPt(z,x,y),[a,b,c],m,-.49);
   button.rotation.y=.31*s;return button;
  };
  if(s<0){
   keyPad(171,12,22,23,8,21,red);
   keyPad(171,14.1,25.9,9,1,1.6,ceramic);
   keyPad(171,25,-4,9,11,18,steel);
   keyPad(171,30,-4,1,2,9,ceramic);
  }else{
   for(const z of [163,179]){
    keyPad(z,13,21,18,9,13,gun);
    keyPad(z,15.2,25,6,1.4,1.3,ceramic);
   }
   keyPad(171,25,3,10,10,24,gun);
   keyPad(171,25,3,12,5,9,steel);
   keyPad(175,23,-13,11,9,16,red);
  }
  barDetail('switch');
  collar(124,140,19,steel);
  tube([[-384,855,135],[-412,835,166],[-420,830,184]],11,black,handle);
  if(s<0)barDetail('master');
  tube([[-419,830,180],[-415,820,218],[-393,792,310]],5.8,alloy,handle);
  tube([[-418,828,181],[-414,818,218],[-392,791,310]],4.7,steel,handle);
  tube([[-420,823,184],[-420,839,184]],10,gun,handle);
  tube([[-420,839,184],[-420,841,184]],6.5,alloy,handle);
  point(-393,792,310*s,10,handle,alloy);
  barDetail('lever');
  if(s===-1){
   tube([[-380,854,149],[-407,927,180]],5,black,handle);
   const reservoir=(a,b,r,m)=>axle(handle,[-407,a,-180],[-407,b,-180],r,m,40);
   reservoir(907,911,22,black);reservoir(911,939,22,mat(0x5d460f,.24,.19));
   reservoir(912,939,23,mat(0x58514a,.23,.21,{transparent:true,opacity:.5,depthWrite:false}));
   reservoir(930,941,22.6,gun);reservoir(939,947,24,black);reservoir(947,948,21,gun);
   for(let i=0;i<36;i++){
    const a=i*Math.PI/18;
    axle(handle,[-407+24*Math.cos(a),940,-180+24*Math.sin(a)],[-407+24*Math.cos(a),946,-180+24*Math.sin(a)],.82,black,7);
   }
   barDetail('reservoir');
   point(-388,823,-125,8,'lines',steel);
  }
  tube([bar(168),[-445,834,98],[-393,766,85],[-235,716,141],[1,610,148]],6,rubber,'wiring');
  // Separate machined carrier, heel guard, hinge and a knurled platform.
  // The brake and gear controls keep their original pivot coordinates.
  const foot=s===1?'pegL':'pegR',footDetail=describe(foot);
  const forged=mat(0xbcc3c9,.73,.32),cut=mat(0xe0e4e7,.72,.235);
  const stud=(x,y,z,h,r,m=forged,n=24)=>axle(foot,[x,y,s*z],[x,y,s*(z+h)],r,m,n);
  const hex=(x,y,z,r)=>{
    stud(x,y,z,1.2,r*1.36,gun);
    stud(x,y,z+1,2.4,r*1.16,cut);
    stud(x,y,z+3.3,1.2,r,forged);
    stud(x,y,z+4.4,.35,r*.49,black,6);
    stud(x,y,z+4.7,.2,r*.28,steel,6);
  };
  const carrier=[[108,404],[121,418],[133,420],[224,376],[250,370],[262,362],[261,348],[251,338],[187,337],
    [163,323],[120,312],[104,320],[105,337],[135,353],[165,365],[119,389]];
  sheet(foot,carrier,s*169,15,forged,[[[128,333],[160,349],[183,356],[208,352],[181,348],[158,337]]],2.3);
  tube([[123,406,177],[169,383,177],[216,362,177],[245,354,177]],1.8,cut,foot);
  footDetail('carrier');
  for(const [x,y] of [[126,404],[119,326]]){
    stud(x,y,143,18,13,steel);
    stud(x,y,176,3.6,12,forged);hex(x,y,179,7.6);
  }
  footDetail('carrierBolts');
  // A narrow return on the inner edge of the diamond-shaped heel cutout.
  sheet(foot,[[227,369],[238,383],[286,429],[354,453],[361,451],[360,443],[313,393],[261,357]],s*182,6.2,cut,
    [[[266,392],[296,419],[336,437],[303,405],[272,387]]],1.4);
  footDetail('heel');
  for(const [x,y] of [[244,374],[260,382]]){
    stud(x,y,172,14,7,forged);hex(x,y,186,4.6);
  }
  footDetail('heelBolts');
  stud(245,353,165,26,14.2);
  sheet(foot,[[231,340],[231,365],[252,368],[259,357],[259,346],[247,338]],s*193,8,forged,[],1.4);
  tube([[234,353,193],[261,353,193]],5.5,steel,foot);
  stud(245,353,195,54,11.4,forged,28);
  for(const z of [197,245])stud(245,353,z,3.5,12.6,cut);
  const tread=[];
  const around=(i,z,r)=>[245+r*Math.cos(i*Math.PI/8),353+r*Math.sin(i*Math.PI/8),s*z];
  for(let j=0;j<9;j++)for(let k=0;k<16;k++){
    const i=k+(j%2)*.5,z=202+j*4.8;
    const edge=[around(i,z-3,11.28),around(i+.55,z,11.32),around(i,z+3,11.28),around(i-.55,z,11.32)];
    const apex=around(i,z,13);
    for(let f=0;f<4;f++)tread.push(...edge[f],...edge[(f+1)%4],...apex);
  }
  const knurl=new T.BufferGeometry();
  knurl.setAttribute('position',new T.Float32BufferAttribute(tread,3));knurl.computeVertexNormals();
  put(foot,knurl,mat(0xc4c8cb,.67,.33,{side:T.DoubleSide})).name='knurledPeg';
  stud(245,353,248,2.4,10.5,cut);hex(245,353,250,6.3);
  footDetail('rider');
  if(s===-1){
   sheet(foot,[[95,338],[133,337],[199,348],[231,360],[245,365],[260,355],[252,345],[221,340],[165,329],[136,325],[96,325]],-184,8,forged,[[[162,334],[197,343],[220,348],[201,342]]],1);
   stud(95,332,176,51,8,gun);
   for(let i=0;i<7;i++)stud(95,332,188+5*i,3.1,10.6,rubber,18);
   stud(95,332,221,4,10.4,cut);
   footDetail('pedal');
  }
  // V-brace and the folded passenger peg, just above the exhaust hanger.
  tube([[370,687,102],[497,576,183],[559,643,178]],10.6,forged,foot);
  tube([[368,665,102],[495,565,180],[494,577,191]],7,steel,foot);
  tube([[387,669,118],[494,578,192],[547,634,192]],2.35,cut,foot);
  sheet(foot,[[476,571],[491,558],[510,568],[520,593],[503,594],[485,589]],s*184,13,forged,[],2);
  footDetail('rearBracket');
  stud(499,575,175,19,12);hex(499,575,194,8.1);
  footDetail('rearBolt');
  const fold=t=>[499+t*51,575+t*54,179+t*24];
  tube([fold(.1),fold(1)],10.1,cut,foot);
  for(let j=0;j<10;j++)tube([fold(.25+.075*j),fold(.28+.075*j)],11.3,forged,foot);
  tube([fold(.975),fold(1.045)],10.7,cut,foot);
  footDetail('passenger');
  if(s===-1){
   tube([[275,392,161],[215,466,161]],15,steel,foot);
   footDetail('master');
   tube([[215,466,161],[235,483,160]],7,rubber,'lines');
   tube([[511,583,182],[521,542,232]],11,steel,foot);
   footDetail('rearBracket');
  }

 }
 axle('frame',[183,627,-68],[183,627,68],12,alloy);
 for(const [x,y,z] of [[193,663,131],[402,726,113],[640,884,77],[734,926,56]])axle('frame',[x,y,-z],[x,y,z],13,gun);
 axle('maskStay',[-580,863,-123],[-580,863,123],10,black);
 // Rounded dashboard case, gasket and stepped lip facing the rider.
 const displayNormal=V([Math.cos(.54),Math.sin(.54),0]);
 const displayUp=V([-Math.sin(.54),Math.cos(.54),0]);
 const displayPoint=(distance,z=0,y=0)=>V([-540,895,0]).addScaledVector(displayNormal,distance).addScaledVector(across,z).addScaledVector(displayUp,y).toArray();
 const dashboard=(a,w,h,thick,bevel,m)=>{
  const corner=[[w-14,h],[w-6,h-2],[w,h-12],[w,12],[w-6,-h+9],[w-15,-h],[0,-h]];
  const shape=[...corner,...corner.slice(0,-1).reverse().map(([x,y])=>[-x,y])];
  bevelPlate('instruments',shape,[],thick,bevel,m,displayPoint(a),V([0,0,-1]),displayUp,displayNormal);
 };
 dashboard(-24,85,51,33,3.2,black);
 dashboard(12,89,54,8,1.7,gun);
 dashboard(22,89,54,2,1,rubber);
 dashboard(25,87,52,4,1,black);
 dashboard(30,83,47,1,.64,mat(0x12161b,.35,.18));
 for(const z of [-84,84])axle('instruments',displayPoint(28,z,32),displayPoint(31,z,32),2.35,steel,12);
 badge('instruments',displayPoint(32),150,81,-.54,(c,w,h)=>{
   c.fillStyle='#091019';c.fillRect(0,0,w,h);c.fillStyle='#47adf5';c.fillRect(15,26,w*.61,20);
   c.fillStyle='#ff3c32';c.fillRect(w*.65,26,w*.31,20);
   for(let i=0;i<37;i++){c.fillStyle='#081526';c.fillRect(15+i*13,26,2,20)}
   c.fillStyle='white';c.font='bold italic 145px Arial';c.fillText('0',213,186);c.font='bold 33px Arial';c.fillText('km/h',304,176);
   c.fillStyle='#27ff8b';c.font='bold 58px Arial';c.fillText('N',58,155);
   c.fillStyle='#bfcbd6';c.font='25px Arial';c.fillText('ZXMOTO             500 RR           12:00',24,h-19);
 });
 // Seat tray, battery, fusebox, engine controller and harness.
 box('undertray',[351,689,0],[305,13,157],black,.312);
 // The under-seat mud shield follows the curvature of the rear frame.
 const trayStations=[[337,620,95],[410,650,103],[470,691,106],[525,737,103],[579,787,98],
  [625,824,90],[660,850,86],[692,860,83],[715,865,78],[739,872,64],[758,881,54]];
 for(const s of [-1,1]){
  const coords=[],indices=[];
  trayStations.forEach(([x,y,z],i)=>{
   const profile=[[0,0],[.64,1],[.84,4],[.97,10],[1,18],[.98,23],[.93,23],[.92,13],[.79,8],[.63,6],[0,6]];
   profile.forEach(([u,v],j)=>{
    coords.push(x,y+v,s*z*u);
    if(i&&j){
     const k=i*profile.length+j,a=k-profile.length;
     indices.push(k,a,a-1,a-1,k-1,k);
    }
   });
  });
  const sheetGeo=new T.BufferGeometry();
  sheetGeo.setAttribute('position',new T.Float32BufferAttribute(coords,3));sheetGeo.setIndex(indices);sheetGeo.computeVertexNormals();
  put('undertray',sheetGeo,mat(0x1b1e23,.19,.55,{side:T.DoubleSide})).name='rearLiner';
  // Inner walls of the tray stay between the two diagonal frame tubes.
  sheet('undertray',[[340,623],[409,653],[467,692],[524,739],[579,790],
   [622,828],[687,861],[737,875],[753,884],[753,898],[686,880],
   [635,856],[578,812],[524,766],[455,724],[409,691],[340,669]],s*64,4,black,[],.7);
  pipe('undertray',trayStations.map(([x,y,z])=>[x,y+3,z*s*.77]),2.3,gun);
 }
 box('battery',[258,709,0],[85,90,151],black);
 box('battery',[258,754,0],[88,12,154],gun);
 for(const s of [1,-1]){
  box('battery',[244,766,s*58],[23,16,24],s===1?red:alloy);
  pipe('wiring',[[244,768,58*s],[192,737,91*s],[156,678,115*s],[104,642,108*s],[59,572,106*s]],5,s===1?red:rubber);
 }
 box('battery',[258,714,0],[20,100,160],rubber).name='battery.strap';
 const ecuDetail=describe('ecu');
 box('ecu',[385,751,0],[89,34,138],steel,.21);
 for(let i=-5;i<=5;i++)box('ecu',[385,770,i*11],[88,12,5],gun,.21);
 box('ecu',[325,739,0],[42,25,99],black,.21);
 ecuDetail('controller');
 box('ecu',[464,786,0],[52,37,108],black,.3).name='ecu.fuses';
 pipe('wiring',[[330,739,12],[284,695,94],[126,678,131],[-48,669,172],[-185,735,156],[-373,781,41],[-545,869,12]],11,rubber);
 pipe('wiring',[[328,741,-24],[400,744,-74],[545,835,-82],[718,939,-37]],7,rubber);
 box('abs',[95,568,-77],[73,71,88],alloy);
 box('abs',[137,568,-77],[24,75,96],black);
 axle('abs',[61,569,-82],[12,569,-82],31,gun,24);
 for(let i=0;i<4;i++){
   axle('abs',[75+i*14,596,-108],[75+i*14,616,-108],7,alloy,6);
   const end=[[-398,854,-148],[-388,823,-125],[235,483,-160],[173,457,-157]][i];
   const path=i<2?[[86+i*14,647,-135],[-75,673+i*9,-157],[-289,751+i*8,-107]]:[[152,630,-111-i*6],[169,595,-131-i*6],[206-(i-2)*23,524,-158]];
   pipe('lines',[[75+i*14,614,-108],...path,end],3.2,i===0?copper:black).name=
     ['lines.frontFeed','lines.frontBrake','lines.rearFeed','lines.rearBrake'][i];
 }
 pipe('lines',[[-388,823,-125],[-428,818,-101],[-443,808,11],[-428,818,101],[-388,823,125]],4.5,rubber).name='lines.bridge';
 // Rear carrier. The shaped twin brackets enclose the lighting harness.
 const carrier='plateHolder',tint=mat(0xc5d1d7,.15,.13,{transparent:true,opacity:.34,depthWrite:false});
 const reflector=mat(0x73101a,.22,.24),lampWhite=mat(0xcddde6,.36,.28,{emissive:0x728892});
 const rake=.425,base=V([955,730,0]),out=V([Math.cos(rake),Math.sin(rake),0]);
 const lift=V([-Math.sin(rake),Math.cos(rake),0]);
 const at=(x,y,z)=>base.clone().addScaledVector(out,x).addScaledVector(lift,y).add(V([0,0,z])).toArray();
 // Rounded stampings in the plane of the angled plate. Slots go all the
 // way through the panel, leaving the mounting hardware visible from inside.
 function stamp(x,y,z,w,h,d,r,m,holes=[]){
  function rectangle(shape,X,Y,width,height,R){
   const a=X-width*.5,b=Y-height*.5,c=a+width,k=b+height;
   shape.moveTo(a+R,b);shape.lineTo(c-R,b);shape.quadraticCurveTo(c,b,c,b+R);
   shape.lineTo(c,k-R);shape.quadraticCurveTo(c,k,c-R,k);shape.lineTo(a+R,k);
   shape.quadraticCurveTo(a,k,a,k-R);shape.lineTo(a,b+R);shape.quadraticCurveTo(a,b,a+R,b);
   return shape;
  }
  const shape=rectangle(new T.Shape(),0,0,w,h,r);
  for(const [u,v,W,H,R] of holes)shape.holes.push(rectangle(new T.Path(),u,v,W,H,R));
  const mesh=put(carrier,new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false,curveSegments:5}),m,at(x-d/2,y,z));
  mesh.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V([0,0,-1]),lift,out));
  return mesh;
 }
 const slots=[[-65,36,42,9,4],[65,36,42,9,4],[-65,-33,38,8,4],[65,-33,38,8,4],[0,-4,64,21,6]];
 stamp(0,0,0,208,110,6,12,black,slots).name='plateBoard';
 stamp(3.1,0,0,204,106,1.3,11,steel,[[0,0,200,102,9]]);
 stamp(0,66,0,148,38,17,10,gun);
 const plateDetail=describe(carrier);
 stamp(13,77,0,76,27,29,9,black).name='plateLamp';
 stamp(24,75,0,69,21,9,7,rubber);
 box(carrier,at(16,63,0),[20,3,54],lampWhite,rake);
 plateDetail('lamp');
 stamp(1,-65,0,94,26,9,7,rubber);
 stamp(6,-65,0,86,21,7,5,reflector);
 stamp(10,-65,0,82,17,2,4,tail);
 for(let i=-13;i<=13;i++)box(carrier,at(11,-65,2.86*i),[.7,14,.95],reflector,rake);
 plateDetail('reflector');
 for(const s of [1,-1]){
  const z=s*54;
  // Inclined mounting pads follow the bend of the mud shield.
  sheet(carrier,[[633,819],[633,829],[659,848],[685,857],[685,841],[656,831]],
   s*47,10,black,[],.6);
  sheet(carrier,[[631,814],[653,837],[679,847],[890,825],[928,818],[944,786],[929,770],[909,796],[751,811],[648,814]],z,6,gun,
   [[[709,834],[858,821],[892,811],[793,817],[715,825]]],1.2);
  pipe(carrier,[[663,845,z],[786,832,z],[901,823,z],[928,809,z]],4.8,black);
  pipe(carrier,[[652,817,z],[799,807,z],[903,797,z],[930,766,z]],3.5,steel);
  pipe(carrier,[[921,794,z],[933,765,z],[950,729,z],[963,691,z]],6.5,black);
  plateDetail();
  for(const [x,y] of [[652,824],[674,836],[913,811]]){
   endbolt(carrier,x,y,z+3*s,5.6);
   plateDetail(x===913?null:'rootBolt'+x+(s>0?'L':'R'));
  }
  const lateral=k=>[917,807,s*k];
  axle(carrier,lateral(51),lateral(84),12,steel);
  axle(carrier,lateral(77),lateral(123),13,rubber,16,8);
  for(let k=82;k<=109;k+=6)axle(carrier,lateral(k),lateral(k+2.7),13.1-(k-82)/8,black,24);
  axle(carrier,lateral(119),lateral(127),10,gun,6);
  // A tear-drop housing and two nested clear lenses over the amber emitters.
  const outline=[[120,2,0,0],[125,9,1,0],[134,14,2,1],[148,16,3,2],[164,14,4,3],[179,8,2,5],[184,2,1,6]];
  const optical=(material,offset,rx,ry)=>{
   const rings=20,coords=[],indices=[];
   outline.forEach(([k,h,c,dy],j)=>{
    for(let i=0;i<rings;i++){
     const a=i*Math.PI*2/rings;
     coords.push(917+c+offset+h*rx*Math.cos(a),807+dy+h*ry*Math.sin(a),s*k);
     if(j){
      const ix=j*rings+i,b=j*rings+(i+1)%rings;
      indices.push(ix-rings,b-rings,b,b,ix,ix-rings);
     }
    }
   });
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(coords,3));g.setIndex(indices);g.computeVertexNormals();
   material.side=T.DoubleSide;return put(carrier,g,material);
  };
  optical(black,0,1,1);optical(steel,7,.78,.83);
  optical(tint,15,.53,.77).name='signalLens';
  for(let j=0;j<6;j++){
   const k=131+j*8.7,x=935+Math.sin(Math.PI*j/5)*3.8,y=807+j*.85;
   axle(carrier,[x-4,y,k*s],[x,y,k*s],3.5,alloy,16);
   axle(carrier,[x,y,k*s],[x+1.1,y,k*s],2.4,orange,14);
  }
  plateDetail(s>0?'turnL':'turnR');
  for(const y of [36,-33]){
   axle(carrier,at(-6,y,s*65),at(5,y,s*65),4,steel);
   axle(carrier,at(4,y,s*65),at(6,y,s*65),7,alloy);
   axle(carrier,at(6,y,s*65),at(8,y,s*65),5,gun,6);
  }
 }
 box(carrier,[653,830,0],[44,9,115],black,.57);
 pipe(carrier,[[654,831,41],[704,835,45],[826,822,45],[911,811,45],[924,800,10]],4,rubber);
 axle('stand',[65,304,139],[108,312,141],18,gun);
 pipe('stand',[[79,309,145],[112,282,170],[273,262,191],[326,258,192]],11,black);
 box('stand',[328,259,191],[48,13,44],gun,-.1);
 pipe('stand',[[236,266,192],[253,240,207],[287,242,211]],5,gun);
};

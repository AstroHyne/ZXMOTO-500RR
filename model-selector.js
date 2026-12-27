// Sectional, kinematic teaching model. The rocker/pedal and the three fork
// followers are based on plates 7333 and 7370. Drum grooves, fork pairing,
// link lengths, selector travel and the sensor housing are illustrative.
window.makeSelector=function makeSelector({T,part,drive}){
  const PI=Math.PI,tau=2*PI,{sin,cos}=Math;
  const vec=(...p)=>new T.Vector3(...p),up=vec(0,1,0);
  const V=(p,a=0,b=0,z=0)=>[p[0]+a,p[1]+b,(p[2]||0)+z];
  const polar=(p,a,r,z=0)=>V(p,r*cos(a),r*sin(a),z);
  const round=(n,fn)=>{for(let i=0;i<n;i++)fn(i*tau/n,i)};
  const metal=(color,metalness=.62,roughness=.35,extra={})=>new T.MeshStandardMaterial({color,metalness,roughness,...extra});
  const steel=metal(0x78818e),satin=metal(0xbac3cc,.72,.29),nickel=metal(0xe9e9e1,.74,.24);
  const gun=metal(0x37414f),dark=metal(0x151e29,.35),black=metal(0x090e16,.15,.5);
  const grip=metal(0x26292f,.08,.61),bronze=metal(0xc48747,.55),red=metal(0xb52327,.29);
  const groove=metal(0x17202c,.46,.36,{side:T.DoubleSide}),alloy=metal(0xb2bdc8,.63,.32,{side:T.DoubleSide});
  const accent=()=>{const m=metal(0x116c90,.45,.29);m.userData.live=true;return m};
  const batches=new Map();
  function body(parent,name,point=[0,0,0]){
    const g=new T.Group();g.name=name;g.position.set(...point);parent.add(g);return g;
  }
  function put(g,m,geo,p=[0,0,0]){
    geo.translate(...p);
    if(!batches.has(g))batches.set(g,new Map());
    const map=batches.get(g);
    if(!map.has(m))map.set(m,[]);
    map.get(m).push(geo);
  }
  // Moving rigid bodies keep separate pivots. Batch just the fixed pieces of
  // each body so the splines, link ends, spring and detents need few draws.
  function finish(){
    for(const [g,materials] of batches)for(const [m,geos] of materials){
      let n=0,count=0;
      for(const geo of geos){n+=geo.attributes.position.count;count+=geo.index?.count??geo.attributes.position.count}
      const pos=new Float32Array(3*n),norm=new Float32Array(3*n),idx=n>65535?new Uint32Array(count):new Uint16Array(count);
      let start=0,k=0;
      for(const geo of geos){
        pos.set(geo.attributes.position.array,3*start);norm.set(geo.attributes.normal.array,3*start);
        const ni=geo.index?.count??geo.attributes.position.count;
        for(let i=0;i<ni;i++)idx[k++]=start+(geo.index?geo.index.array[i]:i);
        start+=geo.attributes.position.count;geo.dispose();
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('normal',new T.BufferAttribute(norm,3));
      geo.setIndex(new T.BufferAttribute(idx,1));
      const mesh=new T.Mesh(geo,m);mesh.name=g.name;
      if(m.userData.live)mesh.userData.dynamicMat=true;
      (g.owner||g).add(mesh);
    }
    batches.clear();
  }
  function rod(g,m,p,q,r,n=18,r2=r){
    const u=vec(...q).sub(vec(...p));
    const geo=new T.CylinderGeometry(r2,r,u.length(),n);
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,u.normalize()));
    put(g,m,geo,p.map((x,i)=>(x+q[i])/2));
  }
  function disc(g,m,p,r,depth,n=32){
    put(g,m,new T.CylinderGeometry(r,r,depth,n).rotateX(PI/2),p);
  }
  function ring(g,m,p,r,bore,h,n=40){
    const path=[[bore,-h/2],[r,-h/2],[r,h/2],[bore,h/2],[bore,-h/2]];
    put(g,m,new T.LatheGeometry(path.map(v=>new T.Vector2(...v)),n).rotateX(PI/2),p);
  }
  function hex(g,p,r){
    disc(g,steel,p,r*1.22,1.5);disc(g,nickel,V(p,0,0,1.6),r,3.5,6);disc(g,black,V(p,0,0,3.41),r*.51,.2,6);
  }
  function cable(g,m,coords,r,n=28,sides=7){
    put(g,m,new T.TubeGeometry(new T.CatmullRomCurve3(coords.map(p=>vec(...p)),false,'catmullrom',.33),n,r,sides));
  }
  function shape(coords){return new T.Shape(coords.map(p=>new T.Vector2(...p)))}
  function casting(g,m,path,p,depth,b=.7,angle=0){
    const geo=new T.ExtrudeGeometry(path,{depth:depth-2*b,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelSegments:2,curveSegments:7});
    geo.translate(0,0,b-depth/2);geo.rotateZ(angle);put(g,m,geo,p);
  }
  function capsule(g,m,a,b,r,depth){
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]),s=new T.Shape();
    s.absarc(0,0,r,PI/2,1.5*PI,false);s.absarc(length,0,r,-PI/2,PI/2,false);s.closePath();
    casting(g,m,s,a,depth,.45,Math.atan2(b[1]-a[1],b[0]-a[0]));
  }
  const lever=part('lever'),selector=part('selector');
  // Both short cranks have the same throw. A parallelogram keeps the chosen
  // eye-to-eye span of the quickshift linkage fixed throughout the foot stroke.
  const pedalPivot=[169,318,185],shaft=[58,498,185],arm=[31,9,12];
  const fixed=body(lever,'pedalMount',pedalPivot),pedal=body(lever,'pedal',pedalPivot);
  const spindle=body(lever,'shiftShaft',shaft);
  const link=body(lever,'quickShiftLink',V(pedalPivot,...arm));
  const L=Math.hypot(shaft[0]-pedalPivot[0],shaft[1]-pedalPivot[1]);
  link.rotation.z=Math.atan2(shaft[1]-pedalPivot[1],shaft[0]-pedalPivot[0]);
  capsule(fixed,gun,[0,0,-16],[22,62,-16],10,10);
  disc(fixed,satin,[0,0,-9],11,5);disc(fixed,steel,[0,0,0],5.5,28);
  disc(fixed,gun,[22,62,-9],10,6);hex(fixed,[22,62,-5],6);
  const plate=shape([[-76,8],[-37,5],[-27,-2],[-6,-10],[4,-10],[34,4],[35,13],[27,15],[5,10],[-4,10],[-28,18],[-44,20],[-75,20]]);
  const slot=shape([[-57,12],[-42,10],[-34,13],[-39,15],[-57,16]]);
  plate.holes.push(slot);
  casting(pedal,satin,plate,[0,0,0],10,1.1);
  disc(pedal,steel,[0,0,0],12.2,13);ring(pedal,nickel,[0,0,7],9.45,5.7,2);
  hex(fixed,[0,0,9],6.5);
  disc(pedal,steel,[-74,14,1],9,12);disc(pedal,nickel,[-74,14,9],7,8);
  disc(pedal,black,[-74,14,25],9.5,27);
  for(let i=0;i<8;i++)disc(pedal,grip,[-74,14,14.8+i*3.05],10.5,2.25);
  disc(pedal,steel,[-74,14,39],7.6,1.5);disc(pedal,dark,[-74,14,40],4,1,6);
  body(pedal,'pedalTip',[-74,14,40]);
  // Splined shaft, rocker, return spring and two ball joints.
  const shiftSpindle={owner:spindle,name:'shiftSpindle'};
  rod(shiftSpindle,steel,[0,0,-95],[0,0,4],7.5,24);
  ring(spindle,gun,[0,0,-70],12.7,7.6,12);
  ring(spindle,satin,[0,0,-62],11.5,7.65,3);
  const coil=[];
  for(let i=0;i<=100;i++)coil.push(polar([0,0,0],i*tau/16,10,-57+i*.19));
  cable(spindle,gun,coil,1.28,120);
  const rockerArm={owner:spindle,name:'rockerArm'};
  capsule(rockerArm,steel,[0,0,0],[31,9,0],7.8,9.4);
  disc(rockerArm,satin,[0,0,0],12,14);hex(rockerArm,[0,0,8],7.1);
  rod(rockerArm,gun,[-9,-11,1],[-9,7,1],2.25,10);
  rod(rockerArm,satin,[-9,6,1],[-9,11,1],4,6);
  body(spindle,'shiftArm',[0,0,10]);
  for(const s of [-1,1]){
    const x=s>0?0:L;
    const joint={owner:link,name:s>0?'lowerJoint':'upperJoint'};
    disc(joint,steel,[x,0,-4],5.4,14);
    disc(joint,satin,[x,0,0],8.5,9.4);
    disc(joint,gun,[x,0,5],6,2.5);
    hex(joint,[x,0,7],4.6);
    rod(joint,satin,[x+5*s,0,0],[x+17*s,0,0],5.6,16,3.6);
    rod(joint,steel,[x+16*s,0,0],[x+32*s,0,0],3.3,16);
    rod(joint,gun,[x+22*s,0,0],[x+28*s,0,0],5.6,6);
  }
  const axisBody=owner=>(m,x1,x2,r,n=24,r2=r)=>rod(owner,m,[x1,0,0],[x2,0,0],r,n,r2);
  const axial=axisBody(link);
  axial(satin,28,L-28,4.2);axial(steel,31,49,6);axial(steel,L-52,L-28,6);
  axial(nickel,48,54,6,18,4.2);axial(nickel,L-57,L-52,4.2,18,6);
  // The luminous band is a teaching overlay for the pressure signal, not a lamp.
  const sensor=accent();
  const middle=L*.46;
  const quickSensorBody={owner:link,name:'quickSensorBody'};
  const sensorBand=axisBody(quickSensorBody);
  sensorBand(gun,middle-34,middle+34,8.1,8);
  sensorBand(black,middle-27,middle+27,10,24);
  sensorBand(sensor,middle-19,middle+19,10.5);
  for(const s of [-1,1]){
    sensorBand(nickel,middle+s*20,middle+s*21.8,10.55);
    sensorBand(steel,middle+s*27,middle+s*29,9.7);
  }
  put(quickSensorBody,dark,new T.BoxGeometry(20,9,13),[middle,-10,0]);
  put(quickSensorBody,red,new T.BoxGeometry(6,5,10),[middle+10,-12,0]);
  cable(link,black,[[middle+8,-12,0],[middle+21,-15,0],[middle+45,-13,-3],[L-38,-9,-4],[L-12,-13,-6],[L-5,-22,-21],[L,-37,-32]],2.25,35);
  body(link,'quickSensor',[middle,0,0]);

  const O=[60,366],C=[104,456],lineAngle=Math.atan2(C[1]-O[1],C[0]-O[0]);
  const guide=polar(O,lineAngle,68),distance=Math.hypot(C[0]-O[0],C[1]-O[1]);
  const base=body(selector,'forkRail'),drum=body(selector,'shiftDrum',[...C,0]);
  const bearing=body(selector,'drumSeats',[...C,0]);
  const sector=tau/6,station=gear=>gear===0?.5:gear-1;
  // Track section is a smooth rise, short central dwell, then the next rise.
  // The same function generates both the milled groove and its following pin.
  const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  function stroke(index,pair){
    const bump=n=>{
      const dist=Math.abs((index-n)-6*Math.round((index-n)/6));
      return smooth((.47-dist)/.41);
    };
    return 3.44*(bump(pair*2+1)-bump(pair*2));
  }
  const centers=[-65.5,.5,66.5],probe=lineAngle+PI;
  function skin(){
    const n=144;
    const zones=[[0,21.6]];
    for(let j=0;j<3;j++)zones.push([1,21.6],[2,20.9],[3,18.9],[4,18.9],[5,20.9],[6,21.6]);
    zones.push([7,21.6]);
    const all=new T.BufferGeometry(),pos=[],ix=[],recess=[];
    for(let i=0;i<=n;i++){
      const angle=i*tau/n;
      for(let j=0;j<zones.length;j++){
        const [kind,r]=zones[j],pair=Math.floor((j-1)/6);
        const z=kind===0?-87:kind===7?87:centers[pair]+stroke((probe-angle)/sector,pair)+[0,-4.1,-3.4,-3.38,3.38,3.4,4.1][kind];
        pos.push(r*cos(angle),r*sin(angle),z);
        if(i&&j){
          const d=i*zones.length+j,b=d-zones.length-1;
          (kind===4||kind===3||kind===5?recess:ix).push(b,d-1,d,b,d,b+1);
        }
      }
    }
    all.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    all.setIndex(ix);all.computeVertexNormals();put(drum,alloy,all);
    const inset=new T.BufferGeometry();inset.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    inset.setIndex(recess);inset.computeVertexNormals();put(drum,groove,inset);
  }
  skin();
  for(const side of [-1,1]){
    disc(drum,steel,[0,0,87*side],21.8,1.6);
    disc(drum,gun,[0,0,93*side],13.5,16);
    ring(bearing,satin,[0,0,92*side],23.4,13.85,8);
    ring(bearing,gun,[0,0,96*side],21.4,15,1.5);
    ring(bearing,nickel,[0,0,97*side],18,14,1.8);
    disc(base,satin,V(guide,0,0,89*side),7,4);
  }
  disc(base,steel,V(guide,0,0,0),5.8,179);
  for(let k=0;k<3;k++)ring(drum,bronze,[0,0,centers[k]+10],21.8,21.1,1.4);
  // Six-lobe star, pin wheel and detent roller. Neutral lies halfway from 1 to 2.
  const axis=Math.atan2(shaft[1]-C[1],shaft[0]-C[0]),seatAxis=axis+PI;
  const starRadius=a=>20.2-3.5*cos(6*a)-4.3*Math.exp(-42*(1-cos(a+sector/2)));
  const rim=[];
  round(144,a=>{
    const radius=starRadius(a-seatAxis);
    rim.push([radius*cos(a),radius*sin(a)]);
  });
  const shiftStar={owner:drum,name:'shiftStar'};
  casting(shiftStar,gun,shape(rim),[0,0,101],6,.25);
  disc(shiftStar,steel,[0,0,105],17.5,2);
  round(6,a=>{
    const p=polar([0,0,0],a+axis-sector/2,13,111);
    disc(shiftStar,nickel,p,2.6,10,16);disc(shiftStar,gun,V(p,0,0,5),1.5,.8,12);
  });
  hex(shiftStar,[0,0,109],7.6);
  body(drum,'drumFace',[0,0,113]);
  const pawl=body(selector,'ratchetArm',[shaft[0],shaft[1],111]);
  capsule(pawl,gun,[0,0,0],polar([0,0],axis+PI,38),6.35,6.5);
  const jaw=shape([[32,-6],[43,-17],[54,-17],[54,-13],[45,-13],[40,-6],[40,6],[45,13],[54,13],[54,17],[43,17],[32,6]]);
  casting(pawl,satin,jaw,[0,0,0],5,.55,axis+PI);
  disc(pawl,steel,[0,0,0],10,8);hex(pawl,[0,0,4],6);
  const guideway=body(bearing,'detentGuide',[0,0,101]);
  guideway.rotation.z=seatAxis;
  const stop=body(guideway,'detentRoller');
  disc(stop,nickel,[0,0,0],6,7);hex(stop,[0,0,5],3.5);
  capsule(stop,steel,[0,0,-4],[8,0,-4],3.9,1.9);
  rod(stop,satin,[7,0,0],[35,0,0],2.8);
  rod(stop,gun,[6,0,0],[8,0,0],5.8);
  rod(guideway,steel,[46,0,0],[54,0,0],7.1,6);
  const spring=body(stop,'detentSpring',[8,0,0]);
  cable(spring,gun,Array.from({length:81},(_,i)=>[16*i/80,4.5*cos(i*tau/16),4.5*sin(i*tau/16)]),.72,90,6);
  const forkData=[];
  // Each yoke sits in the annular groove of one sleeve. Narrow clearances
  // between neighbouring gears limit the visible axial stroke of the sleeve.
  for(const [i,z] of centers.entries()){
    const fork=body(selector,'fork'+i,[...O,z]),sleeve=body(selector,'sleeve'+i,[...O,z]);
    fork.rotation.z=lineAngle;
    const m=accent();
    const bracket=shape([[21,-9],[35,-7],[51,-6],[63,-9],[69,-9],[75,-4],[75,4],[69,9],[63,9],[51,6],[35,7],[21,9]]);
    casting(fork,m,bracket,[0,0,0],4,.6);
    ring(fork,m,[68,0,0],8.2,5.95,15);
    ring(fork,nickel,[68,0,7.5],7.7,6,1.7);
    rod(fork,satin,[74,0,0],[distance-19.4,0,0],2.3,16);
    const tines=[];
    const arc=1.77;
    for(let n=0;n<=28;n++){const a=-arc+2*arc*n/28;tines.push([27.4*cos(a),27.4*sin(a)])}
    for(let n=0;n<=28;n++){const a=arc-2*arc*n/28;tines.push([21.3*cos(a),21.3*sin(a)])}
    casting(fork,m,shape(tines),[0,0,0],2.35,.18);
    for(const side of [-1,1]){
      const p=polar([0,0],side*1.34,22.8);
      disc(fork,bronze,p,2.7,2.65,14);
      ring(sleeve,steel,[0,0,side*1.98],24.5,18.3,1.28);
      round(6,a=>{
        const q=polar([0,0],a,21.1,3.03*side);
        put(sleeve,m,new T.BoxGeometry(4,6,.88).rotateZ(a),q);
      });
    }
    ring(sleeve,m,[0,0,0],20.9,18.3,5.1);
    ring(base,steel,[...O,z],18.15,13.2,5.2,24);
    forkData.push({fork,sleeve,m});
  }
  const anchorFork=body(selector,'activeFork'),anchorSleeve=body(selector,'dogSleeve');
  finish();
  const inactive=new T.Color(0x286783),selected=new T.Color(0x12b9bb);
  const upSignal=new T.Color(0x119bd6),downSignal=new T.Color(0xec7926);
  // A dog reaches the gear face after crossing 6.50 - 3.47 mm of clearance.
  // Invert the smooth step used to cut the tracks to obtain that drum angle.
  const edge=.47-.41*(.5-sin(Math.asin(1-2*(6.50-3.47)/3.44)/3));
  function update(d){
    const s=d.shift,p=s?s.p:0,dir=s?s.dir:0;
    const a=station(s?s.from:d.gear),b=station(s?s.to:d.gear);
    const travel=Math.abs(b-a);
    const first=s?.from ? edge : 0,last=s?.to ? edge : 0;
    // Use the same uncoupled window as the transmission speed match.
    const drumTravel=first*smooth((p-.35)/.105)+(travel-first-last)*smooth((p-.455)/.16)+last*smooth((p-.615)/.035);
    const u=travel?drumTravel/travel:0;
    const index=a+(b-a)*u;
    const leverAmount=(.34*smooth(p/.20)+.66*u)*(1-smooth((p-.85)/.15));
    const angle=-dir*.30*leverAmount*travel;
    pedal.rotation.z=spindle.rotation.z=pawl.rotation.z=angle;
    pawl.position.z=111+10*smooth((p-.8)/.05)*(1-smooth((p-.975)/.025));
    link.position.set(pedalPivot[0]+arm[0]*cos(angle)-arm[1]*sin(angle),
      pedalPivot[1]+arm[0]*sin(angle)+arm[1]*cos(angle),pedalPivot[2]+arm[2]);
    const signal=s&&s.quick?smooth(p/.15)*(1-smooth((p-.7)/.24)):0;
    sensor.color.setHex(0x26578a).lerp(dir>0?upSignal:downSignal,signal);
    sensor.emissive.setHex(dir>0?0x007bdb:0xe85d14).multiplyScalar(signal*.6);
    drum.rotation.z=index*sector;
    stop.position.x=starRadius(-drum.rotation.z)+5.9;
    spring.scale.x=(46-stop.position.x-8)/16;
    const current=s?(p<.535?s.from:s.to):d.gear;
    const idx=Math.max(0,Math.floor((current-1)/2));
    for(let i=0;i<3;i++){
      const {fork,sleeve,m}=forkData[i],slide=stroke(index,i);
      fork.position.z=sleeve.position.z=centers[i]+slide;
      sleeve.rotation.z=d.output;
      const intensity=Math.abs(slide)/3.44;
      m.color.copy(inactive).lerp(selected,intensity);m.emissive.setHex(0x006c70).multiplyScalar(intensity*.58);
      if(i===idx){
        anchorFork.position.set(guide[0],guide[1],fork.position.z);
        anchorSleeve.position.set(O[0]-19.3,O[1]-5.2,fork.position.z);
      }
    }
  }
  update({gear:3,output:0});drive?.(update);
};

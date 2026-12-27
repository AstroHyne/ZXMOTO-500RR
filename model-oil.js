// Sectioned lubrication circuit, in the existing engine coordinates (mm).
// Same-series plates 7372–74 show a pump with two rotors, a pickup screen
// and a replaceable paper element. Passage routing and rotor sizes are schematic.
window.makeOilFlow=function makeOilFlow({T,part,drive}){
  const {PI,sin,cos,hypot}=Math,tau=2*PI;
  const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),X=v(1),Y=v(0,1),Z=v(0,0,1);
  const up=axis=>new T.Quaternion().setFromUnitVectors(Y,axis);
  const E=(x,y,z)=>v(x,y,z).applyAxisAngle(Z,.35).add(v(-110,383));
  function group(parent,name,p=v()){
    const g=new T.Group();g.name=name;g.position.copy(p);parent.add(g);return g;
  }
  function section(id){
    const g=group(part(id),id+'-oil-section');g.userData.fluids='oil';return g;
  }
  const pan=section('sump'),filter=section('oilFilter'),casework=section('crankcase');
  const pickup=group(pan,'oilPickup'),pump=group(casework,'oilPump',v(-149,297,-105));
  const gallery=group(casework,'oilGallery'),returns=group(casework,'oilReturn');
  const rotor=group(casework,'crankDrillings',v(-110,383));
  const metal=(color,metalness=.55,roughness=.36,extra={})=>new T.MeshStandardMaterial({color,metalness,roughness,...extra});
  const alloy=metal(0xafb8c4),silver=metal(0xdbe0e5,.73,.23),gun=metal(0x445062),rubber=metal(0x283240,.14,.64);
  const paper=metal(0xeab55f,.08,.64,{side:T.DoubleSide}),brass=metal(0xbb8135);
  const transparent=(color,opacity,extra={})=>new T.MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false,...extra});
  const glass=metal(0x97b6cf,.08,.27,{transparent:true,opacity:.17,depthWrite:false,side:T.DoubleSide});
  const oil=transparent(0xf4a017,.29,{side:T.DoubleSide}),surface=transparent(0xffbd37,.35,{side:T.DoubleSide});
  const split=transparent(0xf07614,.34);
  const rootKey=g=>g===pump?'oilPump':g===pickup?'oilPickup':g===filter?'oilFilter':g===pan?'sump':g===returns?'oilReturn':g===rotor?'crank':'oilGallery';
  function place(g,obj,key=rootKey(g),order=0){
    obj.userData.dynamicMat=true;obj.userData.fluidKey=key;obj.renderOrder=order;
    g.add(obj);return obj;
  }
  const mesh=(g,geo,m,key,order)=>place(g,new T.Mesh(geo,m),key,order);
  // Hardware of identical geometry is submitted as one instanced draw.
  const batches=new Map(),one=v(1,1,1);
  function repeat(g,geo,m,p,axis=Y){
    let b=batches.get(geo);
    if(!b){b={g,m,transforms:[]};batches.set(geo,b)}
    b.transforms.push(new T.Matrix4().compose(p,axis.isQuaternion?axis:up(axis),one));
  }
  function finish(){
    for(const [geo,{g,m,transforms}] of batches){
      const batch=place(g,new T.InstancedMesh(geo,m,transforms.length));
      transforms.forEach((matrix,i)=>batch.setMatrixAt(i,matrix));
    }
  }
  function body(g,m,geometry,p,axis=Y,key){
    const obj=mesh(g,geometry,m,key,m.transparent?2:0);
    obj.position.copy(p);obj.quaternion.copy(up(axis));return obj;
  }
  function disk(g,m,p,axis,r,h,n=44){return body(g,m,new T.CylinderGeometry(r,r,h,n),p,axis)}
  function ringGeometry(r,t,h,n=48){
    const q=h/2;
    return new T.LatheGeometry([[r-t,-q],[r,-q],[r,q],[r-t,q],[r-t,-q]].map(a=>new T.Vector2(...a)),n);
  }
  function ring(g,m,p,axis,r,t,h,key){return body(g,m,ringGeometry(r,t,h),p,axis,key)}
  function extrude(g,m,shape,p,h,name){
    const geo=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false,curveSegments:48});
    geo.translate(0,0,-h/2);
    const obj=mesh(g,geo,m);obj.position.copy(p);obj.name=name;return obj;
  }
  const wrap=x=>x-Math.floor(x);
  const path=pts=>new T.CatmullRomCurve3(pts.map(p=>p.isVector3?p:v(...p)));
  const shades={suction:0xb77718,pressure:0xf57113,drain:0x079689};
  const fronts={suction:0x984f00,pressure:0xe24c00,drain:0x00786d};
  const materials=new Map(),runs=new Map();
  // Each directed channel has a clear wall, an oil core and moving arrowheads.
  // X-ray contrast is limited to the sections drilled into solid metal.
  function channel(g,points,r,kind='pressure',inside=false,key=rootKey(g)){
    const curve=path(points),length=curve.getLength(),n=Math.max(10,Math.ceil(length/5));
    const cache=kind+(inside?'-section':'');
    if(!materials.has(cache)){
      materials.set(cache,{
        wall:transparent(shades[kind],inside?.21:.15,{depthTest:!inside}),
        core:transparent(shades[kind],inside?.68:.49,{depthTest:!inside}),
        arrow:transparent(inside?0xffdf71:fronts[kind],.99,{depthTest:!inside})
      });
    }
    const {wall,core,arrow}=materials.get(cache);
    const casing=mesh(g,new T.TubeGeometry(curve,n,r,12,false),wall,key,inside?6:1);
    const stream=mesh(g,new T.TubeGeometry(curve,n,.65*r,9,false),core,key,inside?7:2);
    stream.raycast=()=>{};
    if(inside)casing.raycast=()=>{};
    const id=g.uuid+cache;
    if(!runs.has(id))runs.set(id,{g,arrow,inside,key,segments:[],count:0});
    const b=runs.get(id),count=Math.max(1,Math.round(length/(r*7.8)));
    b.segments.push({curve,r,count,step:65/length,offset:b.count*.38});b.count+=count;
  }
  const arrowShape=new T.LatheGeometry([[0,-1.44],[.34,-1.44],[.34,-.32],[.89,-.32],[0,1.38]].map(p=>new T.Vector2(...p)),12);
  function signs(){
    for(const b of runs.values()){
      b.obj=place(b.g,new T.InstancedMesh(arrowShape,b.arrow,b.count),b.key,b.inside?8:4);
      b.obj.name='oil-direction';b.obj.raycast=()=>{};b.obj.frustumCulled=false;
      b.obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
    }
  }
  const axis=v(),mark=new T.Object3D();
  function circulate(phase){
    for(const {obj,segments} of runs.values()){
      let i=0;
      for(const {curve,r,count,step,offset} of segments){
        for(let j=0;j<count;j++){
          const u=wrap(phase*step+(j+offset)/count);
          curve.getPointAt(u,mark.position);curve.getTangentAt(u,axis);
          mark.quaternion.setFromUnitVectors(Y,axis);mark.scale.setScalar(r*Math.min(1,u*11,(1-u)*11));
          mark.updateMatrix();obj.setMatrixAt(i++,mark.matrix);
        }
      }
      obj.instanceMatrix.needsUpdate=true;
    }
  }
  // A stepped sump and horizontal free surface surround the submerged strainer.
  function contour(w,d,r){
    const s=new T.Shape(),a=w/2,b=d/2;
    s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);
    s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);
    s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);
    s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);return s;
  }
  function tray(m,p,w,d,r,h,border=0){
    const s=contour(w,d,r);
    if(border)s.holes.push(contour(w-2*border,d-2*border,r-border));
    const o=mesh(pan,new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:5}),m);
    o.rotation.x=-PI/2;o.position.copy(p);return o;
  }
  tray(alloy,v(-68,202,20),117,136,14,5);
  tray(glass,v(-68,207,20),117,136,14,36,2.4);
  tray(glass,v(-51,243,0),174,202,15,20,2.4);
  tray(glass,v(-51,241,0),174,202,15,2);
  tray(gun,v(-51,263,0),180,206,15,3.5,8);
  tray(silver,v(-51,266,0),180,206,15,1,6);
  tray(oil,v(-68,207,20),111,130,11,30);
  const level=tray(surface,v(-68,237,20),111,130,11,.6);level.name='oil-level';
  const fin=new T.BoxGeometry(94,5,3.4);
  for(let k=-3;k<=3;k++)repeat(pan,fin,gun,v(-68,201,20+17*k));
  disk(pan,silver,v(-105,196,20),Y,10,8,6);
  const boss=new T.CylinderGeometry(5.2,5.2,8,6);
  for(const s of [-1,1])for(const x of [-122,-52,21])repeat(pan,boss,alloy,v(x,262,s*98));
  ring(pickup,alloy,v(-71,218,40),Y,25,2,4);
  ring(pickup,gun,v(-71,225,40),Y,25,3,3);
  const wire=new T.CylinderGeometry(.53,.53,6,6);
  for(let i=0;i<46;i++)repeat(pickup,wire,gun,v(-71+24*cos(i*tau/46),222,40+24*sin(i*tau/46)));
  const strainer=new T.CylinderGeometry(.57,.57,41,6);
  for(let j=-3;j<=3;j++){
    repeat(pickup,strainer,gun,v(-71,217,40+j*3.5),X);
    repeat(pickup,strainer,gun,v(-71+j*3.5,216.5,40),Z);
  }
  const bell=new T.CylinderGeometry(10,25,10,38,1,true);
  body(pickup,glass,bell,v(-71,231,40));
  ring(pickup,silver,v(-71,237,40),Y,10,2,3);
  channel(pickup,[[-71,218,40],[-71,249,40],[-73,261,25],[-88,264,-50],[-117,266,-92],[-145,271,-105]],7.4,'suction');
  // Six-lobe rotor and a seven-tooth eccentric ring. The inner contour
  // is the envelope of outer tooth circles in the shaft's rotating frame.
  // With clockwise drive (+Z view), pockets expand across the lower inlet.
  const count=6,teeth=count+1,e=-2.12,orbit=25,pin=7.15,wall=orbit-pin+2*Math.abs(e);
  const inner=new T.Shape(),outer=new T.Shape(),opening=new T.Path();
  for(let i=0;i<336;i++){
    const a=tau*i/336,b=teeth*a,k=i?'lineTo':'moveTo';
    const dx=orbit*cos(a)+e*teeth*cos(b),dy=orbit*sin(a)+e*teeth*sin(b);
    const t=(pin+.13)/hypot(dx,dy);
    inner[k](orbit*cos(a)+e*cos(b)-t*dx,orbit*sin(a)+e*sin(b)-t*dy);
    const da=a-Math.round(b/tau)*tau/teeth;
    const h=pin*pin-(orbit*sin(da))**2;
    const r=h<0?wall:Math.min(wall,orbit*cos(da)-Math.sqrt(h));
    opening[k](r*cos(a),r*sin(a));
  }
  inner.closePath();opening.closePath();outer.absarc(0,0,26,0,tau,false);outer.holes.push(opening);
  const bore=new T.Path();bore.absarc(0,0,5,0,tau,true);inner.holes.push(bore);
  // A shallow slice exposes each changing pocket even from an oblique angle.
  const rotorIn=extrude(pump,silver,inner,v(0,0,-4.5),3,'oil-inner');
  const rotorOut=extrude(pump,gun,outer,v(e,0,-4.5),3,'oil-outer');
  ring(pump,alloy,v(e),Z,31,4.6,16);
  ring(pump,gun,v(e,0,9),Z,31,4.5,3);
  disk(pump,brass,v(0,0,7),Z,5,30);
  const hub=disk(pump,rubber,v(0,0,-4.1),Z,3.4,2,6);
  const dot=disk(pump,gun,v(9,0,-1.6),Z,1.4,.35,14);
  rotorIn.add(hub,dot);
  disk(pump,alloy,v(e,0,8),Z,26.5,2);
  const headBolt=new T.CylinderGeometry(2.2,2.2,2,6);
  for(let i=0;i<6;i++)repeat(pump,headBolt,gun,v(e+28.7*cos(i*PI/3),28.7*sin(i*PI/3),-8.5),Z);
  for(const s of [-1,1]){
    const y=s>0?0:PI;
    const arc=new T.RingGeometry(8,25,48,1,y,PI);
    const fill=mesh(pump,arc,new T.MeshBasicMaterial({color:s>0?0xff8520:0xe3a521,side:T.DoubleSide}));
    fill.position.z=-2.9;
  }
  // Oil enters the annular space around a pleated, replaceable element
  // and flows inwards through the paper into the clean central bore.
  const F=(x,y=0,z=0)=>v(x,298+y,-27+z);
  ring(filter,alloy,F(-161),X,32,5.4,8);
  ring(filter,gun,F(-169),X,31,3.5,8);
  ring(filter,glass,F(-197),X,30,1.4,48);
  ring(filter,alloy,F(-222),X,31,3.8,3);
  ring(filter,gun,F(-224),X,28,3,2);
  for(const x of [-171,-219])ring(filter,alloy,F(x),X,22,13.4,2.5);
  const folds=[],index=[];
  for(let j=0;j<=52;j++){
    const a=PI+.72+(tau-1.44)*j/52,r=j%2?15.4:21.9;
    for(const x of [-218,-172])folds.push(x,298+r*sin(a),-27+r*cos(a));
    if(j<52){const k=j*2;index.push(k,k+1,k+2,k+1,k+3,k+2)}
  }
  const pleats=new T.BufferGeometry();pleats.setAttribute('position',new T.Float32BufferAttribute(folds,3));pleats.setIndex(index);
  const element=mesh(filter,pleats.toNonIndexed(),paper);element.geometry.computeVertexNormals();pleats.dispose();
  ring(filter,glass,F(-195),X,10,1,45);
  ring(filter,split,F(-195),X,26,4,45);
  ring(pump,gun,v(11,-27,3),v(.88,-.15,.41).normalize(),9.1,1.7,5);
  ring(pump,gun,v(-18,25,11),v(-.1,.35,.93).normalize(),8,2,5);
  channel(filter,[[-166,317,-105],[-168,324,-87],[-171,322,-52],F(-177,24)],6,'pressure');
  for(const a of [0,PI/2,PI,-PI/2])channel(filter,[F(-195,24*sin(a),24*cos(a)),F(-195,3*sin(a),3*cos(a))],3.4);
  channel(filter,[F(-216),F(-158),v(-141,303,-27),v(-145,322,-27),v(-158,337,-27)],5.3);
  // Filter outlet feeds a transverse gallery; five main bearing shells
  // and the cylinder head receive pressure oil in parallel.
  for(const z of [-144,164])channel(gallery,[[-158,337,-27],[-158,337,z]],6.2);
  const plug=new T.CylinderGeometry(6.8,6.8,4,12);
  for(const z of [-144,-72,0,72,144]){
    repeat(gallery,plug,gun,v(-158,337,z),Z);
    channel(gallery,[[-158,337,z],[-132,361,z],[-121.1,372,z]],4.45);
    ring(gallery,split,v(-110,383,z),Z,17.1,1.5,11.8,'crank');
  }
  for(let i=0;i<4;i++){
    const bore=(i-1.5)*72,side=Math.sign(bore),z=bore+side*36,R=(i===0||i===3)?21.5:-21.5;
    // The bearing groove allows continuous feed to a rotating cross drilling.
    const direction=Math.sign(R);
    channel(rotor,[[0,-direction*15.5,z],[0,0,z],[0,R,bore+side*8],[0,R,bore],[0,R+direction*11.8,bore]],2.85,'pressure',true,'crank');
    const oilFilm=ring(rotor,transparent(0xffac28,.66,{depthTest:false}),v(0,R,bore),Z,12.2,1.1,4.5,'rods');
    oilFilm.name='big-end-'+(4-i);oilFilm.renderOrder=6;
  }
  // A riser and small secondary screen precede the camshaft feed.
  channel(gallery,[[-158,337,164],[-168,398,164],[-187,503,164],[-193,545,164],E(0,213,157)],5.5);
  const strainerAxis=v(-.19,.98,0).normalize();
  ring(gallery,glass,v(-193,546,164),strainerAxis,9,1,19);
  for(const t of [-8,8])ring(gallery,alloy,v(-193,546,164).addScaledVector(strainerAxis,t),strainerAxis,9,3,2);
  for(const s of [-1,1]){
    channel(gallery,[E(0,213,157),E(s*37,213,157),E(s*53,224,144),E(s*53,224,133),E(s*53,224,-144)],3.5,'pressure',false,'cams');
    for(const z of [-144,-72,0,72,144]){
      channel(gallery,[E(s*53,224,z),E(s*37,237,z)],2.65,'pressure',true,'cams');
      ring(gallery,split,E(37*s,237,z),Z,12.7,1.3,6,'cams');
    }
  }
  // The head drains outside the bores. Loose drops from the bearings
  // fall to the free surface without a pressurised return gallery.
  channel(returns,[E(-37,224,-144),E(7,201,-163),E(49,176,-175),[-113,484,-177],[-64,343,-170],[-33,289,-135],[-21,265,-74],[-21,237,-25]],5.2,'drain');
  channel(returns,[E(37,224,-144),E(47,204,-160),E(49,176,-175)],4.3,'drain');
  const drops=place(returns,new T.InstancedMesh(new T.SphereGeometry(1,10,8),transparent(shades.drain,.86),6),'oilReturn',4);
  drops.frustumCulled=false;drops.raycast=()=>{};drops.name='oil-drops';
  drops.instanceMatrix.setUsage(T.DynamicDrawUsage);
  function drip(phase){
    for(let j=0;j<6;j++){
      const u=wrap(.85*phase+j/3+(j<3?.48:0)),r=2.85*Math.min(1,u*10,(1-u)*22);
      mark.position.set(-104+26*u,367-130*u*u,j<3?0:72);
      mark.quaternion.setFromUnitVectors(Y,axis.set(-26,260*u,0).normalize());
      mark.scale.set(r,r*(1.4+.9*u),r);mark.updateMatrix();
      drops.setMatrixAt(j,mark.matrix);
    }
    drops.instanceMatrix.needsUpdate=true;
  }
  finish();signs();
  drive(d=>{
    if(d.mode!=='oil')return;
    // Chain drive from clutch basket, with equal sprockets for this model.
    const shaft=-d.crank/ZXDrive.primary;
    rotorIn.rotation.z=shaft;rotorOut.rotation.z=shaft*count/teeth;
    rotor.rotation.z=d.crank+.35;
    circulate(d.thermal.oilPhase);drip(d.thermal.oilPhase);
  });
};

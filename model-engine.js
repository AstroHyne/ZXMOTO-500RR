// ZX459MR — schematic assemblies in mm. Section geometry is based on
// the China manual's bore, stroke and gearbox ratios, and the 500RR plates.
// Mounting coordinates, journal sizes, rod length and cam phases are illustrative.
window.makePowerplant = function makePowerplant({ T, part, drive }) {
  const PI=Math.PI, TAU=2*PI, {sin,cos,sqrt}=Math;
  const V=([x,y,z])=>new T.Vector3(x,y,z), vY=V([0,1,0]);
  const orient=(u)=>new T.Quaternion().setFromUnitVectors(vY,V(u).normalize());
  const rot=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
  const vertical=rot(), zAxis=rot(PI/2), xAxis=rot(0,0,-PI/2);
  const trans=(point,q)=>new T.Matrix4().makeRotationFromQuaternion(q).setPosition(...point);
  const along=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
  const sum=(a,b)=>a.map((v,i)=>v+b[i]);
  const series=(n,fn)=>Array.from({length:n},(_,i)=>fn(i*TAU/n,i));
  const metal=(color,m=.58,r=.35)=>new T.MeshStandardMaterial({color,metalness:m,roughness:r});
  const casting=metal(0xa3aab0,.53,.43), satin=metal(0xc1c6cb,.68,.3),
        steel=metal(0x828991,.74,.28), chrome=metal(0xe5e9ea,.75,.21),
        gun=metal(0x494f55,.74,.36), charcoal=metal(0x2d3239,.34,.51),
        black=metal(0x171b20,.13,.62), deep=metal(0x0e1215,.02,.72),
        gold=metal(0xb7906a,.63,.39), lip=metal(0xd6b794,.66,.3),
        copper=metal(0xb37943,.67,.33), pipeMetal=metal(0xc0ab91,.72,.29),
        nickel=metal(0xb4b8b8,.66,.36), ivory=metal(0xe8e4da,.06,.4),
        red=metal(0xa7211b,.26,.42);
  // Bake the primitives per material so a removable assembly remains a single
  // pick target without one draw call for every fastener, cooling fin and spring.
  const batches=new Map();
  // A removable assembly can hold several rigid bodies with different pivots.
  // Bake each one in its own rest frame so part() remains free to explode it.
  function body(id,role,pivot,extra={}){
    const g=new T.Group();
    g.name=id+'.'+role;
    g.userData={drive:role,...extra};
    g.position.set(...pivot);
    part(id).add(g);
    return g;
  }
  // A fitting is a separate batch, in the same frame as the mesh it attaches to.
  // Keep the meshes directly under the rigid body for motion and clearance checks.
  const fitting=(owner,name)=>({owner,name});
  let local=null;
  function put(id,mat,geom,p=[0,0,0],q=vertical){
    const m=trans(p,q);if(local)m.premultiply(local);
    const owner=id.owner||id;
    if(owner.isGroup){
      const pivot=owner.position;
      m.elements[12]-=pivot.x;m.elements[13]-=pivot.y;m.elements[14]-=pivot.z;
    }
    geom.applyMatrix4(m);
    if(!batches.has(id))batches.set(id,new Map());
    const materials=batches.get(id);
    if(!materials.has(mat))materials.set(mat,[]);
    materials.get(mat).push(geom);
  }
  function finish(){
    for(const [id,materials] of batches){
      const owner=id.owner||id;
      const parent=owner.isGroup?owner:part(owner);
      for(const [material,geos] of materials){
        let count=0,total=0;
        for(const g of geos){count+=g.attributes.position.count;total+=g.index?.count||g.attributes.position.count}
        const positions=new Float32Array(count*3),normals=new Float32Array(count*3);
        const indices=count<65536?new Uint16Array(total):new Uint32Array(total);
        let start=0,offset=0;
        for(const g of geos){
          positions.set(g.attributes.position.array,start*3); normals.set(g.attributes.normal.array,start*3);
          const src=g.index?.array,n=src?.length||g.attributes.position.count;
          for(let j=0;j<n;j++)indices[offset++]=start+(src?src[j]:j);
          start+=g.attributes.position.count;g.dispose();
        }
        const merged=new T.BufferGeometry();
        merged.setAttribute('position',new T.BufferAttribute(positions,3));
        merged.setAttribute('normal',new T.BufferAttribute(normals,3));
        merged.setIndex(new T.BufferAttribute(indices,1));
        const mesh=new T.Mesh(merged,material);
        mesh.name=id.name||id;
        if(owner.isGroup)Object.assign(mesh.userData,owner.userData);
        parent.add(mesh);
      }
    }
    batches.clear();
  }
  const box=(id,mat,c,size,r)=>put(id,mat,new T.BoxGeometry(...size),c,r);
  const cyl=(id,mat,c,r,h,dir=vertical,n=24,rTop=r)=>
    put(id,mat,new T.CylinderGeometry(rTop,r,h,n),c,dir);
  const disk=(id,mat,x,y,z,r,h,n=36)=>cyl(id,mat,[x,y,z],r,h,zAxis,n);
  function bar(id,mat,p,q,r,n=14,r2=r){
    const d=V(q).sub(V(p));
    cyl(id,mat,along(p,q,.5),r,d.length(),orient(d.toArray()),n,r2);
  }
  function line(id,mat,pts,r,n=22,segments=10){
    put(id,mat,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(V)),n,r,segments,false));
  }
  function profile(id,mat,c,dir,points,n=32){
    put(id,mat,new T.LatheGeometry(points.map(([r,p])=>new T.Vector2(r,p)),n),c,dir);
  }
  const ring=(id,mat,c,dir,r,inside,h,n=32)=>profile(id,mat,c,dir,
      [[inside,-h/2],[r,-h/2],[r,h/2],[inside,h/2],[inside,-h/2]],n);
  function cast(id,mat,shape,pos,h,bevel=0,quaternion=vertical){
    const s=new T.ExtrudeGeometry(shape,{depth:h-2*bevel,curveSegments:5,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1});
    s.translate(0,0,-h/2+bevel);put(id,mat,s,pos,quaternion);
  }
  const cut=(shape,x,y,r)=>{
    const hole=new T.Path();hole.absarc(x,y,r,0,TAU,true);shape.holes.push(hole);
  };
  function rounded(w,h,r){
    const a=w/2,b=h/2,sh=new T.Shape();
    sh.moveTo(-a+r,-b);sh.lineTo(a-r,-b);sh.quadraticCurveTo(a,-b,a,-b+r);
    sh.lineTo(a,b-r);sh.quadraticCurveTo(a,b,a-r,b);
    sh.lineTo(-a+r,b);sh.quadraticCurveTo(-a,b,-a,b-r);
    sh.lineTo(-a,-b+r);sh.quadraticCurveTo(-a,-b,-a+r,-b);
    return sh;
  }
  const slab=(id,mat,at,w,h,d,r=6,b=1,q=vertical)=>cast(id,mat,rounded(w-2*b,h-2*b,r),at,d,b,q);
  function screw(id,p,sign,rad=5){
    const [x,y,z]=p; disk(id,steel,x,y,z,rad*1.23,2,12);
    disk(id,chrome,x,y,z+sign*2.6,rad,4,6);disk(id,gun,x,y,z+sign*4.7,rad*.54,.5,6);
  }
  function spring(id,mat,p,q,r,wire,turns){
    const d=V(q).sub(V(p));
    const pts=Array.from({length:turns*11+1},(_,i)=>V([r*cos(TAU*i/11),d.length()*i/turns/11,r*sin(TAU*i/11)]));
    put(id,mat,new T.TubeGeometry(new T.CatmullRomCurve3(pts),turns*11,wire,5),p,orient(d.toArray()));
  }
  function gear(id,mat,center,r,h,count,bore=8,tooth=2,phase=0){
    const shape=new T.Shape();
    series(count,(a,i)=>{
      for(const [off,cr] of [[-.5,r-tooth],[-.32,r-tooth],[-.19,r+tooth],[.18,r+tooth],[.32,r-tooth]]){
        const b=a+off*TAU/count+phase;
        if(i===0&&off===-.5)shape.moveTo(cr*cos(b),cr*sin(b));else shape.lineTo(cr*cos(b),cr*sin(b));
      }
    });
    shape.closePath();if(bore)cut(shape,0,0,bore);cast(id,mat,shape,center,h);
  }
  // Inline-four swept bores and slider-crank. Deck height follows piston
  // compression height plus the crank radius and the illustrative conrod.
  const tilt=.35,C=[-110,383,0],pitch=72,columns=[-1.5,-.5,.5,1.5].map(k=>k*pitch);
  const crankR=43/2,rodL=106;
  const crank=body('crank','crank',C),cylinders=[];
  const cylinderFrame=trans(C,rot(0,0,tilt));
  const enginePt=(x,y,z)=>V([x,y,z]).applyMatrix4(cylinderFrame).toArray();
  local=cylinderFrame;

  for(let i=0;i<=4;i++){
    const z=(i-2)*pitch;
    disk(crank,steel,0,0,z,15,26,26);
    disk(crank,chrome,0,0,z,15.5,15,26);
    if(i===4)break;
    // Outer pistons at TDC and inner pistons at BDC in the rest pose.
    const bore=columns[i],throwR=(i===0||i===3)?crankR:-crankR;
    const dy=throwR,pinY=dy+rodL;
    const link=body('rods','rod',enginePt(0,dy,bore),{index:i});
    const piston=body('pistons','piston',enginePt(0,pinY,bore),{index:i});
    cylinders.push({throwR,link,piston});
    const bolts=fitting(link,'rodBolts'),bearing=fitting(link,'rodBearing');
    const pin=fitting(piston,'wristPin'),rings=fitting(piston,'pistonRings');
    disk(crank,chrome,0,dy,bore,11.8,24,24);
    for(const s of [-1,1]){
      const cheek=new T.Shape();
      cheek.moveTo(-15,22);cheek.quadraticCurveTo(-12,40,0,38);
      cheek.quadraticCurveTo(12,40,15,22);cheek.lineTo(19,0);cheek.lineTo(32,-20);
      cheek.bezierCurveTo(27,-49,-27,-49,-32,-20);cheek.lineTo(-19,0);cheek.closePath();
      cast(crank,gun,cheek,[0,0,bore+18*s],12,1,rot(0,0,dy<0?PI:0));
      disk(crank,steel,0,0,bore+25*s,18.5,3,24);
    }
    // Keep the shank continuous with both bosses and clear of the journal bores.
    const rod=new T.Shape();rod.moveTo(-9,13.3);rod.lineTo(-5.8,rodL-9);
    rod.lineTo(5.8,rodL-9);rod.lineTo(9,13.3);rod.closePath();
    cast(link,satin,rod,[0,dy,bore],10,1.1);
    for(const s of [-1,1]){
      const rodSpot=t=>[0,dy+rodL*t,bore+s*5.1];
      bar(link,gun,rodSpot(.17),rodSpot(.91),3.1,6,2);
      cyl(bolts,steel,[s*15,dy-4,bore],3.8,20,vertical,8);
      cyl(bolts,chrome,[s*15,dy-14,bore],5,4,vertical,6);
    }
    ring(link,satin,[0,dy,bore],zAxis,17,11.95,17);
    ring(bearing,steel,[0,dy,bore],zAxis,14,11.9,19);
    ring(link,satin,[0,pinY,bore],zAxis,11,7.5,15);
    disk(pin,gun,0,pinY,bore,7.4,58.9,18);
    for(const s of [-1,1])disk(piston,deep,0,pinY,bore+29.6*s,4.4,.2,18);
    profile(piston,satin,[0,pinY,bore],vertical,[[22,-14.2],[28.6,-14.2],[29.18,-13.6],[29.18,19],[28.35,21],[0,21]],36);
    for(const offset of [6,10.3,15.4])cyl(rings,gun,[0,pinY+offset,bore],29.47,offset===6?2.6:1.55,vertical,36);
  }
  for(const s of [-1,1])disk(crank,steel,0,0,s*161,11.5,32,20);
  // Water jacket, liners and deck. Bores remain open when the head is lifted.
  function boredDeck(id,m,base,h,w,d){
    const sh=rounded(w,d,15);
    for(const z of columns)cut(sh,0,z,30.1);
    for(const edge of [-1,1])for(let j=-2;j<=2;j++)cut(sh,edge*37,j*pitch,4.6);
    cast(id,m,sh,[0,base+h/2,0],h,0,zAxis);
  }
  boredDeck('block',casting,69,81,104,322);
  boredDeck('block',satin,68,5,113,326);
  boredDeck(fitting('block','headGasket'),gun,149.8,1.6,106,323);
  for(const z of columns)ring('block',steel,[0,109,z],vertical,30.5,29.5,82,36);
  for(const s of [-1,1]){
    for(let j=-2;j<=2;j++)cyl('block',casting,[s*48,109,j*72],9,70,vertical,12);
    for(const h of [83,110,138])box('block',satin,[s*51,h,0],[5,4,310]);
    for(const u of [-1,1])cyl('block',casting,[u*35,110,s*153],10,70,vertical,10);
  }
  // The cylinder head separates from its camshafts, valves, coils and cover.
  const headPlan=rounded(124,333,17),headBolts=fitting('head','headBolts');
  for(const z of columns){
    cut(headPlan,0,z,7.8);
    for(const s of [-1,1])for(const side of [-1,1])cut(headPlan,21*s,z+13*side,8);
  }
  cast('head',casting,headPlan,[0,181,0],61,0,zAxis);
  for(const s of [-1,1]){
    slab('head',casting,[s*57,219,0],13,318,24,4,1,zAxis);
    for(const v of [156,169,209])slab('head',satin,[0,v,0],131,337,4,13,1,zAxis);
    for(const v of [165,178,191,204,217])box('head',satin,[0,v,s*167],[105,3,9]);
    for(const z of [-144,-72,0,72,144]){
      cyl('head',casting,[s*42,216,z],9.2,14,vertical,14);
      cyl(headBolts,chrome,[s*42,224,z],7.4,6,vertical,6);
    }
    for(const z of columns){
      cyl('head',casting,[s*61,183,z],26,13,xAxis,20);
      ring('head',satin,[s*68,183,z],xAxis,24,16,5,22);
      cyl('head',deep,[s*68,183,z],16.2,3,xAxis,20);
      if(s===-1)for(const sign of [-1,1])cyl('head',steel,[-68,182,z+27*sign],3.5,20,xAxis,8);
    }
  }
  // The buckets follow the actual lobes. h is the distance from the shaft
  // to the tangent plane of a flat bucket. Its derivative fixes where the
  // lobe touches that plane. All dimensions here illustrate the mechanism.
  const liftMM=3.4,baseRadius=12.25,camX=37,camY=237;
  const banks=[],followers=[];
  function camProfile(){
    const h=a=>baseRadius+liftMM*ZXDrive.lift(90+a*360/PI,true);
    const eps=1e-5,shape=new T.Shape();
    // Sample the flanks more closely than the circular base.
    for(let i=0;i<168;i++){
      const t=i<54?-PI+i*PI/72:i<114?-PI/4+(i-54)*PI/120:PI/4+(i-114)*PI/72;
      const r=h(t),dr=(h(t+eps)-h(t-eps))/(2*eps);
      shape[i?'lineTo':'moveTo'](r*cos(t)-dr*sin(t),r*sin(t)+dr*cos(t));
    }
    shape.closePath();cut(shape,0,0,8.4,24);return shape;
  }
  const lobe=camProfile();
  for(const [index,z] of columns.entries()){
    // The plug and its coil do not translate. The 1.2 mm electrode gap
    // is centred on local y=152.4, just above the piston at TDC.
    const fixed=body('coils','sparkPlug',enginePt(0,152.4,z),{role:'sparkPlug',index});
    const plug=fitting(fixed,'sparkPlug'),coil=fitting(fixed,'ignitionCoil');
    cyl(plug,nickel,[0,155,z],.85,4,vertical,12);
    cyl(plug,ivory,[0,157,z],1.7,4.9,vertical,16,3.4);
    line(plug,nickel,[[4.1,158,z],[4.1,152.6,z],[3,151.35,z],[-.1,151.35,z]],.45,16,8);
    ring(plug,satin,[0,158,z],vertical,5.1,3.6,1.8,18);
    cyl(plug,steel,[0,165.6,z],5,13.8,vertical,20);
    for(let n=0;n<10;n++)cyl(plug,chrome,[0,159.2+1.32*n,z],5.5,.55,vertical,20,5.15);
    cyl(plug,gun,[0,172.7,z],7.1,1.55,vertical,24);
    cyl(plug,chrome,[0,176.4,z],7.3,6.5,vertical,6);
    cyl(plug,satin,[0,180.4,z],6.3,1.8,vertical,20);
    cyl(plug,ivory,[0,197,z],5.1,32,vertical,22,4.7);
    for(let n=0;n<6;n++)cyl(plug,ivory,[0,193+n*2.6,z],6,1.7,vertical,22,5.5);
    cyl(plug,nickel,[0,215,z],3,8,vertical,14);
    cyl(coil,black,[0,232,z],7.4,39,vertical,18,9);
    cyl(coil,charcoal,[0,258,z],10,15,vertical,20);
    cyl(coil,charcoal,[0,270,z],14,20,vertical,20);
    cyl(coil,black,[0,281,z],15,5,vertical,20);
    box(coil,charcoal,[14,276,z],[20,12,19]);box(coil,black,[23,276,z],[7,9,12]);
  }
  const lowerSeats=fitting('valves','lowerSpringSeat');
  for(const side of [-1,1]){
    const intake=side>0,prefix=intake?'intake':'exhaust',x=camX*side;
    const cam=body('cams',prefix+'Cam',enginePt(x,camY,0),{role:'camshaft',intake});
    banks.push(cam);
    const stemX=side*13.1,stemY=151.4;
    const axis=V([x-stemX,camY-stemY,0]),length=axis.length()-baseRadius;
    axis.normalize();
    const axle=axis.clone().applyAxisAngle(V([0,0,1]),tilt);
    const stemDir=orient(axis.toArray());
    disk(cam,gun,x,camY,0,8.7,327,24);
    for(let j=-2;j<=2;j++){
      disk(cam,chrome,x,camY,72*j,10.5,14,24);
      disk(cam,satin,x,camY,72*j,11.8,6,24);
      // Journal supports stay fixed to the head while the shaft turns.
      const cradle=new T.Shape();
      cradle.moveTo(-13,-21);cradle.lineTo(13,-21);cradle.lineTo(13,0);
      cradle.absarc(0,0,12.2,0,-PI,true);cradle.closePath();
      cast('cams',steel,cradle,[x,camY,72*j],10);
    }
    // Witness marks on both faces make the 2:1 drive visible end-on.
    disk(cam,satin,x,camY,164,10.2,3,22);
    disk(cam,copper,x+6,camY,165.9,2.3,1,12);
    for(const [index,z] of columns.entries()){
      const phase0=ZXDrive.cycle({crank:0},index)*PI/360;
      const peak=(intake?90:630)*PI/360;
      const clocking=Math.atan2(-axis.y,-axis.x)+phase0-peak;
      for(const dz of [-13.4,13.4]){
        const at=t=>[stemX+axis.x*t,stemY+axis.y*t,z+dz];
        const start=V(enginePt(...at(0)));
        const info={index,intake,row:Math.sign(dz)};
        const valve=body('valves',prefix+'Valve',start.toArray(),{role:'valve',...info});
        const stem=fitting(valve,prefix+'Stem'),bucket=fitting(valve,prefix+'Bucket');
        // A short bevel clears the piston near the very ends of the stroke.
        const radius=intake?10.25:9.7;
        bar(stem,satin,at(0),at(1.5),8.3,22,radius);
        bar(stem,satin,at(1.5),at(2.25),radius,22);
        bar(stem,steel,at(2.25),at(3.25),radius,22,8);
        bar(stem,chrome,at(3.25),at(6),8,18,3);
        bar(stem,chrome,at(6),at(length-3),2.25,14);
        // Lower spring seat and guide are fixed. The upper retainer and
        // bucket descend with the stem. Only the helix changes length.
        ring('valves',steel,at(34.5),stemDir,4.5,2.5,18,20);
        ring(lowerSeats,gun,at(42.4),stemDir,10,4,2.2,22);
        const bottom=44.6,top=64.5;
        const prior=local;local=null;
        const helix=body('valves',prefix+'Spring',[0,0,0],{role:'spring',...info});
        spring(helix,steel,[0,0,0],[0,top-bottom,0],8.3,1.18,5);
        local=prior;
        helix.position.fromArray(enginePt(...at(bottom)));
        helix.quaternion.setFromUnitVectors(vY,axle);
        bar(fitting(valve,'upperSpringSeat'),satin,at(top+1.1),at(top+3.8),10.25,20);
        bar(bucket,gun,at(top+3.8),at(length-.85),10.6,22);
        bar(bucket,chrome,at(length-.85),at(length),10.6,22);
        followers.push({start,axle,valve,helix,index,intake,springLength:top-bottom});
        cast(cam,steel,lobe,[x,camY,z+dz],10,0,rot(0,0,clocking));
        for(const s of [-1,1]){
          disk(cam,copper,x+12.2*cos(clocking),camY+12.2*sin(clocking),z+dz+s*5.1,1.5,.32,10);
        }
      }
    }
  }
  // Timing drive in the cylinder plane. Join two cam wheels and the crank
  // wheel using their common external tangents. Use the pitch-circumference
  // measured in teeth on the wraps and in link lengths on the straights.
  function makeTiming(){
    const z=-160,small=14,large=2*small,ds=TAU/small,dl=TAU/large;
    const distance=Math.hypot(camX,camY);
    function path(step){
      const r=step/(2*sin(ds/2)),R=step/(2*sin(dl/2));
      const a=PI+Math.atan2(camX,camY)+Math.asin((R-r)/distance);
      const top=2*camX/step,run=Math.sqrt(distance**2-(R-r)**2)/step;
      const wrap=(a-PI/2)/dl,low=(3*PI-2*a)/ds;
      return {r,R,a,top,run,wrap,low,n:top+2*(wrap+run)+low};
    }
    const count=2*Math.round(path(6).n/2);
    let lo=5.5,hi=6.5;
    for(let i=0;i<40;i++){
      const mid=(lo+hi)/2;
      if(path(mid).n>count)lo=mid;else hi=mid;
    }
    const step=(lo+hi)*.5,{r,R,a,top,run,wrap,low}=path(step);
    const rim=step*.27;
    const driver=body('cams','timingSprocket',C,{role:'timingSprocket'});
    function wheel(g,x,y,rad,n,phase){
      const shape=new T.Shape(),delta=TAU/n;
      // Roller seats are phased to put the nearest tooth between two pins.
      series(n,(t,i)=>{
        for(const f of [-.5,-.39,-.30,-.215,-.135,.135,.215,.30,.39]){
          const v=phase+t+(.5+f)*delta,flank=(.5-Math.abs(f))*delta;
          const radius=Math.abs(f)<.2?rad+step*.24:
            rad*cos(flank)-sqrt((step*.315)**2-(rad*sin(flank))**2);
          shape[i||f>-.5?'lineTo':'moveTo'](radius*cos(v),radius*sin(v));
        }
      });
      shape.closePath();cut(shape,0,0,n===small?11:8.2,36);
      if(n===large){
        series(5,t=>cut(shape,16*cos(t),16*sin(t),4.2,13));
        disk(g,satin,x,y,z-3,10,3,24);
        screw(g,[x,y,z-5],-1,5);
        disk(g,copper,x+20*cos(phase),y+20*sin(phase),z-2.8,1.5,.7,10);
      }
      cast(g,gun,shape,[x,y,z],5);
    }
    wheel(banks[1],camX,camY,R,large,PI/2);
    wheel(banks[0],-camX,camY,R,large,PI/2-top*dl);
    wheel(driver,0,0,r,small,a-(top+wrap+run)*ds);
    const chain=body('cams','timingChain',C,{role:'timingChain'});
    chain.rotation.z=tilt;
    const bounds=new T.Box3(V([-73,-21,z-9]),V([73,camY+R+6,z+9]));
    function instances(name,geometry,material,n){
      const m=new T.InstancedMesh(geometry,material,n);
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      m.name=name;m.userData={...chain.userData};
      m.boundingBox=bounds.clone();m.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
      chain.add(m);return m;
    }
    const pins=instances('timingPins',new T.CylinderGeometry(1,1,13.8,9).rotateX(PI/2),satin,count);
    const rollers=instances('timingRollers',new T.CylinderGeometry(rim,rim,7.8,10).rotateX(PI/2),steel,count);
    const s=new T.Shape(),end=step/2;
    s.absarc(end,0,2.3,-PI/2,PI/2,false);
    s.quadraticCurveTo(0,1,-end,2.3);
    s.absarc(-end,0,2.3,PI/2,PI*1.5,false);
    s.quadraticCurveTo(0,-1,end,-2.3);s.closePath();
    const plate=new T.ExtrudeGeometry(s,{depth:1.1,curveSegments:4,bevelEnabled:false});
    plate.translate(0,0,-.55);
    const plates=instances('timingPlates',plate,metal(0xffffff,.53,.32),2*count);
    const mark=new T.Color(0xf79b23),light=new T.Color(0x939ba6),dark=new T.Color(0x424d58);
    for(let i=0;i<count;i++){
      const color=i%29<3?mark:i%2?light:dark;
      plates.setColorAt(2*i,color);plates.setColorAt(2*i+1,color);
    }
    const nodes=new Float64Array(2*(count+1)),m=new T.Matrix4();
    const ox=r*cos(a),oy=r*sin(a),ar=Math.cos(a),br=Math.sin(a);
    let prev=NaN;
    function move(angle){
      if(prev===angle)return;
      prev=angle;driver.rotation.z=angle;
      const offset=(angle/ds%count+count)%count;
      for(let i=0;i<count;i++){
        let t=offset+i,x,y;
        if(t>=count)t-=count;
        if(t<top){
          x=camX-step*t;y=camY+R;
        }else if((t-=top)<wrap){
          x=-camX-R*sin(dl*t);y=camY+R*cos(dl*t);
        }else if((t-=wrap)<run){
          x=ox+step*(run-t)*br;y=oy-step*(run-t)*ar;
        }else if((t-=run)<low){
          x=r*cos(a+t*ds);y=r*sin(a+t*ds);
        }else if((t-=low)<run){
          x=-ox-step*t*br;y=oy-step*t*ar;
        }else{
          t=wrap-(t-run);
          x=camX+R*sin(dl*t);y=camY+R*cos(dl*t);
        }
        nodes[2*i]=x;nodes[2*i+1]=y;
      }
      nodes[2*count]=nodes[0];nodes[2*count+1]=nodes[1];
      for(let i=0;i<count;i++){
        const x=nodes[2*i],y=nodes[2*i+1],dx=nodes[2*i+2]-x,dy=nodes[2*i+3]-y;
        m.makeTranslation(x,y,z);pins.setMatrixAt(i,m);rollers.setMatrixAt(i,m);
        const u=dx/step,v=dy/step,shift=i%2?5.75:4.48;
        m.set(u,-v,0,x+dx/2,v,u,0,y+dy/2,0,0,1,z+shift,0,0,0,1);
        plates.setMatrixAt(i*2,m);m.elements[14]=z-shift;plates.setMatrixAt(i*2+1,m);
      }
      plates.instanceMatrix.needsUpdate=pins.instanceMatrix.needsUpdate=rollers.instanceMatrix.needsUpdate=true;
    }
    move(0);
    return move;
  }
  const timingDrive=makeTiming();
  // Top cover with raised cam tunnels, spark-plug wells and rubber gasket.
  for(const [y,h,mat] of [[230,2,black],[243,23,casting],[255,5,satin]]){
    const sh=rounded(136,342,16);
    for(const z of columns)cut(sh,0,z,11.3);
    cast(y===230?fitting('headCover','headCoverGasket'):'headCover',mat,sh,[0,y,0],h,0,zAxis);
  }
  const coverWashers=fitting('headCover','headCoverWashers'),coverBolts=fitting('headCover','headCoverBolts');
  for(const side of [-1,1]){
    disk('headCover',casting,side*37,246,0,17.6,329,24);
    for(const z of [-140,0,140]){
      cyl('headCover',casting,[side*39,259,z],13,14,vertical,16);
      cyl(coverWashers,black,[side*39,266,z],8.5,2,vertical,12);
      cyl(coverBolts,chrome,[side*39,269,z],6.6,5,vertical,6);
    }
    box('headCover',satin,[side*60,242,0],[9,13,307]);
  }
  for(const z of columns)ring('headCover',black,[0,259,z],vertical,17,10.5,5,16);
  local=null;
  // Right-side primary drive and constant-mesh gearbox. Integer tooth counts
  // illustrate ratios that round to those in the manual. Each mating pair
  // has the same module and is indexed tooth-to-space along its centre line.
  const input=[8,421],output=[60,366];
  const span=Math.hypot(52,55),inAngle=Math.atan2(-55,52);
  const mainSpan=Math.hypot(118,38),mainAngle=Math.atan2(38,118);
  const basket=body('clutch','basket',[...input,-143]);
  const primaryWheel=body('clutch','primary',[...input,-143]);
  const hub=body('clutch','input',[...input,-161]);
  const shaftIn=body('gearbox','input',[...input,0]);
  const shaftOut=body('gearbox','output',[...output,0]);
  const pairs=[];
  // Sampled involute flanks with running clearance. These teaching dimensions
  // are not measurements of the manufacturer's gears.
  function wheel(id,mat,xyz,count,r,phase,face,bore){
    const pressure=25*PI/180,base=r*cos(pressure),module=2*r/count;
    const root=r-module*1.06, tip=r+module*.86, foot=Math.max(root,base);
    const offset=.96*PI/(2*count)+Math.tan(pressure)-pressure;
    const flank=Array.from({length:5},(_,i)=>{
      const radius=foot+(tip-foot)*i/4;
      const t=sqrt(Math.max(0,(radius/base)**2-1));
      return [radius,offset-t+Math.atan(t)];
    });
    if(foot>root)flank.unshift([root,flank[0][1]]);
    const shape=new T.Shape();
    series(count,(a,i)=>{
      const v=a+phase;
      for(let j=0;j<flank.length;j++){
        const [rr,q]=flank[j];
        shape[i||j?'lineTo':'moveTo'](rr*cos(v-q),rr*sin(v-q));
      }
      for(let j=flank.length-1;j>=0;j--){
        const [rr,q]=flank[j];
        shape.lineTo(rr*cos(v+q),rr*sin(v+q));
      }
    });
    shape.closePath();cut(shape,0,0,bore,28);
    if(root>30)series(6,a=>cut(shape,root*.72*cos(a),root*.72*sin(a),root*.102,12));
    cast(id,mat,shape,xyz,face);
    // One witness mark on both faces makes rotation legible even at low rpm.
    const [x,y,z]=xyz;
    for(const s of [-1,1]){
      const track=root-2;
      disk(id,copper,x+track*cos(phase),y+track*sin(phase),z+s*(face/2+.18),1.42,.4,10);
    }
  }
  wheel(crank,steel,[-110,383,-143],39,mainSpan*39/115,mainAngle,14,14);
  wheel(primaryWheel,steel,[...input,-143],76,mainSpan*76/115,mainAngle+PI+PI/76,13,21);
  disk(shaftIn,steel,...input,-32,12,270,24);
  disk(shaftOut,steel,...output,11,13,242,24);
  for(const [i,[a,b]] of [[13,37],[18,37],[19,31],[21,29],[25,31],[27,30]].entries()){
    const z=-82+33*i;
    const pinion=body('gearbox','pinion',[...input,z],{gear:i+1,teeth:a});
    const driven=body('gearbox','driven',[...output,z],{gear:i+1,teeth:b});
    pairs.push({pinion,driven,ratio:a/b});
    for(const [g,[x,y],n,phase] of [[pinion,input,a,inAngle],[driven,output,b,inAngle+PI+PI/b]]){
      const radius=span*n/(a+b);
      wheel(g,i%2?steel:satin,[x,y,z],n,radius,phase,20,13.3);
      const collar=Math.min(18,radius-2.4*radius/n);
      ring(g,gun,[x,y,z],zAxis,collar,g===pinion?12:13.1,26,20);
      for(const s of [-1,1])ring(g,chrome,[x,y,z+13.1*s],zAxis,14.6,13.1,1,20);
    }
  }
  for(const [axis,[x,y]] of [[shaftIn,input],[shaftOut,output]]){
    for(const s of [-1,1]){
      disk(axis,gun,x,y,s*99,23,9,24);
      ring(axis,chrome,[x,y,s*104],zAxis,20,16,2,20);
      disk(axis,copper,x,y+17,s*105,2.7,1,12);
    }
  }
  disk(shaftOut,chrome,...output,120,12.5,9,12);
  // The basket and friction plates turn with the primary driven wheel.
  // The intervening steel plates and inner hub turn with the gearbox input.
  ring(basket,gun,[...input,-152],zAxis,68,24,5);
  ring(basket,steel,[...input,-145],zAxis,24,13,16);
  disk(hub,steel,...input,-165,35.5,23);
  const frictionPlates=fitting(basket,'clutchPlates'),steelPlates=fitting(hub,'clutchPlates');
  for(let i=0;i<12;i++){
    const friction=i%2===0;
    ring(friction?frictionPlates:steelPlates,friction?copper:satin,[...input,-155.4-i*1.77],
      zAxis,friction?66.8:64,friction?36:35.4,1.51,44);
  }
  series(12,a=>{
    const vec=r=>[input[0]+cos(a)*r,input[1]+sin(a)*r];
    box(basket,satin,[...vec(69),-163],[5,13,30],rot(0,0,a));
  });
  disk(hub,casting,...input,-177.7,54,4.1);
  series(6,a=>{
    const x=input[0]+cos(a)*35,y=input[1]+sin(a)*35;
    disk(hub,gun,x,y,-181,10,5,14);screw(hub,[x,y,-185],-1,6);
  });
  disk(hub,steel,...input,-183,20,8,20);
  disk(hub,chrome,...input,-188,13,6,6);
  disk(hub,copper,input[0],input[1]+48,-180,3.3,.8,16);
  disk(basket,copper,input[0],input[1]+69,-178.5,2.3,1.2,12);
  // Paired crankcase castings. The rear section is narrower to clear
  // the chain line. Openings provide a view after removing the covers.
  function shellPath(){
    const s=new T.Shape();
    s.moveTo(-213,427);s.lineTo(-66,483);s.lineTo(-25,520);
    s.lineTo(41,520);s.lineTo(72,494);s.lineTo(75,455);
    s.lineTo(97,417);s.lineTo(114,391);s.lineTo(118,348);s.lineTo(103,322);s.lineTo(47,270);s.lineTo(-139,270);
    s.lineTo(-187,308);s.lineTo(-207,336);s.closePath();
    return s;
  }
  const middle=shellPath();
  cast('crankcase',casting,middle,[0,0,0],200,3);
  disk('crankcase',casting,...output,0,61,196,44);
  for(const side of [-1,1]){
    // Mounting ears reaching the three coaxial frame bosses.
    const outer=side*129;
    const ear=new T.Shape();
    ear.moveTo(-70,409);ear.lineTo(-12,518);ear.lineTo(39,592);
    ear.quadraticCurveTo(54,608,70,587);ear.lineTo(80,502);
    ear.lineTo(119,479);ear.lineTo(116,464);ear.lineTo(69,421);ear.closePath();
    cut(ear,52,580,8);
    const hollow=new T.Path();hollow.moveTo(5,514);hollow.lineTo(54,517);
    hollow.lineTo(51,558);hollow.lineTo(33,548);hollow.closePath();ear.holes.push(hollow);
    cast('crankcase',casting,ear,[0,0,outer],17,1);
    for (const [x,y] of [[53,587],[106,474]]) {
      disk('crankcase',casting,x,y,outer,17,32,20);
      disk('crankcase',satin,x,y,side*145,13,4,18);
    }
    disk('head',casting,-218,641,side*154,20,33,20);
    bar('head',casting,[-225,595,side*147],[-218,640,side*147],18,12);
    for(const y of [478,505])bar('crankcase',casting,[y===478?86:54,y,side*95],[y===478?86:54,y,outer],11,10);
    bar('crankcase',casting,[8,454,side*91],[8,454,outer],26,18);
    for(const x of [-10,18,46,74])box('crankcase',casting,[x,365,99*side],[6,78,7]);
  }
  for(const side of [-1,1]){
    const sideCase=new T.Shape();
    sideCase.moveTo(-212,424);sideCase.lineTo(-66,484);sideCase.lineTo(-12,471);
    sideCase.lineTo(-9,291);sideCase.lineTo(-144,291);sideCase.lineTo(-206,348);sideCase.closePath();
    cut(sideCase,-110,383,62);
    cast('crankcase',casting,sideCase,[0,0,128*side],57,0);
    disk('crankcase',gun,-110,383,side*110,61,16);
    disk('crankcase',satin,-110,383,side*124,47,12);
    disk('crankcase',steel,-110,383,side*137,29,9);
    disk('crankcase',satin,-110,383,side*145,17,9,6);
    for(const q of [0,1,2])
      box('crankcase',casting,[50,318+q*36,side*100],[88,7,9]);
    for(const [x,y] of [[-200,415],[-172,330],[-41,305],[81,402],[78,333],[49,473]]){
      const z=side*(x<0?156:100);
      disk('crankcase',casting,x,y,z,12,12,14);screw('crankcase',[x,y,z+side*6],side,6);
    }
    for(const [x,y] of [[-174,452],[52,495]]){
      const z=side*(x<0?151:122);
      disk('crankcase',casting,x,y,z,17,41);screw('crankcase',[x,y,z+side*21],side,9);
    }
    for(const x of [-178,-135,-92,-49]){
      box('crankcase',satin,[x,300,side*142],[6,27,19]);
    }
  }
  for(const z of [-118,-71,-23,23,71,118])box('crankcase',satin,[-199,353,z],[11,83,7]);
  for(const z of [-74,-24,24,74])box('crankcase',casting,[101,369,z],[12,103,7]);
  slab('crankcase',satin,[-44,272,0],187,212,10,9,1,zAxis);
  slab('sump',gun,[-44,264,0],186,207,5,9,1,zAxis);
  slab('sump',casting,[-50,251,0],170,198,21,12,2,zAxis);
  slab('sump',casting,[-68,225,20],117,136,43,15,4,zAxis);
  for(let i=-3;i<=3;i++)box('sump',steel,[-68,204,20+i*18],[103,7,4]);
  cyl(fitting('sump','drainPlug'),chrome,[-104,198,20],10,9,vertical,6);
  for(let j=0;j<8;j++){
    const t=j*PI/4;cyl('sump',chrome,[-44+77*cos(t),237,92*sin(t)],6,11,vertical,6);
  }
  cyl('oilFilter',gun,[-168,298,-27],33,27,xAxis,30);
  cyl('oilFilter',satin,[-188,298,-27],33,12,xAxis,30);
  cyl('oilFilter',charcoal,[-204,298,-27],29,32,xAxis,24);
  const filterCover=fitting('oilFilter','filterCover');
  cyl(filterCover,black,[-221,298,-27],24,8,xAxis,14);
  cyl(filterCover,chrome,[-226,298,-27],10,5,xAxis,6);
  // The starter drives the crankshaft through a compound reduction gear
  // and one-way clutch behind the alternator, on the rider's left.
  const starterAt=[-55,511], idlerAt=[-75,461];
  const motor=fitting('starter','starterMotor'),reduction=fitting('starter','starterReduction');
  const shaft=fitting('starter','starterShaft'),clutchGear=fitting('starter','starterClutchGear');
  disk(motor,nickel,...starterAt,32,32,125);
  disk(motor,satin,...starterAt,-31,32.7,14);
  disk(motor,satin,...starterAt,94,33.5,12);
  disk(motor,steel,...starterAt,101,23,4);
  disk(motor,black,...starterAt,105,16,5);
  disk(motor,chrome,...starterAt,122,9,45);
  for(const k of [-1,1]){
    disk(motor,casting,-55+14*k,478,-33,10,15);
    screw(fitting('starter',k<0?'starter.bolt0':'starter.bolt1'),[-55+14*k,478,-41],-1,6);
  }
  cyl(motor,black,[-55,545,0],11,13,vertical,12);
  cyl(motor,copper,[-55,553,0],6,10,vertical,6);
  gear(motor,gun,[...starterAt,135],14,11,13,7,1.8);
  gear(reduction,steel,[...idlerAt,135],Math.hypot(20,50)-14,11,37,8,1.8);
  gear(reduction,satin,[...idlerAt,149],Math.hypot(35,78)-58,11,26,8,1.8);
  gear(clutchGear,steel,[-110,383,149],58,11,55,15,1.8);
  disk(shaft,steel,...idlerAt,145,9,52,20);
  screw('starter',[...idlerAt,171],1,7);
  ring('starter',gun,[-110,383,158],zAxis,34,14,9);
  // The permanent-magnet bell is driven by the crank. Copper stator
  // windings occupy its recess and are visible when the cover is off.
  const rotor=body('alternator','rotor',C),stator=fitting('alternator','stator');
  profile(rotor,satin,C,zAxis,[[13,161],[54,161],[56,164],[56,197],[52,199],[51,169],[13,169],[13,161]],42);
  disk(rotor,steel,-110,383,176,24,18);
  disk(rotor,gun,-110,383,189,17,9);
  disk(rotor,chrome,-110,383,196,12,8,6);
  series(12,a=>{
    const c=r=>[-110+cos(a)*r,383+sin(a)*r];
    box(rotor,gun,[...c(48.8),184],[4.3,24,26],rot(0,0,a));
    box(stator,steel,[...c(33.4),185],[21,9,24],rot(0,0,a));
    for(let j=0;j<5;j++){
      const p=c(26+j*3.6);
      cyl(stator,copper,[...p,185],7.6,3.1,rot(0,0,a-PI/2),9);
    }
    box(stator,gun,[...c(43.2),185],[3,15,22],rot(0,0,a));
    disk(stator,black,...c(20.5),185,2.6,2,8);
  });
  line('alternator',black,[[-125,419,191],[-155,457,173],[-158,500,167],[-185,546,160]],5,14,8);
  // Satin bronze external timing cover, alternator lid and clutch dome.
  for(const s of [1,-1]){
    const id=s>0?'coverL':'coverR';
    // Keep each M6 head in a separate named batch. The catalogue and
    // workshop replace just this head with a moving bolt at the same seat.
    function coverBolt(key,x,y,z,depth){
      const fastener=fitting(id,id+'.'+key);
      ring(id,gold,[x,y,z-s*depth/2],zAxis,9,3.35,depth,18);
      // Low-detail flange and hex head match ZXMountModel's bolt profile.
      const d=6,flange=d*.165,head=d*.67*.84,lipHeight=d*.022;
      disk(fastener,chrome,x,y,z+s*flange/2,d,flange,24);
      disk(fastener,steel,x,y,z+s*(flange+head/2),d*.86,head,6);
      ring(fastener,chrome,[x,y,z+s*(head+d*.16+lipHeight/2)],zAxis,d*.48,d*.42,lipHeight,20);
    }
    ring(id,black,[-110,383,s*160],zAxis,74,63,6);
    profile(id,gold,C,orient([0,0,s]),[[0,207],[55,207],[63,192],[64,162],[74,162],[75,181],[70,184],[68,199],[62,209],[52,214],[46,217],[0,217]],56);
    ring(id,lip,[-110,383,s*215],zAxis,52,49,3,48);
    series(7,(a,i)=>{
      const x=-110+72*cos(a+.1),y=383+72*sin(a+.1);
      if(s===-1&&x>-63&&y>395)return;
      coverBolt('rimBolt'+i,x,y,s*192,28);
    });
    if(s===1){
      const lug=new T.Shape();
      lug.moveTo(-151,430);lug.lineTo(-80,519);lug.quadraticCurveTo(-55,559,-32,514);
      lug.lineTo(-33,414);lug.lineTo(-90,359);lug.closePath();
      cast(id,gold,lug,[0,0,166],31,2);
      disk(id,gold,-55,511,182,18,9,20);
      for(const [i,[x,y]] of [[-32,467],[-85,516]].entries())coverBolt('lugBolt'+i,x,y,182,26);
      disk(id,gold,-110,383,217,35,2,44);
      for(const n of [1,-1]){
        const crest=new T.Shape();
        for(const [i,[x,y]] of [[-1,0],[-3,6],[-20,6],[-7,13],[22,13],[-1,0]].entries()){
          if(i)crest.lineTo(n*x,n*y);else crest.moveTo(n*x,n*y);
        }
        cast(id,lip,crest,[-110,383,218.5],1);
      }
      ring(id,lip,[-110,383,218],zAxis,36,33.5,1,36);
    }else{
      // Raised lettering on the inspection cover, read from the right.
      const letters=[
        [[[0,6],[8,6],[0,0],[8,0]]], [[[0,6],[8,0]],[[0,0],[8,6]]],
        [[[0,0],[0,6],[4,2],[8,6],[8,0]]], [],
        [[[0,6],[8,6]],[[4,6],[4,0]]], []
      ];
      letters.forEach((segments,i)=>{
        const loc=([x,y])=>[-110+30-i*10.25-x,353+y,-217.6];
        if(!segments.length){
          ring(id,chrome,loc([4,3]),zAxis,3.95,2.55,1.2,15);
        }else for(const pts of segments)for(let j=1;j<pts.length;j++)bar(id,chrome,loc(pts[j-1]),loc(pts[j]),.75,6);
      });
      disk(id,lip,-110,383,-218,19,4,24);
      disk(id,gold,-110,383,-221,16,3,20);
      disk(id,gun,-110,383,-223,9,1,6);
      disk(id,gun,...input,-117,84,8,56);
      ring(id,gold,[...input,-145],zAxis,85,81,51,56);
      profile(id,gold,[...input,0],orient([0,0,-1]),[[84,168],[83,177],[65,186],[45,192],[20,195],[0,195]],56);
      ring(id,lip,[...input,-190],zAxis,50,48,2,48);
      series(10,(a,i)=>{
        const x=input[0]+82*cos(a),y=input[1]+82*sin(a);
        if(x<-43&&y<433)return;
        coverBolt('clutchBolt'+i,x,y,-181,63.5);
      });
      disk(id,black,39,466,-188,15,15,14);
      box(id,charcoal,[39,466,-199],[23,6,7],rot(0,0,.32));
    }
  }
  // Four equal-spaced inlet tracts, injectors and rail beneath the tank.
  const throttleBody=fitting('throttle','throttleBody'),injectors=fitting('throttle','injectors');
  for(const z of columns){
    const p=enginePt(66,183,z),q=[-61,654,z];
    const loc=t=>along(p,q,t);
    bar(throttleBody,black,p,q,20,18);
    bar(throttleBody,satin,loc(.25),loc(.79),24,20);
    for(const t of [.14,.7,.89])bar(throttleBody,steel,loc(t),loc(t+.045),24.7,18);
    bar(throttleBody,charcoal,loc(.86),loc(1.02),22,18,26);
    bar(injectors,steel,loc(.39),[-31,603,z],8,12);
    bar(injectors,black,loc(.53),[-31,603,z],6.3,12);
    box(injectors,charcoal,[-45,612,z],[14,16,12]);
    box(injectors,red,[-43,615,z],[17,4,12]);
    ring('airbox',gun,[-61,657,z],vertical,26,19,16,18);
  }
  disk(fitting('throttle','fuelRail'),satin,-31,603,0,10,256,18);
  disk(throttleBody,steel,-84,621,0,8,294,14);
  for(const s of [-1,1])disk(throttleBody,charcoal,-84,621,s*151,21,12,14);
  slab('airbox',black,[-8,671,0],199,290,43,25,4,zAxis);
  slab('airbox',charcoal,[4,691,0],227,307,9,27,2,zAxis);
  slab('airbox',black,[4,697,0],221,303,4,27,1,zAxis);
  slab('airbox',charcoal,[5,715,0],214,296,34,24,4,zAxis);
  slab('airbox',charcoal,[2,732,0],164,208,17,20,4,zAxis);
  for(const s of [-1,1])for(const x of [-74,-18,46,88]){
    box('airbox',charcoal,[x,693,s*145],[8,53,14]);
    cyl('airbox',chrome,[x,719,s*145],4.7,4,vertical,8);
  }
  for(let j=-3;j<=3;j++)box('airbox',gun,[2,740,j*25],[147,2,3.8]);
  line('throttle',black,[[-31,603,127],[-24,611,149],[-46,640,165],[-106,686,164],[-136,730,148],[-158,743,104],[-165,743,53]],5.7);
  // Sloped radiator, header tanks, closely spaced cooling tubes, single
  // puller fan, expansion vessel and two independent coolant hoses.
  const radFrame=trans([-376,559,0],rot(0,0,.38));
  const radPt=(x,y,z)=>V([x,y,z]).applyMatrix4(radFrame).toArray();
  local=radFrame;
  slab('radiator',gun,[0,0,0],25,259,318,4,1);
  for(let i=-27;i<=27;i++){
    box('radiator',steel,[-13.7,i*4.65,0],[2.2,1.3,306]);
    box('radiator',steel,[13.7,i*4.65,0],[2.2,1.3,306]);
  }
  for(let j=-7;j<=7;j++)box('radiator',charcoal,[-15,0,j*21],[1.2,256,1.9]);
  for(const s of [-1,1]){
    slab('radiator',casting,[0,0,s*165],37,276,29,8,2);
    slab('radiator',steel,[0,129*s,0],35,11,333,3,1);
    for(const v of [-98,94]){
      disk('radiator',charcoal,0,v,s*180,11,6,20);
      screw('radiator',[0,v,s*184],s,6);
    }
    for(const t of [-1,1]){
      box('radiator',casting,[5,s*132,t*121],[23,25,21]);
      cyl('radiator',black,[5,s*138,t*121],12,11,xAxis,14);
      cyl('radiator',chrome,[-2,s*138,t*121],6,18,xAxis,6);
    }
  }
  cyl('radiator',satin,[0,142,-165],15,24,vertical,14);
  const cap=fitting('radiator','radiatorCap');
  cyl(cap,steel,[0,154,-165],23,8,vertical,16);
  cyl(cap,gold,[0,159,-165],16,3,vertical,16);
  // Quasi-radial fan blades around the horizontal shaft.
  ring('fan',charcoal,[36,15,0],xAxis,91,86,29,48);
  cyl('fan',black,[41,15,0],29,44,xAxis,26);
  cyl('fan',gun,[65,15,0],22,8,xAxis,22);
  series(8,a=>{
    const blade=new T.Shape();
    blade.moveTo(19,-7);blade.bezierCurveTo(40,-8,60,3,80,21);
    blade.lineTo(70,45);blade.bezierCurveTo(56,25,33,12,15,10);blade.closePath();
    cast('fan',black,blade,[36,15,0],4,0,rot(a,PI/2,0));
  });
  series(4,a=>{
    const angle=a+PI/4;
    const q=[55,15+88*cos(angle),88*sin(angle)];
    bar('fan',charcoal,[55,15,0],q,5,8);
    bar('fan',gun,q,[16,15+129*cos(angle),129*sin(angle)],6,8);
    cyl('fan',steel,q,6,15,xAxis,6);
  });
  local=null;
  const hoses=[
    [radPt(14,98,165),[-362,681,173],[-318,690,177],[-271,636,181],[-214,568,172],[-183,548,144]],
    [radPt(12,-102,-164),[-289,455,-167],[-246,401,-167],[-221,321,-154],[-177,289,-139],[-147,295,-117]]
  ];
  for(const [i,pts] of hoses.entries()){
    const hose=fitting('coolant',i===0?'radiatorInlet':'radiatorOutlet');
    line(hose,black,pts,12.4,28,12);
    for(const [a,b] of [[pts[0],pts[1]],[pts[5],pts[4]]]){
      bar(hose,casting,a,along(a,b,.29),15,12);
      bar(hose,satin,along(a,b,.43),along(a,b,.57),14,12);
    }
  }
  const pumpCover=fitting('coolant','waterPumpHousing'),bottle=fitting('coolant','expansionTank');
  disk(pumpCover,casting,-149,297,-118,29,31,20);
  disk(pumpCover,steel,-149,297,-136,22,8,20);
  disk(fitting('coolant','thermostatCover'),casting,-182,548,148,23,29,20);
  slab(bottle,ivory,[-314,560,-188],52,126,28,8,2,rot(0,0,.24));
  cyl(bottle,black,[-328,627,-188],14,12,rot(0,0,.24),12);
  line('coolant',charcoal,[[-336,609,-183],[-363,644,-184],[-385,698,-170],radPt(0,149,-165)],4.1,20,7);

  // Plate 7336 and the two exhaust photos. The assemblies split at the
  // spring-loaded slip joint, just below the removable heat shield.
  const runners=body('headers','runners',[0,0,0]),shell=body('silencer','skin',[0,0,0]);
  const throat=metal(0x100e0e,.08,.94),weld=metal(0xa78d72,.68,.36);
  const formed=metal(0xc5c1b9,.74,.33),guardMat=metal(0x29292e,.32,.52);
  const tempSteel=metal(0xffffff,.72,.34);
  tempSteel.vertexColors=true;
  function surface(parent,name,g,m){
    const obj=new T.Mesh(g,m);
    obj.name=name;parent.add(obj);
    return obj;
  }
  function coords(base,normal){
    const dir=V(normal).normalize();
    const up=V([-dir.y,dir.x,0]).normalize(),face=up.clone().cross(dir).normalize();
    const at=(t,u=0,f=0)=>V(base).addScaledVector(dir,t).addScaledVector(up,u).addScaledVector(face,f).toArray();
    return {at,dir,up,face};
  }
  // A rolled, slightly triangular exhaust can and elliptical pressed shells
  // share the same loft. Each row gives axial distance, height and width
  // radii, three-lobe amplitude and the rake of the oblique end face.
  function spun(at,rows,n=64){
    const pos=[],uv=[],ix=[];
    for(const [r,[t,h,w,lobe=0,rake=0]] of rows.entries()){
      for(let j=0;j<n;j++){
        const a=TAU*j/n,u=h*(sin(a)+lobe*cos(a*2)),f=w*(cos(a)+lobe*sin(a*2));
        pos.push(...at(t+rake*u,u,f));uv.push(j/n,t/95);
        if(r){
          const p=(r-1)*n+j,q=(r-1)*n+(j+1)%n;
          ix.push(p,q,q+n,p,q+n,p+n);
        }
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
    return g;
  }
  function bead(id,path,t,r,m=weld){
    const p=path.getPointAt(t),q=orient(path.getTangentAt(t).toArray());
    profile(id,m,p.toArray(),q,[[r-.6,-2.8],[r+.6,-1.8],[r+1.15,-.4],[r+1.2,.4],[r+.7,1.7],[r-.6,2.8]],30);
    ring(id,satin,p.toArray(),q,r+1.28,r,.68,32);
  }
  function tubeSkin(points,r,colors,n=54){
    const path=new T.CatmullRomCurve3(points.map(V)),g=new T.TubeGeometry(path,n,r,24);
    const rgb=[],pal=colors.map(([t,hex])=>[t,new T.Color(hex)]);
    for(let i=0;i<=n;i++){
      const t=i/n,k=Math.max(1,pal.findIndex(([s])=>s>=t));
      const [a,m]=pal[k-1],[b,o]=pal[k];
      const tint=m.clone().lerp(o,(t-a)/(b-a));
      for(let j=0;j<=24;j++)rgb.push(tint.r,tint.g,tint.b);
    }
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    surface(runners,'formed-pipe',g,tempSteel);
    return path;
  }
  const lining=throat.clone();lining.side=T.BackSide;
  // Four separate hollow port mouths. Retain the head stud axes through
  // each lobed flange, with the gaskets immediately behind it.
  const exhaustStuds=fitting('headers','exhaustStuds'),exhaustNuts=fitting('headers','exhaustNuts');
  const exhaustGaskets=fitting('headers','exhaustGaskets');
  for(const z of columns){
    const p=enginePt(-66,183,z),q=enginePt(-94,183,z);
    const head=V(q).sub(V(p)).normalize(),abscissa=V([0,0,1]);
    const normal=orient(head.toArray());
    const flangeQ=new T.Quaternion().setFromRotationMatrix(
      new T.Matrix4().makeBasis(abscissa,head.clone().cross(abscissa),head));
    const seat=t=>V(p).addScaledVector(head,t).toArray();
    const flangeShape=new T.Shape();
    flangeShape.moveTo(-34,0);
    for(const s of [1,-1]){
      flangeShape.quadraticCurveTo(-34*s,6*s,-28*s,8*s);
      flangeShape.lineTo(-17*s,14*s);flangeShape.quadraticCurveTo(0,31*s,17*s,14*s);
      flangeShape.lineTo(28*s,8*s);flangeShape.quadraticCurveTo(34*s,6*s,34*s,0);
      cut(flangeShape,26.7*s,0,5.2);
    }
    cut(flangeShape,0,0,18.8);
    cast('headers',steel,flangeShape,seat(5.2),6.5,.6,flangeQ);
    profile(exhaustGaskets,copper,p,normal,[[15.8,-2],[20.6,-2],[20.6,2],[15.8,2],[15.8,-2]],36);
    profile('headers',satin,p,normal,[[15.7,-2.5],[18.3,-2.5],[18.3,8.5],[19.2,9],[19.2,12],[17.7,13],[15.7,13],[15.7,-2.5]],42);
    for(const s of [-1,1]){
      const stud=t=>sum(seat(t),[0,0,s*26.7]);
      bar(exhaustStuds,gun,stud(-2),stud(19.1),3.6,16);
      bar('headers',satin,stud(8.4),stud(10.2),7,20);
      bar(exhaustNuts,steel,stud(10),stud(16.7),6.3,6);
      for(const t of [17.1,18.2])ring(exhaustStuds,nickel,stud(t),normal,3.95,3.4,.6,18);
    }
    const pts=[p,q,[-282,489,z*.95],[-277,416,z*.89],[-272,331,z*.7623],
      [-230,234,z*.63],[-166,181,z*.63],[-128,168,z*.58],[-91,169,z*.53],[-65,170,z*.525]];
    const path=tubeSkin(pts,17.9,[[0,0x8d817a],[.05,0xa4845a],[.105,0x95714d],
      [.15,0x72646c],[.19,0x747789],[.28,0xb19373],[.41,0xb79d75],
      [.54,0xc6b69e],[.8,0xbab9b3],[.91,0xb19d85],[1,0x90745e]]);
    const inner=new T.TubeGeometry(path,54,15.7,20);inner.setDrawRange(0,20*6*14);
    surface(runners,'port-lining',inner,lining);
    for(const t of [.037,.475,.827,.982])bead('headers',path,t,17.9);
  }
  // Pairwise braces on the four runners, before the common collector.
  for(const s of [1,-1]){
    const a=[-277,416,s*39],b=[-277,416,s*89];
    bar('headers',steel,a,b,10.8,24);
    for(const t of [.21,.79])ring('headers',weld,along(a,b,t),zAxis,12.5,9,3,24);
  }
  const gather=(t,u,f)=>[t,170+Math.min(7,Math.max(0,(t+11)*.3))+u,-f];
  surface(runners,'collector-skin',spun(gather,[[-67,28.5,82.5],[-63,26,83],[-57,25,83],[-36,24,79],
    [-20,24,73],[-5,24,65],[16,29,60],[36,32,57],[46,34,55]]),formed);
  // The oval front plate is pierced for all four primaries.
  const entry=new T.Shape();entry.absellipse(0,0,82.5,28.5,0,TAU);
  for(const z of columns)cut(entry,z*.525,0,16.7);
  cast('headers',weld,entry,[-65,170,0],3,.3,rot(0,-PI/2,0));
  for(const [t,h,w] of [[-60,25,83],[6,27,63],[33,32.3,58]]){
    put('headers',weld,spun(gather,[[t-4,h-.6,w-3],[t-1,h+1.4,w+1.7],[t+1,h+1.5,w+1.7],[t+4,h-.6,w-3]]));
    put('headers',satin,spun(gather,[[t-.6,h+1.55,w+1.8],[t+.6,h+1.55,w+1.8]]));
  }
  const vessel=coords([168,199,-4],[1,.131,-.024]).at;
  const stations=[[-134,29,50],[-131,33,55],[-114,37,59],[-94,47,77],[-74,54,89],[-55,57,95],
    [-21,59,98],[35,60,98],[68,59,96],[95,55,89],[113,50,82],
    [128,42,69],[137,30,55],[143,15,32],[145,0,0]];
  surface(runners,'converter-skin',spun(vessel,stations),formed);
  // Raised lip of the welded clamshell follows both sides and rolls
  // around the rear dome. All three lines follow the exact same seam.
  const rim=stations.slice(3).map(([t,,w])=>vessel(t,0,w));
  const seam=[...rim,...stations.slice(3,-1).reverse().map(([t,,w])=>vessel(t,0,-w))];
  line('headers',weld,seam,4.7,87,10);
  for(const sign of [-1,1])line('headers',satin,seam.map(p=>sum(p,[0,sign*3.8,0])),1.85,87,9);
  for(const [t,h,w] of [[-113,38,61],[76,58.4,94.5]]){
    put('headers',weld,spun(vessel,[[t-5,h-2,w-2.6],[t-1,h+1.2,w+1.3],[t+2,h+1.3,w+1.4],[t+6,h+1,w]]));
  }
  for(const sign of [-1,1]){
    const z=sign*30;
    const ear=new T.Shape();
    ear.moveTo(67,220);ear.lineTo(93,291);ear.quadraticCurveTo(105,317,120,291);
    ear.lineTo(148,244);ear.closePath();cut(ear,106,286,10.8);
    cast('headers',steel,ear,[0,0,z],4.2,.8);
    line('headers',weld,[[78,228,z],[94,238,z],[122,245,z],[139,249,z]],2.6,15,8);
    disk('headers',black,106,286,sign*32,11.6,12,30);
    screw('headers',[106,286,sign*39],sign,7.2);
  }
  disk('headers',satin,106,286,0,7.2,81,24);
  const first=[363,321,-236],last=[744,571,-253];
  const muffVec=V(last).sub(V(first)),U=muffVec.clone().normalize().toArray();
  const axis=orient(U),len=muffVec.length(),can=coords(first,U);
  const P=can.at;
  const link=[[255,218,-53],[268,229,-89],[239,237,-131],[204,239,-162],
    [197,243,-191],[216,252,-217],[262,268,-230],[310,286,-234],P(-14),P(2)];
  const connector=tubeSkin(link,26,[[0,0x7e705e],[.16,0xb0a08c],[.44,0xb1aba3],[.68,0xd5d1c9],[.93,0xc7b9a0],[1,0x9b876c]],44);
  for(const t of [.142,.38,.76,.945])bead('headers',connector,t,26);
  // Open slip joint. The free end is visible on removal of the silencer.
  profile('headers',nickel,first,axis,[[23,-26],[26,-26],[26.6,-18],[26.6,5],[25.2,6],[23,6],[23,-26]],40);
  profile('headers',throat,first,axis,[[23,-26],[23,-47],[0,-47],[0,-26],[23,-26]],36);

  // Plate 7336 shows two instances of callout 3. Their positions and the
  // flexible leads are schematic.
  const probes=body('headers','oxygenSensors',[0,0,0]);
  for(const [point,direction,elbow,plug] of [
    [[22,206,14],[.55,.44,.71],[57,233,84],[25,271,124]],
    [[224,273,-217],[-.27,.94,-.18],[260,324,-145],[202,341,-127]]
  ]){
    const at=t=>sum(point,direction.map(x=>x*t));
    bar(probes,steel,at(-4),at(9),11,20);
    bar(probes,nickel,at(8),at(16),10,6);
    bar(probes,gun,at(16),at(38),7,16);
    for(const t of [18,24,30])bar(probes,satin,at(t),at(t+1.8),7.4,16);
    bar(probes,black,at(37),at(46),5.4,12);
    line(probes,black,[at(46),at(53),elbow,plug],2.6,16,8);
    box(probes,gun,plug,[12,17,12]);
    box(probes,black,sum(plug,[0,7,0]),[14,6,14]);
  }
  // The brushed sleeve, crimp and oblique black cap have a common rounded
  // triangular section. Retain the slightly pinched, dark outlet and return.
  profile('silencer',steel,first,axis,[[26.9,-4],[30,-4],[31,-2],[31,38],[32,43],[27,42],[27,-4]],44);
  profile('silencer',throat,first,axis,[[26.8,-3],[26.5,44],[20,58],[16,90],[0,92],[0,90],[14,90],[20,55],[26.8,-3]],42);
  for(const t of [3,32])ring('silencer',satin,P(t),axis,32.3,30.6,2.7,42);
  const sleeve=metal(0xd2d0cb,.72,.32);
  const grain=new Uint8Array(256*64*4);
  let seed=2336;
  for(let i=0;i<256*64;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const c=228+((seed>>>26)%27);
    grain.set([c,c,c,255],i*4);
  }
  sleeve.map=new T.DataTexture(grain,256,64);
  sleeve.map.wrapS=sleeve.map.wrapT=T.RepeatWrapping;
  sleeve.map.magFilter=sleeve.map.minFilter=T.LinearFilter;
  sleeve.map.needsUpdate=true;
  const sleeveG=spun(P,[[34,30,30],[42,31,31],[48,34,33,.01],[54,44,42,.045],
    [61,53,50,.09],[67,58,54,.112],[72,59,55,.12],[80,59.5,55.5,.12],
    [len-53,59.5,55.5,.12],[len-47,59.5,55.5,.12],[len-45,59,55,.12]]);
  surface(shell,'muffler-sleeve',sleeveG,sleeve);
  put('silencer',satin,spun(P,[[len-50,59,55,.12],[len-48,60.2,56.3,.12],[len-45,60.3,56.4,.12],[len-44,58,53,.12]]));
  const bezel=spun(P,[[len-46,57,54,.12],[len-44,59.5,55.7,.12],[len-41,59.6,55.7,.12],
    [len-36,58,54.5,.12,.03],[len-13,52,47,.12,.18],[len+3,46,40,.12,.28],
    [len+7,43,37.4,.12,.31],[len+9,39,34,.11,.32],[len+9,33.5,29,.1,.32],
    [len+7,32,28,.095,.32],[len-17,32,28,.09,.32]]);
  surface(shell,'slanted-end-cap',bezel,guardMat);
  const rolled=spun(P,[[len-12,31,27,.092,.32],[len+7,31.3,27.3,.092,.32],[len+8,30.8,26.8,.09,.32],
    [len+8,29.6,25.6,.09,.32],[len+7,29.1,25.1,.09,.32],[len+4,29,25,.09,.32]]);
  surface(shell,'rolled-mouth',rolled,steel);
  put('silencer',throat,spun(P,[[len+5,29.1,25.1,.09,.32],[len-20,29,25,.08,.28],
    [len-48,27,25,.04],[len-160,25,25],[len-165,0,0]]));
  // The sleeve is retained by six low-profile blind rivets, not a raised
  // band. Set each head perpendicular to the local section tangent.
  const pointAt=a=>V(P(len-65,59.5*(sin(a)+.12*cos(2*a)),55.5*(cos(a)+.12*sin(2*a))));
  for(const a of [.24,.24+TAU/3,.24+2*TAU/3,-.63,-.63+TAU/3,-.63+2*TAU/3]){
    const base=pointAt(a),n=pointAt(a+.01).sub(pointAt(a-.01)).cross(can.dir).normalize();
    const outward=s=>base.clone().addScaledVector(n,s).toArray();
    bar('silencer',satin,outward(-1),outward(1.1),4.65,20);
    bar('silencer',chrome,outward(1.1),outward(2.1),4.6,20,3.7);
    bar('silencer',gun,outward(2),outward(2.24),1.87,18);
  }
  // Pierced hanger to the rubber-bushed passenger peg stay.
  const bracket=new T.Shape();
  bracket.moveTo(452,440);bracket.lineTo(510,551);
  bracket.quadraticCurveTo(523,565,534,549);bracket.lineTo(565,515);bracket.closePath();
  const windowCut=new T.Path();
  windowCut.moveTo(483,474);windowCut.lineTo(508,512);
  windowCut.quadraticCurveTo(520,509,530,518);windowCut.lineTo(539,511);
  windowCut.closePath();bracket.holes.push(windowCut);
  cut(bracket,521,542,10.6);
  cast('silencer',formed,bracket,[0,0,-249],5.5,.8);
  for(const z of [-252,-246])line('silencer',weld,[[452,443,z],[502,475,z],[565,517,z]],2.2,14,9);
  disk('silencer',black,521,542,-247,11.7,12,28);
  disk('silencer',steel,521,542,-241,7.6,28,28);
  disk('silencer',satin,521,542,-254,11.6,1.8,28);
  screw('silencer',[521,542,-256],-1,7);
  // Paired hooked pull springs link the two detachable halves. Their eyes
  // remain welded to the corresponding tubes when the parts are separated.
  const pullSprings=fitting('silencer','exhaustSprings');
  for(const s of [-1,1]){
    const near=P(-47,29*s,0),far=P(83,61*s,-3);
    bar('headers',steel,P(-48,20*s,0),near,4.8,12);
    line('headers',satin,[near,P(-44,36*s,0),P(-37,36*s,0),P(-32,24*s,0)],2.3,12,8);
    line('silencer',satin,[P(78,48*s,-3),P(72,67*s,-3),P(77,69*s,-3),far,P(86,45*s,-3)],2.3,16,8);
    const from=P(-26,40*s,-1),to=P(50,64*s,-2);
    const springAxis=V(to).sub(V(from)).normalize(),cross=springAxis.clone().cross(can.face).normalize();
    const coils=Array.from({length:226},(_,i)=>{
      const f=i/225,a=TAU*25*f;
      return V(from).lerp(V(to),f).addScaledVector(can.face,4.65*cos(a)).addScaledVector(cross,4.65*sin(a)).toArray();
    });
    line(pullSprings,steel,coils,1.23,225,7);
    const a=coils[0],b=coils[225];
    line(pullSprings,steel,[a,P(-40,35*s,-4),P(-45,36*s,0),P(-41,39*s,4),P(-36,34*s,2)],1.4,18,8);
    line(pullSprings,steel,[b,P(74,66*s,-5),P(77,70*s,-3),P(73,72*s,0),P(70,66*s,0)],1.4,18,8);
  }
  // Form the asymmetric shield around the can. Both louvres are cut all
  // the way through before bending, retaining the small rolled edges.
  const guard=new T.Shape();
  guard.moveTo(-45,33);guard.quadraticCurveTo(-57,17,-39,-14);
  guard.quadraticCurveTo(-26,-39,40,-46);guard.quadraticCurveTo(73,-51,94,-39);
  guard.bezierCurveTo(151,-13,205,27,208,52);
  guard.quadraticCurveTo(205,59,172,57);guard.lineTo(98,54);
  guard.bezierCurveTo(63,54,53,64,37,48);guard.lineTo(24,37);
  guard.quadraticCurveTo(17,30,-45,33);
  for(const [t,u,l] of [[107,7,53],[139,10,67]]){
    const slot=new T.Path(),r=5.15,a=.691;
    slot.absarc(t+l*cos(a)/2,u+l*sin(a)/2,r,a-PI/2,a+PI/2,false);
    slot.absarc(t-l*cos(a)/2,u-l*sin(a)/2,r,a+PI/2,a+3*PI/2,false);
    slot.closePath();guard.holes.push(slot);
  }
  cut(guard,4,1,7.65);
  const wrap=(t,u)=>{
    const k=Math.max(0,Math.min(1,(t+28)/99));
    return 44+24*k*k*(3-2*k)-.0053*(u-9)**2+2.9*Math.exp(-((u-43)**2)/54);
  };
  const blank=new T.ExtrudeGeometry(guard,{depth:3.3,curveSegments:8,bevelSegments:2,bevelEnabled:true,bevelThickness:.68,bevelSize:.7});
  const posA=blank.attributes.position,norA=blank.attributes.normal,facePos=[],faceNor=[];
  const corner=i=>[posA.getX(i),posA.getY(i),posA.getZ(i),norA.getX(i),norA.getY(i),norA.getZ(i)];
  function wrapFace(a,b,c){
    // Split long triangles for continuous curvature on either side of each
    // slot. The inverse-transpose of the bend preserves bevel normals.
    const sq=(p,q)=>(p[0]-q[0])**2+(p[1]-q[1])**2;
    const ab=sq(a,b),bc=sq(b,c),ca=sq(c,a),long=Math.max(ab,bc,ca);
    if(long>15**2){
      if(bc===long)[a,b,c]=[b,c,a];else if(ca===long)[a,b,c]=[c,a,b];
      const mid=along(a,b,.5);wrapFace(a,mid,c);wrapFace(mid,b,c);return;
    }
    for(const [t,u,z,xn,yn,zn] of [a,b,c]){
      const x=xn+zn*(wrap(t+.1,u)-wrap(t-.1,u))*5,y=yn+zn*(wrap(t,u+.1)-wrap(t,u-.1))*5;
      const n=can.dir.clone().multiplyScalar(x).addScaledVector(can.up,y).addScaledVector(can.face,-zn).normalize();
      facePos.push(...P(t,u,wrap(t,u)-z));faceNor.push(...n.toArray());
    }
  }
  for(let i=0;i<posA.count;i+=3)wrapFace(corner(i),corner(i+1),corner(i+2));
  blank.dispose();
  const shield=new T.BufferGeometry();
  shield.setAttribute('position',new T.Float32BufferAttribute(facePos,3));
  shield.setAttribute('normal',new T.Float32BufferAttribute(faceNor,3));
  surface(shell,'vented-heat-shield',shield,guardMat);
  for(const [t,u] of [[171,26],[97,-23],[4,1]]){
    const f=wrap(t,u);
    bar('silencer',gun,P(t,u,t===4?28:39),P(t,u,f-3),8,16);
    if(t!==4)continue;
    bar('silencer',black,P(t,u,f-2),P(t,u,f+1.7),9.2,28);
    bar('silencer',gun,P(t,u,f+1.7),P(t,u,f+3.6),7.8,28,6.7);
    bar('silencer',deep,P(t,u,f+3.6),P(t,u,f+3.88),3.5,6);
  }
  finish();

  // Absolute angles allow scrubbing in either direction. In cylinder
  // coordinates a positive rotation carries an upper crankpin towards -x.
  // The rod has a fixed length, and the wrist pin is constrained to x = 0.
  const ct=cos(tilt),st=sin(tilt);
  function update(state){
    const angle=state.crank,s=sin(angle),c=cos(angle);
    crank.rotation.z=rotor.rotation.z=angle;
    for(const cam of banks)cam.rotation.z=angle*.5;
    timingDrive(angle);
    for(const {start,axle,valve,helix,index,intake,springLength} of followers){
      const opening=liftMM*ZXDrive.lift(ZXDrive.cycle(state,index),intake);
      valve.position.copy(start).addScaledVector(axle,-opening);
      helix.scale.y=1-opening/springLength;
    }
    for(const {throwR,link,piston} of cylinders){
      const x=-throwR*s,y=throwR*c;
      const pinY=y+sqrt(rodL*rodL-x*x);
      link.position.x=C[0]+ct*x-st*y;
      link.position.y=C[1]+st*x+ct*y;
      link.rotation.z=Math.asin(x/rodL);
      piston.position.x=C[0]-st*pinY;
      piston.position.y=C[1]+ct*pinY;
    }
    // Index the illustrated tooth rings by integral tooth counts so the
    // three-decimal rounding of the published ratios never jams the teeth.
    primaryWheel.rotation.z=-angle*39/76;
    basket.rotation.z=state.basket;
    hub.rotation.z=shaftIn.rotation.z=state.input;
    shaftOut.rotation.z=state.output;
    // The free wheels remain in mesh when a different ratio is selected.
    // The selector couples only the selected driven gear to the output shaft.
    for(const {pinion,driven,ratio} of pairs){
      pinion.rotation.z=state.input;
      driven.rotation.z=-state.input*ratio;
    }
  }
  drive?.(update);
};

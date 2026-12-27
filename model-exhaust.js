// Exhaust cutaway. Positions follow the existing engine model in millimetres.
// Delays are teaching angles from the port, not measured transit times.
window.makeExhaustFlow=function makeExhaustFlow({T,part,drive}){
  const D=ZXDrive,V=(...p)=>new T.Vector3(...p),Y=V(0,1,0),Z=V(0,0,1);
  const port=(x,y,z)=>V(x,y,z).applyAxisAngle(Z,.35).add(V(-110,383,0));
  const up=a=>new T.Quaternion().setFromUnitVectors(Y,a);
  const clamp=T.MathUtils.clamp;
  const curve=(...nodes)=>new T.CatmullRomCurve3(nodes.map(p=>p.isVector3?p:V(...p)));
  function section(id){
    const root=new T.Group();
    root.name=id+'-section';root.userData.breathing=true;
    part(id).add(root);
    return root;
  }
  const front=section('headers'),rear=section('silencer');
  // Reuse the same probes without bringing the solid headers into the cutaway.
  const probes=part('headers').getObjectByName('headers.oxygenSensors')?.clone();
  if(probes){
    probes.traverse(o=>{if(o.isMesh)o.userData.dynamicMat=true});
    front.add(probes);
  }
  function add(root,name,obj,order=0){
    obj.name=name;obj.renderOrder=order;obj.userData.dynamicMat=true;
    root.add(obj);
    return obj;
  }
  const mesh=(parent,name,geo,m,order)=>add(parent,name,new T.Mesh(geo,m),order);
  // Reuse repeated hardware in one draw call per shape and surface finish.
  const metal=(color,metalness=.67,roughness=.32)=>new T.MeshStandardMaterial({color,metalness,roughness});
  const alloy=metal(0x9da7b1),chrome=metal(0xd5dce3,.78,.22),copper=metal(0xc49463);
  const graphite=metal(0x39404b,.51),edge=metal(0x595f6a,.64);
  const batches=new Map();
  function repeat(geo,m,point,axis){
    if(!batches.has(geo))batches.set(geo,new Map());
    const group=batches.get(geo);
    if(!group.has(m))group.set(m,[]);
    group.get(m).push(new T.Matrix4().makeRotationFromQuaternion(up(axis)).setPosition(point));
  }
  function lathe(profile,n=44){
    return new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n);
  }
  function place(root,name,geo,m,point,axis,order=0){
    const obj=mesh(root,name,geo,m,order);
    obj.position.copy(point);obj.quaternion.copy(up(axis));return obj;
  }
  const collar=(r,w,h,n)=>lathe([[r-w,-h/2],[r-.75,-h/2],[r,.61-h/2],[r,h/2-.61],
    [r-.75,h/2],[r-w,h/2],[r-w,-h/2]],n);
  const viewVertex=`
    varying vec3 n,eye,local;
    varying vec2 st;
    void main(){
      vec4 mv=modelViewMatrix*vec4(position,1.);
      local=position;st=uv;
      n=normalMatrix*normal;eye=-mv.xyz;
      gl_Position=projectionMatrix*mv;
    }`;
  // Low centre opacity keeps the gas visible when viewing all four pipes at once.
  const wall=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:viewVertex,
    fragmentShader:`
      varying vec3 n,eye;
      void main(){
        vec3 v=normalize(n);
        float edge=pow(1.-abs(dot(v,normalize(eye))),1.55);
        float gloss=pow(max(0.,dot(v,normalize(vec3(-.53,.40,.74)))),24.);
        vec3 base=mix(vec3(.36,.42,.51),vec3(.038,.051,.078),edge);
        gl_FragColor=vec4(mix(base,vec3(1.),gloss),.09+.62*edge+.23*gloss);
        #include <colorspace_fragment>
      }`
  });
  // Sections of honeycomb monolith and perforated acoustic liner.
  function screen(catalyst){
    return new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:viewVertex,
      uniforms:{monolith:{value:catalyst}},
      fragmentShader:`
        varying vec2 st;
        varying vec3 n,eye,local;
        uniform bool monolith;
        void main(){
          vec2 cell=vec2(st.x*(monolith?42.:30.),local.y/(monolith?5.6:7.5));
          cell.x+=.5*mod(floor(cell.y),2.);
          vec2 d=abs(fract(cell)-.5);
          float dist=monolith?max(d.x*.87+d.y*.5,d.y):length(d);
          float aa=max(.012,.65*fwidth(dist));
          float grid=smoothstep(.31-aa,.31+aa,dist);
          float rim=pow(1.-abs(dot(normalize(n),normalize(eye))),1.3);
          vec3 metal=monolith?vec3(.61,.37,.165):vec3(.36,.44,.55);
          gl_FragColor=vec4(mix(vec3(.05,.058,.07),metal,grid),(.12+rim*.55)*(.9+.24*grid));
          #include <colorspace_fragment>
        }`
    });
  }
  // The scalar at each cross-section is the exhaust-valve lift at the earlier
  // emission angle. Common pipes receive the sum from all four cylinders.
  const vapour=new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:`
      attribute float density;
      attribute float delay;
      varying vec3 n,eye;
      varying float pulse,age;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        n=normalMatrix*normal;eye=-mv.xyz;
        pulse=density;age=delay;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec3 n,eye;
      varying float pulse,age;
      void main(){
        float bulge=pow(abs(dot(normalize(n),normalize(eye))),.65);
        float exiting=smoothstep(580.,645.,age);
        vec3 tint=mix(vec3(.93,.046,.015),vec3(1.,.155,.082),bulge);
        tint=mix(tint,vec3(.28,.32,.41),smoothstep(575.,622.,age));
        float fade=1.-smoothstep(594.,660.,age);
        gl_FragColor=vec4(tint,(.045+.72*pulse)*(.32+.68*bulge)*fade*(1.-.27*exiting));
        #include <colorspace_fragment>
      }`
  });
  const tracks=[];
  function gas(root,path,from,to,radius,index=-1){
    const steps=Math.ceil((to-from)/3),sides=14;
    const geo=new T.TubeGeometry(path,steps,1,sides,false);
    const positions=geo.attributes.position,centre=V(),p=V();
    const delay=new T.BufferAttribute(new Float32Array(positions.count),1);
    const density=new T.BufferAttribute(new Float32Array(positions.count),1).setUsage(T.DynamicDrawUsage);
    for(let j=0;j<=steps;j++){
      const t=j/steps;path.getPointAt(t,centre);
      for(let k=0;k<=sides;k++){
        const v=j*(sides+1)+k;
        p.fromBufferAttribute(positions,v).sub(centre).multiplyScalar(radius(t)).add(centre);
        positions.setXYZ(v,p.x,p.y,p.z);
        delay.setX(v,from+t*(to-from));
      }
    }
    geo.setAttribute('delay',delay);geo.setAttribute('density',density);
    const obj=mesh(root,'exhaust-pulse',geo,vapour,2);
    obj.userData.index=index;obj.userData.delay=[from,to];obj.raycast=()=>{};
    tracks.push({path,from,to,index,radius,density,steps,stride:sides+1});
  }
  const portLip=collar(20,4,5,30),seam=collar(18.7,1.7,2.2,32);
  const flange=collar(23,6,7,36),bolt=new T.CylinderGeometry(4.5,4.5,9,6);
  const tab=new T.CylinderGeometry(7,7,6,18);
  // Retain the two exhaust ports per cylinder up to their merge at the flange.
  for(let i=0;i<4;i++){
    const z=(i-1.5)*72,p=port(-66,183,z),q=port(-94,183,z);
    for(const sign of [-1,1]){
      const fork=curve(port(-29,173,z+sign*21),port(-36,177,z+sign*20),
        port(-58,184,z+sign*10),port(-71,184,z+sign*5));
      mesh(front,'exhaust-port',new T.TubeGeometry(fork,14,9.6,14),wall,4);
    }
    const path=curve(p,q,[-282,489,z*.95],[-277,416,z*.89],[-272,331,z*.7623],
      [-230,234,z*.63],[-166,181,z*.63],[-128,168,z*.58],[-91,169,z*.53],[-65,170,z*.525],[-41,170,z*.43],[0,173,0]);
    const tube=new T.TubeGeometry(path,72,17.9,24);
    tube.setDrawRange(0,Math.ceil(72*.86)*24*6);
    mesh(front,'primary-tube',tube,wall,4);
    gas(front,path,0,210,()=>13.15,i);
    const axis=q.clone().sub(p).normalize();
    repeat(flange,edge,p,axis);repeat(portLip,chrome,p.clone().lerp(q,.28),axis);
    for(const sign of [-1,1]){
      const a=p.clone();a.z+=sign*26;
      repeat(bolt,alloy,a,axis);
      repeat(tab,edge,a.clone().addScaledVector(axis,-4.5),axis);
    }
    for(const t of [.045,.46,.81])repeat(seam,t===.045?copper:alloy,path.getPointAt(t),path.getTangentAt(t));
  }
  for(const [geo,group] of batches)for(const [m,list] of group){
    const obj=add(front,'exhaust-fittings',new T.InstancedMesh(geo,m,list.length));
    list.forEach((matrix,i)=>obj.setMatrixAt(i,matrix));
  }
  // An elliptical collector leads into a transparent catalytic converter.
  const X=V(1,0,0),slope=V(1,.131,-.024).normalize();
  const converter=V(168,199,-4);
  const here=t=>converter.clone().addScaledVector(slope,t);
  const runners=part('headers').getObjectByName('headers.runners');
  if(runners){
    mesh(front,'collector',runners.getObjectByName('collector-skin').geometry,wall,4);
    mesh(front,'converter',runners.getObjectByName('converter-skin').geometry,wall,4);
  }else{
    const collector=lathe([[25,-65],[25,-58],[24,-34],[24,-12],[29,17],[33,45]]);
    place(front,'collector',collector,wall,V(0,174,0),V(1,.064,0).normalize(),4).scale.z=2.12;
    const shell=lathe([[32,-132],[45,-112],[53,-86],[53,81],[49,98],[34,114],[0,114]]);
    place(front,'converter',shell,wall,converter,slope,4).scale.z=1.7;
  }
  for(const [x,r,w] of [[-60,27.3,85],[6,28.4,65],[33,34,60]]){
    place(front,'collector-seam',collar(r,2.3,4.5),alloy,V(x,170+clamp((x+11)*.3,0,7),0),X).scale.z=w/r;
  }
  for(const [offset,r,w] of [[-89,51,82],[83,59,95]]){
    place(front,'weld',collar(r,3.5,6),edge,here(offset),slope).scale.z=w/r;
    place(front,'bead',collar(r+.4,1,2.5),chrome,here(offset+1.3),slope).scale.z=w/r;
  }
  const cell=screen(true);
  for(const offset of [-44,31]){
    place(front,'ceramic',new T.CylinderGeometry(46,46,68,48,1,true),cell,here(offset),slope,3).scale.z=1.65;
    for(const side of [-1,1]){
      place(front,'ceramic-rim',collar(47,6,3.5),copper,here(offset+side*34),slope).scale.z=1.65;
    }
  }
  const catalyst=curve([0,173,0],[50,183,-1],converter,[224,210,-12],[255,218,-53]);
  gas(front,catalyst,210,330,t=>17+19*Math.sin(Math.PI*t));
  const inlet=V(363,321,-236),outlet=V(744,571,-253);
  const connector=curve([255,218,-53],[268,229,-89],[239,237,-131],[204,239,-162],
    [197,243,-191],[216,252,-217],[262,268,-230],[310,286,-234],[351,313,-235],inlet);
  mesh(front,'link-pipe',new T.TubeGeometry(connector,36,26,26),wall,4);
  for(const t of [.142,.38,.76,.945])place(front,'link-seam',collar(27.8,3,4),alloy,connector.getPointAt(t),connector.getTangentAt(t));
  gas(front,connector,330,420,()=>17);
  // A simplified perforated core inside the rider's right-hand silencer.
  const axis=outlet.clone().sub(inlet).normalize(),L=inlet.distanceTo(outlet);
  const P=t=>inlet.clone().addScaledVector(axis,t);
  // The complete bike and cutaway use the same pressed sleeve and outlet.
  // A standalone flow demo can also run without the bodywork builder.
  const detail=part('silencer').getObjectByName('silencer.skin');
  if(detail){
    mesh(rear,'silencer-body',detail.getObjectByName('muffler-sleeve').geometry,wall,4);
    mesh(rear,'end-cap',detail.getObjectByName('slanted-end-cap').geometry,graphite);
    mesh(rear,'tail-lip',detail.getObjectByName('rolled-mouth').geometry,alloy);
    place(rear,'silencer-neck',lathe([[30,-3],[31,36]]),wall,inlet,axis,4);
  }else{
    place(rear,'silencer-body',lathe([[28,-5],[31,5],[31,43],[55,73],[55,L-42]]),wall,inlet,axis,4);
    const cap=lathe([[55,-46],[55,-41],[42,5],[33,8],[27,8],[27,-22]]);
    place(rear,'end-cap',cap,graphite,outlet,axis);
    place(rear,'tail-lip',collar(29,3,6),chrome,P(L+7),axis);
  }
  for(const offset of [3,32])place(rear,'silencer-seam',collar(32.3,3,3),alloy,P(offset),axis);
  const core=lathe([[22,0],[23,88],[24,L-41],[23,L-4]],36);
  place(rear,'perforated-core',core,screen(false),inlet,axis,3);
  for(const offset of [105,238,L-66])place(rear,'baffle',collar(49,23.5,4.2),edge,P(offset),axis);
  const mouth=P(L+9);
  gas(rear,curve(inlet,mouth),420,600,t=>17+6*Math.sin(Math.PI*t));
  gas(rear,curve(mouth,P(L+82),P(L+177).add(V(0,7,0))),600,660,t=>18+25*t);

  // Short directional markers move with each packet. Hardware occludes them.
  const pointer=lathe([[0,-1.4],[.34,-1.4],[.34,-.1],[.87,-.1],[0,1.6]],14);
  const ink=new T.MeshStandardMaterial({color:0xe82f11,emissive:0x712003,metalness:.09,roughness:.47});
  function arrows(root){
    // Draw on top of the translucent gas volume, behind the outer envelope.
    ink.transparent=true;ink.depthWrite=false;
    const obj=add(root,'exhaust-direction',new T.InstancedMesh(pointer,ink,18),3);
    obj.raycast=()=>{};obj.count=0;obj.frustumCulled=false;
    obj.instanceMatrix.setUsage(T.DynamicDrawUsage);return obj;
  }
  const heads=arrows(front),tail=arrows(rear);
  // A label can follow the same cylinder's peak through the shared pipes.
  const marker=new T.Object3D();marker.name='exhaustMarker';front.add(marker);
  const matrix=new T.Matrix4(),pos=V(),size=V(),tangent=V(),rotation=new T.Quaternion();
  drive(d=>{
    if(d.mode!=='flow')return;
    const phases=[0,1,2,3].map(i=>D.cycle(d,i));
    const intensity=.70+.30*clamp(d.butterfly??0,0,1);
    const selected=4-d.cylinder,agePeak=(phases[selected]+90)%720;
    marker.visible=false;
    heads.count=tail.count=0;
    for(const tr of tracks){
      const {path,from,to,index,radius,density,steps,stride}=tr;
      if((index===-1||index===selected)&&agePeak>=from&&agePeak<to){
        path.getPointAt((agePeak-from)/(to-from),marker.position);marker.visible=true;
      }
      for(let j=0;j<=steps;j++){
        const offset=from+(to-from)*j/steps;
        let volume=0;
        for(let i=0;i<4;i++){
          if(index===-1||i===index)volume+=D.lift((phases[i]-offset+720)%720,false);
        }
        density.array.fill(volume*intensity,j*stride,(j+1)*stride);
      }
      density.needsUpdate=true;
      if(from>=600)continue;
      const obj=from>=420?tail:heads;
      for(let i=0;i<4;i++)if(index===-1||i===index){
        for(const start of [578,630,682]){
          const age=(phases[i]+720-start)%720;
          if(age<from||age>=to)continue;
          const t=(age-from)/(to-from);
          const r=Math.min(16,radius(t)*.91)*intensity*Math.min(1,age/10,(600-age)/12);
          path.getPointAt(t,pos);path.getTangentAt(t,tangent);
          rotation.setFromUnitVectors(Y,tangent);
          matrix.compose(pos,rotation,size.setScalar(r));
          obj.setMatrixAt(obj.count++,matrix);
        }
      }
    }
    heads.instanceMatrix.needsUpdate=tail.instanceMatrix.needsUpdate=true;
  });
};

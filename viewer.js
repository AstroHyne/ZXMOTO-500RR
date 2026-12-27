// Local WebGL stage. Each explorable assembly retains its own rigid transform.
window.bikeViewer=function(slot,session,events){
 const T=window.THREE,vec=(...v)=>new T.Vector3(...v);
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(25,1,5,45000);
 const canvas=renderer.domElement,tag=document.createElement('div');
 canvas.tabIndex=0;canvas.ariaLabel='500RR 三维模型。拖动旋转，双指缩放，按住 Shift 拖动平移，点击选取。';
 tag.className='part-tip';tag.hidden=true;slot.append(canvas,tag);
 const {parts}=ASSEMBLY,registry=new Map(),pickable=[],base=new Map(),allMat=new Set(),geometries=new Set();
 const unit=id=>{
  if(!parts[id])throw new Error('No diagram metadata for '+id);
  if(!registry.has(id)){
    const group=new T.Group();group.name=id;scene.add(group);
    registry.set(id,{id,group,meshes:[],offset:vec(...parts[id].offset),materials:new Set(),lost:0,goal:0});
  }
  return registry.get(id).group;
 };
 const D=ZXDrive,d=session.drive,updaters=[];
 const traction=()=>d.mode==='tcs',tcEngine=()=>traction()&&['signal','engine','throttle'].includes(d.tcs.view);
 const isFlow=()=>d.mode==='flow',section=()=>tcEngine()||isFlow()||d.mode==='cycle';
 const braking=()=>d.mode==='brake';
 const presetForView=()=>traction()?ZXTractionViews.preset(d):braking()?ZXBrakeViews.preset(d):ZXHeat.active(d)?ZXFluids.preset(d):isFlow()?ZXAir.preset(d):D.modes[d.mode];
 const cutaways={coolant:'cooling',radiator:'cooling',fan:'cooling',sump:'oil',oilFilter:'oil',crankcase:'oil'};
 const flowParts=new Set(['throttle','airbox','headers','silencer']);
 const active=()=>D.active(d),focus=()=>D.focused(d);
 const drive=fn=>updaters.push(fn);
 for(const create of [makeRunningGear,makeFrame,makePowerplant,makeCooling,makeOilFlow,makeFairings,makeCombustion,makeSelector,makeIntakeFlow,makeExhaustFlow,makeCalipers,makeBrakeHardware,makeTractionRoad,makeTractionSignals])create({T,part:unit,drive});
 // Joint coordinates use the model's neutral pose. Preserve the playback
 // phase separately so a paused lesson can resume from the same point.
 const restPose=D.create();
 function pose(){const state=active()?d:restPose;for(const update of updaters)update(state);rig.update(state)}
 for(const update of updaters)update(active()?d:restPose);
 const hoses=makeBrakeLines({T,part:unit});
 const brakeParts=new Set(['frontCaliperR','frontCaliperL','rearCaliper','lines','abs','barR','pegR']);
 // Batch ordinary meshes of like finish in the same component.
 // Repeated heads with the same material and name can still be removed independently.
 const individual=new Set([...ZXJoints.sites,...ZXFixings.all.map(p=>p.site)].flatMap(site=>site.hide||[]));
 function combine(group){
  const sets=new Map();
  for(const mesh of group.children){
   if(mesh.userData.gas||mesh.userData.dynamicMat||!mesh.isMesh||mesh.isInstancedMesh||mesh.material.transparent||Array.isArray(mesh.material)||mesh.children.length||mesh.material.map)continue;
   if(individual.has(mesh.name))continue;
   const key=session.isAtlas?mesh.material.uuid+':'+mesh.name:mesh.material;
   if(!sets.has(key))sets.set(key,[]);
   sets.get(key).push(mesh);
  }
  for(const input of sets.values()){
   if(input.length<2)continue;
   let size=0,count=0;
   for(const m of input){
    size+=m.geometry.attributes.position.count;
    count+=m.geometry.index?.count||m.geometry.attributes.position.count;
   }
   const pos=new Float32Array(3*size),normal=new Float32Array(3*size),indices=size>65535?new Uint32Array(count):new Uint16Array(count);
   let n=0,k=0;
   for(const m of input){
    m.updateMatrix();
    const geo=m.geometry.clone().applyMatrix4(m.matrix);
    if(!geo.attributes.normal)geo.computeVertexNormals();
    pos.set(geo.attributes.position.array,n*3);normal.set(geo.attributes.normal.array,n*3);
    if(geo.index)for(const ix of geo.index.array)indices[k++]=ix+n;
    else for(let j=0;j<geo.attributes.position.count;j++)indices[k++]=n+j;
    n+=geo.attributes.position.count;group.remove(m);geo.dispose();
   }
   const b=new T.BufferGeometry();
   b.setAttribute('position',new T.BufferAttribute(pos,3));b.setAttribute('normal',new T.BufferAttribute(normal,3));
   b.setIndex(new T.BufferAttribute(indices,1));const merged=new T.Mesh(b,input[0].material);
   if(session.isAtlas)merged.name=input[0].name;
   group.add(merged);
  }
 }
 for(const id of Object.keys(parts))if(!registry.get(id)?.group.children.length)throw new Error('Missing geometry for '+id);
 for(const rec of registry.values()){
   combine(rec.group);
   const local=new Map();
   rec.group.traverse(obj=>{
    if(!obj.isMesh)return;
    const original=obj.material;
    // Keep shader uniforms and live sensor / fork materials attached to the simulation.
    if(obj.userData.gas||obj.userData.dynamicMat){
      obj.userData.key=obj.userData.tcsKey||obj.userData.brakeKey||obj.userData.fluidKey||rec.id;rec.meshes.push(obj);allMat.add(original);geometries.add(obj.geometry);
      return;
    }
    // The same steel is used on several pairs. Keep each pair independently tintable.
    const key=[original.uuid,obj.userData.gear||0,obj.userData.drive||''].join(':');
    if(!local.has(key)){
      const mat=original.clone();
      local.set(key,mat);mat.userData={...obj.userData};allMat.add(original);allMat.add(mat);
      base.set(mat,original);rec.materials.add(mat);
    }
    obj.material=local.get(key);obj.userData.key=rec.id;
    obj.castShadow=!original.transparent;obj.receiveShadow=true;
    rec.meshes.push(obj);geometries.add(obj.geometry);
   });
   // Keep the separate teaching cutaways out of the ordinary part framing.
   rec.bounds=new T.Box3();
   for(const node of rec.group.children)if(!node.userData.tcs&&!node.userData.brake&&!node.userData.fluids&&!node.userData.breathing&&!node.userData.gas)rec.bounds.expandByObject(node);
 }
 // The wheel model groups both sprockets for the drive lesson. In the
 // workshop the front one travels with the output shaft, never the rear.
 const pinion=registry.get('sprockets').group.getObjectByName('frontSprocket');
 const pinionHome=pinion.position.clone();
 function locatePinion(){
   if(atlas||active()||session.solo||session.peer||session.free||!tools)return;
   const gearbox=registry.get('gearbox');
   if(session.modelLifted||gearbox.rigid){
     pinion.position.copy(pinionHome).add(gearbox.group.position);
     pinion.visible=gearbox.group.visible;
   }else {pinion.position.copy(pinionHome);pinion.visible=true}
 }
 const rig=makeBrakeRig({T,registry});
 const annotations=ZXAnnotations(slot,registry,d,events.choose,rig);
 // A studio reflection map with two strip lights and a broad overhead softbox.
 const room=new T.Scene(),pm=new T.PMREMGenerator(renderer);
 const lightPanel=(p,wh,luminance)=>{
  const m=new T.Mesh(new T.PlaneGeometry(...wh),new T.MeshBasicMaterial({color:new T.Color().setScalar(luminance),side:T.DoubleSide}));
  m.position.set(...p);m.lookAt(0,0,0);room.add(m);
 };
 room.background=new T.Color(0x686d78);
 lightPanel([0,6,-1],[12,6],2.25);
 lightPanel([-6,3,3],[2.2,9],3.6);
 lightPanel([2,2,7],[11,1.7],2.1);
 lightPanel([1,2,-7],[11,1.6],2.7);
 lightPanel([7,2,0],[4,8],1.65);
 lightPanel([0,-6,0],[13,13],.18);
 const lighting=pm.fromScene(room,.025,.15,35);
 scene.environment=lighting.texture;
 room.children.forEach(m=>{m.material.dispose();m.geometry.dispose()});pm.dispose();
 scene.add(new T.HemisphereLight(0xfefeff,0xc4c8d7,1.25));
 const sunlight=new T.DirectionalLight(0xfffaf5,1.72);sunlight.position.set(-1450,3450,1620);
 const rim=new T.DirectionalLight(0xe1ebff,1.55);rim.position.set(980,1200,-1520);
 const useShadows=renderer.capabilities.maxTextureSize>=4096;
 if(useShadows){
   sunlight.castShadow=true;
   Object.assign(sunlight.shadow.camera,{left:-1720,right:1720,top:1720,bottom:-1720,near:500,far:6500});
   sunlight.shadow.camera.updateProjectionMatrix();
   sunlight.shadow.mapSize.set(2048,2048);sunlight.shadow.bias=-.00018;sunlight.shadow.normalBias=2.35;
   sunlight.shadow.radius=2;
   renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
   renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 }
 scene.add(sunlight,rim);
 // Show the selected part through the assembled machine, keeping self-occlusion
 // on the selected part. A translucent sheet fades the context on the first pass.
 for(const obj of scene.children)if(obj.isLight){obj.layers.enable(1);obj.layers.enable(2)}
 const veil=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,2);
 const veilGeo=new T.PlaneGeometry(2,2),veilMat=new T.MeshBasicMaterial({
   color:0xf7f9fd,transparent:true,opacity:.66,depthTest:false,depthWrite:false
 });
 flat.position.z=1;veil.add(new T.Mesh(veilGeo,veilMat));geometries.add(veilGeo);allMat.add(veilMat);
 const locating=()=>!focus()&&session.xray&&!!session.choice&&!session.peer&&!session.solo;
 const selectedGroup=id=>session.choice===id||session.choice==='engine'&&ZXOrder.engine.has(id);
 const ordering=()=>!active()&&!!session.order;
 const isolated=()=>!focus()&&(session.solo||!!session.peer);
 // Fit the remaining parts after a free teardown, even if the frame is gone.
 const fitting=()=>isolated()||(!focus()&&session.free?.fit&&session.removed.length<registry.size);
 const picking=()=>!focus()&&!!session.free?.selected?.size;
 const showingSystem=()=>!focus()&&!!session.guideParts?.size;
 const ghost=()=>d.mode==='bike'&&!session.peer&&!session.solo;
 // Soft floor and wheel contact shadows disappear when the bike is disassembled.
 const shadows=[];
 const showShadow=id=>braking()?['road','circuit'].includes(d.brake.view):
   !focus()&&!fitting()&&session.removed.length<registry.size&&!session.removed.includes(id)&&elevation>=-.04;
 function ground(id,x,w,d,opacity){
   const c=document.createElement('canvas');c.width=c.height=256;
   const ctx=c.getContext('2d'),g=ctx.createRadialGradient(128,128,0,128,128,128);
   for(const [n,v] of [[0,1],[.33,.75],[.65,.26],[1,0]])g.addColorStop(n,'rgba(23,28,38,'+v+')');
   ctx.fillStyle=g;ctx.fillRect(0,0,256,256);
   const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,opacity});
   const m=new T.Mesh(new T.PlaneGeometry(w,d),mat);
   m.rotation.x=-Math.PI/2;m.position.set(x,-1,0);
   scene.add(m);shadows.push({m,id,opacity});geometries.add(m.geometry);allMat.add(mat);
 }
 ground('',0,2460,940,.22);
 for(const [id,x] of [['frontTyre',-697.5],['rearTyre',697.5]]){
   ground(id,x,640,415,.29);ground(id,x,294,184,.69);
 }
 const state=session.camera;
 let {yaw,elevation,zoom,panX,panY}=state;
 let paintedGear=null;
 let driveMode='off',lastMotion=0,remembered=null;
 let asleep=false,raf=0,last=0,dirty=true,hover='',layoutKey='',auto=false,animating=false;
 let width=0,height=0,focusCenter=vec(0,540,0),focusSize=0,focusRadius=0;
 const ray=new T.Raycaster(),pointer=new T.Vector2(),stop=new AbortController();
 const listen=(el,name,fn,opts={})=>el.addEventListener(name,fn,{...opts,signal:stop.signal});
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
 ray.layers.enable(1);ray.layers.enable(2);
 const limited=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const atlas=session.isAtlas?ZXCatalogCamera({T,scene,registry,materials:allMat,session,center:focusCenter,request,limited}):null;
 const tools=atlas?null:ZXMountScene({T,scene,registry,session,limited});
 const cameraState=()=>({yaw,elevation,zoom,panX,panY});
 let overview=null;
 const workshopField=()=>Math.max(1540,2390/(width/height))*(1+session.spread*.565);
 function refit(snap=false){
   if(!tools?.active)return;
   tools.aim({...cameraState(),at:focusCenter.clone()},width,height,workshopField(),snap);
   setAuto(false);events.free();request();
 }
 function stopFlight(){atlas?.cancel();tools?.cancel()}
 function fly(whole=false){atlas.fly(cameraState(),width/height,whole)}
 function locate(target,mate,move=true,instant=false){
   size();setHover('');
   session.choice=target.ids[0];
   const result=atlas.mark(target,mate,pickable,instant);
   slot.dataset.visible=result.visible;
   if(move)atlas.fly(cameraState(),width/height,false,instant);else request();
   return result;
 }
 function paint(id){
  const rec=registry.get(id);if(!rec)return;
  const solo=!focus()&&session.solo,peer=focus()?'':session.peer,selected=focus()?d.inspect:session.choice;
  let strength=0;
  if(atlas){if(id===hover)strength=.14}
  else if(!solo){
   if(ordering()&&session.order.lit.has(id))strength=.64;
   else if(!focus()&&selectedGroup(id))strength=ordering()?.62:session.fix&&locating()?0:(peer||locating()) ? .55 : .27;
   else if(ordering()&&session.order.needed.has(id))strength=.19;
   else if(id===selected)strength=.27;
   else if(id===peer)strength=.51;
   else if(picking()&&session.free.selected.has(id))strength=.38;
   else if(showingSystem()&&session.guideParts.has(id))strength=id===hover ? .55 : .31;
   else if(id===hover)strength=.13;
  }
  const accent=new T.Color(id===peer||ordering()&&session.order.needed.has(id)?0xf29613:0x2075ff);
  for(const mat of rec.materials){
    const src=base.get(mat);mat.color.copy(src.color);
    if(mat.emissive)mat.emissive.copy(src.emissive);
    if(active()&&!braking()&&(!traction()||tcEngine())){
     const {gear,drive:role}=mat.userData;
     const tint=(hex,n)=>mat.color.lerp(new T.Color(hex),n);
     if(id==='pistons'&&!section()&&!ZXHeat.active(d))tint(0x2469cc,.86);
     if(role==='intakeCam'||role==='intakeValve')tint(0x197dbc,.59);
     if(role==='exhaustCam'||role==='exhaustValve')tint(0x667989,.49);
     if(id==='rods')tint(0xd68337,ZXHeat.active(d)?.12:.88);
     if(id==='crank')tint(0x4f637d,.54);
     if(role==='basket'||role==='primary')tint(0xcd7635,.68);
     if(role==='input')tint(0x2868c4,.8);
     if(role==='output')tint(0x1b847c,.75);
     if(gear&&gear===d.gear){
      tint(0xf69a1a,.96);
      if(mat.emissive)mat.emissive.add(new T.Color(0x4b1c02));
     }
    }
    if(strength){
     mat.color.lerp(accent,strength*1.45);
     if(mat.emissive)mat.emissive.add(accent.clone().multiplyScalar(strength*.42));
    }
  }
 }
 function render(){
  if(!width||!height)return;
  if(braking()){
   hoses(d,rig);
   const p=presetForView();
   if(p.anchor)focusCenter.copy(rig.at(p.anchor,p.center));
   for(const m of registry.get('tailLight').materials){
    if(m.emissive&&m.color.r>m.color.g*2)m.emissive.setHex(Math.max(d.brake.front.master,d.brake.rear.master)>.015?0xff1111:0x3c0000);
   }
  }
  if(d.mode==='shift'&&paintedGear!==d.gear){paint('gearbox');paintedGear=d.gear}
  const direction=vec(Math.sin(yaw)*Math.cos(elevation),Math.sin(elevation),Math.cos(yaw)*Math.cos(elevation));
  const aspect=width/height;
  const pitch=Math.abs(Math.sin(elevation));
  const preset=presetForView();
  const field=d.mode==='cycle'&&d.closeUp?Math.max(198,232/aspect):
   d.mode==='shift'&&d.closeUp?Math.max(248,370/aspect):focus()?Math.max(preset.field[0],preset.field[1]/aspect,(preset.field[1]-.25*preset.field[0])*pitch*Math.abs(Math.sin(yaw))):fitting()?
   Math.max(87,focusSize*1.44,focusRadius*pitch*1.23,Math.max(focusRadius,focusSize)*1.27/aspect):
   Math.max(1540,2390/aspect,2390*pitch*Math.abs(Math.sin(yaw))+540*Math.abs(Math.cos(elevation)))*(1+(active()?0:session.spread)*.565);
  const distance=field*.5/Math.tan(cam.fov*Math.PI/360);
  if(atlas||tools?.active)cam.near=Math.max(5,distance*.36);else cam.near=5;
  cam.aspect=aspect;cam.zoom=zoom;cam.position.copy(focusCenter).addScaledVector(direction,distance);
  cam.lookAt(focusCenter);cam.updateProjectionMatrix();
  const unit=field/zoom/height;
  cam.position.add(vec(-panX*unit,panY*unit,0).applyQuaternion(cam.quaternion));
  cam.updateMatrixWorld();
  if(atlas&&session.detached){
    cam.layers.set(2);renderer.render(scene,cam);cam.layers.set(0);
    events.marker();return;
  }
  renderer.render(scene,cam);
  if(locating()||ghost()||showingSystem()||picking()){
   renderer.autoClear=false;
   if(atlas)veilMat.opacity=atlas.context()&&!session.mate ? .46 : .78;
   else veilMat.opacity=ordering()?.5:.66;
   renderer.render(veil,flat);renderer.clearDepth();
   cam.layers.set(1);
   if(!atlas||session.mate||atlas.context())renderer.render(scene,cam);
   if(atlas){
    if(!session.mate&&atlas.context()){
     veilMat.opacity=atlas.hasMount()?.64:.44;renderer.render(veil,flat);
    }
    renderer.clearDepth();cam.layers.set(2);renderer.render(scene,cam);
   }
   if(ordering()){
     renderer.clearDepth();cam.layers.set(2);renderer.render(scene,cam);
   }
   cam.layers.set(0);renderer.autoClear=true;
  }
  if(tools?.active){
    renderer.autoClear=false;
    if(session.fix.close){
      veilMat.opacity=.63;renderer.render(veil,flat);veilMat.opacity=.66;
    }
    renderer.clearDepth();cam.layers.set(2);renderer.render(scene,cam);
    cam.layers.set(0);renderer.autoClear=true;
  }
  annotations.render(cam,width,height);
  events.project?.(registry,cam,width,height);
  if(atlas)events.marker(atlas.marker(cam,width,height));
 }
 function draw(ms){
  raf=0;if(asleep)return;
  const dt=Math.min(80,ms-(last||ms-16));last=ms;
  if(d.playing&&active()&&!document.hidden){
   const elapsed=lastMotion?Math.max(0,ms-lastMotion):0;
   lastMotion=ms;D.advance(d,elapsed);pose();events.tick();dirty=true;
  }else lastMotion=0;
  if(tools?.moving){tools.advance(dt);dirty=true}
  if(tools?.flying){
   const value=tools.step(ms);
   ({yaw,elevation,zoom,panX,panY}=value);
   focusCenter.copy(value.at);events.zoom(zoom);dirty=true;
  }
  if(atlas?.movingParts()){atlas.advance(dt);dirty=true}
  if(atlas?.moving()){
   ({yaw,elevation,zoom,panX,panY}=atlas.step(ms));
   events.zoom(zoom);dirty=true;
  }
  if(auto){yaw-=dt*.00036;dirty=true}
  if(animating){
   animating=false;
   for(const rec of registry.values()){
    if(rec.lost===rec.goal)continue;
    if(rec.delay>0){rec.delay-=dt;animating=true;continue}
    rec.lost=rec.goal>rec.lost?Math.min(1,rec.lost+dt/355):Math.max(0,rec.lost-dt/355);
    position(rec);animating||=rec.lost!==rec.goal;
   }
   locatePinion();
   if(!animating)renderer.shadowMap.needsUpdate=true;dirty=true;
  }
  if(dirty){dirty=false;render()}
  if(auto||animating||tools?.moving||tools?.flying||atlas?.movingParts()||atlas?.moving()||(d.playing&&active()&&!document.hidden))wake();
 }
 function wake(){if(!raf&&!asleep)raf=requestAnimationFrame(draw)}
 function request(){dirty=true;wake()}
 listen(document,'visibilitychange',()=>{lastMotion=0;if(!document.hidden)request()});
 function recolor(){for(const rec of registry.values())paint(rec.id);request()}
 function sync(continuous=false){if(!continuous)lastMotion=0;pose();request()}
 function position(rec){
   const t=rec.lost**2*(3-2*rec.lost);
   rec.group.visible=rec.lost<1;
   let s=(active()||session.solo?0:session.peer?session.pairSpread:session.spread)+.77*t;
   rec.group.position.copy(rec.offset).multiplyScalar(s);
   if(session.choice==='engine'&&ZXOrder.engine.has(rec.id)&&!active())rec.group.position.copy(registry.get('crankcase').offset).multiplyScalar(s);
   if(rec.rigid)rec.group.position.set(0,-230*t,-540*t);
   if(rec.id==='frame')rec.group.position.y=260*t;
 }
 function refresh(animate=false,resetZoom=false){
   if(hover)setHover('');
   const fix=active()?null:session.fix;
   const previousCenter=focusCenter.clone(),wasFitting=tools?.active;
   const departure=wasFitting&&!fix&&ZXFixings.off(tools.id);
   const start=departure&&!tools.close&&zoom<4&&!limited()?{...cameraState(),at:previousCenter}:null;
   if(wasFitting&&!fix&&overview){
     if(departure){
       const sign=parts[tools.id]?.offset[2]||0;
       const side=tools.id.endsWith('R')||tools.id.endsWith('L');
       const angle=side?(sign<0?-2.68:-.46):tools.close?overview.yaw:yaw;
       overview={yaw:angle,elevation:side?.16:tools.close?overview.elevation:elevation,zoom:1,panX:0,panY:0};
     }
     ({yaw,elevation,zoom,panX,panY}=overview);overview=null;
     events.camera(yaw,elevation);events.zoom(zoom);
   }
   tools?.restore();
   const framed=fitting();
   slot.classList.toggle('detail',traction()&&!['road','signal'].includes(d.tcs.view)||braking()&&!!presetForView().anchor||d.closeUp||isFlow()&&d.airView!=='all'||ZXHeat.active(d)&&!d.fluidView.endsWith('All'));
   const next=focus()?d.mode:isolated()?session.choice+'-'+(session.peer||'single'):
     session.free?(framed?'free/fit':'free'):'all';
   const modeChanged=d.mode!==driveMode;
   if(modeChanged){
    // Preserve the user's disassembly camera independently of the close-ups.
    const previous=D.focused({mode:driveMode});
    if(!previous)remembered={yaw,elevation,zoom,panX,panY};
    if(focus()){
      [yaw,elevation]=presetForView().view;panX=panY=0;zoom=1;
    }else if(remembered){
      ({yaw,elevation,zoom,panX,panY}=remembered);
    }
    session.driveCamera=remembered;
    events.camera(yaw,elevation);events.zoom(zoom);
    setAuto(false);driveMode=d.mode;lastMotion=0;
   }
   pose();
   const port=traction()&&d.tcs.view==='throttle'||isFlow()&&d.airView==='port';
   const omitted=d.mode==='cooling'&&d.fluidView==='coolFan'?['cams','coils','valves','pistons','rods','crank']:
    d.mode==='cooling'&&d.fluidView==='coolJacket'?['cams','coils','valves','radiator','fan']:port?['airbox','headers','silencer','cams','coils','crank']:
    isFlow()&&d.airView==='inlet'?['headers','silencer']:
    isFlow()&&d.airView==='outlet'?['airbox','throttle']:[];
   const bounds=new T.Box3();
   const steps=animate&&!session.free?ZXFixings.motion:[];
   const wasLifted=!!session.modelLifted;
   session.modelLifted=!atlas&&!session.free&&ZXFixings.lifted;
   pinion.position.copy(pinionHome);pinion.visible=true;
   pickable.length=0;
   for(const rec of registry.values()){
    const {id}=rec;
    let visible;
    if(traction())visible=ZXTractionViews.visible(d,id);
    else if(braking())visible=ZXBrakeViews.visible(d,id);
    else if(focus())visible=!omitted.includes(id)&&D.modes[d.mode].ids.includes(id)&&!(id==='lever'&&d.closeUp);
    else if(isolated()){
      visible=selectedGroup(id)||id===session.peer;
      if(session.choice==='engine'&&session.modelLifted&&ZXOrder.engine.has(id))visible=ZXFixings.carried(id);
    }else visible=!session.removed.includes(id)||ordering()&&(session.order.lit.has(id)||selectedGroup(id));
    rec.rigid=!!(!session.free&&ZXOrder.engine.has(id)&&(wasLifted!==session.modelLifted||steps.includes('engine'))&&!framed);
    rec.delay=Math.max(0,steps.indexOf(rec.rigid?'engine':id))*Math.min(105,870/Math.max(1,steps.length-1));
    rec.goal=visible?0:1;
    if(!animate||limited()||framed||next!==layoutKey)rec.lost=rec.goal;
    else if(rec.lost!==rec.goal)animating=true;
    position(rec);paint(id);
    const layer=locating()&&ordering()&&session.order.lit.has(id)?2:
     (picking()&&session.free.selected.has(id))||(showingSystem()&&session.guideParts.has(id))||(locating()&&selectedGroup(id))||(ghost()&&D.exposes(d,id))?1:0;
    for(const node of rec.group.children){
      const data=node.userData;
      if(id==='valves'||id==='pistons'||id==='rods')node.visible=!port||data.index===4-d.cylinder;
      if(id==='block')node.visible=section()?!!data.gas:!data.gas;
      if(brakeParts.has(id))node.visible=braking()===!!data.brake;
      if(cutaways[id])node.visible=data.fluids?data.fluids===d.mode:cutaways[id]!==d.mode;
      if(flowParts.has(id))node.visible=(isFlow()||tcEngine())===!!data.breathing;
      if(data.tcs)node.visible=traction();
      else if(id==='wiring')node.visible=!traction();
      else if(id==='lines'&&traction())node.visible=false;
      if(data.driveRole==='guard')node.visible=!focus()&&!ghost();
      if(data.gear)node.visible=d.mode!=='gearbox'||!d.selectedOnly||data.gear===d.gear;
      if(data.drive==='pinion')node.visible=node.visible&&!(d.mode==='shift'&&d.closeUp);
      if(data.drive==='input')node.visible=!(d.mode==='shift'&&d.closeUp);
    }
    for(const mesh of rec.meshes)mesh.layers.set(layer);
    if(visible){
      for(const mesh of rec.meshes){
       let obj=mesh;while(obj!==rec.group&&obj.visible)obj=obj.parent;
       if(obj===rec.group)pickable.push(mesh);
      }
      if(framed)bounds.union(rec.bounds.clone().translate(rec.group.position));
    }
   }
   locatePinion();
   tools?.update(fix);
   if(d.mode==='cycle'&&d.closeUp)focusCenter.set(-170,552,(2.5-d.cylinder)*72);
   else if(d.mode==='shift'&&d.closeUp)focusCenter.set(79,397,0);
   else if(focus())focusCenter.set(...presetForView().center);
   else if(framed&&!bounds.isEmpty()){
    bounds.getCenter(focusCenter);
    const size=bounds.getSize(vec());
    focusSize=Math.max(size.y,Math.max(size.x,size.z)*.73);
    focusRadius=Math.hypot(size.x,size.z);
   }else focusCenter.set(0,527,0);
   for(const {id,m,opacity} of shadows){
     m.visible=showShadow(id);
     m.material.opacity=opacity*(active()?1:Math.max(0,1-session.spread*4));
   }
   if(resetZoom||!modeChanged&&layoutKey&&layoutKey!==next){panX=panY=0;zoom=1;events.zoom(zoom)}
   if(tools?.active){
     if(!wasFitting)overview=cameraState();
     if(wasFitting)focusCenter.copy(previousCenter);
     if(tools.changed)refit();
     else if(!active())focusCenter.add(tools.delta);
   }
   if(start)tools.release(start,{...cameraState(),at:focusCenter.clone()});
   // Dynamic poses must never retain a cast shadow from the rest pose.
   renderer.shadowMap.enabled=useShadows&&!active();
   layoutKey=next;renderer.shadowMap.needsUpdate=true;request();
 }
 function size(){
   if(width===slot.clientWidth&&height===slot.clientHeight)return;
   width=slot.clientWidth;height=slot.clientHeight;
   renderer.setPixelRatio(Math.min(devicePixelRatio,1.8,1950/Math.max(1,width)));
   renderer.setSize(width,height,false);atlas?.resize(cameraState(),width/height);refit(!tools?.flying);request()
 }
 const observer=new ResizeObserver(size);observer.observe(slot);size();
 function hit(e){
   if(!width||!height)return '';
   const r=canvas.getBoundingClientRect();
   pointer.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height);
   ray.setFromCamera(pointer,cam);
   const fixing=tools?.active&&tools.hit(ray);
   if(fixing)return fixing;
   const candidates=session.detached?atlas.extras:atlas?.extras.length?pickable.concat(atlas.extras):pickable;
   const hits=ray.intersectObjects(candidates,false).filter(h=>h.object.visible);
   if(ordering()&&locating()){
     const top=hits.find(h=>session.order.lit.has(h.object.userData.key));
     if(top)return top.object.userData.key;
   }
   if(atlas&&locating()){
    const top=hits.find(h=>h.object.layers.isEnabled(2))||hits.find(h=>h.object.layers.isEnabled(1));
    return top?.object.userData.key||hits[0]?.object.userData.key||'';
   }
   if(ghost()||showingSystem()||picking()){
    const exposed=hits.find(h=>h.object.layers.isEnabled(1));
    if(exposed)return exposed.object.userData.key;
   }
   if(locating()){
     const top=hits.find(h=>selectedGroup(h.object.userData.key));
     if(top)return top.object.userData.key;
   }
   const obj=braking()?hits.find(h=>h.object.visible)?.object:hits[0]?.object;
   if(section()&&obj?.userData.gas)return traction()?'block':'cylinder-'+(4-obj.parent.userData.index);
   return obj?.userData.key||'';
 }
 function setHover(id,e){
  if(hover!==id){const old=hover;hover=id;paint(old);paint(id);request()}
  tag.hidden=!id;
  if(id&&e){
   tag.textContent=id.startsWith('mount:')?session.mountLabels?.[+id.slice(6)]||'安装件':atlas&&session.choice===id?session.catalogLabel:traction()&&id==='barR'?'向下拖动加油，向上收油':id.startsWith('cylinder-')?'选择 '+id.slice(9)+' 缸':id==='lever'&&d.mode==='shift'?'向上或向下拖动换挡杆':(traction()&&ZXTractionViews.parts[id]||ZXBrakeViews.parts[id]||ZXFluids.parts[id]||parts[id]).name;
   const r=slot.getBoundingClientRect();
   tag.style.left=clamp(e.clientX-r.left+15,8,width-tag.offsetWidth-8)+'px';
   tag.style.top=clamp(e.clientY-r.top-40,6,height-40)+'px';
  }
  canvas.classList.toggle('over',!!id);
 }
 function setAuto(value){if(value)stopFlight();auto=value;events.auto(value);if(auto){events.free();setHover('');wake()}}
 function scale(f,x=0,y=0){
  stopFlight();
  const nz=clamp(zoom*f,.46,atlas?.hasMount()?190:atlas?24:tools?.active?110:7);
  panX=x+(panX-x)*nz/zoom;panY=y+(panY-y)*nz/zoom;zoom=nz;
  events.zoom(zoom);request()
 }
 function showSide(right){
   if((Math.cos(yaw)<0)===right)return;
   stopFlight();setAuto(false);
   yaw=right?-2.68:-.46;elevation=.16;zoom=1;panX=panY=0;
   events.camera(yaw,elevation);events.zoom(zoom);
 }
 function orient(angle,tilt){
  stopFlight();
  if(angle===undefined&&tools?.active){refit();return}
  if(angle===undefined)[angle,tilt]=d.closeUp?(d.mode==='shift'?[-Math.PI/2,.055]:[-1.23,.04]):focus()?presetForView().view:[-.57,.185];
  events.camera(angle,tilt);
  setAuto(false);yaw=angle;elevation=tilt;if(!tools?.active)zoom=1;panX=panY=0;
  events.zoom(zoom);refresh()
 }
 function orbit(x,y){
   stopFlight();
   events.free();
   yaw-=x;elevation=clamp(elevation+y,-1.55,1.55);
   for(const {id,m} of shadows)m.visible=showShadow(id);
   request()
 }
 const held=new Map();let drag,dist,multi=false;
 const gesture=attachZoom(canvas,scale);
 const gap=()=>{const [a,b]=[...held.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
 listen(canvas,'contextmenu',e=>e.preventDefault());
 listen(canvas,'pointerdown',e=>{
   stopFlight();setHover('');setAuto(false);
   canvas.setPointerCapture(e.pointerId);held.set(e.pointerId,{x:e.clientX,y:e.clientY});
   drag={x:e.clientX,y:e.clientY,moved:false,pan:e.shiftKey||e.button===2||e.button===1||session.pan};
   if(traction()&&!drag.pan&&held.size===1&&hit(e)==='barR'){
    drag.throttle=true;drag.start=d.grip;
   }
   if(braking()&&!drag.pan&&held.size===1){
    const target=hit(e);
    if(target==='handLever'||target==='footPedal'){
     drag.brake=target==='handLever'?'front':'rear';
     drag.start=d.brake[drag.brake].target;drag.y0=e.clientY;
    }
   }
   if(d.mode==='shift'&&!drag.pan&&held.size===1&&(!d.shift||d.shift.p===1))drag.pedal=hit(e)==='lever';
   if(held.size>1){dist=gap();multi=true}
 });
 let hoverFrame=0;
 listen(canvas,'pointermove',e=>{
  if(!held.has(e.pointerId)){
   if(e.pointerType==='mouse'&&!auto&&!hoverFrame)hoverFrame=requestAnimationFrame(()=>{
     hoverFrame=0;if(!held.size&&!asleep)setHover(hit(e),e)
   });
   return;
  }
  const old=held.get(e.pointerId),dx=e.clientX-old.x,dy=e.clientY-old.y;
  held.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(drag?.brake){
   if(held.size===1&&Math.abs(e.clientY-drag.y0)>2){
    drag.moved=true;
    events.brake(drag.brake,drag.start+(e.clientY-drag.y0)/Math.min(116,height*.28));
   }
   return;
  }
  if(held.size===2){
   const d=gap(),[a,b]=[...held.values()],r=canvas.getBoundingClientRect();
   if(!gesture.inGesture()&&dist)scale(d/dist,(a.x+b.x-width)/2-r.left,(a.y+b.y-height)/2-r.top);
   dist=d;panX+=dx/2;panY+=dy/2;request();return;
  }
  if(!drag||multi)return;
  if(!drag.moved)drag.moved=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>3;
  if(!drag.moved)return;
  if(drag.throttle&&traction()){
   events.throttle(drag.start+(e.clientY-drag.y)/Math.min(126,height*.3));return;
  }
  if(drag.pedal){
   if(Math.abs(e.clientY-drag.y)>=Math.abs(e.clientX-drag.x))return;
   drag.pedal=false;
  }
  if(drag.pan){panX+=dx;panY+=dy;request()}
  else orbit(dx*5/width,dy*3/height)
 });
 function release(e){
   if(!held.has(e.pointerId))return;
   if(drag?.brake&&drag.moved&&braking())events.brake(drag.brake,0);
   const choose=drag&&!drag.moved&&!multi&&!drag.pan&&e.type==='pointerup'&&e.button===0;
   const pedal=drag?.pedal&&!multi&&Math.abs(e.clientY-drag.y)>15?Math.sign(drag.y-e.clientY):0;
   held.delete(e.pointerId);
   if(!held.size){drag=null;multi=false}
   if(choose)events.choose(hit(e));
   else if(pedal&&e.type==='pointerup')events.shift(pedal)
 }
 for(const name of ['pointerup','pointercancel','lostpointercapture'])listen(canvas,name,release);
 listen(canvas,'pointerleave',()=>{cancelAnimationFrame(hoverFrame);hoverFrame=0;setHover('')});
 listen(canvas,'keydown',e=>{
   const key=e.key;
   if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','=','0'].includes(key))return;
   e.preventDefault();setAuto(false);
   if(key==='0')atlas?fly():orient();
   else if(key==='+'||key==='='||key==='-')scale(key==='-'?.8:1.25);
   else orbit(key==='ArrowRight'?.18:key==='ArrowLeft'?-.18:0,key==='ArrowUp'?.12:key==='ArrowDown'?-.12:0)
 });
 function destroy(){
   asleep=true;stop.abort();gesture.destroy();observer.disconnect();cancelAnimationFrame(raf);cancelAnimationFrame(hoverFrame);
   Object.assign(state,overview||cameraState());
   atlas?.clear();tools?.destroy();
   annotations.destroy();
   for(const {meshes} of registry.values())for(const obj of meshes)if(obj.isInstancedMesh)obj.dispose();
   for(const geo of geometries)geo.dispose();
   for(const mat of allMat){mat.map?.dispose();mat.bumpMap?.dispose();mat.dispose()}
   lighting.dispose();sunlight.shadow.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove();tag.remove()
 }
 if(active()){
   driveMode=d.mode;remembered=session.driveCamera||null;events.camera(yaw,elevation);
 }
 refresh();events.zoom(zoom);
 return {rig,refresh,refit,showSide,scale,orient,orbit,sync,recolor,locate,fly,toggle:()=>setAuto(!auto),destroy};
};

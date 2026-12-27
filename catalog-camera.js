// Camera and material overrides used only by the catalogue's assembled-bike view.
window.ZXCatalogCamera=function({T,scene,registry,materials,session,center,request,limited}){
 const vec=(...p)=>new T.Vector3(...p),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const views={
  headlamp:[-1.22,.1],nose:[-1.13,.22],screen:[-1,.34],maskStay:[-1.05,.35],
  instruments:[1.22,.56],tailLight:[1.18,.12],plateHolder:[1.03,.17],
  tank:[-.44,.55],saddle:[.34,.54],pillion:[.42,.46],battery:[.4,.68],ecu:[-.46,.71],
  headCover:[-1.04,.68],head:[-1.09,.42],block:[-1.04,.25],cams:[-1.1,.52],valves:[-1.14,.29],
  crank:[-1.08,.29],pistons:[-1.13,.23],rods:[-1.12,.23],coils:[-.95,.4],
  gearbox:[1.05,.46],selector:[.91,.33],clutch:[-2.87,.11],alternator:[-.28,.14],
  headers:[-2.47,-.25],silencer:[2.86,.08],sump:[-.48,-.78],oilFilter:[-1.08,-.25],
  throttle:[1.11,.6],airbox:[-.87,.65],radiator:[-1.13,.23],fan:[1.09,.18],
  yokes:[.67,.72],swingarm:[.59,.5],rearAxle:[.82,.22],frontAxle:[-.8,.22],
  chain:[.1,.08],sprockets:[.09,.09],rearDisc:[2.91,.09],rearCaliper:[2.86,.17],
  shock:[.52,.23],lever:[-.22,.18],stand:[-.34,-.1],frame:[-.52,.36]
 };
 const original=new Map(),tints=[new Map(),new Map()],extras=[],context=[];
 const mounts={pistons:'rods',rods:'crank',cams:'valves',valves:'cams',crank:'rods',sprockets:'chain',chain:'sprockets',selector:'gearbox',fan:'radiator'};
 let flight,goal,joint;
 const hidden=[],instances=[];
 // Copy only the selected surface or individual instanced chain links into
 // the local removal frame. The original is restored on selection change.
 function surfaceSite(site,visible){
   const found=[],bounds=new T.Box3();
   const add=(m,matrix)=>{
     if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();
     const box=m.geometry.boundingBox.clone().applyMatrix4(matrix);
     if(site.side&&Math.sign(box.getCenter(vec()).z)!==site.side)return false;
     bounds.union(box);found.push({geometry:m.geometry,matrix});return true;
   };
   for(const m of visible){
     if(m.userData.key!==site.owner)continue;
     let n=m;while(n&&!site.surfaces.includes(n.name))n=n.parent;
     if(!n)continue;
     m.updateWorldMatrix(true,false);
     if(m.isInstancedMesh&&site.instances){
       for(const i of site.instances[m.name]||[]){
         const saved=new T.Matrix4();m.getMatrixAt(i,saved);
         add(m,m.matrixWorld.clone().multiply(saved));
         instances.push({m,i,saved});m.setMatrixAt(i,new T.Matrix4().makeScale(0,0,0));m.instanceMatrix.needsUpdate=true;
       }
     }else if(add(m,m.matrixWorld.clone())){m.visible=false;hidden.push(m)}
   }
   if(!found.length)throw new Error('Missing panel '+site.plate+' / '+site.items[0][0]);
   const at=bounds.getCenter(vec());
   const inv=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(vec(0,0,1),vec(...site.axis).normalize())).setPosition(at).invert();
   return {...site,at:at.toArray(),build({g,mesh}){
     for(const f of found)mesh(g,f.geometry.clone().applyMatrix4(inv.clone().multiply(f.matrix)),0xa7b4c8);
     return true;
   }};
 }
 function clearMount(){
   for(const mesh of hidden)mesh.visible=true;
   for(const {m,i,saved} of instances){m.setMatrixAt(i,saved);m.instanceMatrix.needsUpdate=true}
   instances.length=0;hidden.length=0;joint?.dispose();joint=null;
 }
 // Restore before reassigning the overlays. One steel finish can be shared by
 // several parts, e.g. the intake and exhaust camshafts.
 function clear(keepMount=false){
   if(!keepMount)clearMount();
   for(const [mesh,mat] of original){mesh.material=mat;mesh.layers.set(0)}
   original.clear();
   for(const mesh of context)mesh.layers.set(0);
   context.length=0;
   for(const mesh of extras){scene.remove(mesh);if(mesh.isInstancedMesh)mesh.dispose()}
   extras.length=0;
 }
 function shade(mesh,other){
   const src=mesh.material,cache=tints[+other];
   if(!cache.has(src)){
     const mat=src.isShaderMaterial?new T.MeshStandardMaterial({side:T.DoubleSide}):src.clone(),color=new T.Color(other?0xfa920f:0x1266ff);
     mat.color?.lerp(color,.88);
     if(mat.emissive)mat.emissive.copy(color).multiplyScalar(.21);
     if('metalness' in mat)mat.metalness*=.42;
     if(mat.transparent)mat.opacity=Math.max(.68,mat.opacity);
     cache.set(src,mat);materials.add(mat);
   }
   original.set(mesh,src);
   mesh.material=cache.get(src);
   mesh.layers.set(session.xray?(other?1:2):0);
 }
 // The pump, air filter and thermostat have real geometry in the teaching
 // sections only. Borrow their rest-pose meshes without enabling the flow effects.
 function sectionMeshes(ids,names){
   for(const id of ids){
     const root=registry.get(id).group;
     for(const branch of root.children){
       if(!branch.userData.fluids&&!branch.userData.breathing&&!branch.userData.brake)continue;
       branch.traverse(mesh=>{
         if(!mesh.isMesh||mesh.name==='pistonForce'||mesh.name.endsWith('-direction'))return;
         if(names.has('thermostat')&&['thermostatCover','thermostatGap','thermostatOutlet'].includes(mesh.name))return;
         let n=mesh;while(n!==branch&&!names.has(n.name))n=n.parent;
         if(!names.has(n.name))return;
         const copy=mesh.clone(false);
         copy.matrixAutoUpdate=false;copy.matrix.copy(mesh.matrixWorld);copy.visible=true;
         copy.userData.key=id;extras.push(copy);scene.add(copy);copy.updateMatrixWorld(true);
       });
     }
   }
 }
 function mark({ids,meshes,mount},mate,visible,instant=false){
   const keep=joint&&joint.source===mount?.site;
   clear(keep);
   if(mount){
     const {site,st,index}=mount;
     if(!joint){
       joint=ZXMountModel(T,site.surfaces?surfaceSite(site,visible):site);
       joint.source=site;scene.add(joint.root);
       if(site.hide?.length){
         const center=vec(...site.at);
         for(const mesh of visible){
           if(![site.owner,site.mate].includes(mesh.userData.key))continue;
           let node=mesh;while(node&&!site.hide.includes(node.name))node=node.parent;
           if(!node)continue;
           mesh.updateWorldMatrix(true,false);
           const box=new T.Box3().setFromObject(mesh);
           if(box.distanceToPoint(center)<25){mesh.visible=false;hidden.push(mesh)}
         }
       }
     }
     const mountGoal=joint.update({...st,index},session.xray,instant||limited()||!keep);
     if(!site.detached){
       const assembly=registry.get(site.owner).bounds?.clone()||mountGoal.box.clone();
       for(const ref of mount.refs)if(ref.site.at)assembly.expandByPoint(vec(...ref.site.at));
       assembly.expandByPoint(mountGoal.anchor);
       mountGoal.assembly=assembly;
       mountGoal.assemblyAngles=views[site.owner]||[joint.site.at[2]<0?-2.73:-.41,.23];
     }
     extras.push(...joint.pickable);
     for(const mesh of visible){
       const id=mesh.userData.key;
       if(mate&&id===mate){
         shade(mesh,true);
         const src=mesh.isInstancedMesh?mesh:mesh.geometry;
         if(!src.boundingBox)src.computeBoundingBox();
         mountGoal.box.union(src.boundingBox.clone().applyMatrix4(mesh.matrixWorld));
       }else if(session.xray&&!mate&&(id===site.owner||id===site.mate)){
         context.push(mesh);mesh.layers.set(1);
       }
     }
     if(mate){mountGoal.angles=views[site.owner]||mountGoal.angles;mountGoal.mount=false}
     goal={...mountGoal,whole:goal?.whole,locked:goal?.locked};
     return {visible:true,specific:true,mount:true,sectionable:joint.section,at:joint.site.at,held:mountGoal.held};
   }
   const names=new Set(meshes),candidates=[],specific=[],other=[];
   for(const mesh of visible){
     const id=mesh.userData.key;
     if(id===mate){
       // Only the rear sprocket bolts to the hub, only the front one sits on the output shaft.
       const role=ids.includes('rearRim')?'rearSprocket':ids.includes('gearbox')?'frontSprocket':'';
       if(mate!=='sprockets'||!role||mesh.parent.name===role||mesh.parent.parent?.name===role)other.push(mesh);
     }
     if(!ids.includes(id))continue;
     candidates.push(mesh);
     for(let m=mesh;m&&names.size;m=m.parent){
       if(names.has(m.name)){specific.push(mesh);break}
     }
   }
   for(const id of [...ids,mate])if(id)registry.get(id).group.updateMatrixWorld(true);
   if(names.size&&!specific.length){
     sectionMeshes(ids,names);
     specific.push(...extras);
   }
   const selected=specific.length?specific:candidates;
   if(session.xray&&!mate){
     // A muted mounting surface behind a small fitting keeps its location legible.
     const support=meshes.includes('frontSprocket')||meshes.includes('rearSprocket')?'chain':mounts[ids[0]];
     if(specific.length&&candidates.length>specific.length){
       const marked=new Set(specific);
       for(const mesh of candidates)if(!marked.has(mesh))context.push(mesh);
     }else if(support&&!ids.includes(support)){
       for(const mesh of visible)if(mesh.userData.key===support)context.push(mesh);
     }
     for(const mesh of context)mesh.layers.set(1);
   }
   const box=new T.Box3();
   function include(mesh,gold){
     shade(mesh,gold);
     const source=mesh.isInstancedMesh?mesh:mesh.geometry;
     if(!source.boundingBox)source.computeBoundingBox();
     box.union(source.boundingBox.clone().applyMatrix4(mesh.matrixWorld));
   }
   for(const m of selected)include(m,false);
   const anchor=box.getCenter(vec()),span=box.getSize(vec());
   for(const m of other)include(m,true);
   const id=ids[0],side=id.endsWith('R')||(!id.endsWith('L')&&box.getCenter(vec()).z<-12);
   const angles=ids.includes('frontDiscL')&&ids.includes('frontDiscR')?[-.86,.26]:
     meshes.includes('cams.timingChain')?[-2.88,.12]:
     meshes.includes('fork0')?[-2.59,.22]:meshes.includes('fork2')?[-.5,.22]:
     meshes.includes('shiftSpindle')?[-.94,.28]:
     views[id]||[side?-2.83:-.31,id.startsWith('belly')?-.21:.2];
   goal={box,angles,anchor,span,whole:goal?.whole,locked:goal?.locked};
   return {specific:!!specific.length,section:!!extras.length,visible:!!selected.length};
 }
 const baseField=(aspect,a,e)=>Math.max(1540,2390/aspect,2390*Math.abs(Math.sin(e)*Math.sin(a))+540*Math.abs(Math.cos(e)));
 function target(aspect,whole){
   const nearby=whole==='assembly'&&goal.assembly;
   const box=nearby||goal.box;
   let [a,e]=nearby?goal.assemblyAngles:goal.angles;
   if(whole===true||box.isEmpty())return {at:vec(0,527,0),a:Math.cos(a)<0?-2.77:-.37,e:.18,z:1};
   const at=box.getCenter(vec()),size=box.getSize(vec());
   // Project all three extents onto the camera's horizontal and vertical axes.
   // The margin keeps nearby mounting surfaces visible on narrow screens.
   const sa=Math.abs(Math.sin(a)),ca=Math.abs(Math.cos(a)),se=Math.abs(Math.sin(e)),ce=Math.cos(e);
   const w=size.x*ca+size.z*sa,h=size.y*ce+(size.x*sa+size.z*ca)*se;
   const minimum=goal.mount?32:114;
   const field=Math.max(minimum,(goal.mount?36:128)/aspect,h*1.48,w*1.4/aspect);
   return {at,a,e,z:clamp(baseField(aspect,a,e)/field,.82,goal.mount?116:16)};
 }
 function fly(from,aspect,whole=false,instant=false){
   if(!goal||!isFinite(aspect)||!aspect)return;
   goal.whole=whole;goal.locked=true;
   const to=target(aspect,whole);
   const turn=to.a-from.yaw;
   flight={from:{...from,at:center.clone()},to,turn:Math.atan2(Math.sin(turn),Math.cos(turn)),duration:instant||limited()?0:780};
   request();
 }
 function step(ms){
   const {from,to,turn,duration}=flight;
   // Keep a slow first shader compilation from skipping the camera motion.
   flight.start??=ms;
   if(!flight.primed&&ms>flight.start){
     flight.start=Math.max(flight.start,ms-45);flight.primed=true;
   }
   const t=duration?clamp((ms-flight.start)/duration,0,1):1,k=t*t*(3-2*t);
   center.lerpVectors(from.at,to.at,k);
   if(t===1)flight=null;
   return {yaw:from.yaw+turn*k,elevation:from.elevation+(to.e-from.elevation)*k,
    zoom:from.zoom*Math.pow(to.z/from.zoom,k),panX:from.panX*(1-k),panY:from.panY*(1-k)};
 }
 // Retain a visible cue when a fastener projects to just a few pixels.
 function marker(cam,width,height){
   if(!session.xray||!goal||goal.box.isEmpty()||goal.whole==='assembly'&&session.showSites)return;
   const p=goal.anchor.clone().applyMatrix4(cam.matrixWorldInverse);
   const pixels=height*.5*cam.projectionMatrix.elements[5]/-p.z;
   if(p.z>=0||Math.max(goal.span.x,goal.span.y,goal.span.z*.45)*pixels>50)return;
   p.applyMatrix4(cam.projectionMatrix);
   if(Math.abs(p.x)>.96||Math.abs(p.y)>.96)return;
   return [(p.x+1)*width/2,(1-p.y)*height/2];
 }
 return {mark,fly,step,clear,marker,extras,hasMount:()=>!!joint,
  movingParts:()=>joint?.active(),advance:ms=>joint?.advance(ms),context:()=>context.length,moving:()=>!!flight,cancel(){flight=null;if(goal)goal.locked=false},
  resize(from,aspect){
    if(!goal?.locked||!Number.isFinite(aspect)||aspect<=0)return;
    if(flight)flight.to=target(aspect,goal.whole);
    else fly(from,aspect,goal.whole,true);
  }};
};

// The workshop reuses the atlas's actual threaded parts, at their local
// mounting coordinates. Only build the selected assembly's hardware.
window.ZXMountScene=function({T,scene,registry,session,limited}){
 const F=ZXFixings,v=(...a)=>new T.Vector3(...a);
 const fixed=new Map(),models=new Map(),hidden=new Set(),delta=v();
 let view=null,selected,offset=v(),flight=null,changed=false;
 // Baked heads in the original shell are replaced while the joint is live.
 // Test against rest coordinates before an assembly is displaced.
 for(const p of F.all){
   const site=p.site;if(!site.hide?.length)continue;
   const matches=[],at=v(...site.at);
   for(const id of [site.owner,site.mate])for(const mesh of registry.get(id)?.meshes||[]){
     let n=mesh;while(n&&!site.hide.includes(n.name))n=n.parent;
     if(!n)continue;
     mesh.updateWorldMatrix(true,false);
     if(new T.Box3().setFromObject(mesh).distanceToPoint(at)<25)matches.push(mesh);
   }
   fixed.set(p,matches);
 }
 function restore(){
   for(const m of hidden)m.visible=true;
   hidden.clear();
 }
 function visibility(p,m){
   const near=view.close&&view.points[view.index]===p;
   for(const [i,piece] of m.pieces.entries()){
     const away=p.removed.has(i)||m.held.has(i);
     piece.g.visible=near||!away||!piece.end;
   }
   m.root.visible=!view.close||near;
 }
 function update(next){
   const entering=view?.id!==next?.id;
   changed=entering||!!view?.close!==!!next?.close||next?.close&&view?.index!==next.index;
   view=next;
   if(!view||changed)flight=null;
   if(entering){
     for(const m of models.values())m.dispose();
     models.clear();
   }
   if(view){
     delta.subVectors(registry.get(view.id==='engine'?'crankcase':view.id).group.position,offset);
     offset.copy(registry.get(view.id==='engine'?'crankcase':view.id).group.position);
     selected=view.points[view.index];
     for(const [i,p] of view.points.entries()){
       const first=!models.has(p);
       if(first){
         const m=ZXMountModel(T,p.site);
         models.set(p,m);scene.add(m.root);
         for(const mesh of m.pickable)mesh.userData.key='mount:'+i;
         for(const node of m.root.children)if(node.isLine)m.line=node;
       }
       const m=models.get(p);
       m.root.position.set(...p.site.at).add(offset);
       const state=m.update({removed:p.removed,index:p.index,cut:view.close&&view.cut&&p===selected,spread:0},true,first||limited());
       m.held=state.held;
       if(m.line)m.line.visible=!!view.close&&!!p.removed.size;
       m.pieces[p.index].g.traverse(mesh=>{
         if(!mesh.isMesh)return;
         mesh.material.color.copy(mesh.userData.baseColor).lerp(new T.Color(p===selected?0x136aff:0xffa11a),.92);
         mesh.material.emissive.setHex(p===selected?0x063991:0x8a3800);
       });
       visibility(p,m);
     }
   }
   // The parts viewer shows complete assemblies, even after a fastener
   // was removed in the workshop. restore() has put the original heads back.
   if(session.only)return;
   for(const [p,meshes] of fixed){
     if(!models.has(p)&&!F.taken(p))continue;
     for(const m of meshes)if(m.visible){hidden.add(m);m.visible=false}
   }
 }
 const views={engine:[-.67,.25],fan:[1.25,.35],battery:[-.25,1.13],ecu:[-.55,.68],pistons:[-1.31,.27],valves:[-1.37,1.15],starter:[-2.62,.18],rearRim:[.65,.2],frontRim:[-.61,.2],nose:[-1.22,.24],screen:[-1.05,.51],headlamp:[-1.2,.15],maskStay:[-1.05,.28],
   head:[-.89,.76],cams:[-.88,1.18],coils:[-.82,1.05],headCover:[-.9,1.05],block:[-.69,.56],
   sump:[-.5,-1.17],tank:[-.59,.74],saddle:[.29,.95],tailLight:[1.28,.31],
   radiator:[-1.26,.16],throttle:[.85,.81],headers:[-1.21,-.27],crank:[-.55,-.7],rods:[-1,-.45],
   instruments:[1.06,.5],yokes:[.65,.87],frontAxle:[-2.72,.12]};
 function frame(width,height,field){
   const {id,close,points}=view;
   const box=new T.Box3(),aspect=width/height;
   const {top,bottom}=view.insets(),panY=(top-bottom)/2;
   const free=Math.max(108,height-top-bottom);
   let dir;
   if(close){
     const m=models.get(selected),axis=v(...selected.site.axis).normalize();
     // View across the screw, keeping space for the full withdrawal stroke.
     dir=v(-.83,.3,.49).normalize().applyQuaternion(m.root.quaternion);
     const length=Math.max(16,Number(selected.site.items[selected.index][3])||16);
     const end=m.root.position.clone().addScaledVector(axis,length*.2);
     return {at:end,panY,yaw:Math.atan2(dir.x,dir.z),elevation:Math.asin(dir.y),
       zoom:Math.min(90,field/(Math.max(57,length*2.65)*Math.max(height/free,1.3/aspect)))};
   }
   for(const p of points)box.expandByPoint(v(...p.site.at).add(offset));
   const b=registry.get(id==='engine'?'crankcase':id).bounds.clone().translate(offset);
   if(id==='engine')for(const k of ZXOrder.engine)b.union(registry.get(k).bounds);
   // Include the panel outline, without letting unrelated pieces in a
   // multi-part group push the working area into a corner.
   const center=box.getCenter(v()),radius=Math.max(140,box.getSize(v()).length()*.82);
   box.union(b.intersect(new T.Box3().setFromCenterAndSize(center,v(2,2,2).multiplyScalar(radius))));
   const at=box.getCenter(v()),sz=box.getSize(v());
   const [yaw,elevation]=views[id]||[id.endsWith('R')||(!id.endsWith('L')&&center.z<0)?-3.01:-.13,.13];
   const sx=Math.abs(Math.sin(yaw)),cx=Math.abs(Math.cos(yaw)),sy=Math.abs(Math.sin(elevation)),cy=Math.cos(elevation);
   const w=sz.x*cx+sz.z*sx,h=sz.y*cy+(sz.x*sx+sz.z*cx)*sy;
   const margin=width<530?21:36;
   const visible=Math.max(146,h*height/Math.max(108,free-2*margin),w*height/Math.max(125,width-2*margin));
   return {at,panY,yaw,elevation,zoom:Math.min(16,field/(visible*1.05))};
 }
 function aim(from,w,h,field,snap=false){
   if(!view||w<=0||h<=0)return;
   const dest=frame(w,h,field);
   const turn=dest.yaw-from.yaw;
   flight={from,dest,turn:Math.atan2(Math.sin(turn),Math.cos(turn)),duration:snap||limited()?0:540};
 }
 // Leave the exposed side facing the rider when the panel comes away.
 function release(from,to){
   const turn=to.yaw-from.yaw;
   flight={from,dest:to,turn:Math.atan2(Math.sin(turn),Math.cos(turn)),duration:460};
 }
 function step(ms){
   const {from,dest,turn,duration}=flight;
   flight.start??=ms;
   const t=duration?Math.min(1,(ms-flight.start)/duration):1,k=t*t*(3-2*t);
   if(t===1)flight=null;
   return {at:from.at.clone().lerp(dest.at,k),yaw:from.yaw+turn*k,elevation:from.elevation+(dest.elevation-from.elevation)*k,
     zoom:from.zoom*Math.pow(dest.zoom/from.zoom,k),panX:from.panX*(1-k)+k*(dest.panX||0),panY:from.panY*(1-k)+dest.panY*k};
 }
 function advance(dt){
   for(const [p,m] of models)if(m.active()){m.advance(dt);visibility(p,m)}
 }
 function hit(ray){
   for(const [p,m] of models){
     if(!m.root.visible||!m.pieces[p.index].g.visible)continue;
     if(ray.intersectObject(m.pieces[p.index].g,true).length)return m.pickable[0].userData.key;
   }
 }
 return {update,restore,aim,release,advance,step,hit,delta,
  get id(){return view?.id},get close(){return !!view?.close},
  get active(){return !!view},get changed(){return changed},get flying(){return !!flight},
  get moving(){for(const m of models.values())if(m.active())return true;return false},
  cancel(){flight=null},
  destroy(){restore();for(const m of models.values())m.dispose();models.clear()}};
};

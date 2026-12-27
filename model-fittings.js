// Local fasteners in mm. +Z is the withdrawal axis, z=0 the bearing face.
// Threads and clamped faces illustrate engagement; they are not machining data.
window.ZXMountModel=function(T,site){
 const v=(...p)=>new T.Vector3(...p),pi=Math.PI,tau=2*pi,up=v(0,0,1);
 const root=new T.Group(),axis=v(...site.axis).normalize();
 root.position.set(...site.at);
 root.quaternion.setFromUnitVectors(up,axis);root.name='mount-'+site.plate;
 const inv=root.quaternion.clone().invert();
 const materials=new Set(),geos=new Set(),pickable=[],pieces=[];
 const steel=0x94a2b3,polish=0xcad4df,gun=0x465467,rubber=0x29313e,copper=0xe98c3b,brass=0xe8b469;
 function mesh(parent,geo,color,x=0,y=0,z=0){
   const soft=color===rubber;
   const m=new T.MeshStandardMaterial({color,metalness:soft?.05:.61,roughness:soft?.59:.32,side:T.DoubleSide});
   const o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);geos.add(geo);materials.add(m);
   o.userData.baseColor=m.color.clone();o.userData.key='mount:'+parent.userData.index;
   if(parent.userData.index!=null)pickable.push(o);
   return o;
 }
 function solid(g,c,r,z,h,n=40,r2=r,x=0,y=0){
   const geo=new T.CylinderGeometry(r2,r,h,n).rotateX(pi/2);
   return mesh(g,geo,c,x,y,z+h/2);
 }
 function profile(g,c,points,start=0,length=tau){
   const geo=new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),48,start,length);
   return mesh(g,geo.rotateX(pi/2),c);
 }
 function ring(g,c,ri,ro,z,h,start=0,length=tau){
   const b=Math.min(h*.21,(ro-ri)*.2,.39);
   return profile(g,c,[[ri+b,z],[ro-b,z],[ro,z+b],[ro,z+h-b],[ro-b,z+h],[ri+b,z+h],[ri,z+h-b],[ri,z+b],[ri+b,z]],start,length);
 }
 function polygon(s,n,r,phase=0){
   for(let i=0;i<=n;i++){const a=phase+i*tau/n;s[i?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a))}
 }
 function cut(s,r,x=0,y=0,n=0){
   const p=new T.Path();
   if(n)polygon(p,n,r);else p.absarc(x,y,r,0,tau,false);
   s.holes.push(p);
 }
 function cast(g,c,s,z,h,b=.18){
   const lip=Math.min(h*.22,b),geo=new T.ExtrudeGeometry(s,{depth:h-2*lip,bevelSegments:2,bevelSize:lip,bevelThickness:lip,curveSegments:16,bevelEnabled:lip>0});
   return mesh(g,geo,c,0,0,z+lip);
 }
 function hex(g,c,r,z,h,bore=0){
   const s=new T.Shape();polygon(s,6,r,pi/6);if(bore)cut(s,bore);
   cast(g,c,s,z,h,Math.min(.34,h*.13));
 }
 function helix(g,c,r,start,len,turns,t){
   const path=[],n=Math.max(36,Math.ceil(turns*22));
   for(let i=0;i<=n;i++){const a=tau*turns*i/n;path.push(v(r*Math.cos(a),r*Math.sin(a),start+len*i/n))}
   mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(path),n,t,8,false),c);
 }
 const isBolt=k=>['bolt','screw','banjo'].includes(k);
 const fast=site.items.find(i=>isBolt(i[1])),D=fast?.[2]||0,L=fast?.[3]||0;
 const autoWashers=site.items.filter(i=>i[1]==='washer'&&i[5]==null);
 const pack=autoWashers.reduce((s,i)=>s+i[4],0);
 let remaining=pack,shellIndex=0;
 const shells=site.items.filter(i=>i[1]==='shell').length;
 function threaded(g,kind,d,l,head){
   const r=d/2,h=d*(kind==='screw'?.52:.67),flange=(head||d*2)*.5;
   const pitch=d<=5?.8:d<=6?1:d<=8?1.25:d<=10?1.5:1.75;
   const len=Math.min(l-.5,Math.max(d*2+4,l*.55));
   if(kind==='banjo')ring(g,steel,r*.42,r*.86,-l,l);
   else solid(g,steel,r*.865,-l,l);
   if(l-len>.7)solid(g,polish,r,-l+len,l-len);
   helix(g,polish,r*.922,-l+.24,len-.48,(len-.48)/pitch,Math.min(pitch*.31,r*.18));
   if(kind==='banjo'){
     for(const s of [-1,1]){
       const port=solid(g,rubber,r*.33,0,.18,24);port.rotation.x=s*pi/2;port.position.set(0,s*r*.86,-Math.min(l*.42,d*.65));
     }
   }
   solid(g,gun,flange*.95,0,d*.08);
   solid(g,polish,flange,d*.08,d*.085,44,flange*.94);
   if(kind==='screw'){
     const s=new T.Shape();s.absarc(0,0,flange*.85,0,tau);cut(s,r*.83,0,0,6);
     cast(g,steel,s,d*.165,h-d*.12,Math.min(.28,d*.04));
     solid(g,rubber,r*.91,d*.16,d*.06,6);
   }else{
     hex(g,steel,flange*.86,d*.165,h*.84);
     ring(g,polish,r*.84,r*.96,h*.84+d*.16,d*.022);
   }
 }
 function plate(g,kind,w,h,t){
   const s=new T.Shape(),x=w/2,y=h/2,r=Math.min(x,y)*.24;
   s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);
   s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);
   s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);
   if(kind==='gasket'){
     const hole=new T.Path(),a=x*.9,b=y*.9;hole.moveTo(-a,-b);hole.lineTo(-a,b);hole.lineTo(a,b);hole.lineTo(a,-b);hole.closePath();s.holes.push(hole);
   }else if(D&&D*1.2<Math.min(w,h)&&!['sensor','box'].includes(kind))cut(s,D*.56);
   cast(g,['pad','gasket','sensor','box'].includes(kind)?rubber:steel,s,-t,t,Math.min(.65,t*.09));
   if(kind==='bracket')mesh(g,new T.BoxGeometry(w,t,Math.min(h*.6,10)),steel,0,y-t/2,-t-h*.22);
   if(kind==='sensor'||kind==='box'){
     mesh(g,new T.BoxGeometry(w*.52,h*.3,t*.74),gun,w*.5,0,-t*.47);
     for(const s of [-1,1])mesh(g,new T.BoxGeometry(w*.13,h*.04,t*.15),brass,w*.79,s*h*.075,-t*.48);
   }
 }
 function route(g,kind,d,coords,count){
   const points=[v()];
   for(const p of coords){
     const local=v(...p).sub(at).applyQuaternion(inv);
     if(local.distanceTo(points.at(-1))>.001)points.push(local);
   }
   const closed=kind==='chain'||points.at(-1).length()<.01;
   if(points.at(-1).length()<.01)points.pop();
   const path=new T.CatmullRomCurve3(points,closed);
   if(kind==='chain'){
     const loop=path.getSpacedPoints(count);
     for(let i=0;i<count;i++){
       const p=loop[i],q=loop[i+1],mid=p.clone().lerp(q,.5);
       solid(g,steel,d*.42,p.z-d*.58,d*1.16,14,d*.42,p.x,p.y);
       for(const s of [-1,1]){
         const obj=mesh(g,new T.BoxGeometry(p.distanceTo(q)+d*.23,d*.65,d*.13),i%2?polish:gun,mid.x,mid.y,mid.z+s*d*.58);
         obj.rotation.z=Math.atan2(q.y-p.y,q.x-p.x);
       }
     }
   }else{
     const shape=new T.TubeGeometry(path,Math.max(36,points.length*6),d/2,12,closed);
     if(kind==='gasket')shape.scale(1,1,.16);
     mesh(g,shape,kind==='rail'?gun:rubber);
   }
 }
 function build(item,i){
   const [num,k,a,b,c,offset]=item,g=new T.Group();
   g.name=String(site.plate)+'-'+num+'-'+i;
   g.userData.index=num==null?null:i;root.add(g);
   let z=offset??0,dir=1,radial=0;
   if(site.build?.({i,T,g,item,mesh,solid,cast,ring})){
     // The plate supplies the body and ports for this particular component.
   }else if(k==='horn'){
     solid(g,gun,a*.49,-b,b*.84,64,a*.45);
     solid(g,steel,a*.43,-b*.18,b*.13,64,a*.38);
     solid(g,gun,a*.37,-b*.05,b*.05,64,a*.28);
     for(let j=0;j<3;j++)ring(g,rubber,(j+1)*a*.078,(j+1)*a*.078+1,-.1,.6);
     hex(g,polish,a*.068,0,3);
     const tab=new T.Shape(),w=a*.126,y=a*.66;
     tab.moveTo(-w,y+w);tab.lineTo(w,y+w);tab.lineTo(w,a*.38);tab.lineTo(-w,a*.38);tab.closePath();
     cut(tab,3.45,0,y);cast(g,steel,tab,-3,3);
     for(const s of [-1,1])mesh(g,new T.BoxGeometry(6,13,1.7),brass,s*6,-a*.48,-b*.64);
   }else if(k==='rectifier'){
     const s=new T.Shape(),x=a/2,y=b/2;
     s.moveTo(-x,-y);s.lineTo(x,-y);s.lineTo(x,y);s.lineTo(-x,y);s.closePath();
     for(const sign of [-1,1])cut(s,3.4,a*.43*sign,0);
     cast(g,steel,s,-4,4);
     mesh(g,new T.BoxGeometry(a*.73,b*.96,c*.46),gun,0,0,-c*.19);
     for(let j=-5;j<=5;j++)mesh(g,new T.BoxGeometry(a*.033,b*.94,c*.61),steel,j*a*.064,0,c*.19);
     mesh(g,new T.BoxGeometry(a*.38,12,c*.46),rubber,0,-y-5,-3);
   }else if(k==='damper'){
     ring(g,steel,4.2,10,-6,12).rotation.x=pi/2;
     solid(g,polish,a*.15,-b*.42,b*.42-9);
     solid(g,gun,a*.5,-b,b*.61);
     for(const t of [.39,.45,.91,.96])solid(g,brass,a*.52,-b*t,b*.023);
     solid(g,steel,a*.55,-b*.58-7,14);
     const ear=ring(g,steel,6,10,-5,10);ear.rotation.y=pi/2;ear.position.set(0,-20,-b*.58);
     mesh(g,new T.BoxGeometry(10,12,11),steel,0,-10,-b*.58);
   }else if(isBolt(k)){z+=pack;threaded(g,k,a,b,c)}
   else if(Array.isArray(b))route(g,k,a,b,c);
   else if(k==='washer'){
     if(offset==null){remaining-=c;z=remaining}
     if(fast&&z<-L/2)dir=-1;
     ring(g,fast?.[1]==='banjo'||site.plate==='7354'?copper:polish,a/2,b/2,0,c);
   }else if(k==='nut'){
     if(fast){dir=-1;z+=pack-L+Math.min(2,L*.05)}
     hex(g,steel,b/2,0,c,a/2+.18);
     ring(g,polish,a/2,b*.48,c*.84,c*.16);
   }else if(k==='pin'||k==='rivet'){
     solid(g,k==='pin'?polish:gun,a/2,-b,b);
     if(k==='rivet')solid(g,rubber,(c||a*1.8)/2,0,a*.35,32,a*.72);
     else solid(g,steel,a*.38,-b-.4,.4,32,a*.5);
   }else if(k==='oring'){
     mesh(g,new T.TorusGeometry((a+b)*.5,b*.5,16,64),rubber,0,0,-b/2);
   }else if(k==='spring'){
     const t=(b-a)/4;helix(g,steel,(a+b)/4,-c+t,c-2*t,Math.max(4,Math.min(12,c/(2.7*t))),t);
   }else if(k==='clip'){
     ring(g,gun,a/2,b/2,-c,c,.26,tau-.52);
   }else if(k==='shell'){
     const s=shellIndex++%2?1:-1;
     if(shells>1)radial=s;
     for(const sign of shells>1?[s]:[-1,1]){
       const start=sign>0?pi/2:-pi/2;
       ring(g,copper,a/2,b/2,-c,c,start+.016,pi-.032);
       if(site.plate==='7368'&&Number(num)===9)ring(g,gun,a*.495,a*.502,-c*.58,c*.16,start+.016,pi-.032);
     }
   }else if(k==='clipnut'){
     const t=Math.min(.8,b*.08),gap=Math.max(1.5,a*.48);
     for(const z of [-t,-gap-2*t]){
       const s=new T.Shape(),x=b*.5,y=c*.5;
       s.moveTo(-x,-y);s.lineTo(x,-y);s.lineTo(x,y);s.lineTo(-x,y);s.closePath();
       cut(s,a*.52);cast(g,gun,s,z,t,.06);
     }
     mesh(g,new T.BoxGeometry(b,t,gap+2*t),steel,0,c*.5-t/2,-gap/2-t);
     ring(g,gun,a*.5,a*.7,-gap-2*t-1.4,1.4);
   }else if(k==='sprocket'){
     const n=Math.max(10,Math.round(b*.42)),s=new T.Shape();
     for(let j=0;j<=4*n;j++){
       const t=tau*j/(4*n),r=b*(j%4<2?.5:.432);
       s[j?'lineTo':'moveTo'](r*Math.cos(t),r*Math.sin(t));
     }
     cut(s,a/2);cast(g,steel,s,-c,c);ring(g,gun,a/2,a*.57,-c,c+.95);
   }else if(k==='bearing'||k==='needle'){
     const wall=(b-a)*.11,rm=(a+b)*.25;
     ring(g,steel,a/2,a/2+wall,-c,c);ring(g,steel,b/2-wall,b/2,-c,c);
     const radius=Math.min(c*.42,(b-a)*.136),n=Math.max(7,Math.min(32,Math.floor(pi*rm/(radius*1.25))));
     for(let j=0;j<n;j++){
       const x=rm*Math.cos(tau*j/n),y=rm*Math.sin(tau*j/n);
       if(k==='needle')solid(g,polish,radius,-c*.97,c*.94,18,radius,x,y);
       else mesh(g,new T.SphereGeometry(radius,18,12),polish,x,y,-c/2);
     }
     ring(g,brass,rm-radius*.95,rm+radius*.95,-c*.55,c*.1);
   }else if(['grommet','bush','sleeve','seal'].includes(k)){
     const dark=k==='grommet'||k==='seal',color=dark?rubber:steel;
     const r=k==='grommet'?(a+b)*.25:b*.5;
     ring(g,color,a*.5,r,-c,c);
     if(k==='grommet'||k==='sleeve')ring(g,color,r*.985,k==='sleeve'?r*1.38:b/2,-Math.min(1.6,c*.24),Math.min(1.6,c*.24));
     if(k==='grommet')ring(g,color,r*.985,b/2,-c,c*.25);
     if(k==='seal')ring(g,gun,a/2,(a+b)/4,-c*.33,c*.36);
   }else if(k==='plug'||k==='cap'){
     const seal=site.items.find(i=>i[1]==='oring');
     solid(g,k==='plug'?steel:gun,Math.min(a*.46,seal?seal[2]*.495:Infinity),-b,b,36);
     solid(g,k==='plug'?polish:rubber,a*.5,-b*.24,b*.24,40,a*.48);
     if(k==='plug')hex(g,steel,a*.34,0,Math.min(b*.34,a*.35));
   }else plate(g,k,a,b,c);
   if(item[7])g.rotation.set(...item[7]);
   const pull=up.clone().applyQuaternion(g.quaternion);
   g.position.set(...(item[6]||[0,0,0])).addScaledVector(pull,z);
   const box=new T.Box3().setFromObject(g);
   return {g,k,num,dir,radial,box,z,pull,home:g.position.clone(),rotation:g.quaternion.clone(),spin:isBolt(k)||k==='nut'};
 }
 // Build in an untransformed local frame before placing the joint on the bike.
 const at=root.position.clone(),orientation=root.quaternion.clone();
 root.position.set(0,0,0);root.quaternion.identity();
 site.items.forEach((item,i)=>pieces.push(build(item,i)));
 root.position.copy(at);root.quaternion.copy(orientation);

 const bounds=new T.Box3();for(const p of pieces)bounds.union(p.box);
 const size=bounds.getSize(v()),gap=Math.max(5,Math.min(27,Math.max(size.x,size.y,size.z)*.27));
 // Rings on the far side follow the nut. On each side an outer fastener
 // withdraws far enough to clear whichever inner part the reader picked.
 const threadedThrough=pieces.find(p=>p.k==='nut'&&fast);
 const outward=[1,-1].map(sign=>pieces.filter(p=>!p.radial&&p.dir===sign&&(p.num!=null||fast?.[1]==='banjo')));
 for(const list of outward){
   list.sort((a,b)=>a.dir===1?b.box.max.z-a.box.max.z:a.box.min.z-b.box.min.z);
 }
 const support=new T.Group();root.add(support);
 const section=ZXMountModel.canSection(site);
 // Two cutaway bearing faces show the clearance hole and the receiving side.
 // The cut is diagrammatic and deliberately leaves the near flank open.
 if(section){
   const end=threadedThrough?Math.max(...outward[1].map(p=>p.box.max.z)):-L*.92;
   const depth=Math.max(2,-end),split=depth*.39;
   function face(color,outer,bore,z,h){
     const s=new T.Shape(),angle=-2.38,arc=pi*1.29;
     s.absarc(0,0,outer,angle,angle+arc,false);
     s.absarc(0,0,bore,angle+arc,angle,true);s.closePath();
     cast(support,color,s,z,h,.08);
   }
   face(0x8599ad,D*1.74,D*.555,-split,split);
   face(0xa67644,D*1.64,D*(threadedThrough?.56:.49),-depth,depth-split-.12);
 }
 const dashed=new T.LineDashedMaterial({color:0x3d638d,dashSize:2.2,gapSize:1.8,transparent:true,opacity:.7});
 const axisLine=new T.Line(new T.BufferGeometry().setFromPoints([v(),v(0,0,1)]),dashed);
 geos.add(axisLine.geometry);materials.add(dashed);root.add(axisLine);
 const orient=(site.detached?v(-.4,.28,1):v(-.83,.3,.49)).normalize().applyQuaternion(orientation);
 const angles=[Math.atan2(orient.x,orient.z),Math.asin(orient.y)];
 let active=false;
 function pose(p,t){
   p.g.position.copy(p.from).lerp(p.to,t);
   if(p.spin){
     const turn=Math.min(2.6,p.g.position.distanceTo(p.home)/Math.max(2,D*.9));
     p.g.quaternion.copy(p.rotation);p.g.rotateZ(turn*tau*p.dir);
   }
   site.pose?.(p);
 }
 function advance(ms){
   let more=false;
   for(const p of pieces){
     if(p.end)continue;
     p.time=Math.min(1,p.time+ms/540);
     pose(p,p.time*p.time*(3-2*p.time));p.end=p.time>=1;
     more||=!p.end;
   }
   active=more;root.updateMatrixWorld(true);
 }
 function update(detail,xray,instant=false){
   const {removed,spread,index,cut}=detail;
   const layer=xray?2:0;
   support.visible=section&&cut;
   root.traverse(o=>o.layers.set(layer));
   for(const p of pieces)p.to=p.home.clone();
   // A through bolt cannot pass through a captive nut. Back it off first.
   const held=new Set();
   const pullThrough=pieces.some((p,i)=>p.dir===1&&removed.has(i));
   for(const list of site.detached?[]:outward){
     let free=0,expanded=0;
     for(let n=list.length-1;n>=0;n--){
       const p=list[n],sg=p.dir,i=pieces.indexOf(p);
       const inner=sg>0?p.box.min.z:-p.box.max.z,outer=sg>0?p.box.max.z:-p.box.min.z;
       const start=sg>0?0:Math.max(0,-bounds.min.z);
       const extract=removed.has(i)||pullThrough&&p===threadedThrough;
       const full=Math.max(gap*1.8,start-inner+gap,site.surfaces?size.length()*.57:0);
       const delta=Math.max(extract?full:0,free?free+gap-inner:0);
       const lift=Math.max(full,expanded?expanded+gap-inner:0);
       if(delta&&!removed.has(i))held.add(i);
       p.to.z+=sg*(delta+(lift-delta)*spread);
       expanded=outer+lift;
       if(delta)free=outer+delta;
     }
   }
   const box=bounds.clone();
   for(const [i,p] of pieces.entries()){
     if(p.radial)p.to.y=p.radial*(removed.has(i)?1:spread)*(size.y*.68+gap);
     if(site.detached){
       const motion=removed.has(i)?1:spread;
       const dir=site.items[i][8]??(p.spin?1:-1);
       p.to.addScaledVector(p.pull,dir*motion*(gap*1.4+p.box.getSize(v()).length()*.48));
     }
     if(instant||!p.to.equals(p.lastTarget||p.home)){
       p.from=p.g.position.clone();p.time=instant?1:0;p.end=instant;p.lastTarget=p.to.clone();
       pose(p,p.time);active||=!instant;
     }
     const shift=p.to.clone().sub(p.home);box.union(p.box.clone().translate(shift));
     p.g.traverse(m=>{
       if(!m.isMesh)return;
       const mat=m.material;mat.color.copy(m.userData.baseColor);mat.emissive.setHex(0);
       if(i===index){
         mat.color.lerp(new T.Color(0x125bff),.9);mat.emissive.setHex(0x041759);mat.metalness=.26;
       }else{
         mat.metalness=.48;
         if(p.num!=null)mat.color.lerp(new T.Color(0xe9932c),.37);
       }
     });
   }
   axisLine.visible=!site.detached&&(removed.size>0||spread>0);
   const a=axisLine.geometry.attributes.position;
   a.setXYZ(0,0,0,box.min.z-2);a.setXYZ(1,0,0,box.max.z+2);a.needsUpdate=true;
   axisLine.geometry.computeBoundingSphere();axisLine.computeLineDistances();
   if(support.visible){box.expandByPoint(v(-D*1.8,-D*1.8,0));box.expandByPoint(v(D*1.8,D*1.8,0))}
   root.updateMatrixWorld(true);
   const world=box.applyMatrix4(root.matrixWorld);
   return {box:world,angles,anchor:at,span:world.getSize(v()),mount:true,held};
 }
 return {root,section,pieces,site,update,advance,pickable,active:()=>active,
  dispose(){root.removeFromParent();for(const g of geos)g.dispose();for(const m of materials)m.dispose()}};
};
window.ZXMountModel.canSection=site=>!site.detached&&site.items.some(([,k])=>k==='screw'||k==='bolt')&&
 site.items.every(([,k])=>['screw','bolt','washer','nut'].includes(k));

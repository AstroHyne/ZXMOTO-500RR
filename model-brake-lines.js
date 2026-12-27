// Flexible hoses. Move control points with the bracket that holds each hose.
// The travelling marks indicate finite fluid displacement, not circulation.
window.makeBrakeLines=function({T,part}){
 const root=new T.Group();part('lines').add(root);root.userData.brake=true;
 const v=()=>new T.Vector3(),paths=[];
 const body=p=>['abs',p],foot=p=>['frontAxle',p],arm=p=>['rearCaliper',p];
 const front=[57,622,-106],rear=[110,622,-106],joint=[-413,766,-123];
 const ferrule=new T.MeshStandardMaterial({color:0xbbc8d9,metalness:.83,roughness:.36});
 const pin=new T.CylinderGeometry(1,1,1,14),collar=new T.CylinderGeometry(1.18,1.18,1,14);
 const Y=v().set(0,1,0);
 const dot=new T.MeshBasicMaterial({color:0xfff7dd});
 function mesh(shape,m){
  const obj=new T.Mesh(shape,m);obj.userData.dynamicMat=true;root.add(obj);return obj;
 }
 function hose(key,input,controls,wire=false){
  const curve=new T.CatmullRomCurve3(controls.map(([,p])=>v().set(...p)));
  const radius=wire?2.3:5.3,steps=Math.max(19,Math.round(curve.getLength()/12));
  const count=wire?7:10,base=new T.Color(wire?0x5c5282:key==='front'?0x99532a:0x265294);
  const active=new T.Color(wire?0xa583ff:key==='front'?0xff8116:0x208fff);
  const m=new T.MeshStandardMaterial({color:base,metalness:.23,roughness:.31});
  const geo=new T.TubeGeometry(curve,steps,radius,count,false);
  const pipe=mesh(geo,m);pipe.frustumCulled=false;pipe.name=key+(wire?'Signal':input?'Feed':'BrakeHose');
  const pts=geo.attributes.position,nrm=geo.attributes.normal;
  pts.setUsage(T.DynamicDrawUsage);nrm.setUsage(T.DynamicDrawUsage);
  // Keep the four short port stubs in the ABS inspection view, while
  // avoiding unrelated bends passing in front of the cutaway.
  const stub=Math.min(steps,Math.max(2,Math.ceil(steps*24/curve.getLength())));
  const ends=wire?[]:[.02,.98].map(u=>({u,obj:mesh(collar,ferrule)}));
  const rings=wire?[]:Array.from({length:Math.max(2,Math.floor(curve.getLength()/73))},()=>mesh(pin,dot));
  const direction=v(),p=v(),normal=v(),side=v(),tangent=v();
  let previous=0;
  function update(rig,state,change){
   const c=state[key];
   const view=state.view;
   const show=wire?['road','circuit'].includes(view):view==='hand'||view==='pedal'?
    input&&key===(view==='hand'?'front':'rear'):view==='front'||view==='rear'?
    !input&&key===view&&(key==='rear'||controls.at(-1)[1][2]<0):true;
   const port=view==='abs';
   pipe.visible=show&&(!port||controls[0][1][1]===622||controls.at(-1)[1][1]===622);
   geo.setDrawRange(port&&input?(steps-stub)*count*6:0,port?stub*count*6:Infinity);
   for(const end of ends)end.obj.visible=show&&!port;
   for(const ring of rings)ring.visible=show&&!port;
   let amount=input?c.master:c.pressure;
   if(wire)amount=c.abs?1:0;
   m.color.copy(base).lerp(active,Math.sqrt(amount));
   m.emissive.copy(active).multiplyScalar(.34*amount);
   if(change){
    for(const [i,[id,xyz]] of controls.entries()){
     curve.points[i].copy(rig.at(id,xyz));
     if(key==='rear'&&!input&&!wire&&i===controls.length-1)curve.points[i].z-=4*c.travel;
    }
    // Parallel transport the ring normal along the centreline.
    normal.set(0,0,1);
    for(let i=0,k=0;i<=steps;i++){
     curve.getPoint(i/steps,p);curve.getTangent(i/steps,tangent);
     side.crossVectors(tangent,normal).normalize();normal.crossVectors(side,tangent).normalize();
     for(let j=0;j<=count;j++,k++){
      const a=2*Math.PI*j/count;
      direction.copy(normal).multiplyScalar(-Math.cos(a)).addScaledVector(side,Math.sin(a));
      nrm.setXYZ(k,direction.x,direction.y,direction.z);
      pts.setXYZ(k,p.x+radius*direction.x,p.y+radius*direction.y,p.z+radius*direction.z);
     }
    }
    pts.needsUpdate=nrm.needsUpdate=true;geo.computeBoundingSphere();
   }
   function place(obj,u,r,len){
    curve.getPoint(u,obj.position);
    obj.quaternion.setFromUnitVectors(Y,curve.getTangent(u,direction));
    obj.scale.set(r,len,r);
   }
   if(change)for(const {u,obj} of ends)place(obj,u,radius*1.16,13);
   const displacement=input?.45*c.travel+.55*c.master:c.flowPhase;
   if(change||previous!==displacement){
    for(const [i,ring] of rings.entries())place(ring,(i+.27+.47*displacement)/rings.length,radius*1.07,5);
    previous=displacement;
   }
  }
  paths.push(update);
 }
 hose('front',true,[[-444.04,861.04,-93.28],[-454,871,-62],[-408,831,-47],[-322,790,-73],[-202,744,-124],[-65,700,-120],[44,669,-106],[57,645,-106],front].map(body));
 hose('front',false,[[80,622,-106],[80,649,-106],[47,687,-150],[-65,711,-162],[-203,759,-169],[-342,804,-140],joint].map(body));
 for(const s of [-1,1]){
  const anchor=[body(joint)];
  if(s===1)anchor.push(...[[-445,754,-78],[-449,752,0],[-444,744,83],[-413,739,123]].map(body));
  hose('front',false,[...anchor,body([-430,703,s*132]),body([-501,602,s*141]),foot([-536,495,s*146]),foot([-523,410,s*132]),foot([-537.43,357.26,s*102])]);
 }
 hose('rear',true,[[230,467,-184],[221,495,-184],[161,576,-174],[135,637,-147],[113,651,-107],rear].map(body));
 hose('rear',false,[body([133,622,-106]),body([139,654,-114]),body([178,647,-129]),body([195,585,-139]),body([172,468,-155]),...[[265,453,-132],[387,427,-132],[533,410,-165],[602,417,-146],[627.08,410.32,-135]].map(arm)]);
 hose('front',false,[foot([-653.31,308.50,91]),foot([-605,348,105]),foot([-560,446,137]),body([-499,617,152]),body([-430,721,122]),body([-310,747,89]),body([-80,650,-82]),body([48,597,-88])],true);
 hose('rear',false,[...[[667.52,348.56,-112],[583,385,-149],[409,411,-172],[265,437,-163]].map(arm),body([153,474,-146]),body([139,539,-101])],true);
 let last='';
 return (d,rig)=>{
  if(d.mode!=='brake')return;
  const b=d.brake,next=[b.fork,b.extension,b.rear.travel].join('/');
  for(const render of paths)render(rig,b,next!==last);
  last=next;
 };
};

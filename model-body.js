/* 2026 ZX500GS-2. Surface study from the manufacturer's side & three-quarter
 * photographs. x,y stations follow the 840 x 560 left-side product image.
 * Depth, joints and underside shapes are schematic, dimensions in mm.
 */
window.makeFairings = function({T,part}) {

  const {sin,cos,PI,exp,abs}=Math;
  const V=(...a)=>new T.Vector3(...a), P=([x,y,z],s=1)=>V((x-420)*2.72,(490-y)*2.72,z*s);
  const body=(color,metalness=.22,roughness=.37,props={})=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide,...props});
  const enamel=(color=0xe40c20,map=null)=>new T.MeshPhysicalMaterial({
    color,metalness:.27,roughness:.28,clearcoat:.68,clearcoatRoughness:.16,side:T.DoubleSide,map
  });
  const red=enamel(),darkRed=body(0x940613,.25,.29),vinyl=body(0x191d23,.06,.68),
    piping=body(0x31363f,.08,.56),seam=body(0x11151c,.18,.34),rubber=body(0x12151a,.03,.65),
    carbon=body(0x23282e,.36,.29),black=body(0x080b10,.15,.25),tight=body(0x2e323a,.58,.26),
    silver=body(0xa1a8b0,.80,.24),glass=body(0x6d8393,.41,.16),
    clear=body(0x8396a8,.17,.16,{transparent:true,opacity:.43,depthWrite:false}),
    crystal=body(0xd3e7ef,.35,.13,{emissive:0x5d7a90,emissiveIntensity:.45}),
    turn=body(0xc0cfda,.45,.17),brake=body(0xb80715,.22,.17,{emissive:0xf01216,emissiveIntensity:.57});
  const groups={};
  function add(id,geometry,mat) {
    const obj=new T.Mesh(geometry,mat);
    (groups[id]||=part(id)).add(obj);
    return obj;
  }
  function canvasTexture(w,h,paint) {
    const c=document.createElement('canvas'); c.width=w;c.height=h;
    const ctx=c.getContext('2d');paint(ctx);
    const tex=new T.CanvasTexture(c);
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
  }
  function makeMesh(id,mat,pts,indices,uv) {
    const g=new T.BufferGeometry().setFromPoints(pts);g.setIndex(indices);
    if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.computeVertexNormals();
    return add(id,g,mat);
  }
  function grid(id,mat,u,v,point,uv) {
    const pts=[],ix=[],tex=[];
    for(let j=0;j<=v;j++)for(let i=0;i<=u;i++){
      pts.push(point(i/u,j/v));
      if(uv)tex.push(...uv(pts[pts.length-1],i/u,j/v));
      if(i&&j) {
        const d=pts.length-1,c=d-1,b=d-u-1,a=b-1;
        ix.push(a,b,d,d,c,a);
      }
    }
    const obj=makeMesh(id,mat,pts,ix,uv?tex:null);
    const n=obj.geometry.attributes.normal;
    pts.forEach((p,i)=>{
      if(abs(p.z)<.05 && abs(n.getZ(i))<.36){
        const a=V(n.getX(i),n.getY(i),0).normalize();
        n.setXYZ(i,a.x,a.y,a.z);
      }
    });
    return obj;
  }
  // Cubic section curves, interpolated through the measured silhouette stations.
  function spline(pts,x,tension=.40) {
    const n=pts.length-1,t=x*n,i=Math.min(n-1,Math.floor(t)),u=t-i;
    const a=pts[Math.max(0,i-1)],b=pts[i],c=pts[i+1],d=pts[Math.min(n,i+2)];
    const ab=tension*u*(1-u)*(1-u),cd=-tension*u*u*(1-u),bc=u*u*(3-2*u);
    return V().addScaledVector(a,-ab).addScaledVector(b,1-bc-cd).addScaledVector(c,bc+ab).addScaledVector(d,cd);
  }
  function loft(id,m,s,rows,steps=4,along=3,uv) {
    const curves=rows.map(row=>row.map(p=>P(p,s)));
    const u=(Math.max(...curves.map(c=>c.length))-1)*steps;
    const v=(rows.length-1)*along;
    const stations=Array.from({length:u+1},(_,i)=>curves.map(row=>spline(row,i/u)));
    return grid(id,m,u,v,(a,b)=>spline(stations[Math.round(a*u)],b),uv);
  }
  function tube(id,m,s,r,pts,detail=7) {
    const path=new T.CatmullRomCurve3(pts.map(p=>P(p,s)),false,'catmullrom',.36);
    return add(id,new T.TubeGeometry(path,(pts.length-1)*4,r,detail),m);
  }
  function oval(id,m,s,p,a,b,c) {
    const obj=add(id,new T.SphereGeometry(1,20,12),m);
    obj.position.copy(P(p,s));obj.scale.set(a,b,c);return obj;
  }
  function disk(id,m,o,n,r,h,seg=24,r0=r) {
    const obj=add(id,new T.CylinderGeometry(r,r0,h,seg),m);
    obj.position.copy(o);obj.quaternion.setFromUnitVectors(V(0,1,0),n);return obj;
  }
  function fastener(id,at,n,size=1,name='') {
    disk(id,tight,at,n,8.7*size,2.8*size,16).name=name;
    disk(id,silver,at.clone().addScaledVector(n,2*size),n,5.8*size,2.6*size,16,7.1*size).name=name;
    disk(id,black,at.clone().addScaledVector(n,3.42*size),n,3.1*size,.6*size,6).name=name;
  }
  // Refine shared edges of a triangulated outline before wrapping it onto the
  // surface. A second skin along each border gives the removable panels depth.
  function panel(id,m,s,outline,holes,z,uv,thickness=4,{name=id,backMat=lining,edgeMat=darkRed}={}) {
    const loops=[outline,...holes].map(loop=>loop.map(([x,y])=>new T.Vector2(x,y)));
    let faces=T.ShapeUtils.triangulateShape(loops[0],loops.slice(1)),points=loops.flat();
    const edge=new Map();
    function subdiv(a,b) {
      const code=a<b?a*65536+b:b*65536+a;
      if(edge.has(code))return edge.get(code);
      const i=points.length;
      points.push(points[a].clone().lerp(points[b],.5));edge.set(code,i);return i;
    }
    let ix=[];
    function refine(a,b,c) {
      // The two faces at an edge must agree whether to split it. Refine
      // the creases more finely than the broad faces between them.
      const len=(i,j)=>{
        const p=points[i],q=points[j],x=(p.x+q.x)/2,y=(p.y+q.y)/2;
        const near=abs(y-232.6-.00143*(x-204)**2)<9||abs(y-418-.028*(x-324))<8;
        return p.distanceToSquared(q)*(near?5:1);
      };
      const ab=len(a,b),bc=len(b,c),ca=len(c,a),max=Math.max(ab,bc,ca);
      if(max<31){ix.push(c,b,a);return}
      if(ab===max){const d=subdiv(a,b);refine(a,d,c);refine(d,b,c)}
      else if(bc===max){const d=subdiv(b,c);refine(b,d,a);refine(d,c,a)}
      else {const d=subdiv(c,a);refine(c,d,b);refine(d,a,b)}
    }
    for(const f of faces)refine(...f);
    const toPoint=({x,y})=>P([x,y,z(x,y)],s);
    const mesh=makeMesh(id,m,points.map(toPoint),ix,uv?points.flatMap(uv):null);
    const normal=mesh.geometry.attributes.normal;
    points.forEach(({x,y},i)=>{
      const n=V(-(z(x+.35,y)-z(x-.35,y))/1.904,(z(x,y+.35)-z(x,y-.35))/1.904,s).normalize();
      normal.setXYZ(i,n.x*s,n.y*s,n.z*s);
    });
    if(thickness) {
      // The unpainted inner skin hides reversed lettering when the panel
      // is viewed from inside. It shares every aperture with the outside.
      const back=points.map(p=>toPoint(p).add(V(0,0,-s*thickness)));
      const inside=makeMesh(id,backMat,back,ix.slice().reverse(),uv&&backMat.map?points.flatMap(uv):null);
      inside.name=name+'.inner';
      const verts=[],sides=[];
      for(const loop of loops)for(let i=0;i<loop.length;i++){
        const a=loop[i],b=loop[(i+1)%loop.length],res=Math.ceil(a.distanceTo(b)/4);
        for(let j=0;j<=res;j++){
          const p=toPoint(a.clone().lerp(b,j/res)),k=verts.length;
          verts.push(p,p.clone().add(V(0,0,-s*thickness)));
          if(j)sides.push(k-2,k,k+1,k+1,k-1,k-2);
        }
      }
      add(id,makeWall(verts,sides),edgeMat);
    }
    return mesh;
  }
  function makeWall(verts,sides) {
    const g=new T.BufferGeometry().setFromPoints(verts);g.setIndex(sides);g.computeVertexNormals();return g;
  }
  // Artwork follows the two separate factory profiles. Panel UVs always
  // run nose to tail, so the right-hand photo needs one horizontal flip.
  function sideGraphics(s) {
    return canvasTexture(1536,1536,ctx=>{
      ctx.scale(4,4);ctx.translate(-144,-96);
      ctx.fillStyle='#e40c20';ctx.fillRect(144,96,384,384);
      const shape=(d,col)=>{ctx.fillStyle=col;ctx.fill(new Path2D(d))};
      const ink='#12161c';
      ctx.strokeStyle='#fff5ed';ctx.lineJoin='round';
      ctx.save();
      if(s<0){
        // panels-right.png, crop at (380,192) enlarged 5x. Align the
        // shoulder, upper fastener and wing root with the formed panel.
        ctx.translate(840-380,192+6.5);ctx.scale(-.2,.2);
        shape('M407 239 Q626 147 734 123 C813 103 936 140 1164 177 C961 151 825 118 743 138 Q663 157 473 236 L701 282 L656 294Z',ink);
        shape('M71 419 L87 388 L281 293 L360 308 L340 326 L286 315 L113 405 L270 454Z',ink);
        shape('M185 437 L61 419 Q71 392 91 376 L280 295 L430 230 L291 299 L106 394 L83 407Z','#fff7f1');
        const stripe=ctx.createLinearGradient(367,398,960,487);
        stripe.addColorStop(0,'rgba(102,0,6,0)');stripe.addColorStop(.38,ink);stripe.addColorStop(1,'#303137');
        shape('M402 373 L962 477 L918 516 L351 404Z',stripe);
        shape('M488 317 L518 297 L609 314 L562 330 Z M563 337 L612 321 L666 331 L709 305 L675 299 L705 289 L771 303 Q784 306 771 317 L730 348 L670 364 L689 406 L625 394 L608 345Z',ink);
        ctx.lineWidth=5.3;
        ctx.stroke(new Path2D('M708 412 L808 330 L819 314 L1045 356 Q1061 359 1045 374 L1001 405 L946 421 L965 464 L901 451 L883 402 L832 392 L859 372 L945 388 L979 363 L874 340 L773 426Z'));
        ctx.transform(2.62,.54,-3.05,2.02,393,325);
      }else{
        shape('M207 234 Q248 229 277 226 Q304 222 319 228 Q342 235 371 248 L376 249 L365 263 L350 264 L388 261 L404 259 L443 277 L447 284 L414 290 L441 281 L403 264 L380 268 L364 270 L332 257 L350 258 L361 252 L329 258 L335 255 L363 249 Q332 235 315 230 Q303 225 278 228Z',ink);
        shape('M260 294 L375 275 L397 280 L269 303Z','#25262a');
        shape('M263 295 L376 276 L387 278 L267 299Z','#15181e');
        ctx.lineWidth=1.04;
        ctx.stroke(new Path2D('M249 292L265 268L303 260.9Q313 259.7 305 269L297 276L301 284L287 286L280 279L275 280L279 274L293 272L296 267.4L275 271L261 290Z'));
        shape('M302 284L316 261L329 265L314 283Z M321 275L331 266L347 272L358 279L342 282L332 272Z',ink);
        ctx.translate(380,267);ctx.rotate(-.178);ctx.transform(.62,0,-.44,.53,0,0);
      }
      // Stencil numerals stay sharp on the raked shoulder and when zoomed.
      ctx.fillStyle='#f4f5f6';
      ctx.fill(new Path2D('M-28 -5H-11V-2H-22V-1H-11V5H-28V2H-17V1H-28Z'));
      for(const x of [-9,10]){
        ctx.beginPath();ctx.rect(x,-5,17,10);ctx.rect(x+5,-2,7,4);ctx.fill('evenodd');
      }
      ctx.restore();
    });
  }
  // Blend the pressed return below the shoulder into the engine recess.
  // Both detachable parts use this surface at the split line.
  function shellDepth(x,y,side=1) {
    const base=170+74*Math.tanh((x-187)/82)-Math.max(0,x-324)*.25;
    const crest=225+.00125*(x-284)**2+Math.max(0,x-332)*.22;
    const g=(d,w)=>exp(-((d/w)**2)),fade=(a,b)=>.5+.5*Math.tanh(a/b);
    const line=232.6+.00143*(x-204)**2;
    const facet=fade(x-242,17)*fade(419-x,16);
    const fold=facet*(12*g(y-line,16)+4*g(y-line,4)-10*g(y-line+16,11));
    const ridge=6*g(y-crest,9)-5*g(y-crest-14,16);
    const taper=Math.max(0,y-351)/96;
    const waist=14*g(y-306-(x-369)*.40,33)*g(x-306,71);
    const duct=12*g(x-292,22)*g(y-357,86);
    const recess=8*g(y-349,35)*g(x-379,39);
    // The two facets on the right converge level with the rear fastener.
    const flange=side>0?7*g(y-418-.028*(x-324),4)*fade(x-327,6):
      (5*g(y-416.4-.032*(x-314),3.6)+3.8*g(y-428+.068*(x-309),3.2)
        -4*g(y-422+.02*(x-314),3.5))*fade(x-317,5)*fade(424-x,10)
        +4*g(y-418,3.6)*g(x-474,17);
    return base-19*g(y-186,24)+ridge+fold+waist+duct-recess+flange+12*g(x-347,31)*g(y-212,18)
       -94*taper**1.63+Math.max(0,x-331)*taper*.26;
  }
  const lining=body(0x72141b,.12,.53),well=body(0x9e0a14,.23,.33);
  const curve2=(pts,k=3)=>Array.from({length:(pts.length-1)*k+1},(_,i)=>{
    const {x,y}=spline(pts.map(p=>V(...p,0)),i/((pts.length-1)*k),.42);
    return [x,y];
  });
  for(const s of [1,-1]){
    const suffix=s>0?'L':'R',side='side'+suffix,belly='belly'+suffix,trim='trim'+suffix;
    
    const sideZ=(x,y)=>shellDepth(x,y,s);
    const to3=([x,y],shift=0)=>[x,y,sideZ(x,y)+shift];
    const contour=(id,m,path,r,offset=0,n=7)=>tube(id,m,s,r,path.map(p=>to3(p,offset)),n);
    // Follow the actual crown of the left and right engine covers.
    const crown=[[409.4,352.4],[408.3,341.3],[404.9,330.2],[401.2,322.6],[398,319.5],
      [394,319.9],[384.2,324.2],[373,328.1],[363.3,332.4],[356.7,338.2],[352.6,345.7],
      [351.1,354],[352,361.6]];
    const upper=curve2(crown,4);
    const rearEdge=upper[0],frontEdge=upper.at(-1);
    const gapA=[451,339.7],gapB=[327.4,370.9];
    const split=[[345.4,338.8],[349.4,333.8],[354,330.3],[365,324.7],[390,311.2],[412.1,299.1]];
    const frontReturn=curve2([[267.6,442],[267.7,431],[272.7,404],[275.6,380],[274.6,360],[270,346],[259,333],[241,317],[223,302],[202,285],[175,269],[151,256]],3);
    const sideEnd=[302,441.7];
    const outline=[[174,235.0],[191,222.3],[214,216.8],[250,214.6],[289,207],[324,195.6],[328,196.2],[341,202],
      [359,219],[399,241.6],[437,261],[445,266],[449,272],[451,282.7],[449,285],[413.5,299.6],
      [427,313.8],[439,325.7],[447.5,334.2],gapA,...upper,gapB,
      [324.4,380.7],[317.5,396.4],[311,414.9],sideEnd,...frontReturn];
    const slots=[
      [[308.5,211.2],[313,209.8],[318,209.45],[325.3,210.3],[317.0,213.65],[311,212.3]],
      [[319.55,214.4],[328.6,210.7],[336.8,211.7],[328.4,216.7]],
      [[331.6,217.55],[340.2,212.15],[347.8,213.25],[345.2,216.1],[341.0,218.0],[336.3,218.6]]
    ];
    const paint=enamel(0xffffff,sideGraphics(s));
    // Soften reflections over the lettering on the raised shoulder.
    paint.clearcoatRoughness=.31;paint.roughness=.40;paint.metalness=.15;
    // Split the two fairings along the row of clips above the motor.
    // Sharing the profile and UV transform preserves the painted graphics.
    const joint=curve2([outline[15],[389,287],[366,284],[338,288],[310,300],[265,309],frontReturn[24]],6);
    const cut=outline.indexOf(frontReturn[24]),uv=p=>[(p.x-144)/384,1-(p.y-96)/384];
    panel(side,paint,s,[...outline.slice(0,15),...joint,...outline.slice(cut+1)],slots,sideZ,uv,3).name=side+'.paint';
    panel(side,paint,s,[...outline.slice(16,cut),...joint.slice().reverse()],[],sideZ,uv,3,
      {name:side+'.lower'}).name=side+'.lower';
    // Three through-slots, rolled paint edges, recessed baffles and a
    // common air passage. The dark faces stay in the part when removed.
    for(const [j,slot] of slots.entries()){
      const lip=[...slot,slot[0]];
      const points=lip.map(p=>P(to3(p),s));
      const row=(i,v)=>points[i].clone().add(V(-5*v,2*v,-s*16*v));
      grid(side,black,slot.length,3,(u,v)=>row(Math.round(u*slot.length),v)).name=side+'.vent'+j;
      for(let i=0;i<slot.length;i++)tube(side,red,s,1.04,[to3(lip[i]),to3(lip[i+1])],8);
    }
    loft(side,carbon,s,[
      [[304,208,sideZ(304,208)-18],[318,206,sideZ(318,206)-18],[335,208,sideZ(335,208)-18],[350,211,sideZ(350,211)-18]],
      [[305,212,sideZ(305,212)-22],[318,213,sideZ(318,213)-22],[335,216,sideZ(335,216)-22],[350,217,sideZ(350,217)-22]],
      [[305,215,sideZ(305,215)-5],[318,218,sideZ(318,218)-5],[335,223,sideZ(335,223)-5],[350,223,sideZ(350,223)-5]]
    ],5,4);
    const low=curve2([[409.4,353.38],[408.4,359.5],[404,368.9],[396.6,376],[387.8,380.25],[379.3,381.1],
      [369,379.5],[360.5,374.4],[355.5,369.2],[352,362.62]],4);
    const start=[gapA[0]+.18,gapA[1]+1];
    const returnLip=[[341,377.1],[337,385.4],[324.7,408.9],[312.4,414.9]];
    const inlet=[[328.3,371.9],returnLip[0]];
    const lowerEdge=[[303.2,441.6],[351,439.6],[395,438.1],[454,437.5],[505,437.3],[530,437]];
    const baseOutline=[start,...low,...inlet,...returnLip.slice(1),...lowerEdge,[529.1,434],[524.5,431],
      ...(s>0?[[505,416.5],[483,400],[473,395.1],[466,394.5],[460,399],[453,409],[446,414],[439,412],[435,405],[436,398],[440,394],[454.6,388.2],[455,382]]:[[510,422],[458,408],[443,400],[442,394],[447,389],[448,382],[448,366]])];
    panel(belly,red,s,baseOutline,[],sideZ,null,3).name=belly+'.paint';
    // A rolled return follows the tear-drop aperture, but never continues
    // across the parting line. The joint is visible with the parts fitted.
    for(const [id,arc] of [[side,upper],[belly,low]]){
      const outer=arc.map(p=>to3(p));
      const rim=arc.map(([x,y])=>[x,y,Math.max(212,sideZ(x,y)-9)]);
      const inner=arc.map(([x,y])=>{
        const scale=Math.max(1.03,27.5/Math.hypot(x-379.55,y-349.2));
        return [379.55+(x-379.55)*scale,349.2+(y-349.2)*scale,202];
      });
      loft(id,well,s,[outer,rim],1,3);
      loft(id,seam,s,[rim,inner],1,3);
      contour(id,red,arc,1.33,.1);
    }
    for(const joint of [[gapA,rearEdge],[frontEdge,gapB]]){
      const path=curve2(joint,12);
      contour(side,red,path,1.05);
      contour(side,seam,path.map(([x,y])=>[x,y+.4]),1.0,-2.2);
    }
    contour(side,red,[[174,235.0],[191,222.3],[214,216.8],[250,214.6],[289,207],[324,195.6]],1.65);
    contour(side,red,[[359,219],[399,241.6],[437,261],[445,266],[449,272],[451,282.7],[449,285],[413.5,299.6]],1.38);
    // The shallow stamped ridge and the lower cutout are separate folds.
    const slash=[[328.65,368.55],...split];
    contour(side,darkRed,slash,1.08,-.03);
    contour(side,red,slash.map(([x,y])=>[x+.7,y+.3]),1.1,.08);
    const duct=frontReturn.slice(0,frontReturn.length-5);
    // The wheel-side duct tapers to a small rolled edge at the tip.
    const turnIn=(dx,dz)=>duct.map(([x,y])=>{
      const t=Math.min(1,Math.max(0,(442-y)/48));
      return [x+dx*t,y,sideZ(x,y)-3-(dz-3)*t];
    });
    const ductFold=turnIn(9,18);
    loft(side,well,s,[duct.map(p=>to3(p)),turnIn(1,6),ductFold],1,3);
    loft(side,carbon,s,[ductFold,turnIn(15,38)],1,2);
    // Recessed outlet just ahead of the engine. The passage falls away
    // toward the downpipes and has a visible trailing lip at both ends.
    const vane=[[324.4,380.7],[317.5,396.4],[313.9,405.4]];
    const flap=returnLip.map(p=>to3(p));
    loft(belly,red,s,[flap,returnLip.map(([x,y])=>[x-1,y-.6,sideZ(x,y)-6]),
      returnLip.map(([x,y])=>[x-2.1,y-1.8,sideZ(x,y)-14])],4,3);
    loft(belly,carbon,s,[returnLip.map(([x,y])=>[x-2.1,y-1.8,sideZ(x,y)-14]),
      returnLip.map(([x,y])=>[x-7,y-3,sideZ(x,y)-32])],3,3);
    const innerDuct=vane.map(([x,y])=>[x-6,y,sideZ(x,y)-51]);
    loft(side,seam,s,[vane.map(p=>to3(p,-2)),innerDuct,innerDuct.map(([x,y,z])=>[x+20,y+1,z-18])],4,4);
    loft(side,tight,s,[innerDuct,innerDuct.map(([x,y,z])=>[x+2,y,z+3])],4,2);
    // Both fairings end on the flanks. Round the 3 mm skin between
    // its outer and inner faces, leaving the collector and sump open.
    function lowerRim(id,edge){
      const rows=[];
      for(let i=1;i<edge.length;i++){
        const [x0,y0]=edge[i-1],[x1,y1]=edge[i];
        const n=Math.ceil((x1-x0)/4);
        for(let j=i===1?0:1;j<=n;j++){
          const x=x0+(x1-x0)*j/n,y=y0+(y1-y0)*j/n,z=sideZ(x,y);
          rows.push([[x,y,z],[x,y+.36,z-.52],[x,y+.56,z-1.5],[x,y+.36,z-2.48],[x,y,z-3]]);
        }
      }
      loft(id,red,s,rows,2,1).name=id+'.lowerRim';
    }
    lowerRim(side,[frontReturn[0],sideEnd]);
    lowerRim(belly,lowerEdge);
    // Shade the back of the outlet while keeping a passage for the air.
    loft(side,seam,s,[
      [[310,377,170],[319,376,175],[328,375,180],[337,374,186]],
      [[306,393,150],[316,392,158],[325,391,166],[337,390,181]],
      [[304,416,124],[314,416,126],[324,415,129],[337,414,132]]
    ],3,4);
    // On the exhaust side two short creases fan out behind the vent.
    const creases=s>0?[[[313,416.5],[336,417.5],[393,420],[445,421],[494,421.6]]]:
      [[[314,416.4],[341,417.2],[386,418.4],[427,420]],[[309,428],[344,425.8],[388,422.7],[427,420]]];
    for(const path of creases)contour(belly,red,curve2(path,4),1.17);
    const edgeRear=baseOutline.slice(baseOutline.indexOf(lowerEdge.at(-1)));
    const rearLip=(dx,dy,dz)=>edgeRear.map(([x,y])=>{
      const t=Math.min(1,(530-x)/6);
      return [x-dx*t,y+dy*t,sideZ(x,y)-3-(dz-3)*t];
    });
    loft(belly,well,s,[edgeRear.map(p=>to3(p)),rearLip(1.35,.8,6),rearLip(2.45,2.25,14)],3,3);
    contour(belly,red,edgeRear,1.05);
    if(s===1){
      const kick=[[405,410],[415,395],[429,391.8],[452,387.2]];
      loft(belly,red,s,[kick.map(p=>to3(p)),kick.map(([x,y])=>[x+.8,y+1.3,sideZ(x,y)+4]),
        [[412,409,sideZ(412,409)],[422,399,sideZ(422,399)],[433,396,sideZ(433,396)],[452,389,sideZ(452,389)]]],4,3);
      contour(belly,red,kick,1.6);
    }
    // Captive shouldered bosses, gasket washers, recessed hex sockets.
    const mounts=[[side,416,282,15],[belly,433,353,s>0?28:15],[belly,356,382,26],[belly,310,433,21]];
    mounts.push(s>0?[belly,468,401,24]:[belly,458.5,427,12]);
    for(const [id,x,y,w] of mounts){
      const p=P(to3([x,y]),s);
      const n=V(-(sideZ(x+.5,y)-sideZ(x-.5,y))/2.72,(sideZ(x,y+.5)-sideZ(x,y-.5))/2.72,s).normalize();
      const point=d=>p.clone().addScaledVector(n,d);
      disk(id,well,point(1),n,10,2.2,32,11.7);
      disk(id,seam,point(2.25),n,8.2,.95,28);
      fastener(id,point(2.3),n,.87,id+'.mount'+x);
      disk(id,lining,point(-w/2-2),n,8.8,w,20,11.3);
      const pad=disk(id,rubber,point(-w-2),n,12,3.4,20);
      // Upper holes meet the front stay on both sides and the rear stay on the right.
      if(id===belly&&(x===356||(s<0&&x===433)))pad.name=belly+'.stayGrommet';
      disk(id,silver,point(-w-4),n,6.8,1.5,16);
      disk(id,black,point(-w-4.9),n,4,.6,16);
    }
    // Plate 7359-4: the heat-resistant sheet follows only the left
    // panel, cut back around the rubber seats and the stand opening.
    if(s>0){
      const patch=[[316,434],[319,419],[329,414],[341,391],[364,393],[408,389],
        [427,392],[429,407],[436,416],[448,419],[461,410],[469,408],[498,421],
        [514,432],[407,434],[339,435]];
      const foil=body(0x858992,.61,.48);
      const grain=canvasTexture(32,32,c=>{
        c.fillStyle='#e4e4e4';c.fillRect(0,0,32,32);
        c.strokeStyle='#fcfcfc';c.lineWidth=3;
        c.stroke(new Path2D('M0 16L16 0 32 16 16 32Z'));
      });
      grain.wrapS=grain.wrapT=T.RepeatWrapping;
      foil.map=foil.bumpMap=grain;foil.bumpScale=.23;
      panel(belly,foil,s,patch,[],(x,y)=>sideZ(x,y)-3.55,
        p=>[p.x/4,p.y/4],1.85,{name:'bellyL.foil',backMat:foil,edgeMat:tight}).name='bellyL.foil';
      contour(belly,tight,[...patch,patch[0]],.84,-5);
    }
    // Short folded front stays (7359-11 / 7360-2). The rubber seats
    // sit on the wide ends, with a dog-leg down to the case attachment.
    const stay=body(0x262a32,.56,.39);
    const foot=[[350.5,376.3],[353,374],[357,374],[361.5,376.6],
      [368.3,376.6],[371,379],[371,384],[368,386],[362.2,383.8],
      [357,385.8],[353,385.6],[350.5,383]];
    const bend=x=>192-26*Math.min(1,Math.max(0,(x-360)/5));
    panel(belly,stay,s,foot,[],x=>bend(x),null,3,
      {name:belly+'.frontStay',backMat:stay,edgeMat:tight}).name=belly+'.frontStay';
    const axis=V(0,0,s);
    disk(belly,stay,P([367,381,161.5],s),axis,8.1,7,18);
    fastener(belly,P([367,381,166],s),axis,.88,belly+'.frontStayBolt');
    if(s<0){
      // Plate 7360-4: long pressed rear stay, with a triangular window
      // above the tapered leg. Both ends share the panel's bolt centres.
      const rear=[[426.6,350],[429,347.6],[435,347.6],[440.4,349.6],[445.7,349.8],
        [450,345.8],[454.2,346],[456,348.6],[455.8,352],[449,361.6],[446,371.5],
        [446,378],[463.8,423],[463.4,427],[460.1,429.3],[456.3,429.2],
        [453.7,426.6],[437.2,375.9],[427,357.6]];
      const windowCut=[[435,361.1],[440.6,356.2],[447,355.7],[442,368.4],[439,368.4]];
      const depth=(x,y)=>200-.52*Math.max(0,y-353);
      panel(belly,stay,s,rear,[windowCut],depth,null,3,
        {name:'bellyR.rearStay',backMat:stay,edgeMat:tight}).name='bellyR.rearStay';
      tube(belly,tight,s,1.65,[[440.4,373.3,186.7],[441.4,378,184.2],[457.4,418,163.5]]);
      disk(belly,stay,P([452,350,191],s),axis,8.4,12,18);
      fastener(belly,P([452,350,200],s),axis,.87);
    }
    // Ribs behind the catch rail and rubber seats for the internal tabs.
    for(const x of [227,259,284]){
      const y=x===227?218:x===259?216:209.8,z=sideZ(x,y);
      loft(side,lining,s,[[[x-5,y+2,z-4],[x,y+1,z-4],[x+5,y,z-4]],
        [[x-5,y+1,z-21],[x,y+.5,z-24],[x+5,y,z-19]]],3,2);
      disk(side,rubber,P([x,y,z-15],s),V(0,1,0),6,5,16);
    }
    // Spring clips along the rear edge of the upper shell.
    for(const [x,y] of [[378,236],[411,254]]){
      const z=sideZ(x,y);
      loft(side,lining,s,[[[x-4,y-1,z-3],[x+4,y+4,z-3]],[[x-4,y-1,z-14],[x+4,y+4,z-14]]],3,3);
      tube(side,tight,s,1.6,[[x-3,y,z-11],[x-4,y-1,z-15],[x-1,y-3,z-18],[x+4,y+1,z-18],[x+2,y+3,z-14]]);
    }
    // Painted blade under the fuel tank. The return folds inward over the
    // upper frame tube, then runs into the inset beside the rider's knee.
    const skirt=[
      [305,191,145,202,171],[311,182,130,201,179],[321,180.7,134,200,193],
      [334,183.3,145,205,205],[350,185.5,164,212,215],[365,188.5,178,216,221],
      [382,192.6,185,217,222],[397,196.5,187,218,216],[412,200.5,187,220,210],
      [426,204.5,181,222,199],[439,208.5,171,225,185],[451,211.5,158,227,172],
      [463,214.5,143,230,166],[474,216.5,129,232,164],[481,217.5,120,233,162],
      [489,219,115,234,160],[496,224,138,234,158],[501,230,153,232,157]
    ];
    const blade=skirt.map(([x,y,z,b,w])=>[
      [x,y+1,z-8],[x,y,z-2],[x,y+.5,z],[x,y+.32*(b-y),z+.57*(w-z)],
      [x,b-2,w],[x,b,w-2],[x,b+.5,w-5],[x,b+1,w-8]
    ]);
    loft(trim,red,s,blade,3,4);
    // Return the inner edge into the shadow gap below the tank flange.
    const fold=skirt.slice(3,-2).map(([x,y,z])=>{
      const inset=x>481?12:x>470?20:x>454?33:18;
      const depth=x>481?1.3:x>470?6:x<370?3.7:2.3;
      return [[x,y+1,z-8],[x,y+depth,z-11],[x,y+depth+1,z-inset]];
    });
    loft(trim,rubber,s,fold,3,4);
    // Under the rear lip, leave a channel for the lead to the battery.
    loft(trim,rubber,s,[
      [[464,225,55],[475,224,57],[482,223,58],[487,219,61],[491,216,68]],
      [[464,225,87],[475,224,87],[482,223,84],[487,219,83],[491,216,83]],
      [[464,223,112],[475,224,107],[482,223,105],[487,218,106],[491,215,106]],
      [[464,221,134],[475,222,123],[482,220,116],[487,216,111],[491,215,107]]
    ],3,3);
    tube(trim,seam,s,2.3,blade.map(row=>row[1]));
    tube(trim,darkRed,s,1.6,blade.map(row=>row[5]));
    // The dark cheek continues directly from the blade edge. It rolls
    // inward under the front cushion to hide the battery lead.
    const support=[
      [501,230,153,157,22],[510,216,121,156,36],[532,213,131,149,32],[550,207,136,142,29],
      [560,205,138,139,28],[566,204,139,136,26],[574,202,137,133,25],[592,194,134,127,25],
      [606,181,131,123,24],[622,169,122,117,25],[639,163,115,107,19]
    ];
    const liner=skirt.slice(0,-1).map(([x,y,z,b,w])=>{
      const depth=Math.max(3,Math.min(20,(x-315)*.12+6));
      return [[x,b+.6,w-5],[x,b+depth*.11,w-1],[x,b+depth*.28,w+1],
       [x,b+depth*.55,w+2],[x,b+depth*.85,w],[x,b+depth,w-3]];
    });
    const under=support.map(([x,y,z,w,drop])=>[
      [x,y,z],[x,y+1,z+3],[x,y+.28*drop,w-2],[x,y+.55*drop,w+1],
      [x,y+.85*drop,w],[x,y+drop,w-3]
    ]);
    loft(trim,vinyl,s,[...liner,...under],3,4);
    const insert=[
      [[481,217.5,116],[489,219,112],[496,224,135],[501,230,153],[510,216,121]],
      [[481,216,110],[489,213,108],[496,214,116],[501,218,127],[510,216,121]],
      [[481,215,108],[489,211,104],[496,210,106],[501,211,115],[510,216,121]]
    ];
    loft(trim,vinyl,s,insert,4,4);
    tube(trim,seam,s,1.8,[...insert[2],...under.slice(2).map(r=>r[1])]);
    for(const [x,y,z] of [[477,243,165],[563,218,142]]) {
      disk(trim,tight,P([x,y,z-3],s),V(0,0,s),8.5,8,14);
      fastener(trim,P([x,y,z+2],s),V(0,0,s),.77,trim+'.bolts');
    }
  }
  // The split seal follows the transition from the centre aperture to
  // the intake. Each half spans the width of the throat.
  for(const half of [1,-1]){
    const arc=Array.from({length:25},(_,i)=>{
      const a=i*PI/24;
      return V(-688,721+half*36*sin(a),44*cos(a));
    });
    const path=new T.CatmullRomCurve3(arc);
    add('maskStay',new T.TubeGeometry(path,40,3.4,10),rubber).name='maskStay.ductSeal';
  }
  // Shallow vent grille below the nose. The ribs span between the two
  // tapered rails without closing the slots between them.
  for(const s of [-1,1]){
    const rail=[[0,-749,656],[55,-730,655],[95,-711,656],[130,-700,668],[148,-695,677]];
    grid('nose',carbon,5,22,(u,v)=>spline(rail.map(([z,x,y])=>
      V(x+10*u,y-3*sin(PI*u),s*z)),v)).name='nose.grille';
    for(const [x,y,z] of [[-744,656,21],[-731,655,55],[-717,655,84],[-704,663,115]]){
      grid('nose',black,18,5,(u,v)=>V(x+7*v,y+2*sin(PI*v)-2*(1-u*u),s*z*u)).name='nose.grille';
    }
  }
  // 7314. The upper panels follow the screen rails down to the mask stay.
  // Form the rectangular opening through both faces of the right panel.
  for(const s of [1,-1]){
    const side=s>0?'L':'R';
    const top=[[-589,904],[-578,925],[-542,942],[-491,898],[-465,860],[-469,851],
      [-496,849],[-529,854],[-553,875]];
    const socket=[[-542,908],[-515,887],[-523,876],[-550,897]];
    const width=(x,y)=>126+.49*(y-885)-.12*(x+525);
    const cover=(border,holes,key)=>{
      const photo=path=>path.map(([x,y])=>[420+x/2.72,490-y/2.72]);
      panel('nose',carbon,s,photo(border),holes.map(photo),
        (x,y)=>width((x-420)*2.72,(490-y)*2.72),null,2.5,
        {name:key,backMat:seam,edgeMat:black}).name=key;
    };
    cover(top,s<0?[socket]:[],'nose.upper'+side);
    cover([[-496,848],[-468,850],[-453,828],[-467,817],[-511,827],[-529,853]],[],'nose.lower'+side);
  }
  // 7349. Four instrument mounting holes and the central loom aperture
  // share a frame in the same inclined plane as the dashboard.
  const surround=new T.Shape();
  surround.moveTo(-101,-57);surround.lineTo(101,-57);surround.lineTo(96,45);
  surround.lineTo(86,58);surround.lineTo(-86,58);surround.lineTo(-96,45);surround.closePath();
  const opening=new T.Path();
  opening.moveTo(-35,-13);opening.lineTo(35,-13);opening.lineTo(35,13);opening.lineTo(-35,13);
  opening.closePath();surround.holes.push(opening);
  for(const z of [-54,54])for(const y of [-28,28]){
    const hole=new T.Path();hole.absarc(z,y,6,0,2*PI);surround.holes.push(hole);
  }
  const bezel=add('maskStay',new T.ExtrudeGeometry(surround,{depth:2.5,bevelEnabled:false}),carbon);
  bezel.name='maskStay.surround';
  bezel.rotation.order='ZYX';bezel.rotation.set(0,PI/2,.54);
  bezel.position.set(-540-34*cos(.54),895-34*sin(.54),0);

  // Front mask: the two lenses and the running lamps sit in separate
  // apertures. Curves are shared by the mask, seals and removable lights.
  const nosePaint=enamel(0xffffff,canvasTexture(1536,1152,c=>{
    c.fillStyle='#e40c20';c.fillRect(0,0,1536,1152);
    // Print on the LH cheek, directly above the sloping position light.
    c.translate(833,921);c.transform(1,-.17,-.59,.84,0,0);
    const shapes=[
      'M98 0V13H31V21H96V48H0V35H66V31H0V0Z',
      'M0 0H96V48H0ZM31 13V35H65V13Z',
      'M0 0H96V48H0ZM31 13V35H65V13Z',
      'M0 0H88L98 9V24L86 31H76L101 48H63L39 31H28V48H0V19H67V13H0Z'
    ];
    for(let j=0;j<5;j++) {
      c.fillStyle=j===3?'#fefdfb':'#080b11';c.fill(new Path2D(shapes[Math.min(3,j)]),'evenodd');c.translate(101,0);
    }
  }));
  const lampCover=body(0xc6d9ec,.12,.08,{transparent:true,opacity:.126,depthWrite:false});
  const reflector=body(0xd9e3ea,.93,.145,{flatShading:true,envMapIntensity:1.25});
  const chromeLamp=body(0xd1dce2,.85,.16);
  const guide=body(0x91a2b5,.47,.20,{emissive:0x87abc6,emissiveIntensity:.16});
  const smoked=body(0x89929b,.15,.10,{transparent:true,opacity:.23,depthWrite:false});
  const edgeTint=body(0x495764,.21,.17,{transparent:true,opacity:.72,depthWrite:false});
  const lensCore=body(0x8298aa,.67,.07,{emissive:0x384d63,emissiveIntensity:.20});
  const heatsink=body(0x2d3139,.59,.42);
  const shieldFilm=new T.MeshPhysicalMaterial({
    color:0xc3d1dc,roughness:.13,metalness:.55,iridescence:1.0,
    iridescenceIOR:1.55,iridescenceThicknessRange:[130,430],side:T.DoubleSide,
    transparent:true,opacity:.23,depthWrite:false
  });
  // Two-over-two twill. UVs stay with the wing as it bends into its end plate.
  const weaveMap=canvasTexture(128,128,c=>{
    c.fillStyle='#171b20';c.fillRect(0,0,128,128);
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      c.save();c.translate(8+i*16,8+j*16);
      const weft=((i+j)%4)<2;
      if(weft)c.rotate(PI/2);
      for(let stripe=0;stripe<16;stripe++){
        const v=(weft?40:19)+Math.round(10*sin(stripe*PI/15)+(stripe%3)*3);
        c.fillStyle='rgb('+v+','+(v+3)+','+(v+8)+')';c.fillRect(stripe-8,-8,1,16);
      }
      c.restore();
    }
  });
  weaveMap.wrapS=weaveMap.wrapT=T.RepeatWrapping;
  const twill=body(0xd1d4d8,.43,.46,{map:weaveMap});
  const blend=(a,b,t)=>a+(b-a)*t;
  for(const s of [1,-1]) {
    const side=s===1?'L':'R', wing='wing'+side,mirror='mirror'+side;
    const edge=pts=>{const nodes=pts.map(p=>P(p,s));return t=>spline(nodes,t)};
    const bridge=(id,m,a,b,n=20,k=2)=>grid(id,m,n,k,(u,v)=>a(u).lerp(b(u),v));
    const trimLine=(id,m,fn,w,n=24)=>{
      const path=new T.CatmullRomCurve3(Array.from({length:n+1},(_,i)=>fn(i/n)),false,'catmullrom',.48);
      add(id,new T.TubeGeometry(path,2*n,w,8),m);
    };
    const lip=z=>218.5-.049*(z-46)-.00040*(z-46)**2;
    const face=(z,y)=>116+.00089*z*z+.50*(217-y)+.0029*(217-y)**2+.00023*Math.max(0,z-155)**3;
    const front=(z,y,dx=0)=>P([face(z,y)+dx,y,z],s);
    const brow=(z,v)=>lip(z)-5.15-v*(5.72-2.24*((z-113)/70)**2)-5*Math.max(0,1-z/65);
    const high=z=>186-14*(z/195)**2;
    const peak=z=>z<34?213.2-.06*z:blend(211.16,218.5,(z-34)/12);
    const mat=s>0?nosePaint:red;
    const uvNose=p=>[(p.z+54)/256,1-(490-p.y/2.72-97)/128];
    // Partition the red skin at the running-light slot. The lens never
    // depends on an opaque tube cutting through the painted panel.
    const sections=[[0,34,6],[34,46,3],[46,81,7],[81,181,20],[181,195,4]];
    for(const [a,b,n] of sections){
      const strip=(f,g,k)=>grid('nose',red,n,k,(u,v)=>{
        const z=blend(a,b,u);
        return front(z,blend(f(z),g(z),v));
      });
      strip(b<=46?peak:lip,z=>brow(z,0),3);
      if(a!==81)strip(z=>brow(z,0),z=>brow(z,1),2);
    }

    const upper=[
      edge([[154,168,0],[158,166,40],[166,162,77],[177,156,109],[189,151,142],[196,151,164]]),
      edge([[166,157,0],[168,156,33],[174,154,61],[183,150,87],[193,144,110],[203,139,145]])
    ];
    const fairing=(u,v)=>{
      const z=195*u,h=high(z),a=front(z,brow(z,1)),b=front(z,h),c=upper[0](u),d=upper[1](u);
      const p=spline([a,b,c,d],v,.50);
      // Two shallow pressed creases converge on the centre intake.
      const l=abs(p.z);
      p.x+=sin(PI*v)*(.85*exp(-(((l-117)/42)**2))+3.55*exp(-(((l-40-49*v)/8)**2)));
      return p;
    };
    grid('nose',mat,60,24,fairing,uvNose);
    // The screen and both mounting rails follow the same lower and side edges.
    const base=u=>upper[1](u*.8);
    const windCurves=[
      edge([[179,131,0],[185,133,49],[199,135,89],[211,130,118]]),
      edge([[200,102,0],[207,105,54],[220,109,97],[233,115,125]]),
      edge([[227,78,0],[235,82,54],[244,91,99],[254,103,130]])
    ];
    const wind=(u,v)=>spline([base(u),...windCurves.map(fn=>fn(u))],v);
    // Rolled polycarbonate edge, outer edge seal and a raised anti-glare shroud.
    const glassFace=(u,v)=>wind(.963*u,.035+.965*v);
    grid('screen',smoked,48,18,glassFace);
    grid('screen',shieldFilm,48,20,(u,v)=>glassFace(u,v).add(V(1.1,-.86,-.29*s*u)));
    trimLine('screen',edgeTint,u=>glassFace(u*.983,1).add(V(.66,-.54,0)),1.24);
    trimLine('screen',edgeTint,v=>glassFace(1,v).add(V(.95,-.8,-1.14*s)),.81);
    trimLine('screen',glass,u=>glassFace(u,0).add(V(.85,-.97,0)),.82);
    grid('nose',rubber,48,2,(u,v)=>wind(.963*u,.035*v));
    grid('nose',rubber,2,2,(u,v)=>wind(.963+.037*u,.035*v));
    grid('nose',rubber,2,18,(u,v)=>wind(.963+.037*u,.035+.965*v));
    loft('nose',carbon,s,[
      [[171,158,0],[176,157,47],[184,153,72],[198,151,98]],
      [[178,145,0],[182,145,48],[189,146,72],[196,151,93]],
      [[186,134,0],[188,136,48],[191,141,75],[196,151,90]],
      [[195,131,0],[195,133,53],[196,141,75],[197,151,88]]
    ],6,5).name='nose.inner';
    tube('nose',seam,s,2,[[195,131,0],[195,133,53],[196,141,75],[197,151,88]],10);
    const outRail=edge([[203,139,145],[222,130,151],[243,119,156],[261,107,151]]);
    const crown=(u,v)=>{
      const q=upper[1](.8+u*.2).sub(base(1).lerp(upper[1](1),u));
      return wind(1,v).lerp(outRail(v),u).addScaledVector(q,1-v);
    };
    grid('nose',red,8,18,crown);
    const railReturn=edge([[211,149,150],[233,134,152],[256,121,150],[266,112,141]]);
    bridge('nose',red,outRail,railReturn,18,3);
    bridge('nose',carbon,railReturn,v=>wind(1,v).add(V(8,-6,0)),18,4).name='nose.liner'+side;
    bridge('nose',red,t=>crown(t,1),t=>wind(1,1).add(V(8,-6,0)).lerp(railReturn(1),t),8,2);
    for(const v of [.35,.61,.89])fastener('nose',crown(.44,v),V(-.42,.45,.79*s).normalize(),.68,'nose.screenBolts');
    loft('nose',carbon,s,[
      [[167,158,0],[177,155,66],[194,146,111],[206,140,142]],
      [[179,160,0],[191,158,63],[208,151,110],[214,144,141]],
      [[192,163,0],[201,162,62],[208,150,107],[223,148,141]]
    ]).name='nose.inner';

    // Recessed, ribbed running lights. Each rim gets an inner return as
    // well as a face so that it has thickness when the light is removed.
    function frameBand(id,m,fn,a,b,depthA,depthB,n=28,k=6){
      const aspect=fn===running ? .20 : 1;
      const inner=(u,v)=>fn(blend(b*aspect,1-b*aspect,u),blend(b,1-b,v),depthB);
      const outer=(u,v)=>fn(blend(a*aspect,1-a*aspect,u),blend(a,1-a,v),depthA);
      for(const j of [0,1]){
        bridge(id,m,t=>outer(t,j),t=>inner(t,j),n);
        bridge(id,m,t=>outer(j,t),t=>inner(j,t),k);
      }
    }
    const running=(u,v,dx)=>{
      const z=81+100*u;
      return front(z,brow(z,v),dx);
    };
    frameBand('nose',darkRed,running,0,0,0,1.7);
    // Black perimeter with a tapered optical insert. Vertical prisms catch the
    // studio light independently of the sapphire-tinted protective cover.
    frameBand('headlamp',black,running,.004,.13,.42,.28);
    frameBand('headlamp',seam,running,.13,.198,.28,.74);
    const drl=(u,v,x=0)=>running(.04+.89*u+.029*v+.018*(2*v-1)**2*(1-2*u),.20+.6*v,x);
    grid('headlamp',guide,38,5,(u,v)=>drl(u,v,.64-.20*sin(v*PI)));
    for(let j=1;j<42;j++){
      const u=j/42;
      bridge('headlamp',j%2?glass:chromeLamp,v=>drl(u-.004,v,.56-.20*sin(v*PI)),v=>drl(u+.006,v,.63-.20*sin(v*PI)),4,1);
    }
    grid('headlamp',lampCover,36,6,(u,v)=>drl(u,v,.29-.17*sin(PI*v)));
    trimLine('headlamp',chromeLamp,u=>drl(u,.08,.14),.51);
    trimLine('headlamp',black,u=>drl(u,.90,.33),.66);
    frameBand('headlamp',seam,running,.004,.004,.42,8);
    grid('headlamp',seam,28,3,(u,v)=>running(.0008+.9984*u,.004+.992*v,8));
    // Lens surround, optical reflector, trim and sealed rear housing. Draw
    // the lower return in front of the projector, open at the centre duct.
    const lower=edge([[127,237,65],[133,238,91],[139,236,118],[145,229,144],[149,217,165],[152,207,178]]);
    const aperture=(u,v,dx=0)=>{
      const z=46+135*u;
      return front(z,lip(z)).lerp(lower(u),v).add(V(dx*2.72,0,0));
    };
    frameBand('nose',black,aperture,0,.039,0,.44);
    frameBand('nose',rubber,aperture,.039,.039,.44,3.6);
    frameBand('headlamp',seam,aperture,.041,.087,1.16,.97);
    frameBand('headlamp',carbon,aperture,.087,.132,.97,2.74);
    frameBand('headlamp',black,aperture,.132,.173,2.74,6.3);
    grid('headlamp',lampCover,40,12,(u,v)=>aperture(.088+.824*u,.088+.824*v,.97-.73*sin(PI*u)*sin(PI*v)));
    grid('headlamp',black,24,5,(u,v)=>aperture(.173+.654*u,.173+.654*v,6.3));
    frameBand('headlamp',rubber,aperture,.041,.041,1.16,16);
    frameBand('headlamp',carbon,aperture,.041,.12,16,21);
    grid('headlamp',seam,28,6,(u,v)=>aperture(.12+.76*u,.12+.76*v,21));
    // A faceted bowl follows the clipped trapezoid of the mask. Each stop
    // below is given as (fraction across opening, fraction down opening).
    const profile=[[.145,.17],[.19,.126],[.305,.126],[.474,.132],[.65,.131],[.767,.119],
      [.799,.157],[.777,.30],[.718,.509],[.634,.68],[.557,.75],[.44,.772],[.281,.776],
      [.208,.726],[.175,.63],[.153,.46],[.143,.265],[.145,.17]];
    const bowl=(u,r,dx)=>{
      const i=Math.min(16,Math.floor(u*17)),f=u*17-i;
      const [a,b]=profile[i],[c,d]=profile[i+1];
      return aperture(blend(.45,blend(a,c,f),r),blend(.345,blend(b,d,f),r),dx);
    };
    const inset=(a,b,x,y,m)=>bridge('headlamp',m,t=>bowl(t,a,x),t=>bowl(t,b,y),34,1);
    inset(1,.968,2.4,1.66,chromeLamp);
    inset(.968,.924,1.66,1.79,glass);
    inset(.924,.86,1.79,2.5,chromeLamp);
    inset(.86,.784,2.5,3.31,tight);
    inset(.784,.56,3.31,5.29,reflector);
    inset(.56,.422,5.29,5.82,reflector);
    inset(.422,.315,5.82,5.92,black);
    inset(.315,.285,5.92,5.41,chromeLamp);
    inset(.285,.005,5.41,4.42,lensCore);
    for(const j of [2,4,7,8,9,10,11,13,15])trimLine('headlamp',glass,t=>bowl(j/17,.43+.35*t,5.79-2.55*t),.28,2);
    // Transparent inner lens and an upper cutoff edge over the mirror bowl.
    grid('headlamp',lampCover,34,8,(u,v)=>bowl(u,.004+.926*v,1.38-.16*cos(v*PI)));
    trimLine('headlamp',chromeLamp,u=>bowl((6.8+8.15*u)/17,.872,2.06),.79,24);
    trimLine('headlamp',guide,u=>bowl((7.5+6.1*u)/17,.983,1.65),.54,24);
    trimLine('headlamp',tight,u=>bowl((.92+4.4*u)/17,1.0,1.45),1.26,15);
    for(let j=1;j<9;j++)trimLine('headlamp',tight,t=>aperture(.783+.013*j-.026*t,.227+.44*t,2.92),.48,4);
    // Two folded brackets carry the strip over the reflector housing.
    for(const u of [.125,.755]){
      const top=t=>running(u+t*.115,.46,7.9);
      const fold=t=>top(t).add(V(30,0,0));
      bridge('headlamp',carbon,top,fold,4);
      bridge('headlamp',seam,fold,t=>aperture(.21+u*.73+t*.08,.12,14),4);
    }

    // Molded driver covers, heat sinks and the shared steel support.
    const boltAxis=V(1,0,0),hub=aperture(.335,.51,21);
    const headBlock=(name,c,w,h,l,m)=>{
      const block=add('headlamp',new T.BoxGeometry(w,h,l),m);
      block.name=name;block.position.copy(c);return block;
    };
    disk('headlamp',seam,hub,boltAxis,21.2,25,32,24.5);
    disk('headlamp',heatsink,hub.clone().add(V(12,0,0)),boltAxis,19.5,4,32);
    for(let j=-3;j<=3;j++){
      const h=2*Math.sqrt(371-j*j*29);
      headBlock('headlamp.heatSink',hub.clone().add(V(18,1,s*j*5.3)),10,h,1.61,heatsink);
    }
    const seated=aperture(.19,.84,21);
    disk('headlamp',tight,seated,boltAxis,7.6,11,20);
    fastener('headlamp',seated.clone().addScaledVector(boltAxis,6),boltAxis,.72);
    for(const [a,b] of [[.53,.69],[.67,.32],[.22,.26]]){
      const at=aperture(a,b,21);
      disk('headlamp',heatsink,at,boltAxis,5.3,7,16);
      fastener('headlamp',at.clone().addScaledVector(boltAxis,4),boltAxis,.51);
    }
    for(let j=0;j<=1;j++){
      const y=j?215:202;
      headBlock('headlamp.bridge',P([171,y,31],s),7,5,62,heatsink);
    }
    headBlock('headlamp.bridge',P([171,209,62],s),8,43,6,carbon);
    headBlock('headlamp.bridge',P([156,209,62],s),83,19,7,carbon);
    // Seat each case on the crossmember with a folded gusset and through-bolt.
    const ear=aperture(.17,.23,18);
    const tab=P([155,209,62],s);
    const brace=end=>{
      const vector=end.clone().sub(ear);
      const o=headBlock('headlamp.gusset',ear.clone().lerp(end,.5),vector.length()+2,10,6.8,heatsink);
      o.quaternion.setFromUnitVectors(boltAxis,vector.normalize());
    };
    brace(tab);
    const at=tab.clone().add(V(0,0,4*s));
    fastener('headlamp',at,V(0,0,s),.69);
    headBlock('headlamp.crossWire',P([170,209,32],s),4,4,64,rubber);
    const topMount=running(.14,.64,10);
    disk('headlamp',carbon,topMount,boltAxis,9.3,13,24);
    fastener('headlamp',topMount.clone().add(V(7,0,0)),boltAxis,.68,'headlamp.topBolt'+side);
    tube('headlamp',tight,s,7.8,[[159,221,102],[175,224,104],[188,219,96],[193,209,92]]);
    tube('headlamp',rubber,s,4.6,[[192,209,92],[196,212,87],[204,207,91],[215,198,92],[217,186,94]]);
    headBlock('headlamp.connector',P([217,186,94],s),14,20,14,heatsink);
    headBlock('headlamp.latch',P([217,186,101],s),8,12,4,black);
    for(let j=0;j<3;j++)disk('headlamp',rubber,P([180+1.45*j,223.6-.48*j,102-j],s),V(.93,.30,-.20*s).normalize(),9.5,2.6,18);
    tube('headlamp',rubber,s,7.2,[[153,227,93],[169,224,116],[180,223,118]]);
    fastener('headlamp',P([180,223,122],s),V(0,0,s),.9,'headlamp.sideBolt'+side);

    // Deep, tapered centre aperture. Its inner walls remain with the mask.
    const roof=u=>front(46*u,peak(46*u));
    const floor=u=>P([120,244,65*u],s);
    const port=v=>aperture(0,v);
    const lining=v=>floor(1).lerp(lower(0),v);
    const innerRoof=u=>P([166,211,41*u],s),innerFloor=u=>P([166,239,47*u],s);
    for(const [a,b,n] of [[0,34,6],[34,46,3]]){
      const scale=t=>blend(a,b,t)/46;
      bridge('nose',black,t=>roof(scale(t)),t=>innerRoof(scale(t)),n,5).name='nose.inner';
    }
    bridge('nose',rubber,floor,innerFloor,16,5).name='nose.inner';
    bridge('nose',seam,port,v=>innerRoof(1).lerp(innerFloor(1),v),10,6).name='nose.inner';
    bridge('nose',black,lining,v=>innerFloor(1),10,4).name='nose.inner';
    const throat=body(0x030407,.09,.86);
    bridge('nose',throat,innerRoof,innerFloor,12,4);
    for(let i=0;i<7;i++)trimLine('nose',black,v=>innerRoof(i/7).lerp(innerFloor(i/7),v).add(V(-2,0,0)),1.15,2);
    for(let i=1;i<9;i++)trimLine('nose',black,u=>innerRoof(u).lerp(innerFloor(u),i/9).add(V(-2,0,0)),1,2);

    const chin=edge([[120,244,65],[123,244,90],[134,243,119],[142,239,138],[151,229,169],[159,216,186]]);
    bridge('nose',black,lower,chin,28,4);
    const shoulderTip=u=>u<.25?front(195,blend(lip(195),brow(195,1),4*u)):fairing(1,(u-.25)*4/9);
    const cheek=edge([[159,216,186],[167,201,207],[171,190,208],[179,181,211],[187,172,202]]);
    const corner=u=>front(blend(181,195,u),lip(blend(181,195,u)));
    const cheekLip=v=>corner(1).lerp(cheek(0),v);
    bridge('nose',red,corner,u=>lower(1).lerp(cheek(0),u),5,3);
    const cowl=edge([[181,225,177],[198,216,185],[206,208,204],[198,192,202],[187,172,202]]);
    const rearward=edge([[191,219,180],[214,212,190],[249,209,211],[209,194,177],[196,175,172]]);
    bridge('nose',red,cheek,cowl,16,7);
    bridge('nose',red,cowl,rearward,16,5);
    const liner=edge([[192,220,173],[214,216,179],[249,212,198],[210,195,172],[197,176,169]]);
    bridge('nose',seam,rearward,liner,16,3).name='nose.inner';
    const outer=t=>t<.25?cheekLip(1-4*t):shoulderTip((t-.25)/.75);
    bridge('nose',red,outer,cheek,20,6);
    const cowlTop=t=>fairing(1,(1+2*t)/3);
    const upperRear=edge([[187,172,202],[195,158,180],[204,150,158],[211,149,150]]);
    bridge('nose',red,cowlTop,upperRear,9,4);
    bridge('nose',red,upperRear,edge([[196,175,172],[200,163,169],[207,155,155],[211,149,150]]),9,4);
    const border=t=>chin(.4+.6*t);
    const lowEnd=edge([[145,244,129],[148,241,143],[153,237,159],[163,231,174],[174,227,179],[181,225,177]]);
    const lowEdge=t=>t<.79?border(t/.79):cheek(0).lerp(cowl(0),(t-.79)/.21);
    bridge('nose',red,lowEdge,lowEnd,28,5);
    bridge('nose',seam,lowEnd,t=>lowEnd(t).add(V(5,-1,-14*s)),20,2);
    trimLine('nose',darkRed,lowEdge,1.1,28);
    const low=edge([[120,249,0],[125,249,96],[137,247,131],[162,242,145],[181,225,172]]);
    const topLip=t=>t<.30?floor(t/.30):t<.60?chin(.4*(t-.30)/.30):t<.67?border(0).lerp(lowEnd(0),(t-.6)/.07):lowEnd((t-.67)/.33);
    bridge('nose',carbon,topLip,low,52,3).name='nose.strip';
    bridge('nose',carbon,low,edge([[150,250,0],[158,250,75],[166,244,129],[174,231,159],[191,219,175]]),33,5).name='nose.strip';
    bridge('nose',seam,t=>lowEnd(.86*t),t=>low(.5+.34*t),24,3);
    // Broad lip, continuous bent end plate, return and two airfoil ribs.
    const wingCurves=[
      edge([[121,252,87],[124,248,152],[128,245,208],[141,245,270],[153,247,294],[159,250,298],
        [165,255,293],[182,267,279],[198,278,256],[210,286,238],[214,286,225]]),
      edge([[145,252,148],[147,246,167],[151,240,208],[164,239,266],[177,241,293],[184,242,298],
        [190,248,294],[201,260,280],[216,272,262],[228,280,242],[232,280,231]]),
      edge([[170,246,171],[172,237,182],[181,232,213],[189,231,266],[201,232,278],[205,236,280],
        [210,241,275],[221,254,264],[233,265,249],[241,274,231],[245,274,229]])
    ];
    const wingShape=(u,v)=>spline(wingCurves.map(fn=>fn(u)),v,.45);
    const clamp=x=>Math.max(0,Math.min(1,x));
    const foil=(u,v,h=0)=>{
      const p=wingShape(u,v);
      if(h){
        const du=wingShape(clamp(u+.001),v).sub(wingShape(clamp(u-.001),v));
        const dv=wingShape(u,clamp(v+.001)).sub(wingShape(u,clamp(v-.001)));
        const normal=du.cross(dv).normalize();
        p.addScaledVector(normal,-s*h*(2.6+1.54*sin(v*PI)));
      }
      return p;
    };
    grid(wing,twill,60,14,(u,v)=>foil(u,v),(p,u,v)=>[u*12,v*4]);
    grid(wing,carbon,60,14,(u,v)=>foil(u,v,1));
    for(const j of [0,1]){
      bridge(wing,tight,u=>foil(u,j),u=>foil(u,j,1),60);
      bridge(wing,carbon,v=>foil(j,v),v=>foil(j,v,1),14);
    }
    trimLine(wing,carbon,u=>foil(u,0,.47),1.69,42);
    const rootSeat=t=>{
      const p=low(.24+.58*t).add(V(0,-.45,0));
      const x=p.x/2.72+420,y=490-p.y/2.72;
      const clearance=shellDepth(x,y,s)+1.6;
      if(x>148)p.z=s*Math.max(clearance,abs(p.z));
      return p;
    };
    bridge(wing,carbon,v=>foil(0,v),rootSeat,24,3);
    for(let j=0;j<2;j++){
      const vane=(u,v,h=0)=>{
        const t=.084+.667*v,outer=foil(.635+.137*j,t,.78);
        const x=172+17*j+30*v,y=258+j*13-3*v;
        const inner=P([x,y,shellDepth(x,y,s)+1.88],s);
        return inner.lerp(outer,u).add(V(0,(1.62+1.61*h)*sin(PI*v)+1.16*h,0));
      };
      grid(wing,twill,16,8,(u,v)=>vane(u,v,1),(p,u,v)=>[4*u,2*v]);
      grid(wing,carbon,16,8,vane);
      bridge(wing,carbon,v=>vane(0,v),v=>vane(0,v,1),8);
      for(const a of [0,1])bridge(wing,tight,u=>vane(u,a),u=>vane(u,a,1),16);
      trimLine(wing,tight,u=>vane(u,0,.5),.96,12);
    }
    // A folded lower tab returns the tip to the side panel.
    const foot=(v,h)=>{
      const x=219+24*v,y=287-12*v-1.6*h;
      return P([x,y,shellDepth(x,y,s)+1.02],s);
    };
    bridge(wing,tight,v=>foil(1,v),v=>foot(v,0),16,4).name=wing+'.trim';
    bridge(wing,carbon,v=>foil(1,v,1),v=>foot(v,1),16,4).name=wing+'.trim';
    bridge(wing,seam,v=>foot(v,0),v=>foot(v,1),16,2).name=wing+'.trim';
    for(const j of [0,1])bridge(wing,carbon,t=>foil(1,j,t),t=>foot(j,t),3).name=wing+'.trim';
    for(const v of [.21,.78]){
      const stud=foot(v,1).add(V(0,3.2,4.8*s));
      disk(wing,seam,stud,V(0,0,s),4.3,8,18);
      fastener(wing,stud.add(V(0,0,s*4.3)),V(0,0,s),.46,wing+'.bolts');
    }
    // Flattened mirror stalk with a tapered rubber boot and a folding joint.
    const socket=P([204,148,150],s),out=V(-.24,.21,.94*s).normalize();
    const bearing=(distance,r,h,m)=>{
      const cap=disk(mirror,m,socket.clone().addScaledVector(out,distance),out,r,h,36);
      cap.scale.x=1.22;return cap;
    };
    bearing(1,18.9,5.4,rubber).name=mirror+'.pad';
    bearing(5,17.3,4.8,tight);
    bearing(7.5,16.4,2.8,black);
    const stalk=edge([[203,147,159],[202,143,168],[201,137,175],[200,132,187],[198,129,204],
      [196,126,234],[193.7,123,253],[192,122,267],[191,121,284]]);
    const stalkSizes=[[22,17.1],[19,16],[15.2,13],[12.2,10],[10.9,8.1],[10.4,7.1],[11.6,8],[14.2,9],[16,11]].map(([x,y])=>V(x,y,0));
    const arm=(u,v)=>{
      const p=stalk(u),r=spline(stalkSizes,u);
      const tangent=stalk(clamp(u+.001)).sub(stalk(clamp(u-.001))).normalize();
      const side=tangent.clone().cross(V(1,0,0)).normalize().multiplyScalar(s);
      const length=side.clone().cross(tangent).normalize().multiplyScalar(s);
      const a=2*PI*v;
      return p.addScaledVector(length,r.x*cos(a)).addScaledVector(side,r.y*sin(a)*(1-.21*cos(a)));
    };
    grid(mirror,seam,40,22,arm);
    trimLine(mirror,rubber,t=>arm(t,.01),.65,24);
    trimLine(mirror,tight,t=>arm(.065,t),.69,22);
    // Shared perimeter for the aerodynamic shell, gasket and recessed glass.
    // Each station holds height extrema, lateral position and fore-aft depth.
    const stations=[
      [254,123,126,194,198],[263,116,126.3,190,201],
      [288,108,126.6,183,205],[321,103,126.1,178,207],
      [359,99,123,177,204],[383,98,118,180,201],
      [395,99,113,184,198],[401,103,108,190,195]
    ];
    const shells=stations.map(([z,top,bottom,xf,xb])=>{
      const skew=z<310?8:z<369?6:3;
      return [P([xf,bottom,z-skew*.45],s),P([xf,top,z+skew*.55],s),P([xb,bottom,z-skew*.45],s)];
    });
    const shellCurves=[0,1,2].map(i=>shells.map(k=>k[i]));
    function shell(u,v,dx=0,back=false){
      const [a,b,c]=shellCurves.map(k=>spline(k,u));
      const p=a.clone().lerp(b,v);
      const f=sin(PI*u)**.53,g=sin(PI*v)**.7;
      const x=back?c.x+1.4*g*f:a.x-8.66*f*g;
      p.x=x+dx;return p;
    }
    const shellF=(u,v)=>shell(u,v);
    const shellR=(u,v)=>shell(u,v,0,true);
    grid(mirror,vinyl,42,16,shellF);
    for(const j of [0,1]){
      bridge(mirror,seam,u=>shellF(u,j),u=>shellR(u,j),42,5);
      bridge(mirror,seam,v=>shellF(j,v),v=>shellR(j,v),16,4);
      trimLine(mirror,black,u=>shellR(u,j),1.36,35);
      trimLine(mirror,black,v=>shellR(j,v),1.3,12);
    }
    const mirrorPoint=(u,v,inset=0,dx=0)=>{
      const t=2*v-1;
      const a=.175+.07*inset+.05*t*t,b=.951-.032*inset-.03*t*t;
      return shell(blend(a,b,u),blend(.055+.062*inset,.947-.062*inset,v),dx,true);
    };
    for(const j of [0,1]){
      bridge(mirror,black,u=>shellR(u,j),u=>mirrorPoint(u,j),40,4);
      bridge(mirror,black,v=>shellR(j,v),v=>mirrorPoint(j,v),16,4);
      bridge(mirror,tight,u=>mirrorPoint(u,j),u=>mirrorPoint(u,j,1,-2.4),40,2);
      bridge(mirror,tight,v=>mirrorPoint(j,v),v=>mirrorPoint(j,v,1,-2.4),16,2);
      trimLine(mirror,rubber,u=>mirrorPoint(u,j),1.53,26);
      trimLine(mirror,rubber,v=>mirrorPoint(j,v),1.53,12);
    }
    const mirrorGlass=body(0xc4d0de,.73,.083,{envMapIntensity:1.54});
    grid(mirror,mirrorGlass,36,14,(u,v)=>mirrorPoint(u,v,1,-2.4));
    // The swept white indicator has a prismatic lens over separate reflector cups.
    const signal=(u,v,d=0)=>{
      const height=(.024+.24*sin(PI*u)**.76)*(.40+1.12*u);
      const mid=.232+.305*u;
      return shell(.274+.598*u,mid+height*(2*v-1),-1.0-d);
    };
    grid(mirror,black,36,8,signal);
    for(const j of [0,1]){
      bridge(mirror,black,u=>signal(u,j,-1.1),u=>signal(u,j,.02),36);
      trimLine(mirror,seam,u=>signal(u,j,.27),1.6,36);
      trimLine(mirror,chromeLamp,u=>signal(u,.066+.868*j,.78),.62,24);
    }
    const insert=(u,v,d)=>signal(.029+.938*u,.075+.85*v,d);
    grid(mirror,turn,34,5,(u,v)=>insert(u,v,.47));
    for(let j=0;j<7;j++){
      const lamp=(u,v)=>insert((j+u)/7,v,.58+.96*sin(u*PI)*sin(v*PI));
      grid(mirror,reflector,5,5,lamp);
      trimLine(mirror,crystal,t=>lamp(.5,.31+.38*t),.83,4);
    }
    for(let j=0;j<23;j++)trimLine(mirror,turn,t=>insert(.015+.043*j,t,1.18+.27*sin(PI*t)),.38,3);
    grid(mirror,lampCover,36,10,(u,v)=>insert(u,v,.86+2.94*sin(PI*v)*sin(PI*u)));
    const signalEdge=u=>signal(.09+.81*u,.82,.92);
    trimLine(mirror,crystal,signalEdge,.69,26);
  }
  // The front and rear mounts, fuel pump flange and filler follow plate 7309.
  // The crown and knee recess share a seam with the separate lower trim.
  function label(s) {
    return enamel(0xffffff,canvasTexture(1536,768,c=>{
      c.scale(6,6);c.translate(-270,-122);
      c.fillStyle='#e40c20';c.fillRect(270,122,256,128);
      c.translate(367,156.7);c.rotate(-.155);c.transform(.057*s,0,-.011*s,.052,0,0);
      c.fillStyle='#13171b';
      const word=new Path2D('M-483 -54H-343V-49L-430 32H-343V55H-485V50L-395 -32H-483Z M-329 -54H-295L-244 -5L-193 -54H-160L-216 0L-160 55H-193L-244 5L-295 55H-329L-272 0Z M-138 55V-54H-121L-60 15L1 -54H18V55H-5V-14L-60 48L-115 -14V55Z M204 -54H326V-31H277V55H253V-31H204Z');
      c.fill(word);
      for(const x of [117,413]){
        c.beginPath();c.ellipse(x,0,71.5,56.5,0,0,2*PI);
        c.ellipse(x,0,47.7,33,0,0,2*PI);c.fill('evenodd');
      }
    }));
  }
  // 7307. The opening around the inclined ignition switch turns out
  // into the two wings of the painted tank cover, ending at the front bolts.
  for(const s of [1,-1]){
    const inner=(u,r)=>V(-281-0.883*r*cos(PI*u),928+.469*r*cos(PI*u),s*r*sin(PI*u));
    const shoulder=[[-325,931,0],[-323,917,55],[-302,895,109],[-271,868,132],
      [-250,836,158],[-237,867,161],[-224,910,136],[-213,932,78],[-211,934,0]]
      .map(([x,y,z])=>V(x,y,s*z));
    grid('tank',red,56,18,(u,v)=>spline([inner(u,32),inner(u,36),
      inner(u,40).lerp(spline(shoulder,u),.53).add(V(-12*sin(u*PI),7,0)),spline(shoulder,u)],v)).name='tank.frontCover';
    grid('tank',darkRed,56,3,(u,v)=>inner(u,32).add(V(-3*v,-6*v,0))).name='tank.frontCover';
  }
  // Station x, crown y, shoulder y/width, flange y/width and base y.
  // Leave room for the air cleaner lid across the underside of the tank.
  const tankSections=[
    [310,166,173,46,178,40,179],[314,162,172,92,179,74,182],
    [321,155,171,127,180,104,186],[334,148,169,159,182,134,191],
    [350,142,167,182,184,156,196],[365,139,164,195,187,167,200],
    [382,136.5,161,203,191,175,205],[397,136,160,207,195,178,209],
    [412,137.5,161,205,199,176,212],[426,141,164,198,203,170,214],
    [439,145,169,186,207,159,214],[451,151,177,168,210,146,215],
    [463,160,186,145,213,128,216],[474,174,195,122,215,110,219],
    [481,185,201,109,216,99,220],[485,193,205,97,215,87,219],
    [487,199,207,84,214,76,217]
  ];
  const uvTank=p=>[(p.x/2.72+420-270)/256,1-(490-p.y/2.72-122)/128];
  const cap=P([390,137.25,0]),up=V(0,1,0),down=V(0,-1,0);
  for(const s of [1,-1]) {
    const rows=tankSections.map(([x,y,crease,w,lip,r,b])=>{
      const d=crease-y,h=lip-crease;
      return [[x,y,0],[x,y+.006*d,w*.18],[x,y+.05*d,w*.4],[x,y+.19*d,w*.67],
        [x,y+.39*d,w*.835],[x,y+.68*d,w*.95],[x,crease-.12*d,w*.992],
        [x,crease,w],[x,crease+h*.12,w*.987],[x,crease+h*.38,r+(w-r)*.48],
        [x,lip-h*.28,r+1],[x,lip-1,r],[x,lip,r-2],[x,b-.8,r*.86],
        [x,b,r*.68],[x,b,r*.4],[x,b,0]];
    });
    // Smoothly press a flat, recessed seat into the crown for the cap.
    const skin=loft('tank',label(s),s,rows,5,6,uvTank).geometry;
    const p=skin.attributes.position;
    for(let i=0;i<p.count;i++){
      const r=Math.hypot(p.getX(i)-cap.x,p.getZ(i));
      if(r>=84||p.getY(i)<cap.y-55)continue;
      const t=T.MathUtils.smoothstep(r,54,84);
      p.setY(i,(cap.y-1.5)*(1-t)+p.getY(i)*t);
    }
    skin.computeVertexNormals();
    for(let i=0;i<p.count;i++)if(abs(p.getZ(i))<.01)skin.attributes.normal.setZ(i,0);
    for(const j of [0,rows.length-1]){
      const row=rows[j],dx=j===0?-1:.75;
      loft('tank',darkRed,s,[row,row.map(([x,y,z])=>[x+dx*.8,y,z*.83]),row.map(([x,y])=>[x+dx,y,0])],4,2);
    }
    tube('tank',darkRed,s,1.9,rows.map(r=>r[12]));
    tube('tank',rubber,s,2.6,rows.map(r=>[r[12][0],r[12][1]+1,r[12][2]]));
    // Front rubber saddles on the two upper frame rails.
    const shoe=P([323,185,111],s);
    disk('tank',rubber,shoe.clone().add(V(0,-16,0)),up,10,32);
    disk('tank',tight,shoe,up,11,3.4);
    disk('tank',darkRed,shoe.clone().add(V(0,10,-6*s)),up,11,20,24,9);
    fastener('tank',P([321,171,127.4],s),V(-.42,.03,.91*s).normalize(),.76,'tank.frontBolt'+(s>0?'L':'R'));
    // Two rear ears carry a transverse rubber-bushed pin, below the seat.
    const ear=P([483,226,28],s);
    loft('tank',tight,s,[
      [[475,217,25],[475,218,31],[487,217,31],[487,217,25],[475,217,25]],
      [[478,227,25],[478,227,31],[487,227,31],[487,227,25],[478,227,25]],
      [[481,230,25],[481,230,31],[485,230,31],[485,230,25],[481,230,25]]
    ],2,3);
    fastener('tank',ear.clone().add(V(0,0,4*s)),V(0,0,s),.86);
  }
  const lateral=V(0,0,1);
  disk('tank',rubber,P([483,226,0]),lateral,10,50,24).name='tank.bushing';
  disk('tank',silver,P([483,226,0]),lateral,5.75,65,24).name='tank.sleeve';
  const cradle=add('tank',new T.BoxGeometry(26,36,24),black);
  cradle.position.set(186,695,0);cradle.rotation.z=.42;
  // A recessed lock, hinge and perimeter fasteners in the filler ring.
  const atop=(x,y,z)=>cap.clone().add(V(x,y,z));
  for(const [m,r,h,y] of [[rubber,54,3.5,-.5],[tight,51,2,1.8],[silver,49,2.4,2.4],
     [black,34,1.5,3.4],[tight,31.5,2.8,4.7],[carbon,28.5,2.4,6.1],[silver,14,2,7.6]]){
    disk('tank',m,atop(0,y,0),up,r,h,64).name='tank.lock';
  }
  disk('tank',silver,atop(-30,5,0),lateral,3.8,24).name='tank.lock';
  for(const z of [-10,10])disk('tank',tight,atop(-30,5,z),lateral,4.2,5).name='tank.lock';
  const keyhole=add('tank',new T.BoxGeometry(15,1,3),rubber);
  keyhole.position.copy(atop(0,8.8,0));keyhole.name='tank.lock';
  for(let i=0;i<6;i++)fastener('tank',atop(42*cos(i*PI/3+PI/6),3.8,42*sin(i*PI/3+PI/6)),up,.53,'tank.lock');
  // Service flange and outlet ahead of the airbox. The hose stays with the rail.
  const pump=V(-165,779,0);
  const flange=add('tank',new T.CylinderGeometry(44,48,25,40),tight);
  flange.position.copy(pump).add(V(0,13,0));flange.name='tank.pump';
  disk('tank',rubber,pump,down,48,7,36).name='tank.pump';
  disk('tank',silver,pump.clone().add(V(0,-4,0)),down,45,5,36).name='tank.pump';
  disk('tank',tight,pump.clone().add(V(0,-9,0)),down,32,7,32).name='tank.pump';
  for(let i=0;i<6;i++)fastener('tank',pump.clone().add(V(39*cos(i*PI/3),-7,39*sin(i*PI/3))),down,.58,'tank.pumpBolts');
  disk('tank',black,V(-165,756,6),down,9,28).name='tank.pump';
  disk('tank',tight,V(-165,743,25),lateral,8,54).name='tank.pump';
  for(const z of [25,44])disk('tank',silver,V(-165,743,z),lateral,9.5,6).name='tank.pump';
  const socket=add('tank',new T.BoxGeometry(15,14,16),black);
  socket.position.set(-149,760,-15);socket.name='tank.pump';
  // Sculpt the underside around the terminals, ECU and upper seat rails.
  // The vinyl rolls over the base and terminates in a separate welt.
  const hide=canvasTexture(512,512,c=>{
    c.fillStyle='#262a30';c.fillRect(0,0,512,512);
    // Deterministic pebble grain and micro perforations on the seat surface.
    let seed=7919;
    const next=()=>{seed=seed*48271%2147483647;return seed/2147483647};
    for(let i=0;i<33000;i++){
      c.fillStyle=next()<.5?'#333741':'#1b1e25';c.fillRect(next()*512,next()*512,1+next()*2,1.8);
    }
    for(let j=0;j<64;j++)for(let i=0;i<64;i++){
      const x=8*i+(j%2)*4,y=8*j;
      c.fillStyle='#101217';c.fillRect(x,y,1.8,1.8);
      c.fillStyle='#40434b';c.fillRect(x,y+2,1.8,.65);
    }
  });
  hide.wrapS=hide.wrapT=T.RepeatWrapping;
  const leather=body(0xdddddd,.04,.68,{map:hide,bumpMap:hide,bumpScale:.34});
  const thread=body(0x71747b,.08,.59);
  const seats=[
    ['saddle',[
      [488.5,202,213,78,211],[491,197,212,88,207],[495,194,211,98,205],
      [501,192.4,216,108,203.5],[512,192.5,219,116,202.5],[523,193,218,123,204],
      [535,192.5,215,126,207],[547,191,211,130,203],[555,189,210,133,201],
      [565,186,207,134,199],[575,182,204,134,197],[586,177,200,132,192],
      [598,171,193,129,185],[603,168,187,125,182],[605,169,184,117,181]
    ]],
    ['pillion',[
      [606,169,183,106,180],[614,149,165,121,162],[623,132,154,124,150],
      [637,124,142,116,140],[659,121,134,106,132],[685,118,129,94,127],
      [708,115,123,72,121],[713,116,120,54,119]
    ]]
  ];
  for(const [id,sections] of seats)for(const s of [1,-1]) {
    const rows=sections.map(([x,y,b,z,floor])=>{
      const d=b-y,l=id==='saddle'?Math.min(z-6,Math.max(88,z*.89)):z*.77;
      return [[x,y,0],[x,y+d*.01,z*.44],[x,y+d*.05,z*.73],[x,y+d*.12,z*.87],
       [x,y+d*.25,z*.96],[x,y+d*.42,z],[x,y+d*.73,z*.997],[x,b-.75,z*.977],
       [x,b,z*.954],[x,b-.5,z*.93],[x,floor+.3,l],[x,floor,Math.max(20,l-9)],
       [x,floor,0]];
    });
    const pad=loft(id,leather,s,rows,5,5,(p,u)=>[(p.z+s*169*u)/127,(p.x-p.y*.22)/127]).geometry;
    const pos=pad.attributes.position;
    for(let i=0;i<pos.count;i++)if(abs(pos.getZ(i))<.01)pad.attributes.normal.setZ(i,0);
    for(const j of [0,rows.length-1]){
      const row=rows[j],dx=j===0?-.15:.15;
      loft(id,rubber,s,[row,row.map(([x,y])=>[x+dx,y,0])],3,1);
    }
    tube(id,piping,s,1.15,rows.map(r=>r[4]),8);
    tube(id,rubber,s,1.8,rows.map(r=>r[8]),8);
    // Stitching along the outer roll follows the same smooth curve as the skin.
    const stitch=rows.map(row=>P(row[4],s)),pts=[],ix=[];
    const count=id==='saddle'?53:45;
    for(let i=0;i<count;i++){
      const a=spline(stitch,i/count),b=spline(stitch,(i+.65)/count),k=pts.length;
      for(const p of [a,b])pts.push(p.clone().add(V(0,.1,1.14*s)),p.clone().add(V(0,.85,.85*s)));
      ix.push(k,k+1,k+2,k+2,k+1,k+3);
    }
    makeMesh(id,thread,pts,ix);
    if(id==='pillion'){
      // Wrap the strap around the changing section, including a folded
      // return at each edge, so it follows the raised shoulder under tension.
      const band=dx=>rows[4].slice(0,9).map(([x,y,z],j)=>{
        const nb=rows[dx>0?5:3][j],f=dx/(nb[0]-x);
        return [x+dx,y+(nb[1]-y)*f-.82,z+(nb[2]-z)*f+1.75*j/8];
      });
      const bandRows=[-4.8,-4.5,-3.9,0,3.9,4.5,4.8].map(band);
      loft(id,carbon,s,bandRows,5,2).name='pillion.strap';
      for(const dx of [-4.45,4.45])tube(id,piping,s,.97,band(dx)).name='pillion.strap';
      for(const dx of [-3.65,3.65])tube(id,tight,s,.38,band(dx)).name='pillion.strap';
      disk(id,rubber,P([662,141.8,77],s),V(0,-1,0),10,65,16);
    }else{
      for(const [x,y,z,h] of [[539,211,106,25.6],[579,197,97,14.4]])disk(id,rubber,P([x,y,z],s),up,7,h,16);
    }
  }
  // The badge sits on the upper facet of the panel, not on the horizontal
  // plane of the seat. Project the lettering onto the same skin as the paint.
  function tailPaint(s) {
    const texture=canvasTexture(2048,1280,c=>{
      c.fillStyle='#'+red.color.getHexString();c.fillRect(0,0,2048,1280);
      c.scale(2048/176,1280/110);c.translate(-560,-110);
      c.translate(656.4,140.4);c.rotate(-.265);c.transform(s*.047,0,-s*.007,.043,0,0);
      c.fillStyle='#141922';
      const strokes=[
       'M0 0H91V17L31 63H91V80H0V63L59 17H0Z',
       'M0 0H26L46 26L65 0H91L58 40L91 80H65L46 54L26 80H0L33 40Z',
       'M0 0H87V16H19V31H76L87 42V69L76 80H0V64H68V47H0Z',
       'M12 0H75L87 12V68L75 80H12L0 68V12ZM20 16V64H67V16Z',
       'M12 0H75L87 12V68L75 80H12L0 68V12ZM20 16V64H67V16Z',
       'M12 0H87V16H20V64H68V49H39V33H87V80H12L0 68V12Z',
       'M11 0H87V16H19V31H76L87 42V69L76 80H0V64H68V47H11L0 36V11Z'
      ];
      c.translate(-337,-40);
      for(const path of strokes){c.fill(new Path2D(path),'evenodd');c.translate(97,0)}
    });
    return enamel(0xffffff,texture);
  }
  for(const s of [1,-1]) {
    const tail='tail'+(s>0?'L':'R');
    // Shoulder, chine and undercut, measured in the side photograph. The
    // seam at the seat and the tip are rolled back into the removable cowl.
    const stations=[
      [568,211,214,145,141,142],[579,206.6,214,149,141,139],[589,202,210,152,141,136],
      [599,195,206,155,140,132],[605,185,203,157,142.5,130],[615,165,199,159,137,127],
      [624,149,195,160,132,122],[631,139.6,192,158,127,118],[637,137,189,154,123,115],
      [650,133.8,180,149,116,109],[660,131,171,143,111,104],[680,125,155,135,105,102],
      [696,121,142,128,106,110],[716,117,131,117,110,108],[727,114.5,122,111,104,107],
      [729,114.3,118.7,110,104,107]
    ];
    const rows=stations.map(([x,y,b,z,a,r])=>{
      const d=b-y,h=Math.min(.53*d,5+d*.22);
      return [[x,y+1.1,a-.6],[x,y-.25,a+1],[x,y,z*.93+.07*a],
        [x,y+.1*h,z*.974],[x,y+.42*h,z*.988],[x,y+.92*h,z-.23],[x,y+h,z],
        [x,y+h+.07*(d-h),z-.3],[x,y+h+.53*(d-h),r+.55*(z-r)],
        [x,b-.1*(d-h),r+.07*(z-r)],[x,b,r],[x,b+.34,r-1.2],[x,b+.25,r-2.5]];
    });
    const edge=r=>rows.map(row=>row[r]);
    loft(tail,tailPaint(s),s,rows,3,4,p=>[(p.x/2.72-140)/176,(p.y/2.72-270)/110]).name='tailPaint';
    tube(tail,seam,s,1.65,edge(0));
    tube(tail,darkRed,s,1.2,edge(11));
    const inner=rows.map(row=>row.map(([x,y,z],i)=>[x,y+Math.max(0,1.03-i*.196),z-2.45]));
    loft(tail,darkRed,s,inner,3,4);
    for(const r of [0,12])loft(tail,darkRed,s,[edge(r),inner.map(row=>row[r])],4,1);
    for(const j of [0,rows.length-1])loft(tail,darkRed,s,[rows[j],inner[j]],3,1);
    const garnish=stations.map(([x,y,b,z,a,r])=>{
      const h=Math.max(0,Math.min(1,(b-y)/20,(x-610)/20));
      return [[x,b-1.5*h,r-3.3],[x,b+1.1*h,r-3],[x,b+2*h,r-4],[x,b+3*h,r-4-9*h]];
    });
    loft(tail,carbon,s,garnish,3,3);
    tube(tail,rubber,s,1.5,garnish.map(row=>row[2]));
    // Pressed ribs, locating lugs and small shouldered fixing bosses. The
    // webs bridge the return and step down towards the dark inner cover.
    for(const i of [6,8,10,12]){
      const section=inner[i];
      loft(tail,seam,s,[-.64,.64].map(dx=>[3,6,8,9,10].map(k=>{
        const [x,y,z]=section[k];return [x+dx,y,z-(k===6?10:5)];
      })),3,1);
      const at=P(section[8],s);
      const dx=P(inner[i+1][8],s).sub(P(inner[i-1][8],s)),dy=P(section[9],s).sub(P(section[7],s));
      const n=dx.cross(dy).normalize().multiplyScalar(s);
      disk(tail,black,at.clone().addScaledVector(n,5),n,6.5,10,18,9);
      disk(tail,tight,at.clone().addScaledVector(n,10.3),n,4.6,1.3,12).name=tail+'.linerScrew'+i;
      disk(tail,seam,at.clone().addScaledVector(n,11),n,2.8,.7,10).name=tail+'.linerScrew'+i;
    }
    if(s>0){
      // Left side seat release. The cylinder is inclined with the panel.
      const c=P([626.6,187.1,127]),n=V(.125,-.43,.895).normalize();
      const at=k=>c.clone().addScaledVector(n,k);
      disk(tail,black,at(-1),n,13.6,5.4,32,15.1).name='tailL.lock';
      disk(tail,silver,at(2),n,12.1,1.8,32,13.5).name='tailL.lock';
      disk(tail,body(0x0e699f,.58,.21),at(3.5),n,10.7,1.9,32,12).name='tailL.lock';
      disk(tail,tight,at(4.4),n,7.8,1.2,28).name='tailL.lock';
      const slot=add(tail,new T.BoxGeometry(9,2.6,1),seam);
      slot.name='tailL.lock';
      slot.position.copy(at(5.2));slot.quaternion.setFromUnitVectors(V(0,0,1),n);slot.rotateZ(.48);
    }
  }

  // Black infill below the passenger seat conceals the lamp's mounting feet.
  for(const s of [-1,1]){
    const tail='tail'+(s>0?'L':'R');
    const liner=[
      [612,175,127,179,119],[627,149,130,156,111],[638,140,123,145,102],
      [655,134,114,139,98],[675,128,107,133,92],[693,124,106,130,80],
      [706,121,107,125,65],[716,119.4,107,122.6,50],[723,117.5,104,122,33]
    ].map(([x,y,a,b,r])=>[[x,y,a],[x,y+.4,a-3],[x,b,r+7],[x,b,r],[x,b+.85,r-3]]);
    loft(tail,carbon,s,liner,4,4).name=tail+'.liner';
    tube(tail,seam,s,1.7,liner.map(row=>row[3])).name=tail+'.liner';
  }
  // 7319 and 7320. The short cross-pieces seat beneath the pillion and
  // over the rear lamp, with their flanges at the two pairs of fasteners.
  const seatEdge=[[612,940,75,115],[629,949,74,112],[639,949,75,109],[646,950,79,104]];
  grid('tailL',vinyl,12,18,(u,v)=>spline(seatEdge.map(([x,y,a,b])=>
    V(x,y-3*(2*u-1)**2-5*Math.max(0,1-8*u),a+(b-a)*u)),v)).name='tailL.seatTrim';
  for(const s of [-1,1]){
    grid(s>0?'tailL':'tailR',red,12,20,(u,v)=>spline([
      V(792,990,51*s*u),V(804,996+2*(1-u*u),54*s*u),V(817,1003-13*u*u,49*s*u),
      V(831,1004-11*u*u,38*s*u),V(836,1001-10*u*u,31*s*u)
    ],v)).name='tail.centerTrim';
  }
  // 7348.3. The lamp has two narrow outer blades and a deeper centre lens.
  // Each station lists lateral span, top and bottom heights, and the sweep
  // of those two edges. The translucent return encloses the light guides.
  const lampOutline=[
    [0,998,921,834,783],[16,997,922,834,784],[23,994,924,832,787],
    [31,986,930,826,793],[43,981,944,821,801],[52,982,954,820,806],
    [70,992,969,823,810],[88,1002,983,828,816],[96,1004,990,829,820],
    [100,1003,998,828,824]
  ];
  const ruby=body(0x770414,.15,.25,{emissive:0x5d0000,emissiveIntensity:.20});
  const garnet=body(0x320411,.3,.21,{emissiveIntensity:0});
  const redLens=body(0xdb1226,.14,.12,{transparent:true,opacity:.33,depthWrite:false,emissiveIntensity:.06});
  const prism=body(0xf12024,.13,.21,{emissive:0xeb0307,emissiveIntensity:.82});

  for(const s of [1,-1]){
    const stations=lampOutline.map(([z,a,b,x,w])=>[V(x,a,z*s),V(w,b,z*s)]);
    function lampFace(u,v,dx=0){
      const points=stations.map(([a,b])=>a.clone().lerp(b,v));
      const p=spline(points,u);
      p.x+=dx+2.3*sin(v*PI);
      return p;
    }
    const patch=(mat,a,b,depth,div=3)=>grid('tailLight',mat,36,div,(u,v)=>lampFace(u,a+(b-a)*v,depth));
    const returnWall=(v,outer,inner,mat)=>grid('tailLight',mat,36,2,(u,t)=>lampFace(u,v,outer+(inner-outer)*t));
    patch(seam,0,1,-11,8).name='lampBack';
    patch(garnet,0,1,-1,10);
    patch(ruby,.138,.91,.1,9);
    for(const v of [0,1]){
      returnWall(v,-11,1,seam);
      returnWall(v,1,5,redLens);
    }
    grid('tailLight',seam,8,1,(u,v)=>lampFace(1,u,5-v*16));
    const guide=t=>.804-.30*t;
    const guideBand=(mat,b0,b1,depth)=>grid('tailLight',mat,36,3,(u,v)=>{
      const k=.22+.78*u;
      return lampFace(u,guide(u)+(b0+(b1-b0)*v)*k,depth);
    });
    guideBand(garnet,-.29,.29,1.1);
    guideBand(brake,-.15,.19,1.8).name='lightGuide';
    guideBand(prism,.09,.16,2.5);
    // Molded lens flutes and a row of reflector cups behind each blade.
    for(let i=0;i<45;i++){
      const u=i/45;
      grid('tailLight',ruby,1,2,(a,b)=>lampFace(u+.008*a,.83+.128*b,2.4));
      grid('tailLight',brake,1,2,(a,b)=>lampFace(u+.008*a,.045+.041*b,1.6));
    }
    for(let i=0;i<10;i++){
      const t=.47+.043*i;
      grid('tailLight',prism,2,2,(u,v)=>lampFace(t+.025*u,guide(t)+(.13*v-.08),2.85+sin(u*PI)*.3));
    }
    // The short central optic is visible through a continuous clear cover.
    grid('tailLight',garnet,14,6,(u,v)=>lampFace(.31*u*(1-.22*v),.13+.52*v,1.2));
    for(let i=0;i<3;i++){
      grid('tailLight',brake,8,3,(u,v)=>lampFace((.207-.025*i)*u,.22+.125*i+.049*v,2+.35*sin(v*PI)));
    }
    patch(redLens,0,1,5,12).name='lampLens';
    // Turn the lower face forward into the shell below the lamp carrier.
    const backLoft=[
      [[775,918,0],[776,920,28],[779,929,53],[783,955,72],[796,974,101]],
      [[747,902,0],[745,902,29],[742,898,54],[741,914,79],[771,964,101]],
      [[713,894,0],[712,893,30],[711,890,57],[710,902,81],[732,939,100]]
    ].map(row=>row.map(([x,y,z])=>V(x,y,z*s)));
    grid('tailLight',seam,32,12,(u,v)=>spline([lampFace(u,1,-9),...backLoft.map(row=>spline(row,u))],v)).name='tailLight.lower';
    grid('tailLight',carbon,36,4,(u,v)=>{
      const edge=lampFace(u,0,-7);
      return edge.clone().lerp(V(764,978+.049*abs(edge.z),edge.z),v).add(V(0,2.6*sin(v*PI),0));
    }).name='tailLight.upper';
    grid('tailLight',seam,28,5,(u,v)=>spline([
     lampFace(1,v,-7),V(795,992-23*v,s*99),V(755,987-48*v,s*92),V(708,961-56*v,s*90)
    ],u)).name='tailLight.lower';
    // Top lip, shallow under-seat roof and the mounting bracket.
    grid('tailLight',black,36,4,(u,v)=>lampFace(u,0,2-14*v).add(V(0,1+3*sin(PI*v),0)));
    grid('tailLight',carbon,24,6,(u,v)=>{
      const edge=lampFace(u,0,-10),z=abs(edge.z);
      return edge.clone().lerp(V(799-(z>71?9:0),982+.078*z,s*z),v).add(V(0,1.6*sin(v*PI),0));
    }).name='tailLight.upper';
    const tab=add('tailLight',new T.BoxGeometry(32,6,20),carbon);
    tab.name='tailLight.lower';tab.position.set(782,967,s*38);tab.rotation.z=.18;
    disk('tailLight',tight,V(773,969,s*38),up,6.8,4.5,24);
    disk('tailLight',black,V(773,971.4,s*38),up,4,1,14);
    fastener('tailLight',V(819,983,s*34),V(-1,0,0),.72,'tailLight.rearBolt'+(s>0?'L':'R'));
  }
};

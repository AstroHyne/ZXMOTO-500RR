// ZX500GS-2 running gear. Dimensions are millimetres. Axle spacing, tyre and rim
// sizes and front disc diameter follow the Chinese manual / specification.
// Profiles, bolts, tread, tooth counts and component offsets are schematic.
window.makeRunningGear = function({T,part,drive}) {
  const pi=Math.PI, tau=2*pi, {sin,cos}=Math;
  const V=(...p)=>new T.Vector3(...p), P=(x,y)=>new T.Vector2(x,y);
  const loop=(n,fn)=>{for(let i=0;i<n;i++)fn(i*tau/n,i)};
  const front=[-697.5,300], rear=[697.5,315];
  const S=(color,metalness=.35,roughness=.44,extra={})=>new T.MeshStandardMaterial({color,metalness,roughness,...extra});
  const red=new T.MeshPhysicalMaterial({color:0xe40c20,metalness:.27,roughness:.28,clearcoat:.68,clearcoatRoughness:.16,side:T.DoubleSide});
  const metal=S(0xc9cdd2,.78,.29), dull=S(0x939aa2,.68,.42), bright=S(0xe8ebef,.88,.2);
  const steel=S(0x56616e,.64,.38), alloy=S(0x30343b,.67,.29), dark=S(0x1a1d22,.45,.39), black=S(0x101217,.32,.46);
  const blackRim=S(0x191c23,.61,.24), boltBlack=S(0x262830,.58,.32), recess=S(0x090a0e,.14,.65);
  const gold=S(0xec990e,.65,.26), bronze=S(0x996735,.55,.48), amber=S(0xff7800,.22,.32);
  const rotor=S(0xb6b8b8,.65,.36), caliper=S(0x747574,.68,.38), plate=S(0x292f37,.51,.48);
  const center=(o,a,r,z)=>[o[0]+r*cos(a),o[1]+r*sin(a),z];
  // Detachment translates the parent. The independent child can still turn
  // about the same local axis, even when inspected on its own or exploded.
  const rotors=[],rimIndex=new T.Group();
  function mount(key,role,[x,y]=[0,0]){
    const group=new T.Group();
    group.name=group.userData.driveRole=role;
    group.position.set(x,y,0);
    part(key).add(group);
    if(role.startsWith('rear'))rotors.push(group);
    return group;
  }
  // Keep catalogue targets separate during batching. A detail shares its
  // parent's motion and coordinates, including the rear disc's local pivot.
  function detail(key,name){
    const group=new T.Group();
    group.name=name;
    (key.isGroup?key:part(key)).add(group);
    return group;
  }
  const queue=new Map();
  const add=(key,mat,geo,xyz=[0,0,0],angle=0)=>{
    if(!queue.has(key))queue.set(key,new Map());
    const list=queue.get(key);
    if(!list.has(mat))list.set(mat,[]);
    if(angle)geo.rotateZ(angle);
    geo.translate(...xyz);
    list.get(mat).push(geo);
  };
  // Combine repeated hardware by material within, never between, pickable assemblies.
  function finish(){
    for(const [key,materials] of queue){
      const group=key.isGroup?key:part(key);
      for(const [mat,geos] of materials){
        let n=0,k=0;
        for(const g of geos){n+=g.attributes.position.count;k+=g.index?.count??g.attributes.position.count}
        const pos=new Float32Array(n*3),norm=new Float32Array(n*3),uv=new Float32Array(n*2);
        const index=n>65535?new Uint32Array(k):new Uint16Array(k);
        let p=0,i=0;
        for(const g of geos){
          const a=g.attributes;
          pos.set(a.position.array,p*3);norm.set(a.normal.array,p*3);
          if(a.uv)uv.set(a.uv.array,p*2);
          if(g.index)for(const w of g.index.array)index[i++]=p+w;
          else for(let j=0;j<a.position.count;j++)index[i++]=p+j;
          p+=a.position.count;
        }
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.BufferAttribute(pos,3));
        g.setAttribute('normal',new T.BufferAttribute(norm,3));
        if(mat.map)g.setAttribute('uv',new T.BufferAttribute(uv,2));
        g.setIndex(new T.BufferAttribute(index,1));
        if(key.isGroup)g.translate(-group.position.x,-group.position.y,0);
        const mesh=new T.Mesh(g,mat);
        mesh.castShadow=true;mesh.receiveShadow=true;
        group.add(mesh);
      }
    }
    queue.clear();
  }
  function rod(key,mat,a,b,r,top=r,n=18){
    const d=V(...b).sub(V(...a)), g=new T.CylinderGeometry(top,r,d.length(),n);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));
    add(key,mat,g,a.map((x,i)=>(x+b[i])/2));
  }
  function drum(key,mat,[x,y],z,r,h,n=36){
    add(key,mat,new T.CylinderGeometry(r,r,h,n).rotateX(pi/2),[x,y,z]);
  }
  function ring(key,mat,[x,y],z,r,w,n=80,s=6){
    add(key,mat,new T.TorusGeometry(r,w,s,n),[x,y,z]);
  }
  function bolt(key,[x,y],z,side,r=6,mat=metal){
    drum(key,steel,[x,y],z,r*1.22,2,14);
    drum(key,mat,[x,y],z+side*2.6,r,4.5,14);
    drum(key,recess,[x,y],z+side*4.91,r*.54,.35,6);
  }
  function lathe(key,mat,[x,y],z,profile,n=80){
    add(key,mat,new T.LatheGeometry(profile.map(p=>P(...p)),n).rotateX(pi/2),[x,y,z]);
  }
  function poly(points){
    const sh=new T.Shape();
    sh.moveTo(...points[0]);for(let j=1;j<points.length;j++)sh.lineTo(...points[j]);
    sh.closePath();return sh;
  }
  function hole(shape,x,y,r,n=10){
    const path=new T.Path();
    loop(n,(a,i)=>path[i?'lineTo':'moveTo'](x+r*cos(a),y+r*sin(a)));
    path.closePath();shape.holes.push(path);
  }
  function extrude(sh,h,b=0){
    const g=new T.ExtrudeGeometry(sh,{curveSegments:5,depth:h-2*b,bevelEnabled:b>0,bevelSegments:2,bevelSize:b,bevelThickness:b,steps:1});
    g.translate(0,0,b-h/2);return g;
  }
  function block(id,mat,xy,z,h,b=0){add(id,mat,extrude(poly(xy),h,b),[0,0,z])}
  function line(id,mat,points,r,steps=24,sides=8){
    add(id,mat,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),steps,r,sides,false));
  }
  // Along a wheel's rolled circumference, draw shallow drainage channels, mould
  // ridges and the tyre specification into a colour/bump texture pair.
  function rubber(isFront){
    if(typeof document==='undefined')return S(0x25262b,.04,.76);
    const w=2048,h=512;
    function draw(heightMap){
      const c=document.createElement('canvas');c.width=w;c.height=h;
      const ctx=c.getContext('2d');if(!ctx)return null;
      ctx.fillStyle=heightMap?'#bbb':'#25272b';ctx.fillRect(0,0,w,h);
      for(let side=0;side<2;side++){
        ctx.save();
        if(side){ctx.translate(w,h);ctx.rotate(pi)}
        for(const yy of [15,22,67,71,93]){
          ctx.fillStyle=heightMap?'#fafafa':yy===67?'#191a1d':'#303238';
          ctx.fillRect(0,yy,w,2);
        }
        ctx.fillStyle=heightMap?'#fff':'#35383e';ctx.font='italic 700 28px sans-serif';
        for(const x of [70,w/2+70]){
          ctx.fillText(isFront?'120/70 ZR17':'180/55 ZR17',x,55);
          ctx.fillText('TUBELESS   •   RADIAL',x+426,55);
          ctx.beginPath();ctx.moveTo(x+335,45);ctx.lineTo(x+388,45);ctx.lineTo(x+372,37);
          ctx.lineTo(x+396,46);ctx.lineTo(x+372,55);ctx.closePath();ctx.fill();
        }
        const spacing=w/(isFront?16:14);
        for(let i=-2;i<w/spacing+2;i++){
          const x=spacing*i+(side?spacing*.5:0);
          for(let k=0;k<2;k++){
            ctx.fillStyle=heightMap?'#181818':'#0a0b0e';
            const t=x+k*spacing*.45, end=k?197:248, run=k?61:114;
            ctx.beginPath();ctx.moveTo(t,100);
            ctx.bezierCurveTo(t+4,122,t+run*.68,end-38,t+run,end);
            ctx.bezierCurveTo(t+run-17,end-22,t+8,136,t,100);
            ctx.closePath();ctx.fill();
            ctx.beginPath();ctx.moveTo(t,100);
            ctx.bezierCurveTo(t+4,122,t+run*.68,end-38,t+run,end);
            ctx.lineWidth=k?2.8:4.2;ctx.strokeStyle=heightMap?'#111':'#101115';ctx.stroke();
            if(!heightMap){
              ctx.translate(-2,2);ctx.strokeStyle='#36383b';ctx.lineWidth=1.1;ctx.stroke();ctx.translate(2,-2);
            }
          }
        }
        ctx.restore();
      }
      const m=new T.CanvasTexture(c);m.wrapS=T.RepeatWrapping;m.anisotropy=4;
      if(!heightMap)m.colorSpace=T.SRGBColorSpace;
      return m;
    }
    return S(0xffffff,.035,.68,{map:draw(false),bumpMap:draw(true),bumpScale:1.55});
  }
  function rim(F){
    const o=F?front:rear;
    const t=F?'frontTyre':mount('rearTyre','rearTyre',o);
    const w=F?'frontRim':mount('rearRim','rearRim',o);
    const half=F?44.5:70, hub=F?61:87;
    const profile=F?[[216,-44],[224,-50],[237,-56],[249,-60],[261,-59],[276,-53],[288,-41],[297,-23],[300,0]]:
        [[216,-70],[227,-77],[239,-84],[253,-89],[266,-90],[286,-79],[302,-59],[312,-33],[315,0]];
    const rf=profile.concat(profile.slice(0,-1).reverse().map(([r,z])=>[r,-z]));
    const curve=new T.CatmullRomCurve3(rf.map(([r,z])=>V(r,z,0)));
    const tube=curve.getPoints(40).map(v=>[v.x,v.y]);
    lathe(t,rubber(F),o,0,tube,104);
    lathe(t,black,o,0,[[215,half],[210,half-3],[210,-half+3],[215,-half]],72);
    lathe(w,blackRim,o,0,[[215,-half],[223,-half-4],[220,-half-7],[210,-half-6],[206,-half-1],[204,-half+8],[198,-half+14],[196,0],
      [198,half-14],[204,half-8],[206,half-1],[210,half+6],[220,half+7],[223,half+4],[215,half],[213,half-4],[213,-half+4],[215,-half]].reverse(),96);
    drum(w,blackRim,o,0,36,hub*2,40);
    drum(w,alloy,o,0,F?47:59,F?57:82);
    for(const s of [1,-1]){
      ring(w,alloy,o,s*(half+7),217,1.9);
      ring(w,blackRim,o,s*(half+3),210,1.6);
      drum(w,blackRim,o,s*(hub-4),40,10);
      drum(w,steel,o,s*(hub+1),27,5);
      // The rear children inherit their wheel's centre. Keep both spacers
      // separate, with an open bore and the same seats as the live parts.
      const origin=F?o:[0,0],face=F?9:5.5;
      const seal=detail(w,F?'hubSeals':'rearHubSeals');
      const spacer=detail(w,(F?'wheelSpacer':'rearSpacer')+(s>0?'L':'R'));
      lathe(seal,black,origin,s*(hub+4),[[16,-1.5],[21,-1.5],[21,1.5],[16,1.5],[16,-1.5]],40);
      lathe(spacer,dull,origin,s*(F?71:95),[[12.15,-face],[16,-face],[16,face],[12.15,face],[12.15,-face]],40);
      ring(w,steel,o,s*(hub+5),20,2,32);
    }
    // Six swept Y spokes with a polished shoulder around the branching point.
    const sh=new T.Shape();
    sh.moveTo(27,-15);
    sh.bezierCurveTo(87,-11,148,-17,189,-72);
    sh.lineTo(196,-49);sh.bezierCurveTo(155,-10,142,-6,131,0);
    sh.bezierCurveTo(158,17,177,30,197,36);
    sh.lineTo(190,58);sh.bezierCurveTo(148,23,76,17,28,18);
    sh.closePath();
    const arm=extrude(sh,F?43:59,3.6);
    const pos=arm.attributes.position;
    for(let j=0;j<pos.count;j++){
      const x=pos.getX(j),y=pos.getY(j),k=(x-25)/170;
      const z=pos.getZ(j)*(1.32-.56*k);
      pos.setXYZ(j,x,y,z);
    }
    arm.computeVertexNormals();
    loop(6,a=>{
      const b=a+(F?.17:.45);
      add(w,blackRim,arm.clone(),[...o,0],b);
      // Radial seats for the brake carrier and, on the left rear, the chain sprocket.
      for(const s of [1,-1]){
        const r=F?105:s>0?74:67,eta=F?61:s>0?100:82;
        const p=center(o,b,r,0);
        const base=center(o,b,r-19,s*(F?19:24));
        rod(w,blackRim,base,[p[0],p[1],s*(eta-5)],18,12,12);
        drum(w,alloy,p,s*(eta-4),12,9,14);
      }
    });
    const valveAngle=F?2.55:5.86;
    rod(F?detail(w,'tyreValve'):w,black,center(o,valveAngle,199,0),center(o,valveAngle,178,0),6,4,10);
    rod(F?detail(w,'valveCap'):w,metal,center(o,valveAngle,178,0),center(o,valveAngle,172,0),3,3,10);
    if(!F){
      // Short index stripes beside the valve make slow wheel rotation visible.
      rimIndex.name='rimIndex';w.add(rimIndex);
      for(const s of [-1,1])add(rimIndex,amber,new T.TorusGeometry(217,3.5,7,10,.16),[0,0,s*(half+7)],valveAngle-.08);
    }
  }
  rim(true);rim(false);
  function axle(F){
    const o=F?front:rear,key=F?'frontAxle':'rearAxle', end=F?121:174;
    drum(key,metal,o,0,12,end*2);
    for(let s of [-1,1]){
      drum(key,dull,o,s*(end-4),21,6,28);
      drum(!F&&s===1?detail(key,'rearAxleNut'):key,bright,o,s*(end+1),17,9,s===1?6:18);
      drum(key,steel,o,s*(end+6),10,2,16);
      drum(key,recess,o,s*(end+7.1),8,1,s===1?12:6);
      ring(key,dull,o,s*(end+7),10,1,20);
    }
  }
  axle(true);axle(false);
  // Perforated friction tracks with six floating carrier lugs and ABS pickup rings.
  function disc(F,s){
    const holder=F?'frontDisc'+(s>0?'L':'R'):mount('rearDisc','rearDisc',rear);
    const o=F?front:[0,0],key=detail(holder,'brakeDisc');
    const fasteners=F?detail(holder,'discBolts'):key;
    const R=F?160:110,inner=F?128:82,r=F?105:67,offset=F?.17:.45,z=s*(F?64:85);
    const track=new T.Shape();
    track.absarc(0,0,R,0,tau,false);hole(track,0,0,inner,112);
    for(let band=0;band<2;band++){
      loop(F?48:36,a=>{
        const ang=a+band*.041;
        hole(track,(R-8-band*12)*cos(ang),(R-8-band*12)*sin(ang),F?3.15:2.8,8);
      });
    }
    // The curveSegments for the circular contour must be high even though the
    // holes use a low-poly outline.
    const ringGeo=new T.ExtrudeGeometry(track,{curveSegments:60,bevelEnabled:false,depth:5.2});
    add(key,rotor,ringGeo,[...o,z-2.6]);
    for(const side of [1,-1]){
      ring(key,metal,o,z+side*2.5,R-2,.45,96,4);
      ring(key,dull,o,z+side*2.5,inner+2,.5,96,4);
    }
    loop(6,(a,j)=>{
      const b=a+offset;
      const lug=poly([[r-9,-7],[r-3,-16],[inner-3,-34],[inner+1,-24],[inner+1,24],[inner-3,34],[r-3,16],[r-9,7]]);
      if(F)for(let k of [-1,1]){
        const vent=poly([[117,k*13],[125,k*13],[125,k*24],[117,k*16]]);
        lug.holes.push(vent);
      }
      hole(lug,r,0,6,12);
      add(key,F?metal:rotor,extrude(lug,5.25),[...o,z],b);
      const p=center(o,b,r,z);
      lathe(key,dull,p,z+s*2,[[4.3,-3],[10,-3],[10,3],[4.3,3],[4.3,-3]],24);
      ring(key,bright,p,z+s*5,8.7,1.1,20);
      bolt(detail(fasteners,(F?'frontDisc.mount':'rearDisc.mount')+j),p,z+s*5,s,6.9,metal);
    });
    if(F&&s<0)return;
    const tone=new T.Shape();
    tone.absarc(0,0,53,0,tau,false);hole(tone,0,0,37,76);
    loop(44,a=>{
      const pts=[[40,-.041],[50,-.041],[50,.041],[40,.041]].map(([r,h])=>[r*cos(a+h),r*sin(a+h)]);
      tone.holes.push(poly(pts));
    });
    const az=z+s*7,pickupRing=detail(holder,'toneRing');
    const ringBolts=F?detail(holder,'toneRingBolts'):pickupRing;
    add(pickupRing,dull,new T.ExtrudeGeometry(tone,{curveSegments:42,bevelEnabled:false,depth:1.8}),[...o,az-1]);
    loop(3,a=>{
      rod(pickupRing,dull,center(o,a,24,az),center(o,a,38,az),3,3,8);
      bolt(ringBolts,center(o,a,28,az),az,s,3.5);
    });
  }
  disc(true,1);disc(true,-1);disc(false,-1);
  function calipers(F,s){
    const o=F?front:rear,unit=F?'frontCaliper'+(s>0?'L':'R'):'rearCaliper';
    // A caliper close-up should not include the hose all the way to the bars.
    const key=detail(unit,'caliperBody'),hose=detail(unit,'caliperHose');
    const alpha=F?.19:2.3,R=F?160:110,h=F?59:41,z=s*(F?64:85);
    function p(a,b,d=0){return [o[0]+a*cos(alpha)-b*sin(alpha),o[1]+a*sin(alpha)+b*cos(alpha),z+d*s]}
    function shell(m,coords,d,width,bevel=0,target=key){
      add(target,m,extrude(poly(coords),width,bevel),[...o,z+s*d],alpha);
    }
    const outline=[[R-33,-h+12],[R-14,-h],[R+5,-h],[R+18,-h+14],[R+23,-h*.46],
                   [R+23,h*.46],[R+16,h-6],[R-6,h],[R-31,h-9],[R-37,h*.6],[R-37,-h*.68]];
    const pads=detail(unit,'brakePads');
    for(let k of [-1,1]){
      shell(bronze,[[R-29,-h+12],[R,-h+9],[R+4,h-10],[R-28,h-11]],k*7,6,1,pads);
      shell(caliper,outline,k*21,k*s<0?20:22,3);
    }
    for(let side of [-1,1]){
      const cap=p(R-15,side*h*.41);
      if(F){
        drum(key,dull,cap,z+s*34,19,17,24);
        drum(key,metal,cap,z+s*43,16,4,24);
        ring(key,bright,cap,z+s*45,13.5,1,20);
        drum(key,caliper,cap,z+s*45,7,2,16);
      }
      // Outer bridge and pressure pad pins above the spinning disc.
      const pos=side*h*.66;
      shell(caliper,[[R+6,pos-7],[R+15,pos-7],[R+15,pos+7],[R+6,pos+7]],0,53,2.3);
      drum(key,alloy,p(R+4,pos),z,4.4,56,12);
      bolt(key,p(R+4,pos),z+33*s,s,4);
    }
    shell(caliper,[[R+5,-9],[R+23,-6],[R+23,6],[R+5,9]],0,58,2.7);
    const hoseHead=p(R+14,h*.36,21);
    drum(key,steel,hoseHead,hoseHead[2],8,13,12);
    bolt(key,hoseHead,hoseHead[2]+s*7,s,6);
    if(F){
      const linePts=[hoseHead,p(R+20,h*.87,21),[-518,457,s*106],[-552,540,s*131],[-495,666,s*127],[-388,823,s*125]];
      line(hose,black,linePts,4.7,32);rod(hose,metal,hoseHead,p(R+19,h*.65,21),7,6,12);
      for(let y of [460,810]){
        const f=(y-300)/616;
        rod(unit,steel,[-697.5+f*327.5,y,s*110],y===460?[-518,457,s*106]:[-400,809,s*125],5,5,8);
      }
      const mounts=detail(unit,'caliperBolts');
      for(let side of [-1,1]){
        const a=p(R-43,h*side*.82,32);
        drum(key,caliper,a,a[2],14,26,16);
        bolt(detail(mounts,'frontCaliper.mount'+side),a,z+45*s,s,7,metal);
      }
      if(s===1){
        const foot=p(47,-18,18);
        drum(detail(unit,'speedSensor'),black,foot,foot[2],7,10,10);
        line(unit,black,[foot,[-620,279,101],[-573,306,105],[-535,408,108],[-524,463,102]],2.6);
      }
    }else{
      const cap=p(R-11,0);
      drum(key,caliper,cap,z-34,22,17,24);
      drum(key,steel,cap,z-44,16,4,24);
      drum(key,dark,cap,z-46,12,2,16);
      const shift=121;
      block(detail(unit,'caliperCarrier'),alloy,[[716,304],[706,336],[640,416],[592,382],[646,336],[679,298]],-shift,14,3);
      const mounts=detail(unit,'caliperBolts');
      for(let side of [-1,1])bolt(detail(mounts,'rearCaliper.mount'+side),p(R-34,side*h*.7),-132,-1,6);
      const detector=p(46,-23,10);
      drum(detail(unit,'speedSensor'),black,detector,-103,8,15,12);
      rod(unit,steel,[detector[0],detector[1],-110],[660,355,-125],6);
      const routing=[hoseHead,[542,414,-123],[421,422,-152],[340,448,-154],[270,456,-150],[173,457,-157]];
      // Two short hose guides on the right arm.
      for(const p of [[410,423,-152],[273,458,-151]]){
        const y=p[0]===410?380:395;
        rod(unit,plate,[p[0],y,p[0]===410?-152:-99],p,6.4,6.4,8);
        rod(unit,steel,[p[0]-4,p[1],p[2]],[p[0]+4,p[1],p[2]],6,6,12);
      }
      line(hose,black,routing,4);line(unit,dark,[detector,[625,377,-116],[546,403,-122],...routing.slice(2).map(([x,y,z])=>[x,y-8,z])],2.2);
      rod(hose,dull,hoseHead,[hoseHead[0]-15,hoseHead[1]+2,hoseHead[2]],6.4);
    }
  }
  calipers(true,1);calipers(true,-1);calipers(false,-1);
  function fork(s){
    const key=s>0?'forkL':'forkR';
    // The stanchion and axle casting slide together inside the gold outer tube.
    const slider=mount(key,'forkSlider');
    const z=s*100,dir=V(327.5,616,0).normalize();
    function at(t){return V(front[0],front[1],z).addScaledVector(dir,t).toArray()}
    function section(start,end,r,mat,top=r){rod(start<187?slider:key,mat,at(start),at(end),r,top,26)}
    drum(slider,steel,front,z,26,37,28);
    drum(slider,alloy,front,s*117,22,5,28);
    section(0,76,24,steel,27);
    section(51,60,27,dull);
    section(70,78,28,dull);
    section(78,204,20.5,bright);
    section(187,198,24.5,black);
    section(195,202,28.5,gold,30);
    section(202,232,30,gold);
    section(232,241,30,gold,25);
    section(241,558,25,gold);
    section(558,565,25,gold,26.5);
    section(565,693,26.5,gold);
    section(687,691,27,alloy);
    section(693,697.5,26.5,metal);
    section(697.5,700,20.8,dull,18.9);
    section(700,701.3,19,bright,18);
    section(701.3,702,13.4,steel);
    const anodized=S(0x2063c4,.64,.235);
    section(702,704.2,12.6,anodized,11.9);
    section(704.2,705.1,11.9,anodized,10.9);
    rod(key,metal,at(705),at(707),5.2,4.8,6);
    const capOff=(t,x,y)=>V(...at(t)).add(V(-dir.y*x,dir.x*x,y)).toArray();
    rod(key,alloy,capOff(707,-3.5,-1.2),capOff(707,3.5,1.2),.68,.68,8);
    loop(12,(a,i)=>{
      const tick=(r,h)=>capOff(h,r*cos(a),r*sin(a));
      rod(key,i%3===0?bright:dull,tick(14,701.32),tick(16.9,701.32),.4,.4,5);
    });
    const bracket=poly([[-697,292],[-680,306],[-608,274],[-593,274],[-590,353],[-660,359],[-669,384],[-565,368],[-579,266],[-599,255]]);
    add(slider,steel,extrude(bracket,18,2.5),[0,0,z]);
    for(let [x,y] of [[-589,274],[-578,366],[-659,367]]){
      drum(slider,steel,[x,y],z,12,24,16);bolt(slider,[x,y],z+s*12,s,6.5);
    }
    rod(slider,steel,at(53),[-694,396,z],8.5);
    rod(slider,steel,at(76),[-661,463,z],8.5);
    for(const [x,y] of [[-694,396],[-661,463]])drum(slider,steel,[x,y],z,10,24,16);
    bolt(slider,[-677,324],z+s*19,s,5,metal);
  }
  fork(1);fork(-1);
  // Front mudguard lofted along the tyre, with separate left/right cheek folds.
  function fender(){
    const key='fender',length=28,count=22,vertices=[],ix=[];
    for(let j=0;j<=length;j++){
      const v=j/length;
      for(let i=0;i<=count;i++){
        const u=(i/count)*2-1,a=Math.abs(u);
        const edge=.084*a**4,theta=(-.638+edge)*(1-v)+(.86-edge)*v;
        const z=u*(68+13*sin(pi*v)**2);
        const r=332-34*a**2-14*a**6+3*(1-v)-4*v;
        vertices.push(front[0]+r*sin(theta),front[1]+r*cos(theta),z);
        if(j&&i){
          const n=j*(count+1)+i;
          ix.push(n-count-2,n-count-1,n-1,n-count-1,n,n-1);
        }
      }
    }
    const cap=new T.BufferGeometry();cap.setAttribute('position',new T.Float32BufferAttribute(vertices,3));cap.setIndex(ix);cap.computeVertexNormals();
    add(key,red,cap);
    // Tuck the moulded edge back around the crown, with a dark underside.
    const inner=[],walls=[],roll=[];
    for(let j=0;j<=length;j++)for(let i=0;i<=count;i++){
      const k=(j*(count+1)+i)*3;
      const [x,y,z]=vertices.slice(k,k+3);
      inner.push(front[0]+.989*(x-front[0]),front[1]+.989*(y-front[1]),z*.978);
      const index=k/3;
      if(i<count&&(j===0||j===length))roll.push([index,index+1]);
      if(j<length&&(i===0||i===count))roll.push([index,index+count+1]);
    }
    const innerFace=new T.BufferGeometry();
    innerFace.setAttribute('position',new T.Float32BufferAttribute(inner,3));
    innerFace.setIndex(ix.slice().reverse());innerFace.computeVertexNormals();
    add(key,S(0x661419,.14,.55,{side:T.DoubleSide}),innerFace);
    const lipVerts=[];
    for(const [a,b] of roll){
      const j=lipVerts.length/3;
      for(const i of [a,b])lipVerts.push(...vertices.slice(3*i,3*i+3),...inner.slice(3*i,3*i+3));
      walls.push(j,j+2,j+3,j,j+3,j+1);
    }
    const folded=new T.BufferGeometry();
    folded.setAttribute('position',new T.Float32BufferAttribute(lipVerts,3));
    folded.setIndex(walls);folded.computeVertexNormals();add(key,red,folded);
    for(const j of [0,length]){
      const rolled=Array.from({length:count+1},(_,i)=>{
        const k=(j*(count+1)+i)*3;
        return vertices.slice(k,k+3);
      });
      line(key,red,rolled,1.35,44,8);
    }
    for(const s of [-1,1]){
      // Raised moulding lines mark the transition from crown to side skirts.
      const ridge=[];
      for(let k=1;k<length;k++){
        const n=(k*(count+1)+(s>0?count-3:3))*3;
        ridge.push(vertices.slice(n,n+3));
      }
      line(key,red,ridge,1.65,24,6);
      // Side flanges grow from the very same edge vertices as the crown.
      // Their turned outer lips continue down to the two fork attachment points.
      const edge=[[-786,572],[-764,562],[-747,540],[-737,516],[-731,485],
        [-721,428],[-713,385],[-704,366],[-697,360],[-688,362],[-681,378],
        [-667,410],[-645,452],[-624,496],[-606,521],[-586,534],[-568,541],[-553,541]];
      const skirts=[],tri=[],lip=[],steps=14;
      edge.forEach(([x1,y1],j)=>{
        const n=((j+5)*(count+1)+(s>0?count:0))*3;
        const [x0,y0,z0]=vertices.slice(n,n+3);
        for(let k=0;k<=steps;k++){
          const t=k/steps;
          const x=x0+(x1-x0)*t,y=y0+(y1-y0)*t;
          const z=z0+(116*s-z0)*(1-Math.exp(-Math.max(0,y0-y)/32));
          skirts.push(x,y,z);
          if(k===steps)lip.push([x,y,z]);
          if(j&&k){
            const m=j*(steps+1)+k;
            tri.push(m-steps-2,m-steps-1,m-1,m-steps-1,m,m-1);
          }
        }
      });
      const cheek=new T.BufferGeometry();
      cheek.setAttribute('position',new T.Float32BufferAttribute(skirts,3));
      cheek.setIndex(tri);cheek.computeVertexNormals();
      add(key,red,cheek);line(key,red,lip,1.8,40,6);
      for(const [x,y] of [[-694,396],[-661,463]])bolt(key,[x,y],s*119,s,7,metal);
      // A flat-backed capsule with exposed prisms under the amber lens.
      // Its long axis follows the skirt, not the axle.
      const at=(u,v,w)=>[-665+.389*v+.921*u,505+.921*v-.389*u,w*s];
      const rim=(r,w)=>Array.from({length:34},(_,i)=>{
        const a=pi*((i%17)/16+(i<17?0:1));
        return at(r*cos(a),r*sin(a)+(i<17?17:-17),w);
      });
      const reflector=detail(key,'frontReflector');
      const lens=S(0xf99217,.29,.17,{emissive:0x8b3103,side:T.DoubleSide});
      const surround=rim(10.9,0).map(p=>p.slice(0,2));
      block(reflector,black,surround,116*s,8,.9);
      block(reflector,amber,rim(8.55,0).map(p=>p.slice(0,2)),121*s,3,.55);
      block(reflector,lens,rim(7.5,0).map(p=>p.slice(0,2)),122.4*s,1.2,.4);
      const pts=[];
      for(let j=-7;j<=7;j++)for(let i=-2;i<=2;i++){
        const u=i*2.6,v=j*3;
        if(Math.hypot(u,Math.max(0,Math.abs(v)-17))>6.45)continue;
        const edge=[[1.3,0],[0,1.45],[-1.3,0],[0,-1.45]];
        for(let k=0;k<4;k++){
          const a=edge[k],b=edge[(k+1)%4];
          pts.push(...at(u+a[0],v+a[1],123),...at(u+b[0],v+b[1],123),...at(u,v,123.82));
        }
      }
      const facets=new T.BufferGeometry();
      facets.setAttribute('position',new T.Float32BufferAttribute(pts,3));facets.computeVertexNormals();
      add(reflector,lens,facets);
    }
  }
  fender();
  function swingarm(){
    const key='swingarm', pivot=[125,426];
    const blocks=detail(key,'chainAdjusters'),caps=detail(key,'armCaps'),nuts=detail(key,'adjusterNuts');
    drum(key,plate,pivot,0,25,185);
    drum(detail(key,'armPivot'),metal,pivot,0,13,260);
    for(const s of [-1,1]){
      const sections=[[125,426,84,21,13],[172,398,86,27,15],[252,371,88,30,15],
        [295,357,104,33,14],[355,352,148,37,15],[404,350,152,43,16],[567,329,152,40,16],
        [626,322,152,37,16],[735,315,152,31,16]];
      const pts=[],index=[];
      sections.forEach(([x,y,z,h,w],i)=>{
        const shape=[[h-6,w],[h,w-6],[h,-w+6],[h-6,-w],[-h+6,-w],[-h,-w+6],[-h,w-6],[-h+6,w]];
        shape.forEach(([dy,dz],j)=>{
          pts.push(x,y+dy,z*s+dz);
          if(i){
            const n=i*8+j,m=i*8+(j+1)%8;
            index.push(n-8,n,m-8,n,m,m-8);
          }
        });
      });
      for(let q=1;q<7;q++){
        const j=(sections.length-1)*8;
        index.push(0,q+1,q,j,j+q,j+q+1);
      }
      const arm=new T.BufferGeometry();
      arm.setAttribute('position',new T.Float32BufferAttribute(pts,3));arm.setIndex(index);arm.computeVertexNormals();
      const edged=arm.toNonIndexed();
      edged.computeVertexNormals();
      add(key,plate,edged);
      block(caps,dark,[[733,286],[743,292],[743,335],[733,344]],s*152,27,2);
      drum(key,plate,pivot,s*84,26,34,26);ring(key,dull,pivot,s*101,16,3.3,32);
      line(key,alloy,[[374,393,154*s],[445,385,156*s],[552,369,156*s],[642,358,156*s],[718,349,155*s]],2.1,14,6);
      // Slotted rear axle seat, sliding adjuster block and threaded stop.
      block(key,dark,[[628,312],[646,341],[724,339],[732,318],[725,291],[647,292]],s*169,2.5,.7);
      block(blocks,dull,[[671,297],[674,294],[720,294],[722,333],[674,335]],s*171,6,1.7);
      drum(blocks,metal,rear,s*174,19,2,20);
      rod(blocks,metal,[722,315,150*s],[766,315,150*s],5);
      for(let x of [744,754])rod(nuts,dull,[x,315,150*s],[x+7,315,150*s],9,9,6);
      for(let i=0;i<10;i++){
        const x=635+i*8,y=352-i*.45;
        rod(key,dull,[x,y,167*s],[x,y+(i%3?3:6),167*s],.8,.8,5);
      }
      block(key,plate,[[244,379],[318,392],[339,469],[371,458],[379,405],[394,386],[339,321]],s*26,12,3);
      bolt(key,[355,452],s*34,s,9,dull);
    }
    rod(key,plate,[306,352,-104],[306,352,104],34,34,16);
    rod(key,plate,[263,385,-88],[263,385,88],18,18,16);
    const top=[183,627,0],lower=[355,452,0],axis=V(...lower).sub(V(...top)),dist=axis.length();
    axis.normalize();
    const perp=V(-axis.y,axis.x,0),at=(t,r=0,a=0)=>V(...top).addScaledVector(axis,t).addScaledVector(perp,r*cos(a)).add(V(0,0,r*sin(a))).toArray();
    const shock='shock',shaft=mount(shock,'shockRod'),coil=mount(shock,'shockSpring');
    const strut=(low,high,r,m,n=28)=>rod(shock,m,at(low),at(high),r,r,n);
    for(const [p,w,group] of [[lower,39,shaft],[top,49,shock]]){
      drum(group,alloy,p,0,20,44);
      drum(group,metal,p,0,11,2*w);
      for(let s of [1,-1])bolt(group,p,s*w,s,9);
    }
    strut(0,33,15,alloy);
    strut(21,125,24,dark);
    rod(shaft,bright,at(92),at(dist-12),11,11,28);
    strut(30,38,32,alloy);
    for(let i=0;i<6;i++)strut(40+i*3,42+i*3,26,steel);
    strut(57,69,37,black,14);strut(69,75,42,alloy);
    rod(shaft,alloy,at(dist-44),at(dist-36),41,41,28);
    rod(shaft,steel,at(dist-36),at(dist-1),14,14,28);
    const spring=[],steps=160;
    coil.userData.springSteps=steps;
    for(let i=0;i<=steps;i++){
      const t=i/steps;
      spring.push(at(80+(dist-128)*t,36,t*tau*6.75));
    }
    const powder=S(0xd2d5d8,.48,.31);
    line(coil,powder,spring,7.3,steps,10);
    // Adjuster collar, lock ring, seal and lower bump stop. The lower
    // washers follow the moving rod, the upper spring seat stays put.
    strut(55,58,35,metal);strut(61,68,36,dull);
    loop(12,a=>rod(shock,metal,at(60,36,a),at(66,36,a),3.6,3.6,6));
    strut(124,130,24.6,steel);strut(130,134,21,black);
    rod(shaft,black,at(dist-68),at(dist-44),17,20,26);
    for(let j=0;j<3;j++)rod(shaft,dark,at(dist-66+j*7),at(dist-64+j*7),20,20,26);
    rod(shaft,metal,at(dist-45),at(dist-42),42,42,32);
    rod(shaft,metal,at(dist-38),at(dist-35),41,38,32);
  }
  swingarm();
  function finalDrive(){
    const c=[60,366],z=118,frontCount=14,rearCount=44;
    const frontStep=tau/frontCount,rearStep=tau/rearCount;
    const angle=Math.atan2(rear[1]-c[1],rear[0]-c[0]),distance=Math.hypot(rear[0]-c[0],rear[1]-c[1]);

    // Work in pitches along the two external tangents and in tooth angles
    // around the pitch circles. Choose a nearby pitch that closes an even
    // number of links at the model's fixed shaft spacing, including the seam.
    function path(pitch){
      const r=pitch/(2*sin(frontStep/2)), R=pitch/(2*sin(rearStep/2));
      const e=Math.asin((R-r)/distance),alpha=pi*.5+e,span=distance*cos(e)/pitch;
      const wrap=2*alpha/rearStep, length=span*2+wrap+(tau-2*alpha)/frontStep;
      return {r,R,e,alpha,span,wrap,length};
    }
    const count=2*Math.round(path(15.875).length/2);
    let lo=15,hi=17;
    for(let i=0;i<42;i++){
      const mid=(lo+hi)/2;
      if(path(mid).length>count)lo=mid;else hi=mid;
    }
    const pitch=(lo+hi)/2;
    const {r,R,e,alpha,span,wrap}=path(pitch);
    const upper=angle+alpha,lower=angle-alpha;
    const first=center(c,upper,r,z),last=center(rear,lower,R,z);
    const ux=pitch*cos(angle+e),uy=pitch*sin(angle+e);
    const lx=pitch*cos(angle-e),ly=pitch*sin(angle-e);

    // Phase the valleys to a roller at t=0. At the rear tangent the
    // accumulated straight span also contributes its fractional tooth phase.
    const frontHub=mount('sprockets','frontSprocket',c);
    const rearHub=mount('sprockets','rearSprocket',rear);
    const teeth=new T.Group();teeth.name='frontTeeth';frontHub.add(teeth);
    function gear(sp,o,r,n,phase,rearGear){
      const points=[];
      loop(n,a=>{
        for(const u of [-.5,-.4,-.3,-.22,-.17,-.1,.1,.17,.22,.3,.4]){
          const w=a+phase+u*tau/n,delta=(.5-Math.abs(u))*tau/n;
          // Roller seats cut into an otherwise continuous tooth profile.
          const radius=Math.abs(u)<.15?r+4.5:r*cos(delta)-Math.sqrt(5.55**2-(r*sin(delta))**2);
          points.push([radius*cos(w),radius*sin(w)]);
        }
      });
      const shape=poly(points);
      if(rearGear){
        hole(shape,0,0,43,40);
        loop(6,a=>{
          const b=a+.45;
          hole(shape,74*cos(b),74*sin(b),6,10);
          const window=[];
          for(let k=0;k<=8;k++)window.push([92*cos(b+.20+.64*k/8),92*sin(b+.20+.64*k/8)]);
          for(let k=0;k<=6;k++)window.push([53*cos(b+.70-.35*k/6),53*sin(b+.70-.35*k/6)]);
          shape.holes.push(poly(window));
          const p=center(o,b,74,z);
          drum(sp,alloy,p,107,10,15,12);bolt(sp,p,123,1,7.3,dull);
        });
        add(sp,alloy,extrude(shape,7),[...o,z]);
      }else{
        hole(shape,0,0,26.5,64);
        add(teeth,alloy,extrude(shape,7),[0,0,z]);
        const core=new T.Shape();
        core.absarc(0,0,26.9,0,tau,false);
        hole(core,0,0,12,36);
        loop(6,a=>hole(core,20*cos(a),20*sin(a),4,10));
        add(sp,alloy,extrude(core,7.4),[...o,z]);
        bolt(sp,o,124,1,11);
      }
      ring(sp,dull,o,z+3.6,r-7,.8,68);
    }
    gear(frontHub,c,r,frontCount,upper+.5*frontStep,false);
    gear(rearHub,rear,R,rearCount,upper+(span+.5)*rearStep,true);

    // Three instanced meshes for all rollers, side plates and pins. Every
    // plate bridges two moving centres, including both tangent transitions.
    const chain=mount('chain','chain');
    // Points on the pitch line for the two labels, independent of link travel.
    chain.userData.top=V(first[0]+ux*span*.49,first[1]+uy*span*.49,z);
    chain.userData.bottom=V(last[0]-lx*span*.63,last[1]-ly*span*.63,z);
    const half=pitch*.5;
    const outline=new T.Shape();
    outline.absarc(half,0,6.1,-pi/2,pi/2,false);
    outline.quadraticCurveTo(0,3.4,-half,6.1);
    outline.absarc(-half,0,6.1,pi/2,pi*1.5,false);
    outline.quadraticCurveTo(0,-3.4,half,-6.1);
    outline.closePath();
    const box=new T.Box3(V(c[0]-r-8,rear[1]-R-8,z-11), V(rear[0]+R+8,rear[1]+R+8,z+11));
    function instances(name,geo,mat,n){
      const mesh=new T.InstancedMesh(geo,mat,n);
      mesh.name=name;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      // Conservative bounds remain valid for every phase and for ray casts.
      mesh.boundingBox=box.clone();mesh.boundingSphere=box.getBoundingSphere(new T.Sphere());
      mesh.castShadow=true;mesh.receiveShadow=true;
      chain.add(mesh);return mesh;
    }
    const rollers=instances('rollers',new T.CylinderGeometry(5.1,5.1,9,12).rotateX(pi/2),steel,count);
    const pins=instances('pins',new T.CylinderGeometry(2.9,2.9,20,9).rotateX(pi/2),bright,count);
    const plates=instances('plates',extrude(outline,1.8),S(0xffffff,.44,.33),2*count);
    const warm=new T.Color(0xff9d0c),inner=new T.Color(0x5f6975),outer=new T.Color(0xbcc4ca);
    const coordinates=new Float64Array(2*(count+1)),matrix=new T.Matrix4();
    const paintMarkers=active=>{
      rimIndex.visible=active;
      for(let i=0;i<count;i++){
        const mark=((i+16)%36)<3;
        const color=active&&mark?warm:i%2?outer:inner;
        plates.setColorAt(2*i,color);plates.setColorAt(2*i+1,color);
      }
      plates.instanceColor.needsUpdate=true;
    };
    // A chord leaving a sprocket is oblique to the tangent. Compute where
    // the next roller meets the straight at exactly one pitch, then share
    // the small residual between both ends of the straight. The correction
    // vanishes as either endpoint reaches tangency.
    function tangentOffset(t,radius,step){
      const f=t-Math.floor(t),turn=(1-f)*step;
      const sag=radius*(1-cos(turn));
      return (Math.sqrt(pitch*pitch-sag*sag)-radius*sin(turn))/pitch-f;
    }
    function placeLinks(phase){
      // Increasing phase carries the upper (driving) run towards the engine.
      let t=((-phase%count)+count)%count;
      const upperStart=tangentOffset(t,r,frontStep);
      const upperEnd=-tangentOffset(span-t,R,rearStep);
      const lowerStart=tangentOffset(t-span-wrap,R,rearStep);
      const lowerEnd=-tangentOffset(2*span+wrap-t,r,frontStep);
      for(let i=0;i<count;i++,t++){
        if(t>=count)t-=count;
        let x,y;
        if(t<span){
          const d=t+upperStart+(upperEnd-upperStart)*t/span;
          x=first[0]+d*ux;y=first[1]+d*uy;
        }else if(t<span+wrap){
          const a=upper-(t-span)*rearStep;
          x=rear[0]+R*cos(a);y=rear[1]+R*sin(a);
        }else if(t<2*span+wrap){
          const s=t-span-wrap,d=s+lowerStart+(lowerEnd-lowerStart)*s/span;
          x=last[0]-d*lx;y=last[1]-d*ly;
        }else{
          const a=lower-(t-2*span-wrap)*frontStep;
          x=c[0]+r*cos(a);y=c[1]+r*sin(a);
        }
        coordinates[i*2]=x;coordinates[i*2+1]=y;
      }
      coordinates[count*2]=coordinates[0];coordinates[count*2+1]=coordinates[1];
      for(let i=0;i<count;i++){
        const x=coordinates[2*i],y=coordinates[2*i+1],dx=coordinates[2*i+2]-x,dy=coordinates[2*i+3]-y;
        matrix.makeTranslation(x,y,z);
        rollers.setMatrixAt(i,matrix);pins.setMatrixAt(i,matrix);
        const a=dx/pitch,b=dy/pitch,offset=i%2?7.7:5.55;
        matrix.set(a,-b,0,x+dx/2, b,a,0,y+dy/2, 0,0,1,z+offset, 0,0,0,1);
        plates.setMatrixAt(2*i,matrix);
        matrix.elements[14]=z-offset;
        plates.setMatrixAt(2*i+1,matrix);
      }
      pins.instanceMatrix.needsUpdate=rollers.instanceMatrix.needsUpdate=plates.instanceMatrix.needsUpdate=true;
    }
    let previous=0,marked=false;
    paintMarkers(false);placeLinks(0);
    drive?.(state=>{
      const active=!!state.mode&&state.mode!=='off';
      if(active!==marked){paintMarkers(active);marked=active}
      // Brake mode rotates the whole wheel group directly from its own
      // wheel speed. Leave the drivetrain angle available for the return trip.
      const angle=state.mode==='brake'?0:state.rear;
      frontHub.rotation.z=state.output;
      // The manual specifies 3.142, while the drawing uses integer 44/14.
      // Keep shaft/hub angles exact and phase the drawn tooth profile to
      // the chain so the small rounding discrepancy cannot build up.
      teeth.rotation.z=angle*rearCount/frontCount-state.output;
      if(angle===previous)return;
      previous=angle;
      for(const rotor of rotors)rotor.rotation.z=angle;
      placeLinks(angle/rearStep);
    });
    const ch=mount('chain','guard');
    block(ch,dark,[[218,430],[330,437],[442,443],[514,451],[648,453],[771,456],[804,449],[779,465],[440,477],[382,470],[302,457],[219,447]],140,5,1.3);
    block(ch,black,[[215,445],[431,469],[763,458],[800,452],[787,462],[432,478],[215,450]],118,43,1.4);
    for(const x of [390,523]){
      const y=x===390?446:456;
      block(ch,alloy,[[x-10,y-103],[x+10,y-104],[x+11,y+5],[x-10,y+6]],146,6,1.5);
      bolt(ch,[x,y],152,1,5,dull);bolt(ch,[x,y-94],165,1,5);
    }
    // Short rear hugger over the forward quadrant of the tyre.
    const points=[],index=[],edgeA=[],edgeB=[];
    for(let i=0;i<=24;i++)for(let j=0;j<=12;j++){
      const u=(j-6)/6;
      const a=pi*(.922-.407*i/24)+.044*u*u;
      const rad=345-22*u*u-20*u**4;
      points.push(...center(rear,a,rad,98*u));
      if(!j)edgeA.push(center(rear,a,rad,98*u));
      if(j===12)edgeB.push(center(rear,a,rad,98*u));
      if(i&&j){
        const n=i*13+j;
        index.push(n-14,n-1,n-13,n-1,n,n-13);
      }
    }
    const h=new T.BufferGeometry();
    h.setAttribute('position',new T.Float32BufferAttribute(points,3));h.setIndex(index);h.computeVertexNormals();
    const hugger=detail(ch,'rearHugger');
    add(hugger,S(0x1c2026,.13,.46,{side:T.DoubleSide}),h);
    for(const path of [edgeA,edgeB])line(hugger,dark,path,1.65,26,6);
    line(hugger,dark,Array.from({length:13},(_,i)=>points.slice((24*13+i)*3,(24*13+i)*3+3)),1.6,18,6);
    for(let s of [-1,1])rod(hugger,dark,[389,388,s*144],[409,402,s*96],9);
  }
  finalDrive();finish();
};

// Four chamber cutaway.  Lengths are in mm in the same tilted coordinates
// as makePowerplant.  Stroke colours and gas motion are visual cues only.
window.makeCombustion=function makeCombustion({T,part,drive}){
  const root=new T.Group();
  root.name='cylinder-sections';
  root.userData.gas=true;
  root.position.set(-110,383,0);
  root.rotation.z=.35;
  part('block').add(root);
  const D=ZXDrive,Y=new T.Vector3(0,1,0);
  const V=(x,y,z)=>new T.Vector3(x,y,z);
  const palette=D.colors.map(c=>new T.Color(c));
  const unfuelled=new T.Color(0x69c1ee);
  const vessels=[];
  const lathe=(points,n=48)=>new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n);
  function mesh(parent,name,geo,mat,y=0,selectable=false){
    const obj=new T.Mesh(geo,mat);
    obj.name=name;obj.userData.gas=true;obj.position.y=y;
    if(!selectable)obj.raycast=()=>{};
    parent.add(obj);return obj;
  }
  const polished=new T.MeshStandardMaterial({color:0xb6c1ce,metalness:.77,roughness:.29});
  const edge=lathe([[29.52,0],[31.7,0],[32.15,.4],[32.15,1.1],[31.7,1.5],[29.52,1.5],[29.52,0]]);
  const sleeve=new T.CylinderGeometry(31.1,31.1,79.2,52,1,true);
  const surface=`
    varying vec3 p, n, eye;
    void main(){
      p=position;
      n=normalize(normalMatrix*normal);
      vec4 mv=modelViewMatrix*vec4(p,1.);
      eye=-mv.xyz;
      gl_Position=projectionMatrix*mv;
    }`;
  const glass=new T.ShaderMaterial({
    transparent:true,depthWrite:false,vertexShader:surface,
    fragmentShader:`
      varying vec3 p,n,eye;
      void main(){
        vec3 normalV=normalize(n);
        float rim=pow(1.-max(dot(normalV,normalize(eye)),0.),2.);
        float gloss=pow(max(dot(normalV,normalize(vec3(-.63,.2,.85))),0.),38.);
        vec3 tint=mix(vec3(.52,.67,.87),vec3(.12,.22,.36),rim);
        gl_FragColor=vec4(mix(tint,vec3(1.),gloss),.07+.65*rim+.22*gloss);
        #include <colorspace_fragment>
      }`
  });
  // Deck 150.1, crown at TDC 148.5, shallow dome +4 at its centre.
  // Only the bottom ring moves. The roof is fixed around the electrodes.
  const chamberProfile=[[29.32,105.5],[29.32,150.1]];
  for(let j=1;j<=12;j++){
    const u=1-j/12;
    chamberProfile.push([29.32*u,150.1+4*(1-u*u)]);
  }
  function chargeMaterial(){
    return new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      uniforms:{pigment:{value:palette[0]},phase:{value:0},ignition:{value:360},crown:{value:105.5}},
      vertexShader:surface,fragmentShader:`
        varying vec3 p,n,eye;
        uniform vec3 pigment;
        uniform float phase,ignition,crown;
        void main(){
          float height=clamp((p.y-crown)/(154.1-crown),0.,1.);
          float facing=max(dot(normalize(n),normalize(eye)),0.);
          float rim=pow(1.-facing,2.);
          float stroke=mod(phase,180.)/180.;
          float packedGas=1.-clamp((148.5-crown)/43.,0.,1.);
          float ripple=sin(.23*p.y+.084*p.x+4.*stroke)*cos(.17*p.z+.07*p.x-5.*stroke);
          vec3 gas=pigment*(.78+.28*height+.09*ripple+.34*packedGas-.48*rim);
          float flame=0.;
          if(phase>=ignition && phase<540.){
            // A moving flame front on the section, measured from the plug.
            float burn=(phase-ignition)/180.;
            float dist=length(p-vec3(0.,152.4,0.));
            float edge=burn*183.-dist+1.5*ripple;
            float lit=smoothstep(-6.,2.,edge);
            flame=lit*(1.-smoothstep(.26,.73,burn));
            vec3 hot=mix(vec3(1.,.29,.022),vec3(1.,.85,.29),exp(-abs(edge)*.094));
            gas=mix(gas,hot,flame);
          }
          gas+=vec3(.12)*pow(facing,16.)*(.45+.55*height);
          float alpha=.69+.13*facing+.12*packedGas+.06*flame;
          gl_FragColor=vec4(gas,alpha);
          #include <colorspace_fragment>
        }`
    });
  }
  // A short white-blue arc in the real gap and an enlarged optical flare
  // keep the exact firing instant visible through a closed cylinder head.
  const arcPath=new T.CatmullRomCurve3([V(0,153,0),V(-.16,152.7,.06),V(.15,152.2,-.15),V(0,151.8,0)]);
  const discharge=new T.TubeGeometry(arcPath,9,.15,6);
  const bright=new T.MeshBasicMaterial({color:0xecfbff});
  const glowPlane=new T.PlaneGeometry(38,38);
  function flareMaterial(){
    return new T.ShaderMaterial({
      transparent:true,depthWrite:false,depthTest:false,uniforms:{intensity:{value:0}},
      vertexShader:`
        varying vec2 at;
        void main(){
          at=uv*2.-1.;
          vec4 centre=modelViewMatrix*vec4(0.,0.,0.,1.);
          centre.xy+=position.xy;
          gl_Position=projectionMatrix*centre;
        }`,
      fragmentShader:`
        uniform float intensity;
        varying vec2 at;
        void main(){
          float rr=length(at);
          float radial=1.-smoothstep(.05,.97,rr);
          float ray=exp(-min(abs(at.x),abs(at.y))*51.)*radial;
          float hot=1.-smoothstep(.035,.45,rr);
          vec3 colour=mix(vec3(1.,.32,.014),vec3(1.,.98,.69),max(hot,ray));
          gl_FragColor=vec4(colour,clamp(intensity*(hot+ray+.58*radial*radial),0.,1.));
          #include <colorspace_fragment>
        }`
    });
  }
  // Two curved channels at each port show which valves admit / expel gas.
  const arrow=lathe([[0,-6],[1.35,-6],[1.35,.6],[3.65,.6],[0,7]],14);
  const paths=[];
  for(const side of [1,-1])for(const sign of [1,-1]){
    // The stream splits, passes around the outer margin of each open
    // valve and turns back toward the centre of the bore.
    const path=new T.CatmullRomCurve3([
      V(side*82,187,sign*6),V(side*58,184,sign*10),
      V(side*36,177,sign*20),V(side*23.5,165,sign*21),
      V(side*19.7,152,sign*19.7),V(side*20,147,sign*20),
      V(side*13.5,131,sign*15)
    ],false,'catmullrom',.45);
    const tube=new T.TubeGeometry(path,36,4.9,10,false);
    // Taper the transparent guide as it reaches the valve curtain.
    const positions=tube.attributes.position,centre=new T.Vector3(),point=new T.Vector3();
    for(let j=0;j<=36;j++){
      path.getPointAt(j/36,centre);
      const width=T.MathUtils.smoothstep(centre.y,149,164);
      for(let k=0;k<=10;k++){
        const index=11*j+k;
        point.fromBufferAttribute(positions,index).lerp(centre,1-width);
        positions.setXYZ(index,point.x,point.y,point.z);
      }
    }
    paths.push({path,side,sign,tube});
  }
  for(let i=0;i<4;i++){
    const chamber=new T.Group();chamber.userData.gas=true;chamber.userData.index=i;
    chamber.name='bore-'+(4-i);chamber.position.z=72*(i-1.5);root.add(chamber);
    const liner=mesh(chamber,'liner',sleeve,glass,109.8);liner.renderOrder=4;
    for(const y of [68.75,149.35])mesh(chamber,'deck-ring',edge,polished,y,true);
    const body=lathe(chamberProfile);
    // Keep the full-stroke bounds even if picking starts at top dead centre.
    body.computeBoundingBox();body.computeBoundingSphere();
    const gas=mesh(chamber,'charge',body,chargeMaterial(),0,true);
    gas.renderOrder=2;
    const arc=mesh(chamber,'spark',discharge,bright);
    const flare=mesh(chamber,'flare',glowPlane,flareMaterial(),152.4);
    flare.renderOrder=12;
    const jets=paths.map(({path,side,sign,tube})=>{
      const col=side>0?palette[0]:palette[3];
      const conduit=mesh(chamber,'flow-path',tube,new T.MeshBasicMaterial({
        transparent:true,depthWrite:false,color:col
      }));
      const colour=side>0?0x087cc8:0x52687f;
      const pointer=new T.MeshBasicMaterial({color:colour,transparent:true,depthWrite:false});
      const stream=Array.from({length:3},()=>mesh(chamber,'flow-arrow',arrow,pointer));
      for(const m of stream)m.renderOrder=5;
      return {stream,conduit,side,sign,path,pointer};
    });
    vessels.push({gas,jets,arc,flare,chamber});
  }
  const tangent=new T.Vector3(),hot=new T.Color(0xf05437);
  drive(d=>{
    const tcs=d.mode==='tcs';
    if(d.mode!=='cycle'&&d.mode!=='flow'&&!(tcs&&['throttle','engine','signal'].includes(d.tcs.view)))return;
    const isolated=tcs?d.tcs.view==='throttle':d.mode==='flow'&&d.airView==='port';
    for(const [i,{gas,jets,arc,flare,chamber}] of vessels.entries()){
      chamber.visible=!isolated||i===4-d.cylinder;
      const phase=D.cycle(d,i);
      const angle=phase*Math.PI/180,dx=21.5*Math.sin(angle);
      const crown=21+21.5*Math.cos(angle)+Math.sqrt(106*106-dx*dx);
      const attr=gas.geometry.attributes.position;
      for(let j=0;j<attr.count;j+=chamberProfile.length)attr.setY(j,crown);
      attr.needsUpdate=true;
      const u=gas.material.uniforms;
      // Gas and spark follow the same cylinder event. Valve lift and the
      // piston stay on the physical crank phase even during a skipped cycle.
      const skip=tcs&&ZXTCS.skip(d,i),delay=tcs&&!skip?ZXTCS.delay(d,i):0;
      const ignition=skip?720:360+delay;
      u.phase.value=phase;u.ignition.value=ignition;u.crown.value=crown;
      u.pigment.value=skip?unfuelled:phase>=360&&phase<ignition?palette[1]:palette[Math.floor(phase/180)];
      const level=skip?0:D.spark(phase-delay);
      arc.visible=flare.visible=level>0;
      flare.material.uniforms.intensity.value=Math.sqrt(level);
      for(const {stream,conduit,side,sign,path,pointer} of jets){
        if(side<0){
          const emission=d.mode==='flow';
          conduit.material.color.copy(skip?unfuelled:emission?hot:palette[3]);
          pointer.color.setHex(skip?0x087cc8:emission?0xe54522:0x52687f);
        }
        const amount=D.lift(phase,side>0);
        const cut=tcs?isolated&&side<0:d.mode==='flow'&&(side>0?d.airView==='outlet':['inlet','port'].includes(d.airView));
        const flow=!cut&&amount>.003;
        conduit.visible=flow;conduit.material.opacity=amount*.18;
        pointer.opacity=Math.min(1,amount*3);
        for(let k=0;k<stream.length;k++){
          const obj=stream[k];
          obj.visible=flow;
          if(!flow)continue;
          const t=(phase/180*1.32+k/3+(sign+1)/15)%1;
          const pos=side>0?t:1-t;
          path.getPointAt(pos,obj.position);path.getTangentAt(pos,tangent);
          obj.quaternion.setFromUnitVectors(Y,tangent.multiplyScalar(side));
          const seat=.35+.65*T.MathUtils.smoothstep(Math.abs(obj.position.y-149),1,9);
          const room=T.MathUtils.smoothstep(obj.position.y-crown,0,9);
          obj.scale.setScalar(Math.min(1,10*t,10*(1-t),seat,room));
        }
      }
    }
  });
};

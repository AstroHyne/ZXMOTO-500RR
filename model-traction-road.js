// TCS rig, in mm. The motorcycle faces -X in the model. In its moving frame
// ground marks therefore sweep towards +X. Neither wheel drives the ground.
window.makeTractionRoad=function({T,part,drive}){
 const root=new T.Group();
 root.name='tractionRoad';root.userData.tcs=true;
 part('lines').add(root);
 const tau=2*Math.PI,vector=(...p)=>new T.Vector3(...p);
 const clamp=x=>Math.min(1,Math.max(0,x));
 const noPick=()=>{};
 function attach(g,obj,name){
  obj.name=name;obj.userData.dynamicMat=true;obj.raycast=noPick;
  g.add(obj);return obj;
 }
 const basic=(color,options={})=>new T.MeshBasicMaterial({color,...options});
 const frontColor=0x1476d3,rearColor=0xe76b12;
 // A soft-edged strip in the same studio as the disassembly. The marks
 // are 100 mm apart with a longer stroke every 500 and 1,000 mm. Use
 // a 4 m texture period to preserve precision on long runs and replay.
 const floor=new T.ShaderMaterial({
  transparent:true,depthWrite:false,extensions:{derivatives:true},
  uniforms:{distanceMm:{value:0},surface:{value:1}},
  vertexShader:`
   varying vec2 plane;
   void main(){
    plane=position.xz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 plane;
   uniform float distanceMm,surface;
   float grain(vec2 pos){
    vec3 p=fract(pos.xyx*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
   }
   float line(float dist,float halfWidth,float px){
    return 1.-smoothstep(halfWidth-px,halfWidth+px,abs(dist));
   }
   float mark(float x,float pitch,float width,float px){
    return line(mod(x+pitch*.5,pitch)-pitch*.5,width,px);
   }
   void main(){
    float x=plane.x-distanceMm;
    float z=abs(plane.y);
    float dx=max(.5,fwidth(x)*.7),dz=max(.5,fwidth(z)*.7);
    float wet=step(.5,surface),paint=step(1.5,surface);
    float outer=(1.-smoothstep(1100.,1700.,abs(plane.x)))*(1.-smoothstep(295.,575.,z));
    vec3 c=mix(vec3(.649,.66,.698),vec3(.358,.499,.634),wet);
    vec2 samplePos=vec2(mod(x,4000.),plane.y);
    float shine=sin(samplePos.x*.00942478+.28*sin(plane.y*.061));
    float ripple=sin(samplePos.x*.034558+.55*sin(plane.y*.18));
    float grainSize=grain(floor(samplePos/vec2(5.+10.*wet,4.)));
    c+=.025*(grainSize-.5)+wet*(.054*shine+.02*ripple+.032*cos(plane.y*.11));
    float stripes=line(mod(x+.26*plane.y+250.,500.)-250.,106.,dx+.26*dz);
    c=mix(c,vec3(.84,.892,.969),paint*stripes*.82*(1.-smoothstep(164.,174.,z)));
    float thin=mark(x,100.,2.1,dx)*line(z-301.,14.,dz);
    float med=mark(x,500.,3.2,dx)*line(z-288.,27.,dz);
    float major=mark(x,1000.,5.,dx)*line(z-270.,45.,dz);
    float lane=line(z-319.,2.2,dz);
    float dashes=mark(x,1000.,190.,dx)*line(z-377.,14.,dz);
    c=mix(c,vec3(.96,.98,1.),dashes);
    c=mix(c,vec3(.095,.161,.248),max(max(major,med),max(thin,lane))*.88);
    float axle=min(abs(plane.x-697.5),abs(plane.x+697.5));
    float shadow=exp(-pow(axle/134.,2.)-pow(z/73.,2.));
    c*=1.-.61*shadow;
    gl_FragColor=vec4(c,outer*.92);
    #include <colorspace_fragment>
   }`
 });
 const road=attach(root,new T.Mesh(new T.PlaneGeometry(3480,1170).rotateX(-Math.PI/2),floor),'tractionSurface');
 road.position.y=-2;road.renderOrder=-10;
 // Small radial witness marks on both sidewalls follow the wheel angles.
 // The profiles are the outside of the tyres in model-wheels.js.
 const markers=[];
 function marker(front){
  const g=new T.Group();
  const name=front?'front':'rear';
  g.name=name+'Witness';
  root.add(g);markers.push(g);
  g.position.set(front?-697.5:697.5,front?300:315,0);
  const val=front?2.55:5.86;
  const profile=front?[[216,54],[224,53],[237,59],[249,63],[261,62],[276,56]]:
                       [[216,80],[227,80],[239,87],[253,92],[266,93],[286,82]];
  const type=basic(front?frontColor:rearColor,{side:T.DoubleSide});
  const white=basic(0xf8fbff,{side:T.DoubleSide});
  for(const side of [-1,1]){
   for(const [lo,hi,m] of [[-.06,.06,type],[-.087,-.071,white]]){
    const xyz=[],indices=[];
    for(const [r,z] of profile){
     for(const a of [val+lo,val+hi])xyz.push(r*Math.cos(a),r*Math.sin(a),side*z);
     const n=xyz.length/3;
     if(n>=4)indices.push(n-4,n-3,n-2,n-2,n-3,n-1);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    geo.setIndex(indices);
    attach(g,new T.Mesh(geo,m),name+'Tick');
   }
  }
 }
 marker(true);marker(false);
 // This arrow represents tyre surface motion relative to the road, not
 // the forward friction force. Direction and length follow positive slip.
 const drift=new T.Group();drift.name='slipVector';root.add(drift);
 const orange=basic(rearColor),cap=basic(0xfff0cb);
 const shaft=attach(drift,new T.Mesh(new T.CylinderGeometry(6.5,6.5,1,14).rotateZ(-Math.PI/2),orange),'slipShaft');
 const tip=attach(drift,new T.Mesh(new T.ConeGeometry(19,39,16).rotateZ(-Math.PI/2),orange),'slipArrow');
 attach(drift,new T.Mesh(new T.SphereGeometry(9,16,9),cap),'slipOrigin');
 drift.position.set(697.5,11,74);
 // Deterministic ballistic spray. More slip means a greater tangential
 // kick. Droplets are qualitative, not a hydrodynamic simulation.
 const droplets=attach(root,new T.InstancedMesh(
  new T.SphereGeometry(1,7,5),
  basic(0xffffff,{transparent:true,opacity:.81,depthWrite:false}),94
 ),'tractionSpray');
 droplets.frustumCulled=false;
 droplets.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const seed=i=>{const q=Math.sin((i+13)*784.321)*9371.325;return q-Math.floor(q)};
 const tracks=Array.from({length:droplets.count},(_,i)=>{
  // Additional spray from rear wheelspin stays at the rear contact patch.
  const rear=i>=5;
  const color=new T.Color(0x0874b7).lerp(new T.Color(0xc7f2ff),seed(i+900));
  droplets.setColorAt(i,color);
  return {rear,phase:seed(i),up:.4+.6*seed(i+100),side:(i%2?1:-1),spread:seed(i+210),
    kick:.4+.6*seed(i+380),size:1.2+2.5*seed(i+520)};
 });
 const dummy=new T.Object3D(),up=vector(0,1,0),dir=vector();
 function spray(time,v,intensity,wet){
  const roadSpeed=clamp(v/15);
  droplets.visible=wet&&(v>.15||intensity>.005);
  droplets.count=droplets.visible?Math.round(15*roadSpeed+79*intensity):0;
  if(!droplets.count)return;
  for(let i=0;i<droplets.count;i++){
   const a=tracks[i],spin=a.rear?intensity:0;
   const vy=a.up*(.29+.32*roadSpeed+1.02*spin),vx=a.kick*(.71+1.42*roadSpeed+1.63*spin);
   const vz=a.side*(.14+a.spread*(.46+.71*spin));
   // Fixed emission times keep the droplets continuous as the grip changes.
   const period=2*a.up*(a.rear?1.63:.61)/9.81;
   const life=2*vy/9.81,t=Math.min(life,(time+a.phase*period)%period);
   const r=a.size*(.6+.63*spin)*Math.min(1,12*t/life,10*(1-t/life),a.rear?1:v/2);
   dummy.position.set((a.rear?720:-678)+1000*vx*t,1+1000*t*(vy-4.905*t),a.side*23+1000*t*vz);
   dir.set(vx,vy-9.81*t,vz).normalize();
   dummy.quaternion.setFromUnitVectors(up,dir);
   dummy.scale.set(r,r*(1.42+spin),r);
   dummy.updateMatrix();droplets.setMatrixAt(i,dummy.matrix);
  }
  droplets.instanceMatrix.needsUpdate=true;
 }
 drive(d=>{
  if(d.mode!=='tcs')return;
  const t=d.tcs,c=t[t.enabled?'on':'off'];
  const show=t.view==='road'||t.view==='signal'||t.view==='contact';
  // The viewer controls root visibility along with the other cutaways.
  road.visible=show;
  for(const m of markers)m.visible=show;
  if(!show){drift.visible=droplets.visible=false;return}
  floor.uniforms.distanceMm.value=1000*(c.distance%4);
  floor.uniforms.surface.value=t.surface;
  markers[0].rotation.z=c.frontAngle;markers[1].rotation.z=d.rear??c.rearAngle;
  const slipSpeed=Math.max(0,ZXTCS.R*c.omega-c.v);
  const intensity=1-Math.exp(-slipSpeed/6);
  drift.visible=intensity>.008;
  const length=330*intensity;
  shaft.scale.x=length;shaft.position.x=length*.5;tip.position.x=length+19.5;
  spray(t.time,c.v,intensity,t.surface!==0);
 });
};

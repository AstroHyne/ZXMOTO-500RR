// Same X-aligned rotating rubber sleeve in the cockpit and in the hand control.
// The stationary housing and bar end are intentionally independent.
window.ZXGrip=(()=>{
 function build(T){
  const mount=new T.Group(),twist=new T.Group();
  mount.name='throttleAssembly';twist.name='throttleSleeve';mount.add(twist);
  const mat=(color,metalness=.25,roughness=.48,extra={})=>new T.MeshStandardMaterial({color,metalness,roughness,...extra});
  const rubber=mat(0x171e26,.02,.68),base=mat(0x222935,.44),steel=mat(0x9aa9b9,.72,.29),
   dark=mat(0x111620,.28),ink=mat(0xfafcff),accent=mat(0x3188ff,.25,.28,{emissive:0x0b347b});
  function drum(g,x,len,r,m,other=r,n=44){
   const obj=new T.Mesh(new T.CylinderGeometry(other,r,len,n),m);obj.rotation.z=-Math.PI/2;obj.position.x=x;g.add(obj);return obj;
  }
  const texture=document.createElement('canvas');texture.width=512;texture.height=512;
  const ctx=texture.getContext('2d');
  ctx.fillStyle='#141820';ctx.fillRect(0,0,512,512);
  for(let j=0;j<34;j++)for(let i=-1;i<33;i++){
   const x=i*16+(j%2)*8,y=512*j/34;
   ctx.fillStyle='#414954';ctx.beginPath();ctx.moveTo(x,y-6);ctx.lineTo(x+6,y);
   ctx.lineTo(x,y+6);ctx.lineTo(x-6,y);ctx.fill();
   ctx.fillStyle='#252c36';ctx.beginPath();ctx.moveTo(x-6,y);ctx.lineTo(x+6,y);ctx.lineTo(x,y+6);ctx.fill();
  }
  const map=new T.CanvasTexture(texture);map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;
  drum(twist,61,116,17.1,mat(0xffffff,.09,.61,{map,bumpMap:map,bumpScale:.4}));
  for(const x of [5,11,32,59,86,110,117])drum(twist,x,2.4,17.7,rubber);
  drum(twist,4,5,23,rubber,21);
  drum(twist,1.7,2,23,base);
  drum(twist,120,5,17.9,rubber);
  drum(mount,126,7,16,dark);drum(mount,131,3,17.2,steel);
  drum(mount,140,15,17.4,base,15);drum(mount,148,2.6,15,dark,13);drum(mount,150,2.5,8,steel,8,6);
  function stripe(g,x,r,len,angle,m,w){
   const obj=new T.Mesh(new T.BoxGeometry(len,w,.85),m);
   obj.position.set(x,r*Math.sin(angle),r*Math.cos(angle));obj.rotation.x=-angle;g.add(obj);
  }
  for(const a of [-1.19, .75,2.65,4.25]){
   stripe(twist,16,17.85,19,a,ink,1.2);
   stripe(twist,95,17.85,27,a,base,1.6);
  }
  stripe(twist,2,23,4,.75,accent,3);
  drum(mount,-4,9,22,base);drum(mount,-9,2.6,22.4,dark);
  for(let i=-4;i<=4;i++)stripe(mount,-4,22.15,i%2?3.2:6,i*.1875,i===4?accent:ink,1.1);
  return {mount,twist};
 }
 function preview(T){
  const {mount,twist}=build(T),scene=new T.Scene();
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  const c=renderer.domElement;c.setAttribute('aria-hidden','true');
  renderer.setSize(810,240,false);
  const camera=new T.OrthographicCamera(-121.5,121.5,36,-36,1,900);
  camera.position.set(121,25,360);camera.lookAt(52,0,0);scene.add(mount);
  const housing=new T.MeshStandardMaterial({color:0x2d3440,roughness:.47});
  const red=new T.MeshStandardMaterial({color:0xdc2a21});
  const cowl=new T.Mesh(new T.CylinderGeometry(25,25,34,40),housing);cowl.rotation.z=Math.PI/2;cowl.position.x=-26;scene.add(cowl);
  const cap=new T.Mesh(new T.CylinderGeometry(22,20,11,32),housing);cap.rotation.z=Math.PI/2;cap.position.x=-48;scene.add(cap);
  const sw=new T.Mesh(new T.BoxGeometry(22,11,12),red);sw.position.set(-26,18,16);sw.rotation.x=-.38;scene.add(sw);
  const mark=new T.Mesh(new T.BoxGeometry(7,1,1),new T.MeshBasicMaterial({color:0xffffff}));mark.position.set(-26,20,22);scene.add(mark);
  scene.add(new T.HemisphereLight(0xffffff,0x8997a8,1.75));
  for(const [x,y,z,power] of [[120,250,140,2.45],[-50,45,-100,2.4],[0,-80,120,.72]]){
   const sun=new T.DirectionalLight(0xf7fbff,power);sun.position.set(x,y,z);scene.add(sun);
  }
  let previous=-1;
  function show(host,value){
   if(c.parentElement!==host){host.prepend(c);previous=-1}
   if(previous===value)return;
   previous=value;twist.rotation.x=value*1.5;renderer.render(scene,camera);
  }
  function dispose(){
   const materials=new Set();
   scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();materials.add(o.material)}});
   for(const m of materials){m.map?.dispose();m.dispose()}
   renderer.dispose();renderer.forceContextLoss();c.remove();
  }
  return {show,dispose};
 }
 return {build,preview};
})();

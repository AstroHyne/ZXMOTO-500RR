const cwd=__dirname+"/..";
global.window=global;
const assert=require('node:assert/strict');
const T=require(cwd+'/assets/three.min.js');
for(const src of ['drivetrain.js','model-gas.js','model-engine.js'])require(cwd+'/'+src);
let d=ZXDrive.create();
const groups={},updates=[];
const env={T,part:id=>groups[id]??=new T.Group(),drive:f=>updates.push(f)};
makePowerplant(env);makeCombustion(env);
const group=groups.block.getObjectByName('cylinder-sections');
const assemblies=group.children.map((ch,i)=>({
  phaseIndex:i,
  piston:groups.pistons.children.find(c=>c.userData.index===i),
  gas:ch.getObjectByName('charge'),
  spark:ch.getObjectByName('spark'),
  flow:ch.children.filter(el=>el.name==='flow-arrow'),
}));
d.mode='cycle';
for(let j=-720;j<=1440;j++){
  d.crank=j/180*Math.PI;
  for(const update of updates)update(d);
  const stages=new Set();
  let sparks=0;
  for(const {piston,gas,spark,flow,phaseIndex:i} of assemblies){
    const top=21+Math.hypot(piston.position.x+110,piston.position.y-383);
    const phase=ZXDrive.cycle(d,i);
    const u=gas.material.uniforms;
    stages.add(Math.floor(phase/180));
    sparks+=spark.visible;
    assert(Math.abs(top-u.crown.value)<1e-7);
    assert(Math.abs(top-gas.geometry.attributes.position.getY(0))<.00001);
    assert(top<=148.5+1e-8&&top>=105.5-1e-8);
    assert.equal(spark.visible,phase>=360&&phase<386);
    const level=Math.max(ZXDrive.lift(phase,true),ZXDrive.lift(phase,false));
    assert.equal(flow.filter(el=>el.visible).length,level>.003?6:0);
  }
  assert.equal(stages.size,4);assert(sparks<=1)
}
console.log('2161 sampled angles checked');

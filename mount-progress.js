// A fixing belongs to one physical site. A seam shared between panels, or
// an engine mount viewed from either drawing, has only one removal state.
window.ZXFixings=(()=>{
 const {engine,names,before,after}=ZXOrder;
 const byPart=new Map(),bySite=new Map(),history=[];
 let gone=new Set(),removed=[],motion=[];
 const points=id=>byPart.get(id)||[];
 function add(site,ids,index=0){
   if(bySite.has(site)||!ids.length)throw Error('Duplicate or empty attachment '+site.plate);
   const p={site,ids,index,removed:new Set()};
   bySite.set(site,p);
   for(const id of ids){
     if(!byPart.has(id))byPart.set(id,[]);
     byPart.get(id).push(p);
   }
 }
 function register(sites,rules){
   for(const site of sites){
     const extra=[...ZXWheelReuse(site),...ZXElectricReuse(site),...ZXMotorReuse(site)];
     if(extra.length)add(site,extra);
     else for(const {ids,index} of rules(site))add(site,ids,index);
   }
 }
 register([...ZXBodyFittings,...ZXOtherFittings],ZXMountRulesBody);
 register([...ZXPowerFittings,...ZXFrameFittings],ZXMountRulesMech);
 for(const site of [...ZXWheelSteps,...ZXMotorSteps,...ZXElectricSteps])add(site,[site.owner]);
 // Frame bolts are also accessible from the head and the case. No need
 // to undo the fasteners holding the engine itself together.
 const mounts=[...bySite.values()].filter(p=>p.site.plate==='7334'&&p.site.mate==='frame');
 byPart.set('engine',mounts);
 add({plate:'7377',owner:'coverR',at:[12,499,-158],axis:[0,.97,-.24],items:[[1,'end',9,20]],
   label:'离合拉索端头',action:'脱开',restore:'接回',
   why:'拉索端头扣在右侧分离摇臂上。脱开端头后，手柄和拉索可留在车架一侧。',
   build({T,g,mesh,solid}){
     mesh(g,new T.CylinderGeometry(4,4,12,24),0xb5bcca,0,0,0);
     mesh(g,new T.CylinderGeometry(1.25,1.25,22,12).rotateZ(Math.PI/2),0x687381,13,0,0);
     return true;
   }},['coverR','engine']);

 const taken=p=>p.removed.has(p.index);
 const pending=id=>points(id).filter(p=>!taken(p));
 const carried=id=>gone.has('engine')&&engine.has(id)&&!gone.has(id);
 const off=id=>gone.has(id)||carried(id)||id==='engine'&&[...engine].every(k=>gone.has(k));
 const missing=p=>p?.ids.find(off);
 function refresh(){
   removed=Object.keys(ASSEMBLY.parts).filter(off);
 }
 // Postorder gives the actual sequence for both directions of a job.
 // Engine is a virtual assembly. Carried components keep their internal
 // fasteners, including the ones the user had previously undone.
 function plan(ids,take){
   const seen=new Set(),result=[];
   function walk(id,why=''){
     if(seen.has(id)||off(id)===take)return;
     seen.add(id);
     if(!take&&engine.has(id)&&gone.has('frame'))walk('frame','发动机需要车架支承。');
     if(!take&&engine.has(id)&&gone.has('engine')){
       walk('engine','该部件随发动机总成移出。');
       if(carried(id))return;
     }
     if(!take&&id==='engine'&&!gone.has(id)){
       for(const k of engine)walk(k,'逐件装回已分解的机体。');
       return;
     }
     for(const edge of (take?before:after)[id])walk(edge.id,take?edge.why:names[edge.id].name+'需要先就位。');
     result.push({id,why});
   }
   ids.forEach(id=>walk(id));
   return result;
 }
 function blockers(id){
   return plan([id],!off(id)).filter(x=>x.id!==id);
 }
 function save(affected,context){
   const previous=new Map([...affected].map(p=>[p,[...p.removed]]));
   history.push({gone,previous,context});
   if(history.length>480)history.shift();
 }
 function undo(){
   const entry=history.pop();
   if(!entry)return;
   gone=entry.gone;refresh();motion=[];
   for(const [p,items] of entry.previous){
     p.removed.clear();for(const i of items)p.removed.add(i);
   }
   return entry.context||{};
 }
 function toggle(p,index=p.index){
   if(index===p.index&&missing(p))return false;
   save([p]);motion=[];
   if(!p.removed.delete(index))p.removed.add(index);
   return true;
 }
 function resetPoint(p){
   const keep=missing(p)&&taken(p);
   if(p.removed.size<=Number(!!keep))return;
   save([p]);p.removed.clear();motion=[];
   if(keep)p.removed.add(p.index);
 }
 function modify(ids,take,context,quick=false,reset=false){
   const steps=reset?[...gone].reverse():plan(ids,take).map(x=>x.id);
   if(!reset&&!steps.length)return false;
   if(!reset&&!quick&&steps.some(id=>!ids.includes(id)||take&&pending(id).length))return false;
   const affected=reset?new Set(bySite.values()):new Set(steps.flatMap(points));
   save(affected,context);motion=steps;
   gone=reset?new Set():new Set(gone);
   for(const id of steps)if(take)gone.add(id);else gone.delete(id);
   refresh();
   for(const p of affected){
     if(take)p.removed.add(p.index);
     else if(!missing(p))p.removed.clear();
   }
   return true;
 }
 function describe(p,id){
   const {site,index}=p;
   if(site.label)return {label:site.label,action:site.action,restore:site.restore};
   const doc=byId(site.plate);
   const row=doc.parts.find(r=>r.num===String(site.items[index][0])&&(!site.cn||site.cn===r.cn));
   const refs=ZXJoints.available(site.plate,row);
   const n=refs.findIndex(r=>r.site===site&&r.index===index);
   const mate=p.ids.find(k=>k!==id);
   return {label:row.cn,other:id!=='engine'&&mate&&names[mate].name,
     link:'#plate/'+doc.id+'/'+row.k+'/'+(n+1)+'/'+id};
 }
 return {points,pending,taken,missing,describe,toggle,modify,resetPoint,undo,plan,blockers,off,carried,
   at:site=>bySite.get(site),get all(){return [...bySite.values()]},
   get removed(){return removed},get motion(){return motion},get lifted(){return gone.has('engine')},
   get canUndo(){return history.length>0},
   get changed(){return !!removed.length||[...bySite.values()].some(p=>p.removed.size)}};
})();

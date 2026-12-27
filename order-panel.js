// A selected job stays open while one of its access steps is being performed.
window.makeOrderPanel=function({stage,bench,session:s}){
 const F=ZXFixings,{names,engine,reason}=ZXOrder;
 const pins=document.createElement('div');
 pins.className='order-pins';stage.append(pins);
 const name=id=>names[id].name,hero=id=>id==='engine'?'crankcase':id;
 const access=id=>F.blockers(id).length===0;
 let marked=[],nodes=[];
 function prepare(){
   const id=s.choice;
   s.waiting=id&&!s.free?F.blockers(id):[];
   const show=s.waiting.length&&!s.peer&&!s.solo&&!ZXDrive.active(s.drive);
   const take=!F.off(id);
   s.order=null;pins.hidden=!show;pins.replaceChildren();
   if(!show)return;
   const steps=s.waiting.map((r,i)=>({...r,i,ready:access(r.id)}));
   const selected=steps.find(x=>x.id===s.previewStep)||steps[0];
   marked=steps.filter(x=>x.ready).slice(0,stage.clientWidth<550?4:7);
   if(!marked.includes(selected))marked=[selected,...marked.slice(0,-1)];
   const group=k=>k==='engine'?[...engine]:[k];
   s.order={take,steps,selected,lit:new Set(group(selected.id)),needed:new Set(steps.flatMap(t=>group(t.id)))};
   pins.innerHTML=marked.map(t=>`<div class="order-marker${t===selected?' lit':''}"><i></i>
     <button data-w="prereq" data-id="${t.id}" title="${name(t.id)}" aria-label="查看${name(t.id)}">${t.i+1}</button></div>`).join('');
   nodes=[...pins.children];
 }
 function project(registry,cam,width,height){
   if(!s.order||!nodes.length)return;
   const a=[],point=new THREE.Vector3();
   for(const [index,el] of nodes.entries()){
     const rec=registry.get(hero(marked[index].id));
     rec.bounds.getCenter(point).add(rec.group.position).project(cam);
     const x=width*(1+point.x)/2,y=height*(1-point.y)/2;
     el.hidden=point.z>1||Math.abs(point.x)>1||Math.abs(point.y)>1;
     if(!el.hidden)a.push({el,x,y});
   }
   const margin=bench.classList.contains('wfull')?Math.min(137,height*.26):Math.min(62,height*.22);
   const offsets=ZXMountLayout(a.map(p=>({x:p.x,y:p.y-margin})),width,height-2*margin,width<520?33:40);
   offsets.forEach(({x,y},i)=>{
     y+=margin;
     const {el}=a[i],line=el.firstElementChild;
     const dx=a[i].x-x,dy=a[i].y-y;
     line.style.width=Math.hypot(dx,dy)+'px';
     line.style.transform='rotate('+Math.atan2(dy,dx)+'rad)';
     el.style.transform=`translate(${x}px,${y}px)`;
   });
 }
 function entry(){
   const off=F.off('engine');
   return `<div class="engine-job">
     <button data-w="choose" data-id="engine">${ic('Boxes',20)}<span>发动机总成<small>${off?(F.lifted?'已整体移出':'已分解'):'整机拆装 · 查看顺序'}</small></span></button>
     <button data-w="quick-remove" data-id="engine">${off?'一键装回':'一键拆除'}</button>
    </div>`;
 }
 function body(){
   const take=!F.off(s.choice),verb=take?'拆下':'装回',count=s.waiting.length;
   if(!count)return '';
   if(!s.order)return `<button data-w="show-fix" class="fix-reopen">${ic('ListTree',16)}先${verb} ${count} 组部件</button>`;
   const {steps,selected}=s.order;
   const returnsTogether=!take&&(F.carried(s.choice)||s.choice==='engine'&&!F.lifted);
   const why=take&&s.choice==='engine'&&reason[selected.id]||selected.why;
   return `<section class="order-plan" aria-label="拆装顺序">
    <div class="order-title"><b>需先${verb} <strong>${count}</strong> 组</b>
     <button data-w="undo" ${F.canUndo?'':'disabled'}>${ic('RotateCcw',14)}撤销</button></div>
    <div class="order-focus">
      <div><i>${selected.i+1}</i><b>${name(selected.id)}</b></div><p>${esc(why)}</p>
      <button data-w="prereq" data-id="${selected.id}">${selected.ready?'去'+verb:'查看顺序'}${ic('ArrowRight',15)}</button>
    </div>
    <div class="order-steps" aria-label="选择部件，在车上高亮">
    ${steps.map(t=>`<button data-w="preview-step" data-id="${t.id}" aria-pressed="${selected===t}">
      <i>${t.i+1}</i><span>${name(t.id)}</span><small>${t.ready?'可'+verb:'待解锁'}</small>${ic('Crosshair',15)}</button>`).join('')}
    </div>
    <div class="order-actions">${returnsTogether?'':`<button data-w="prerequisites">${take?'只拆前置部件':'先装回支承件'}</button>`}
     <button data-w="quick-remove" data-id="${s.choice}">${ic('Layers2',16)}一键${take?'拆除':'装回'}</button></div>
    <p>${returnsTogether?(F.carried(s.choice)?name(s.choice)+'将随发动机总成一起装回。':'一键装回会按顺序装好机内各组零件。'):`一键${take?'拆除':'装回'}会依次${verb}以上部件和${name(s.choice)}。`}</p>
   </section>`;
 }
 function legend(){
   const {selected,take}=s.order;
   return `<div class="wtray order-legend">
     <span class="blue-dot">${name(s.choice)}</span><i></i>
     <button data-w="prereq" data-id="${selected.id}"><b>${selected.i+1}</b>${name(selected.id)}${ic('ArrowRight',15)}</button>
     <button data-w="xray" aria-pressed="${s.xray}" title="透视定位" aria-label="透视定位">${ic('ScanLine',16)}<span>透视</span></button>
     <button class="wfullremove" data-w="quick-remove" data-id="${s.choice}">${take?'一键拆除':'一键装回'}</button>
     <button data-w="back" aria-label="返回">${ic('X',16)}</button></div>`;
 }
 return {prepare,project,body,legend,entry};
};

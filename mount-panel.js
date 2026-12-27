// The numbered pins and the inspector use the same per-occurrence identity.
window.makeMountPanel=function({stage,bench,session:s}){
 const F=ZXFixings,pins=document.createElement('div'),tip=new THREE.Vector3();
 pins.className='fix-pins';stage.append(pins);
 let nodes=[],points=[],items=[];
 const point=()=>points[s.pointIndex];
 const busy=()=>ZXDrive.active(s.drive)||s.solo||s.peer;
 function start(id,n){
   const list=F.points(id);
   s.pointIndex=list[n-1]?n-1:Math.max(0,list.findIndex(p=>!F.taken(p)));
   s.closeFix=false;s.hideFix=false;s.cutFix=false;
 }
 // Reserve the actual toolbars, including the wrapped phone layout.
 function insets(){
   const rect=stage.getBoundingClientRect();
   const top=Math.max(...$$('.wview,.wtitle',bench).map(el=>el.getBoundingClientRect().bottom))-rect.top;
   const bottom=rect.bottom-$('.wlegend',bench).getBoundingClientRect().top;
   return {top:Math.max(0,top+8),bottom:Math.max(0,bottom+8)};
 }
 function prepare(){
   const id=s.choice;
   points=s.free||F.off(id)||s.waiting?.length?[]:F.points(id);
   if(!point())s.pointIndex=0;
   items=points.map(p=>F.describe(p,id));
   const show=points.length&&!busy()&&!s.hideFix;
   s.fix=show?{id,points,index:s.pointIndex,close:s.closeFix,cut:s.cutFix,insets}:null;
   s.mountLabels=items.map(t=>t.label);
   bench.classList.toggle('fixing',!!show);
   pins.hidden=!show||s.closeFix;
   pins.innerHTML=pins.hidden?'':points.map((p,i)=>{
     const done=F.taken(p),missing=F.missing(p);
     const label='固定点 '+(i+1)+' · '+(missing?'需先装回'+ZXOrder.names[missing].name:done?items[i].restore||'装回':items[i].action||'拆下')+' '+items[i].label;
     return `<div class="fix-lead${done?' released':''}${s.pointIndex===i?' selected':''}">
       <i></i><button data-w="unfasten" data-i="${i}" aria-label="${esc(label)}" title="${esc(label)}" ${missing?'disabled':''}>${done?ic('Check',17):i+1}</button></div>`;
   }).join('');
   nodes=[...pins.children];
 }
 function project(registry,cam,width,height){
   if(pins.hidden)return;
   const group=registry.get(s.choice==='engine'?'crankcase':s.choice)?.group;
   if(!group)return;
   const {top,bottom}=insets();
   const anchors=[];
   for(const [i,el] of nodes.entries()){
     const pt=tip.set(...points[i].site.at).add(group.position).project(cam);
     const x=(1+pt.x)*width/2,y=(1-pt.y)*height/2-top;
     el.hidden=Math.abs(pt.z)>1||x<0||x>width||y < -top||y>height-top;
     if(!el.hidden)anchors.push({x,y,el});
   }
   const pos=ZXMountLayout(anchors,width,Math.max(60,height-top-bottom),width<530?32:38);
   for(const [i,{x,y,el}] of anchors.entries()){
     const dx=pos[i].x-x,dy=pos[i].y-y;
     el.style.transform=`translate(${pos[i].x}px,${pos[i].y+top}px)`;
     const line=el.firstElementChild;
     line.style.width=Math.hypot(dx,dy)+'px';
     line.style.transform='rotate('+Math.atan2(-dy,-dx)+'rad)';
   }
 }
 function toggle(index=s.pointIndex){
   const p=points[index];
   if(!p||F.missing(p)||!F.toggle(p))return false;
   s.pointIndex=index;
   if(!s.closeFix&&F.taken(p)){
     const next=points.findIndex((q,i)=>i>index&&!F.taken(q));
     const fallback=points.findIndex(q=>!F.taken(q));
     if(fallback>=0)s.pointIndex=next<0?fallback:next;
   }
   return true;
 }
 function detail(){
   if(!points.length)return '';
   const current=point(),done=F.taken(current),left=F.pending(s.choice).length;
   const n=points.length,info=items[s.pointIndex],missing=F.missing(current);
   const sub=missing?'请先装回'+ZXOrder.names[missing].name:info.other?'与'+info.other+'共用':current.site.why;
   const heading=`<div class="fix-head"><b>固定点</b><span role="status">已拆 ${n-left} / ${n}</span>
    <button data-w="undo" title="撤销上一次拆装" ${F.canUndo?'':'disabled'}>${ic('RotateCcw',14)}撤销</button></div>`;
   if(!s.fix)return `<button class="fix-reopen" data-w="show-fix">${ic('Crosshair',16)}查看固定点 · ${left?'待拆 '+left+' 处':'已全部拆下'}</button>`;
   return `<section class="fix-inspector" aria-label="固定件拆装">
     ${heading}
     <div class="fix-track"><i style="width:${100*(n-left)/n}%"></i></div>
     <div class="fix-grid" role="group" aria-label="选中安装位置">
       ${points.map((p,i)=>`<button data-w="pick-fix" data-i="${i}" aria-pressed="${i===s.pointIndex}" class="${F.taken(p)?'released':''}" title="${esc(items[i].label)}" aria-label="固定点 ${i+1}，${F.taken(p)?'已拆':'待拆'}，${esc(items[i].label)}">${F.taken(p)?ic('Check',13):'<i></i>'}${i+1}</button>`).join('')}
     </div>
     <div class="fix-info"><b>${pad(s.pointIndex+1)}</b>
       <strong>${esc(info.label)}</strong>${info.link?`<a href="${info.link}">零件图${ic('ArrowUpRight',14)}</a>`:'<small>结构示意</small>'}</div>
     <p>${esc(sub)}</p>
     <div class="fix-buttons">
      <button data-w="unfasten" data-i="${s.pointIndex}" ${missing?'disabled':''}>${ic(done?'RotateCcw':'Wrench',16)}${done?info.restore||'装回':info.action||'拆下'}第 ${s.pointIndex+1} 处</button>
      <button data-w="focus-fix">${ic(s.closeFix?'Grid2x2':'ScanSearch',16)}${s.closeFix?'全部固定点':'放大查看'}</button>
     </div>
   </section>`;
 }
 function legend(){
   const left=F.pending(s.choice).length;
   if(!s.fix)return '';
   const action=left?'一键拆除':'取下此件';
   const locked=F.missing(point());
   const cut=ZXMountModel.canSection(point().site)?`<button data-w="section-fix" aria-pressed="${s.cutFix}" title="示意螺栓如何穿过夹紧面">夹层剖面</button>`:'';
   return `<div class="wtray fix-legend">
     ${s.closeFix?`<button data-w="focus-fix">${ic('ArrowLeft',15)}全部固定点</button><i></i>${cut}
       <button data-w="unfasten" data-i="${s.pointIndex}" ${locked?'disabled':''}>${F.taken(point())?items[s.pointIndex].restore||'装回':items[s.pointIndex].action||'拆下'}第 ${s.pointIndex+1} 处</button>`:
       `<span class="${left?'':'ready'}">${left?'待拆 '+left+' 处':'固定件已拆完'}</span>
       <i></i><button data-w="xray" aria-pressed="${s.xray}">${ic('ScanLine',16)}透视</button>
       <button data-w="hide-fix">${ic('EyeOff',15)}隐藏标记</button>`}
     <button class="wfullremove" data-w="${left?'quick-remove':'remove'}" data-id="${s.choice}">${action}</button>
     <button data-w="back" aria-label="取消选择">${ic('X',16)}</button></div>`;
 }
 return {start,prepare,project,toggle,detail,legend};
};

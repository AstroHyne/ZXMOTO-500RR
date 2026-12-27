// A drawing number may appear at several positions, or twice in one stack.
// Workshop fasteners share the removal set. Section and spread stay local.
window.ZXJoints=(()=>{
 const sites=[...ZXPowerFittings,...ZXFrameFittings,...ZXBodyFittings,...ZXOtherFittings,...ZXEvapFittings,...ZXPanelFittings];
 const byPlate=new Map();
 for(const site of sites){
   const id=String(site.plate);
   if(!byPlate.has(id))byPlate.set(id,[]);
   byPlate.get(id).push(site);
 }
 function available(plate,part){
   if(!part)return [];
   const refs=[];
   for(const site of byPlate.get(String(plate))||[]){
     if(site.cn&&site.cn!==part.cn)continue;
     site.items.forEach(([num],index)=>{
       if(num!=null&&String(num)===part.num)refs.push({site,index});
     });
   }
   return refs;
 }
 function session(doc,occurrence){
   const shared=site=>window.ZXFixings?.at(site);
   const taken=(site,index)=>(shared(site)||states.get(site))?.removed.has(index);
   const states=new Map();
   let active=null,next=null;
   const record=(site,i)=>{
     const rows=doc.parts.filter(p=>p.num===String(site.items[i][0])&&(!site.cn||site.cn===p.cn));
     return rows.find(p=>p.cn.includes('熔岩红'))||rows[0];
   };
   function select(part,pin){
     const refs=available(doc.id,part);
     const previous=refs[occurrence-1]||next||active;
     occurrence=null;
     const preferred=pin&&refs.some(r=>r.site.callout===pin)?refs.filter(r=>r.site.callout===pin):refs;
     const choice=preferred.find(r=>r.site===previous?.site&&r.index===previous.index)||
      preferred.find(r=>r.site===previous?.site)||preferred[0];
     next=null;active=null;
     if(!choice)return;
     const {site,index}=choice;
     if(!states.has(site))states.set(site,{removed:shared(site)?.removed||new Set(),spread:0,cut:false});
     const st=states.get(site);
     active={...choice,refs,st,part,labels:site.items.map((item,i)=>record(site,i)?.cn||'安装支承面')};
     return active;
   }
   function choose(index){
     const site=active.site,p=record(site,index);
     if(!p)return;
     next={site,index};
     docSearch='';const input=$('[data-search="parts"]');if(input)input.value='';
     selectPart(p.k);
   }
   function cycle(step){
     const {site,index,refs,part}=active;
     const i=refs.findIndex(r=>r.site===site&&r.index===index);
     next=refs[(i+step+refs.length)%refs.length];
     selectPart(part.k);
   }
   function summary(part){
     const refs=available(doc.id,part);
     if(!refs.length)return '';
     const n=refs.filter(r=>taken(r.site,r.index)).length;
     return `<span class="mount-badge ${n?'taken':''}">${n?'已拆'+(refs.length>1?' '+n+'/'+refs.length:''):'可拆'}</span>`;
   }
   function controls(section,held){
     const {site,index,st,refs,labels}=active;
     const taken=st.removed.has(index),point=shared(site);
     const missing=point?.index===index&&ZXFixings.missing(point);
     const pos=refs.findIndex(r=>r.site===site&&r.index===index)+1;
     const steps=site.items.map(([num],i)=>{
       if(num==null)return '';
       const r=record(site,i);if(!r)return '';
       const short=labels[i].split(/[（( ]/)[0],n=nums(r).join('、');
       return `<button data-joint-index="${i}" aria-pressed="${index===i}" title="${esc(labels[i])}">
        ${n?`<small>${n}</small>`:''}${esc(short)}${st.removed.has(i)?' · 已拆':held.has(i)?' · 让位':''}</button>`;
     }).join('');
     return `<div class="mount-tools">
       <button class="mount-take" data-joint="take" ${missing?'disabled':''} aria-pressed="${taken}">${ic(taken?'RotateCcw':'Wrench',16)}${missing?'总成已拆':taken?'装回此件':'拆下此件'}</button>
       ${refs.length>1?`<div class="mount-step"><button data-joint="prev" aria-label="上一个安装点">${ic('ChevronLeft',15)}</button>
        <span>位置 ${pos}/${refs.length}</span><button data-joint="next" aria-label="下一个安装点">${ic('ChevronRight',15)}</button></div>`:''}
       <label>分解距离<input type="range" min="0" max="100" step="1" aria-label="同组零件分解距离" data-spread value="${Math.round(st.spread*100)}"><output>${Math.round(st.spread*100)}%</output></label>
       ${section?`<button data-joint="section" aria-pressed="${st.cut}" title="显示示意孔壁和夹紧面">${ic('Layers',15)}夹层剖面</button>`:''}
       <button data-joint="reset" title="装回本安装点的全部零件">${ic('RotateCcw',15)}复位</button>
      </div><div class="mount-pieces" role="group" aria-label="同一安装点的零件">${steps}</div>`;
   }
   return {select,choose,cycle,controls,summary,taken,get current(){return active}};
 }
 return {sites,available,session};
})();

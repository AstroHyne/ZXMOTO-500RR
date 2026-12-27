// An inspection uses the complete model, including groups already taken off
// the bike. Changing visibility never runs an assembly job or touches its undo stack.
window.ZXPartsView=(()=>{
 const {parts}=ASSEMBLY,all=Object.keys(parts),engine=ZXOrder.engine;
 function decode(key){
   if(key==='engine')return [...engine];
   if(key==='none')return [];
   const ids=(key||'').split(',').filter(id=>Object.hasOwn(parts,id));
   return ids.length?ids:all;
 }
 class View{
   constructor(key){
     this.query='';this.scroll=null;this.spread=0;
     const ids=decode(key);
     this.set(ids);
     const layer=parts[ids[0]]?.layer;
     this.open=ids.length&&(this.key==='engine'||ids.every(id=>parts[id].layer===layer))?layer:-1;
   }
   set(ids){
     this.ids=new Set(ids);
     this.picked='';
     const size=this.ids.size;
     this.key=!size?'none':size===all.length?'all':
       size===engine.size&&[...engine].every(id=>this.ids.has(id))?'engine':
       all.filter(id=>this.ids.has(id)).join(',');
   }
   toggle(ids){
     const next=new Set(this.ids),remove=ids.every(id=>next.has(id));
     for(const id of ids)if(remove)next.delete(id);else next.add(id);
     this.set(next);
   }
   get label(){
     if(!this.ids.size)return '请勾选要显示的部件';
     if(this.key==='engine')return '发动机总成 · '+this.ids.size+' 组';
     if(this.ids.size===1)return parts[this.key].name;
     return '已选 '+this.ids.size+' 组';
   }
 }
 return View;
})();

window.makePartsPanel=function({side,session:s}){
 const {layers,parts}=ASSEMBLY;
 const engineButton=()=>`<button data-w="only" data-id="engine">${ic('Cog',17)}只看发动机</button>`;
 function entry(){
   const remaining=Object.keys(parts).filter(id=>!s.removed.includes(id));
   const key=s.removed.length&&remaining.length?remaining.join(','):'all';
   return `<div class="only-entry">${engineButton()}
     <button data-w="only" data-id="${key}">${ic('ListFilter',17)}自选部件</button></div>`;
 }
 function fill(){
   const v=s.only,list=$('.only-list',side),q=normalize(v.query.trim());
   $('.wfind',side).classList.toggle('has',!!v.query);
   list.innerHTML=layers.map(({ids,name},i)=>{
     const rows=ids.filter(id=>!q||normalize(name+parts[id].name).includes(q));
     if(!rows.length)return '';
     const n=ids.filter(id=>v.ids.has(id)).length,open=!!q||v.open===i;
     return `<section class="wlayer${open?' opened':''}">
       <div class="only-group">
        <input type="checkbox" data-group="${i}" aria-label="${name}整层" ${n===ids.length?'checked':''}>
        <button class="wsummary" data-w="only-layer" data-i="${i}" aria-expanded="${open}">
          ${name}<small>${n} / ${ids.length}</small>${q?'':ic('ChevronRight',16)}
        </button>
        <button class="only-one" data-w="only" data-id="${ids.join(',')}" aria-label="只看${name}">只看本层</button>
       </div>
       ${open?rows.map(id=>`<div class="only-row">
         <label><input type="checkbox" data-part="${id}" ${v.ids.has(id)?'checked':''}>${parts[id].name}</label>
         <button class="only-one" data-w="only" data-id="${id}" aria-label="只看${parts[id].name}">只看</button>
       </div>`).join(''):''}
     </section>`;
   }).join('')||'<p class="wempty">未找到相关部件，请尝试其他名称。</p>';
   for(const box of $$('[data-group]',list)){
     const {ids}=layers[+box.dataset.group];
     box.indeterminate=!box.checked&&ids.some(id=>v.ids.has(id));
   }
   const layer=$('.opened',list);
   if(v.scroll===null&&layer)v.scroll=layer.getBoundingClientRect().top-list.getBoundingClientRect().top+list.scrollTop;
   list.scrollTop=v.scroll||0;
 }
 function show(){
   const v=s.only;
   side.innerHTML=`<div class="wheading only-head">
     <div><h2>自选部件 <small role="status">已选 ${v.ids.size} 组</small></h2>
       <button data-w="layers">${ic('ArrowLeft',16)}返回拆解</button></div>
     <p>勾选要保留的部件，原有拆装进度不变。</p>
     <div class="only-entry">${engineButton()}<button data-w="only" data-id="all">全选</button>
       <button data-w="only" data-id="none">清空</button></div>
     <label class="wfind">${ic('Search',17)}<input placeholder="搜索部件，如曲轴、车架" aria-label="搜索自选部件" value="${esc(v.query)}">
       <button data-w="clear" aria-label="清空搜索">${ic('X',15)}</button></label>
   </div><div class="wlist only-list"></div>`;
   fill();
 }
 function legend(){
   const v=s.only,id=v.picked;
   return `<div class="wtray only-legend">${id?
     `<span class="blue-dot">${parts[id].name}</span><i></i>
      ${v.ids.size>1?`<button data-w="only" data-id="${id}">只看此件</button>`:''}
      <button data-w="only-hide" data-id="${id}">隐藏此件</button>
      <button data-w="only-cancel" aria-label="取消选择">${ic('X',16)}</button>`:
     `<span>${v.label}</span><i></i>${!v.ids.size?engineButton():''}<button data-w="layers">返回拆解</button>`}
   </div>`;
 }
 return {entry,engineButton,show,fill,legend};
};

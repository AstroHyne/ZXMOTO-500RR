// Free disassembly acts on the chosen groups only. The ordered workshop
// keeps ownership of its dependencies, fasteners, atlas links and history.
window.ZXFreeAssembly=(()=>{
 const {parts,layers}=ASSEMBLY,all=Object.keys(parts),engine=[...ZXOrder.engine];
 const expand=ids=>ids.flatMap(id=>id==='engine'?engine:Object.hasOwn(parts,id)?[id]:[]);
 const groups=layers.flatMap(layer=>{
   // Keep the frame selectable without the rear wheel or swingarm.
   if(layer.ids.includes('frame'))return [{name:'后轮与摇臂',ids:layer.ids.filter(id=>id!=='frame')}];
   if(!layer.ids.some(id=>ZXOrder.engine.has(id)))return [layer];
   if(!layer.ids.includes(engine[0]))return [];
   return [
     {name:ZXOrder.names.engine.name,ids:engine},
     {name:parts.frame.name,ids:['frame']}
   ];
 });
 return class FreeAssembly{
   static groups=groups;
   constructor(key){
     // Older shared links encoded the groups to keep on the bike.
     const keep=new Set(expand((key||'').split(',')));
     this.removed=key==='none'?all:keep.size?all.filter(id=>!keep.has(id)):[];
     // Keep the whole-bike camera steady while peeling off individual parts.
     // After a batch edit or an empty start, frame the remaining assemblies.
     this.fit=this.removed.length>0;
     this.history=[];
     this.selected=null;
   }
   get selecting(){return this.selected!==null}
   startSelection(){this.selected=new Set()}
   cancelSelection(){this.selected=null}
   toggleSelection(ids){
     if(!this.selecting)return;
     const keys=expand(ids),clear=keys.every(id=>this.selected.has(id));
     for(const id of keys){
       if(clear)this.selected.delete(id);
       else this.selected.add(id);
     }
   }
   invertSelection(){
     if(this.selecting)this.selected=new Set(all.filter(id=>!this.selected.has(id)));
   }
   applySelection(take){
     if(!this.selected?.size)return false;
     const changed=this.modify([...this.selected],take,true);
     this.cancelSelection();
     return changed;
   }
   get changed(){return !!this.removed.length}
   get canUndo(){return !!this.history.length}
   off(id){return id==='engine'?engine.every(k=>this.removed.includes(k)):this.removed.includes(id)}
   replace(next,fit=this.fit){
     if(next.length===this.removed.length&&next.every(id=>this.removed.includes(id)))return false;
     this.history.push({removed:this.removed,fit:this.fit});
     this.fit=next.length>0&&(fit||next.length>=all.length-1);
     if(this.history.length>480)this.history.shift();
     this.removed=next;
     return true;
   }
   modify(ids,take,fit=this.fit){
     const next=new Set(this.removed);
     for(const id of expand(ids))if(take)next.add(id);else next.delete(id);
     return this.replace([...next],fit);
   }
   reset(){return this.replace([])}
   undo(){
     if(!this.canUndo)return false;
     Object.assign(this,this.history.pop());
     return true;
   }
 };
})();

window.ZXWorkshopModes=(()=>{
 const {parts}=ASSEMBLY,{groups}=ZXFreeAssembly;
 function switcher(free){
   return `<div class="wmode" role="group" aria-label="拆解模式">
     <button data-w="free" aria-pressed="${!!free}">${ic('Boxes',17)}自由拆解</button>
     <button data-w="ordered" aria-pressed="${!free}">${ic('ListTree',17)}循序拆解</button>
   </div>`;
 }
 function actions(free,ids,name){
   const key=ids.join(','),off=ids.filter(id=>free.off(id)).length;
   return `<button data-w="free-take" data-id="${key}" aria-label="拆下${name}" ${off===ids.length?'disabled':''}>拆下</button>
     <button data-w="free-restore" data-id="${key}" aria-label="装回${name}" ${off?'':'disabled'}>装回</button>`;
 }
 function picker(free,name,ids,i,open){
   const group=ids.length>1;
   const status=ids.every(id=>free.off(id))?'<em>已拆下</em>':'';
   return `<div class="pick-line${i==null?' pick-part':''}">
     <label><input type="checkbox" data-pick="${ids.join(',')}" aria-label="${name}">${name}${status}${group?'<small></small>':''}</label>
     ${group?`<button data-w="layer" data-i="${i}" aria-expanded="${open}" aria-label="${open?'收起':'展开'}${name}">${ic('ChevronRight',17)}</button>`:''}
   </div>`;
 }
 function syncSelection(root,free){
   const {selected}=free;
   for(const box of root.querySelectorAll('[data-pick]')){
     const ids=box.dataset.pick.split(','),n=ids.filter(id=>selected.has(id)).length;
     box.checked=n===ids.length;
     box.indeterminate=n>0&&!box.checked;
     if(ids.length>1)box.parentElement.querySelector('small').textContent=n+'/'+ids.length;
   }
   for(const el of root.querySelectorAll('.pick-count'))el.textContent='已选 '+selected.size+' 组';
   const off=[...selected].filter(id=>free.off(id)).length;
   for(const button of root.querySelectorAll('[data-w="take-selection"]'))button.disabled=off===selected.size;
   for(const button of root.querySelectorAll('[data-w="restore-selection"]'))button.disabled=!off;
   const summary=root.querySelector('.pick-summary');
   const names=groups.flatMap(({name,ids})=>ids.every(id=>selected.has(id))?[name]:ids.filter(id=>selected.has(id)).map(id=>parts[id].name));
   summary.title=names.join('、');
   summary.textContent=summary.title||'勾选分组或单件，再点“拆下”或“装回”。';
 }
 function list(free,opened,query){
   const q=normalize(query);
   return groups.map(({name,ids},i)=>{
     const rows=ids.filter(id=>{
       const engineLayer=ZXOrder.engine.has(id)?ASSEMBLY.layers[parts[id].layer].name:'';
       return !q||normalize(name+engineLayer+parts[id].name).includes(q);
     });
     if(!rows.length)return '';
     const n=ids.filter(id=>free.off(id)).length,gone=n===ids.length,open=!!q||i===opened;
     if(free.selecting)return `<section class="wlayer${open&&ids.length>1?' opened':''}">
       ${picker(free,name,ids,i,open)}
       ${open&&ids.length>1?rows.map(id=>picker(free,parts[id].name,[id])).join(''):''}
     </section>`;
     if(ids.length===1)return `<section class="wlayer free-group${gone?' taken':''}"><div class="free-line">
       <button class="wsummary" data-w="choose" data-id="${ids[0]}">${ic(gone?'EyeOff':'Box',15)}${name}</button>
       ${actions(free,ids,name)}
     </div></section>`;
     return `<section class="wlayer free-group${open?' opened':''}${gone?' taken':''}">
       <div class="free-line">
         <button class="wsummary" data-w="layer" data-i="${i}" aria-expanded="${open}">
           ${q?'':ic('ChevronRight',15)}${name}<small>${n}/${ids.length}</small>
         </button>
         ${actions(free,ids,name)}
       </div>
       ${open?rows.map(id=>{
          const hidden=free.off(id);
          return `<div class="free-line free-part${hidden?' gone':''}">
            <button data-w="choose" data-id="${id}">${ic(hidden?'EyeOff':'Box',15)}${parts[id].name}</button>
            ${actions(free,[id],parts[id].name)}
          </div>`;
       }).join(''):''}
     </section>`;
   }).join('');
 }
 return {switcher,list,syncSelection,actions};
})();

// Resolve the original record, not the printed (occasionally corrected) number.
// One drawing can have several finishes per number and combined callout rows.
window.ZXCatalog=(()=>{
 const maps={...ZXPowerMap,...ZXFrameMap,...ZXBodyMap};
 const array=x=>x==null?[]:Array.isArray(x)?x:[x];
 function resolve(plate,part,num=''){
   const map=maps[plate],key=part?.num??num,override=map.overrides?.[part?.cn];
   const partId=map.parts?.[key],group=map.groups?.[key],near=map.near?.[key];
   const ids=array(override?.id||partId||group||near||map.base);
   const kind=override?.kind||(partId?'part':group?'group':near||map.baseNear?'near':'group');
   return {ids,kind,meshes:array(override?.mesh??map.meshes?.[key]),part,num};
 }
 function connections(ids,meshes=[]){
   const result=new Map();
   for(const owner of ids)for(const link of ASSEMBLY.parts[owner].links){
     if(meshes.includes('frontSprocket')&&link.id==='rearRim'||meshes.includes('rearSprocket')&&link.id==='gearbox')continue;
     if(!ids.includes(link.id)&&!result.has(link.id))result.set(link.id,{owner,...link});
   }
   return [...result.values()];
 }
 function linkedPart(id){
   const a=ASSEMBLY.parts[id];
   if(!a?.num)return;
   const plate=byId(a.plate);
   const rows=plate.parts.filter(p=>p.num.split(/,\s*/).includes(a.num)&&resolve(plate.id,p).ids.includes(id));
   const part=rows.find(p=>p.cn.includes('熔岩红'))||rows[0];
   if(part)return {plate,part};
 }
 function precision(t,hit){
   if(!t.part)return 'reference';
   if(hit?.mount)return 'mount';
   if(t.kind==='near')return 'near';
   
   return t.kind==='part'||hit?.specific?'part':'group';
 }
 const modes=()=>`<div class="loc-modes" role="group" aria-label="图册视图">
    <button data-layout="paper" aria-pressed="true">${ic('Image',15)}零件图</button>
    <button data-layout="split" aria-pressed="false">${ic('PanelsTopLeft',16)}并排</button>
    <button data-layout="model" aria-pressed="false">${ic('Box',16)}3D 定位</button>
   </div>`;
 const panel=()=>`<section class="install" aria-label="三维安装位置">
   <div class="loc-window">
    <div class="loc-header"><div class="loc-label" aria-live="polite"></div>
     <button data-viewer="xray" aria-pressed="true" title="透过遮挡观察内部">${ic('ScanLine',16)}透视</button>
    </div>
    <div class="loc-canvas"><i class="loc-marker" aria-hidden="true" hidden></i></div>
    <div class="loc-help">拖动旋转 · 双指缩放</div>
   </div>
   <div class="loc-bar">
    <button data-viewer="whole">${ic('Motorbike',17)}看整车</button>
    <button data-viewer="assembly" title="在所属总成上查看安装点">${ic('Boxes',16)}看总成</button>
    <button data-viewer="aim">${ic('Crosshair',16)}重新定位</button>
    <div><button data-viewer="out" aria-label="缩小模型">${ic('Minus',16)}</button>
    <button data-viewer="in" aria-label="放大模型">${ic('Plus',16)}</button></div>
   </div>
  </section>`;
 function mount(stage,d,occurrence,origin){
   const {parts}=ASSEMBLY,slot=$('.loc-canvas',stage),info=$('.loc-links',stage);
   const joints=ZXJoints.session(d,occurrence);
   const narrow=matchMedia('(max-width: 900px)'),state={isAtlas:true,drive:ZXDrive.create(),
     removed:[],spread:0,pairSpread:0,xray:true,choice:'',mate:'',peer:'',solo:false,pan:false,
     camera:{yaw:-.57,elevation:.185,zoom:1,panX:0,panY:0}};
   const noop=()=>{},marker=$('.loc-marker',slot);
   let viewer,target=resolve(d.id),links=[],layout='paper',failed=false;
   const name=id=>ZXOrder.names[id].name;
   // Project each distinct screw location into the same camera as the assembly.
   let markers=[];
   function positions(on){
     for(const m of markers)m.el.remove();
     markers=[];state.showSites=false;
     const joint=target.mount;
     const button=$('[data-viewer=assembly]',stage);
     button.setAttribute('aria-pressed',on?'true':'false');
     if(!on||!joint||joint.site.detached)return;
     const seen=new Set();
     joint.refs.forEach(({site,index},i)=>{
       if(seen.has(site)||site.surfaces&&site!==joint.site)return;seen.add(site);
       const el=document.createElement('button');el.className='mount-point';
       el.dataset.point=i;el.textContent=i+1;el.title='查看位置 '+(i+1);
       el.setAttribute('aria-label',el.title);
       el.setAttribute('aria-pressed',site===joint.site?'true':'false');
       if(joints.taken(site,index))el.classList.add('taken');
       slot.append(el);markers.push({el,at:new THREE.Vector3(...(site.at||state.mountAt))});
     });
     state.showSites=!!markers.length;
   }
   function project(registry,cam,w,h){
     for(const {el,at} of markers){
       const p=at.clone().project(cam);
       el.hidden=Math.abs(p.x)>.98||Math.abs(p.y)>.98||Math.abs(p.z)>1;
       el.style.left=(1+p.x)*w/2+'px';el.style.top=(1-p.y)*h/2+'px';
     }
   }
   function setup(){
     if(viewer||failed)return;
     try{
       viewer=bikeViewer(slot,state,{project,choose(id){
         if(id.startsWith('mount:')&&target.mount)joints.choose(+id.slice(6));
         else if(links.some(t=>t.id===id))pair(id);
         else if(target.ids.includes(id)){positions(false);viewer.fly()}
       },camera:noop,auto:noop,free:noop,zoom:z=>slot.dataset.zoom=z.toFixed(2),
         marker(point){
           marker.hidden=!point;
           if(point){marker.style.left=point[0]+'px';marker.style.top=point[1]+'px'}
         }
       });
     }catch(error){
       failed=true;
       console.warn('3D 定位暂不可用',error);
       slot.innerHTML='<p>无法启动 3D 视图，请使用支持 WebGL 的浏览器。仍可查看零件图与下方连接说明。</p>';
       for(const button of $$('[data-viewer]',stage))button.disabled=true;
     }
   }
   function pair(id){
     state.mate=state.mate===id?'':id;
     render();
   }
   function mountLabel({site,index,st},match){
     if(site.detached)return '独立示意 · '+(st.removed.has(index)?'已拆下':'车上位置未核实');
     return '单件示意 · '+(st.removed.has(index)?'已拆下':match.held.has(index)?'暂时让位':st.spread?'分解预览':'安装位置');
   }
   function render(move=true){
     const {ids,meshes,kind,part,num}=target,mate=state.mate;
     const joint=target.mount;
     state.mountLabels=joint?.labels;
     if(move)positions(false);
     state.detached=!!joint?.site.detached;
     stage.classList.toggle('is-detached',state.detached);
     const match=viewer?.locate(target,mate,move);
     state.mountAt=match?.at;
     const scope=precision(target,match),exact=scope==='part';
     const label=failed?'定位参考':joint?mountLabel(joint,match):!part&&num?'图号 '+num+' · 关联部位':!part?'图中总成':kind==='near'?'相邻部位':match?.section?'剖视零件':exact?'选中零件':'所属总成';
     const caption=joint?part.cn:meshes.includes('tank.pump')?'燃油泵外露部分':exact&&match?.specific?part.cn:ids.map(name).join('、');
     const from=links.find(t=>t.id===mate),dest=linkedPart(mate);
     const jump=dest?`<a class="loc-follow" href="#plate/${dest.plate.id}/${dest.part.k}">查看${name(mate)}图号${ic('ArrowRight',14)}</a>`:'';
     slot.dataset.ids=ids.join(' ');slot.dataset.match=scope;
     state.catalogLabel=caption;
     $('.loc-label',stage).innerHTML=`<small>${label}</small><strong>${esc(caption)}</strong>`;
     const owner=from?.owner||ids[0];
     const point=joint&&ZXFixings.at(joint.site);
     const parent=point?(ZXFixings.points(origin).includes(point)?origin:point.ids[0]):owner;
     const locate=(d.id==='7334'&&part?.num==='1')?'#workshop/engine':'#workshop/locate/'+parent+(point?'/'+(ZXFixings.points(parent).indexOf(point)+1):'');
     const missing=point&&ZXFixings.missing(point);
     const explanation=from?.why||joint?.site.why||(!part&&num?'原目录未列出此图号的名称，仅显示关联部位。':
       kind==='near'?'模型中没有这个独立零件，蓝色标出附近的结构。':
       part&&!exact?'该零件未单独建模，蓝色标出所在总成。':
       '选择相连的部件，查看两者的安装位置和连接方式。');
     stage.classList.toggle('has-mount',!!joint);
     const actions=joint&&viewer?joints.controls(match.sectionable,match.held):'';
     const status=point?(missing?'装回固定件前，请先装回'+name(missing)+'。':'拆装进度与整车同步。'):'';
     const note=state.detached?'':joint?status+(joint.st.cut?'灰蓝和棕色表示被夹紧的两层材料。':'')+(joint.st.removed.size?'拆出时，外侧零件自动让位。':''):'';
     info.innerHTML=`${actions}<div class="loc-row">
       <h3>${state.detached?'局部装配':'连接关系'}${!state.detached&&(joint||match?.specific)&&ids.length===1&&caption!==name(owner)?`<small> · ${name(owner)}</small>`:''}</h3>
       <a href="${locate}" title="在拆解台打开${name(parent)}">${point?name(parent)+' · 固定点':'在 3D 拆解中查看'}${ic('ArrowUpRight',15)}</a>
      </div>
      <div class="loc-peers" role="group" aria-label="选择相连部件">
       ${links.map(t=>`<button data-mate="${t.id}" aria-pressed="${t.id===mate}">${name(t.id)}</button>`).join('')}
      </div>
      <p aria-live="polite">${from?`<b>${name(owner)}</b> · <em>${name(mate)}</em>　`:''}${esc(explanation)}${jump}${note?` <small>${note}</small>`:''}</p>`;
     if(joint){
       const chip=$('.mount-pieces [aria-pressed=true]',info);
       if(chip)chip.parentElement.scrollLeft+=chip.getBoundingClientRect().left-chip.parentElement.getBoundingClientRect().left-(chip.parentElement.clientWidth-chip.offsetWidth)/2;
     }
     if(mate){
       const chip=$('[data-mate="'+mate+'"]',info),row=chip.parentElement;
       row.scrollLeft+=chip.getBoundingClientRect().left-row.getBoundingClientRect().left-(row.clientWidth-chip.offsetWidth)/2;
     }
   }
   function display(mode){
     layout=narrow.matches&&mode==='split'?'model':mode;
     stage.dataset.layout=layout;
     for(const b of $$('[data-layout]',stage))b.setAttribute('aria-pressed',b.dataset.layout===layout);
     if(layout==='paper')return;
     setup();
     links=connections(target.ids,target.meshes);
     const site=target.mount?.site;
     if(site?.detached)links=[];
     else if(site?.mate&&site.mate!==site.owner){
       links=links.filter(t=>t.id!==site.mate);
       links.unshift({owner:site.owner,id:site.mate,why:site.why});
     }
     render();
   }
   function select(part,num,auto){
     target=resolve(d.id,part,num);state.mate='';state.xray=true;
     const mount=joints.select(part,num);
     if(mount)target={...target,mount,ids:[mount.site.owner],meshes:[]};
     $('[data-viewer="xray"]',stage).setAttribute('aria-pressed','true');
     display(!auto||!part&&!num?'paper':layout==='paper'?'split':layout);
   }
   function click(e){
     const jump=e.target.closest('.loc-follow');
     if(jump){
       const dest=linkedPart(state.mate);
       if(dest?.plate===d){
         e.preventDefault();docSearch='';const q=$('[data-search="parts"]');if(q)q.value='';
         selectPart(dest.part.k);
         if(narrow.matches)stage.querySelector('.sheetHead').scrollIntoView({block:'start'});
       }
       return;
     }
     const b=e.target.closest('button');if(!b)return;
     const {layout:mode,viewer:control,mate,joint,jointIndex}=b.dataset;
     if(b.dataset.point!=null&&target.mount){
       const {refs,site,index}=target.mount;
       joints.cycle(+b.dataset.point-refs.findIndex(r=>r.site===site&&r.index===index));return;
     }
     if(jointIndex!=null){joints.choose(+jointIndex);return}
     if(joint&&target.mount){
       if(joint==='prev'||joint==='next'){joints.cycle(joint==='prev'?-1:1);return}
       const {st,index,site}=target.mount,point=ZXFixings.at(site);
       if(joint==='take'){
         st.spread=0;
         if(point)ZXFixings.toggle(point,index);
         else if(!st.removed.delete(index))st.removed.add(index);
       }
       if(joint==='section')st.cut=!st.cut;
       if(joint==='reset'){
         if(point)ZXFixings.resetPoint(point);else st.removed.clear();
         st.spread=0;st.cut=false;
       }
       state.mate='';state.xray=true;
       $('[data-viewer=xray]',stage).setAttribute('aria-pressed','true');
       render();drawRows();
       $('[data-joint="'+joint+'"]',info)?.focus({preventScroll:true});
       return;
     }
     if(mode)display(mode);
     if(mate){
       pair(mate);
       $('[data-mate="'+mate+'"]',info)?.focus({preventScroll:true});
     }
     if(!control||!viewer)return;
     if(control==='in'||control==='out')viewer.scale(control==='in'?1.25:.8);
     if(['whole','aim','assembly'].includes(control)){
       if(control==='assembly'&&!state.xray){
         state.xray=true;$('[data-viewer=xray]',stage).setAttribute('aria-pressed','true');render(false);
       }
       positions(control==='assembly');
       viewer.fly(control==='assembly'?'assembly':control==='whole');
     }
     if(control==='xray'){
       state.xray=!state.xray;b.setAttribute('aria-pressed',state.xray);
       render(false);
     }
   }
   function spread(e){
     if(!e.target.hasAttribute('data-spread')||!target.mount||!viewer)return;
     const amount=Number(e.target.value);
     positions(false);
     target.mount.st.spread=amount/100;
     $('output',info).textContent=amount+'%';
     if(state.mate||!state.xray){
       state.mate='';state.xray=true;$('[data-viewer=xray]',stage).setAttribute('aria-pressed','true');
       for(const chip of $$('[data-mate]',info))chip.setAttribute('aria-pressed','false');
       $('p',info).textContent=target.mount.site.why;
     }
     const match=viewer.locate(target,'',true,true);
     $('.loc-label small',stage).textContent=mountLabel(target.mount,match);
   }
   info.addEventListener('input',spread);
   function resize(){if(narrow.matches&&layout==='split')display('model')}
   narrow.addEventListener('change',resize);stage.addEventListener('click',click);
   return {select,summary:joints.summary,destroy(){
     info.removeEventListener('input',spread);
     stage.removeEventListener('click',click);narrow.removeEventListener('change',resize);viewer?.destroy();
   }};
 }
 return {maps,resolve,connections,precision,modes,panel,mount};
})();

// The session survives trips to the 2D parts catalogue in this tab.
window.mountWorkshop=(()=>{
 const F=ZXFixings,{layers}=ASSEMBLY,parts=ZXOrder.names,total=Object.keys(ASSEMBLY.parts).length;
 let free=new ZXFreeAssembly();
 const s={free:null,guide:null,guideQuery:'',guideMarks:true,guideXray:true,guideScroll:{},drive:ZXDrive.create(),get removed(){return (this.free||F).removed},pointIndex:0,trail:[],spread:0,pairSpread:0,xray:false,choice:'',peer:'',solo:false,pan:false,
   camera:{yaw:-.57,elevation:.185,zoom:1,panX:0,panY:0}};
 let opened=0,query='',scroll=0;
 const directories={ordered:{},free:{opened:-1,query:'',scroll:0,spread:0}};
 return function(root,lesson,section,occurrence){
  const abort=new AbortController();
  const on=(element,name,fn)=>element.addEventListener(name,fn,{signal:abort.signal});
  const tool=(action,icon,title,label='')=>`<button data-w="${action}" aria-label="${title}" title="${title}">${ic(icon,18)}${label}</button>`;
  const views=[['默认视角',-.57,.185],['左侧',0,.015],['右侧',Math.PI,.015],['正前方',-Math.PI/2,.07],['正后方',Math.PI/2,.07],['俯视',0,1.55],['仰视',0,-1.55]];
  root.innerHTML=`<section class="workshop">
    <div class="workbench">
      <div class="wtitle">${modelName}<div class="trim"><i></i>熔岩红<span></span>2026 款双摇臂版<button data-act="docs" title="三维示意与车型资料" aria-label="三维示意与车型资料">${ic('Info',15)}</button></div></div>
      <div class="wview"><div class="wtray">
        <label>${ic('Box',17)}<select aria-label="切换模型视角"><option value="free" disabled>自由视角</option>${views.map(([name],i)=>`<option value="${i}">${name}</option>`).join('')}</select>${ic('ChevronRight',14)}</label>
        <i></i>${tool('auto','Rotate3D','自动旋转','<span>自动旋转</span>')}
      </div></div>
      <div class="wcanvas"></div>
      <div class="wlegend"></div>
      <div class="wbase">
       <div class="whelp"><span>${ic('Hand',15)} 拖动旋转</span><b></b>双指缩放<b></b>点选部件</div>
       <div class="wcontrols">
        <div class="wtray wslider"><label for="explode">${ic('Boxes',18)}分解距离</label><input id="explode" type="range" min="0" max="100" value="${Math.round(s.spread*100)}"><button data-w="zero" title="将分解距离归零"></button></div>
        <div class="wtray wtools">${tool('minus','Minus','缩小')}<button title="重置缩放" data-w="zoom">100%</button>${tool('plus','Plus','放大')}<i></i>${tool('pan','Move','切换平移模式，或按住 Shift 拖动')}${tool('orient','RotateCcw','重置视角')}<i></i>${tool('expand','Maximize','展开视图')}</div>
       </div>
      </div>
      <button class="wsource" data-act="docs">${ic('Info',14)}结构示意</button>
    </div>
    <aside class="wside" aria-label="拆解部件"></aside>
   </section>`;
  const el=$('.workshop',root),bench=$('.workbench',el),side=$('.wside',el),legend=$('.wlegend',el),
    stage=$('.wcanvas',el),range=$('#explode',el),view=$('.wview select',el);
  const guide=makeSystemGuide({side,stage,session:s}),mounts=makeMountPanel({stage,bench,session:s});
  const order=makeOrderPanel({stage,bench,session:s});
  guide.prepare();order.prepare();mounts.prepare();
  const project=(...args)=>{guide.project(...args);order.project(...args);mounts.project(...args)};
  const guiding=()=>s.guide!==null&&!ZXDrive.active(s.drive);
  const preset=views.findIndex(([,yaw,elevation])=>s.camera.yaw===yaw&&s.camera.elevation===elevation);
  view.value=preset===-1?'free':String(preset);
  const control=key=>$('[data-w="'+key+'"]',el);
  let viewer,zoom=1,player;
  const modeOn=()=>ZXDrive.focused(s.drive);
  function camera(angle,tilt){
   const k=views.findIndex(([,yaw,elevation])=>angle===yaw&&tilt===elevation);
   const chosen=s.drive.mode==='flow'?ZXAir.preset(s.drive):s.drive.mode==='tcs'?ZXTractionViews.preset(s.drive):s.drive.mode==='brake'?ZXBrakeViews.preset(s.drive):ZXHeat.active(s.drive)?ZXFluids.preset(s.drive):ZXDrive.modes[s.drive.mode];
   view.value=modeOn()&&chosen.view[0]===angle&&chosen.view[1]===tilt?'0':k===-1?'free':String(k);
  }
  function zoomed(z){
   zoom=z;control('zoom').textContent=Math.round(z*100)+'%';
   control('minus').disabled=z<=.461;control('plus').disabled=z>=(s.fix?109.99:6.99);
  }
  try{
   viewer=bikeViewer(stage,s,{project,tick:()=>player?.tick(),throttle:x=>player?.throttle(x),brake:(key,x)=>player?.brake(key,x),shift:dir=>player?.shift(dir),camera,choose:id=>{
    if(modeOn()){player.inspect(id);return}
    if(s.free?.selecting){if(id)toggleSelection([id]);return}
    if(s.free&&!s.solo&&!s.peer&&id){freeJob(()=>free.modify([id],true));return}
    if(id.startsWith('mount:')){turn(+id.slice(6));return}
    if(s.order&&s.order.lit.has(id)){prereq(s.order.selected.id);return}
    if(s.fix&&id===s.choice)return;
    if(s.peer&&id===s.choice)return;
    if(id===s.choice&&s.solo)return;
    select(id);
   },free:()=>view.value='free',zoom:zoomed,auto:value=>{
     const b=control('auto');b.setAttribute('aria-pressed',value);
     b.querySelector('span').textContent=value?'停止旋转':'自动旋转';
   }});
  }catch(error){
   console.error(error);
   bench.classList.add('unavailable');
   stage.innerHTML=`<div>${ic('Box',32)}<h2>暂时无法显示 3D 模型</h2><p>请用支持 WebGL 的浏览器打开，并启用图形加速。</p><button data-act="profiles">查看二维整车图 ${ic('ArrowRight')}</button></div>`;
   viewer={refresh(){},destroy(){}};
  }
  if(!bench.classList.contains('unavailable')){
   player=mountDrivePanel({el,bench,side,session:s,on,render,remember,viewer,view});
  }
  const removed=id=>(s.free||F).off(id);
  function row(id){
   const p=parts[id],hidden=removed(id),n=F.points(id).length,left=F.pending(id).length;
   const action=hidden?(F.blockers(id).length?'一键装回':'装回'):'一键拆除';
   return `<div class="wrow${hidden?' gone':''}">
    <button data-w="choose" data-id="${id}">${ic(hidden?'EyeOff':'Box',16)}<span>${p.name}</span>${n&&!hidden?`<small class="fix-count" title="已拆固定点">${ic('Wrench',13)}${n-left}/${n}</small>`:ic('ChevronRight',14)}</button>
    <button data-w="remove" data-id="${id}" data-quick aria-label="${action}${p.name}">${action}</button>
   </div>`;
  }
  function fillList(){
   const list=$('.wlist',side),q=query.trim().toLowerCase();
   const contents=s.free?ZXWorkshopModes.list(free,opened,q):layers.map((layer,i)=>{
    const ids=layer.ids.filter(id=>!q||normalize(layer.name+parts[id].name+parts[id].info).includes(normalize(q)));
    if(!ids.length)return '';
    const count=layer.ids.filter(removed).length,full=count===layer.ids.length,open=!!q||i===opened;
    return `<section class="wlayer${open?' opened':''}${full?' taken':''}">
     <button class="wsummary" data-w="layer" data-i="${i}" aria-expanded="${open}">
      <span>${full?ic('Check',16):pad(i+1)}</span>${layer.name}<small>${count} / ${layer.ids.length}</small>${q?'':ic('ChevronRight',16)}
     </button>
     ${open?`<div class="winside">
      ${q?'':`<p>${layer.tip}</p><button class="wmain" data-w="batch" data-i="${i}">${ic(full?'RotateCcw':'Layers',17)}${full?'装回本层':'拆下本层'}<span>·</span>${full?count:layer.ids.length-count} 组</button>`}
      ${ids.map(row).join('')}
     </div>`:''}
    </section>`;
   }).join('');
   list.innerHTML=contents||'<p class="wempty">未找到相关部件，请尝试其他名称。</p>';
   $('.wfind',side).classList.toggle('has',!!query);
   if(s.free?.selecting)ZXWorkshopModes.syncSelection(el,free.selected);
  }
  function selectionActions(){
   return `<span class="pick-count" aria-live="polite">已选 ${free.selected.size} 组</span>
     <button data-w="cancel-selection">取消</button>
     <button data-w="apply-selection" title="拆下其余部件" ${free.selected.size?'':'disabled'}>只留所选</button>`;
  }
  function toggleSelection(ids){
   free.toggleSelection(ids);
   ZXWorkshopModes.syncSelection(el,free.selected);
   viewer.refresh();
  }
  function catalogue(){
   const progress=s.free||F;
   const find=`<label class="wfind">${ic('Search',17)}<input placeholder="搜索部件，如活塞、摇臂" value="${esc(query)}" aria-label="搜索三维部件"><button data-w="clear" aria-label="清空搜索">${ic('X',15)}</button></label>`;
   side.innerHTML=`<div class="wheading">
    ${s.free?.selecting?`<div class="pick-actions">${selectionActions()}</div>
     <p class="pick-summary"></p>${find}`:`
    <div>${guide.tabs()}<div class="whistory">
     <button data-w="undo" ${progress.canUndo?'':'disabled'}>${ic('RotateCcw',15)}撤销</button>
     <button data-w="reset" ${progress.changed?'':'disabled'}>${ic('RefreshCw',15)}全部装回</button>
    </div></div>
    <div class="wprogress"><span>已拆 <strong>${s.removed.length}</strong> / ${total} 组</span><i style="--amount:${s.removed.length/total*100}%"></i>
      ${s.free&&s.removed.length<total?'<button data-w="take-all">全部拆下</button>':''}
    </div>
    ${s.free?`<div class="free-find">${find}<button data-w="multi">${ic('Check',16)}多选</button></div>`:find}
    <p class="mode-note">${s.free?'点模型直接拆下部件。点“多选”可同时保留多件。':'按连接顺序松开固定件，也可一键完成前置步骤。'}</p>`}
    </div><div class="wlist${s.free?.selecting?' pick-list':''}"></div>`;
   fillList();
   const list=$('.wlist',side);
   list.scrollTop=scroll;
   const layer=$('.opened',list);
   if(layer&&!query&&innerWidth>850&&layer.getBoundingClientRect().top>list.getBoundingClientRect().bottom-150){
    list.scrollTop+=layer.getBoundingClientRect().top-list.getBoundingClientRect().top;
   }
  }
  function detail(){
   const a=parts[s.choice],b=parts[s.peer],hidden=removed(a.id),plate=byId(a.plate);
   const matches=plate?.parts.filter(p=>p.num.split(/,\s*/).includes(a.num))||[];
   const target=matches.find(p=>p.cn.includes('熔岩红'))||matches[0];
   const link=a.links.find(it=>it.id===s.peer);
   const fixed=!s.free&&!hidden&&F.points(a.id).length,blocked=s.waiting.length>0,locked=blocked||fixed&&F.pending(a.id).length;
   const prior=s.trail.at(-1);
   side.innerHTML=`<div class="wback">
     <button data-w="back">${ic('ArrowLeft',17)}${prior?'返回'+parts[prior].name:guiding()?(systems[s.guide]?.name||'系统导览'):'部件目录'}</button>
     <span>${a.id==='engine'?'整机拆装':pad(a.layer+1)+' &nbsp; '+layers[a.layer].name}</span></div>
    <div class="wread">
    <h2>${a.name}${hidden?`<small>${!s.free&&F.carried(a.id)?'随整机移出':a.id==='engine'&&!F.lifted?'已分解':'已拆下'}</small>`:''}</h2>
    ${blocked?order.body():''}
    ${blocked?'':fixed?mounts.detail():'<p>'+a.info+'</p>'}
    <div class="wbuttons"><button class="wmain" data-w="remove" data-id="${a.id}" ${locked?'disabled title="请先完成上方步骤"':''}>${ic(hidden?'RotateCcw':'Layers',17)}${hidden?'装回此件':'拆下此件'}</button>
    ${locked&&!s.order?`<button data-w="quick-remove" class="fix-quick" data-id="${a.id}" title="同时处理前置部件和${a.name}">${ic('Layers2',17)}${hidden?'一键装回':'一键拆除'}</button>`:''}
    ${s.free?`<button data-w="keep" data-id="${a.id}">${ic('Eye',16)}只留此件</button>`:`<button data-w="solo" ${s.solo&&hidden?'disabled':''}>${ic(s.solo?'Motorbike':'Scan',18)}${s.solo?(hidden?'单件预览':'放回整车看'):'单独查看'}</button>`}</div>
    ${fixed||blocked?`<p class="fix-context">${a.info}</p>`:''}
    ${b?`<div class="wpair"><div><b>${b.name}</b><button data-w="leave" aria-label="退出配对">${ic('X',18)}</button></div>
     <p>${link.why}</p><button data-w="follow" data-id="${b.id}">查看${b.name}${ic('ArrowRight',15)}</button></div>`:''}
    ${plate?`<a class="wplate" href="#plate/${a.plate}${target?'/'+target.k:''}"><img src="${asset(plate)}" alt=""><div>查看零件图${target?' · 图号 '+a.num:''}<small>${plate.title}</small></div>${ic('ArrowUpRight',17)}</a>`:''}
    ${['swingarm','rearAxle','rearRim','shock','rearDisc','sprockets'].includes(a.id)?diagramButton('swing'):''}
    ${a.id==='engine'?'<button data-w="engine-list" class="fix-reopen">查看机内零件</button>':`<div class="wlinks"><h3>连接关系 <small>${a.links.length}</small></h3><span>点选下方部件，只看这两件如何连接。</span>
     ${a.links.map(({id,why})=>`<button data-w="pair" data-id="${id}" aria-pressed="${id===s.peer}">
       <div>${ic('Waypoints',16)}${parts[id].name}${ic('ChevronRight',15)}</div><p>${why}</p>
      </button>`).join('')}</div>`}
    </div>`;
  }
  function setSpread(value){
   if(s.peer)s.pairSpread=value;
   else s.spread=value;
   readSpread();viewer.refresh();
  }
  function readSpread(){
   const value=Math.round((s.peer?s.pairSpread:s.spread)*100);range.value=value;range.disabled=s.solo;
   range.style.setProperty('--amount',(s.solo?0:value)+'%');
   if(s.solo)range.value=0;
   control('zero').textContent=(s.solo?0:value)+'%';control('zero').disabled=s.solo;
  }
  function render(move=false,resetZoom=false){
   guide.prepare();order.prepare();mounts.prepare();player?.header();
   const place=s.guide===null?'':s.guide===-1?'systems':'system/'+(s.guide+1);
   const route=ZXDrive.active(s.drive)?s.drive.mode:s.free?'free'+(place?'/'+place:''):s.choice==='engine'?'engine':place;
   const hash='#workshop'+(route?'/'+route:'');
   if(location.hash!==hash&&(location.hash||route))history.replaceState(history.state,'',hash);
   side.ariaLabel=modeOn()?'工作原理':guiding()?'系统导览':'拆解部件';
   if(modeOn()&&player){
    s.free?.cancelSelection();
    player.panel();legend.innerHTML='';viewer.refresh();return;
   }
   if(s.choice)detail();else if(guiding())guide.show();else catalogue();
   side.insertAdjacentHTML('afterbegin',ZXWorkshopModes.switcher(s.free));
   const a=parts[s.choice],b=parts[s.peer];
   const isolated=s.solo||b;
   if(s.free?.selecting)legend.innerHTML=`<div class="wtray pick-actions">${selectionActions()}</div>`;
   else if(s.fix)legend.innerHTML=mounts.legend();
   else if(s.order)legend.innerHTML=order.legend();
   else if(a&&s.free&&!s.peer)legend.innerHTML=`<div class="wtray free-legend">
    <span class="blue-dot">${a.name}</span><i></i>
    <button data-w="keep" data-id="${a.id}">只留此件</button>
    <button data-w="remove" data-id="${a.id}">${removed(a.id)?'装回':'拆下'}</button>
    <button data-w="back" aria-label="取消选择">${ic('X',16)}</button></div>`;
   else if(a)legend.innerHTML=`<div class="wtray"><span${s.solo?'':' class="blue-dot"'}>${a.name}</span>${b?`${ic('ArrowLeftRight',15)}<span class="gold-dot">${b.name}</span>`:''}
    ${!isolated?`<i></i><button data-w="xray" aria-pressed="${s.xray}" title="透过遮挡看部件的位置">${ic('ScanLine',16)}透视定位</button>`:''}
    <button class="wfullremove" data-w="quick-remove" data-id="${a.id}">${removed(a.id)?'一键装回':'一键拆除'}</button>
    <button data-w="${isolated?'leave':'back'}" aria-label="${isolated?'返回整车':'取消选择'}">${isolated?'返回整车':ic('X',16)}</button></div>`;
   else if(s.removed.length===total)legend.innerHTML=`<p>${total} 组部件已全部拆下</p><button class="wmain" data-w="reset">${ic('RefreshCw',17)}全部装回</button>`;
   else if(guiding())legend.innerHTML=guide.legend();
   else legend.innerHTML=s.free&&free.changed?`<div class="wtray free-status"><span>剩余 ${total-s.removed.length} 组</span><i></i>
     <button data-w="undo" ${free.canUndo?'':'disabled'}>${ic('RotateCcw',15)}撤销</button>
     <button data-w="reset">全部装回</button></div>`:'';
   const help=$('.whelp',bench);
   if(!help.dataset.standard)help.dataset.standard=help.innerHTML;
   const canvas=$('canvas',stage);
   if(canvas)canvas.ariaLabel='500RR 三维模型。拖动旋转，双指缩放，按住 Shift 拖动平移，'+(s.free?.selecting?'点击选择或取消保留。':s.free&&!isolated?'点击拆下部件。':'点击选取。');
   help.innerHTML=s.free?.selecting?'点选要保留的部件 · 再点取消选择':s.free&&!isolated?'拖动旋转 · 双指缩放 · 点部件拆下':s.order?'点编号查看前置部件 · 拖动旋转 · 双指缩放':s.fix?(s.closeFix?'点紧固件拆装 · 拖动旋转 · 双指缩放':'点编号拆下 · 点绿勾装回 · 双指缩放'):help.dataset.standard;
   readSpread();control('pan').setAttribute('aria-pressed',s.pan);
   stage.classList.toggle('pan',s.pan);
   viewer.refresh(move,resetZoom);
  }
  function remember(){
   guide.remember();
   const list=$('.wlist',side);
   if(list)scroll=list.scrollTop;
  }
  function deselect(){s.choice=s.peer=s.previewStep='';s.solo=s.xray=false;s.trail=[]}
  function setMode(useFree){
   if(useFree===!!s.free)return;
   remember();
   s.free?.cancelSelection();
   Object.assign(s.free?directories.free:directories.ordered,{opened,query,scroll,spread:s.spread});
   const next=useFree?directories.free:directories.ordered;
   opened=next.opened;query=next.query;scroll=next.scroll;s.spread=next.spread;
   s.free=useFree?free:null;
   deselect();
  }
  function freeJob(apply,fit=false){
   if(!s.free)return;
   remember();
   apply();deselect();
   if(fit)s.spread=0;
   render(!fit,fit);
   if(innerWidth<=850&&window.scrollY>100)bench.scrollIntoView({block:'start'});
  }
  function directory(index){
   s.free?.cancelSelection();
   remember();deselect();s.guide=index;s.guideXray=true;
   if(ZXDrive.active(s.drive)&&player)player.change('off');else render();
  }
  function select(id,viaList=false,n,trail=[]){
   remember();deselect();s.trail=trail;
   if(id){
    const blocked=!s.free&&F.blockers(id).length>0;
    s.choice=id;if(!s.free)mounts.start(id,n);s.solo=removed(id)&&!blocked;s.xray=blocked||viaList&&!s.solo;
    if(!viaList&&!query&&!guiding()){opened=s.free?ZXFreeAssembly.groups.findIndex(g=>g.ids.includes(id)):parts[id].layer;scroll=0}
   }
   render();
   if(innerWidth<=850&&window.scrollY>100)bench.scrollIntoView({block:'start'});
  }
  function prereq(id){select(id,true,null,[...s.trail,s.choice])}
  function back(){
   const stack=s.trail.slice();
   const id=stack.pop();
   select(id||'',true,null,stack);
  }
  function leave(){
   if(removed(s.choice)&&(s.free||!F.blockers(s.choice).length))deselect();
   else{s.solo=false;s.peer=''}
   render();
  }
  function refreshPoint(){
   const top=$('.wread',side)?.scrollTop;
   const focused=document.activeElement,keyboard=focused?.matches(':focus-visible');
   const action=focused?.dataset.w,number=focused?.dataset.i;
   render();
   if(top&&$('.wread',side))$('.wread',side).scrollTop=top;
   if(action&&keyboard){
    const region=focused.closest('.fix-pins')?stage:focused.closest('.wlegend')?legend:side;
    const key='[data-w="'+action+'"]';
    const next=$(key+'[data-i="'+number+'"]',region)||$(key,region);
    next?.focus({preventScroll:true});
   }
  }
  function turn(i){
   if(!s.fix||!mounts.toggle(i))return;
   refreshPoint();
  }
  function modify(ids,take,i,quick=false,reset=false,stay=false){
   if(s.free){freeJob(()=>free.modify(ids,take));return}
   remember();
   const current=s.choice,trail=s.trail.slice();
   if(!F.modify(ids,take,{opened,scroll,current,trail:s.trail.slice()},quick,reset))return;
   let resume=stay?current:trail.pop();
   // Refitting a parent may have already brought the requested part back.
   while(resume&&removed(resume)===take)resume=trail.pop();
   if(ids.length===1&&!s.fix&&!s.peer&&!s.solo&&!ZXDrive.active(s.drive)){
    const id=ids[0],right=id.endsWith('R');
    if(right||id.endsWith('L'))viewer.showSide?.(right);
   }
   deselect();
   if(resume&&!reset&&i==null){
    s.choice=resume;s.trail=trail;s.xray=true;mounts.start(resume);
    s.solo=removed(resume)&&!F.blockers(resume).length;
   }
   if(i!=null){
    opened=i;scroll=0;
    if(take&&layers[i].ids.every(removed)){
     const next=layers.findIndex((l,j)=>j>i&&!l.ids.every(removed));
     if(next!==-1)opened=next;
    }
   }
   render(true);
   if(innerWidth<=850&&window.scrollY>100)bench.scrollIntoView({block:'start'});
   if(i!=null&&!reset){
    const list=$('.wlist',side),layer=$('.opened',list);
    if(layer)list.scrollTop=layer.getBoundingClientRect().top-list.getBoundingClientRect().top;
   }
  }
  function expand(){
   const full=bench.classList.toggle('wfull');
   document.body.classList.toggle('full',full);
   control('expand').innerHTML=ic(full?'Minimize':'Maximize',18);
   control('expand').ariaLabel=control('expand').title=full?'收起视图':'展开视图';
  }
  function search(value){
   if(guiding()){s.guideQuery=value;guide.fill();$('.g-list',side).scrollTop=0;return}
   query=value;scroll=0;fillList();$('.wlist',side).scrollTop=0;
  }
  on(el,'click',e=>{
   const button=e.target.closest('[data-w]');if(!button)return;
   const {w,id,i}=button.dataset;
   switch(w){
    case 'layers':directory(null);break;
    case 'ordered':case 'free':{
     if(!!s.free===(w==='free'))break;
     setMode(w==='free');render();
     break;
    }
    case 'multi':
     remember();free.startSelection();render();
     if(innerWidth<=850)side.scrollIntoView({block:'start'});
     break;
    case 'cancel-selection':remember();free.cancelSelection();render();break;
    case 'apply-selection':
     if(free.selected?.size)freeJob(()=>free.keepSelection(),true);
     break;
    case 'keep':{
     const ids=id.split(',');
     if(guiding())s.guide=null;
     freeJob(()=>free.keep(ids),true);break;
    }
    case 'free-toggle':{
     const ids=id.split(',');
     freeJob(()=>free.modify(ids,!ids.every(removed)));break;
    }
    case 'take-all':freeJob(()=>free.modify(Object.keys(ASSEMBLY.parts),true),true);break;
    case 'systems':directory(-1);break;
    case 'system':directory(+i);
     if(innerWidth<=850)(button.closest('.g-pins')?side:bench).scrollIntoView({block:'start'});
     break;
    case 'guide-xray':s.guideXray=!s.guideXray;guide.prepare();legend.innerHTML=guide.legend();viewer.refresh();break;
    case 'markers':s.guideMarks=!s.guideMarks;guide.prepare();legend.innerHTML=guide.legend();viewer.refresh();break;
    case 'auto': viewer.toggle();break;
    case 'orient':view.value='0';viewer.orient();break;
    case 'zoom':viewer.scale(1/zoom);break;
    case 'minus':viewer.scale(.8);break;
    case 'plus':viewer.scale(1.25);break;
    case 'pan':s.pan=!s.pan;stage.classList.toggle('pan',s.pan);button.setAttribute('aria-pressed',s.pan);break;
    case 'expand':expand();break;
    case 'zero':setSpread(0);break;
    case 'layer':{
     if(query){$('.wfind input',side).value='';query='';opened=+i}
     else opened=opened===+i?-1:+i;
     fillList();
     const list=$('.wlist',side),layer=$('.opened',list);
     if(innerWidth>850&&layer&&layer.getBoundingClientRect().top>list.getBoundingClientRect().top+80)list.scrollTop+=layer.getBoundingClientRect().top-list.getBoundingClientRect().top;
     break;
    }
    case 'clear':{const q=$('.wfind input',side);q.value='';search('');q.focus();break}
    case 'engine-list':opened=5;query='';scroll=0;directory(null);break;
    case 'preview-step':{
     const list=$('.order-steps',side),top=list.scrollTop,y=$('.wread',side).scrollTop;
     s.previewStep=id;render();
     $('.order-steps',side).scrollTop=top;$('.wread',side).scrollTop=y;
     break;
    }
    case 'prereq':prereq(id);break;
    case 'prerequisites':modify(s.waiting.map(t=>t.id),!removed(s.choice),null,true,false,true);break;
    case 'unfasten':turn(+i);break;
    case 'pick-fix':
     s.pointIndex=+i;refreshPoint();
     if(!s.closeFix)viewer.refit?.();
     break;
    case 'section-fix':s.cutFix=!s.cutFix;refreshPoint();break;
    case 'focus-fix':s.closeFix=!s.closeFix;refreshPoint();break;
    case 'hide-fix':s.hideFix=true;render();break;
    case 'show-fix':s.peer='';s.solo=false;s.hideFix=s.closeFix=false;s.xray=true;render();break;
    case 'quick-remove':case 'remove':modify([id],!removed(id),null,w==='quick-remove'||button.hasAttribute('data-quick'));break;
    case 'batch':{const ids=layers[+i].ids;modify(ids,!ids.every(removed),+i,true);break}
    case 'undo':{
     if(s.free){freeJob(()=>free.undo());break}
     const prev=F.undo();if(!prev)break;
     if(prev.opened!=null){
      deselect();opened=prev.opened;scroll=prev.scroll;
      if(prev.current&&(s.waiting?.length||prev.trail?.length||prev.current==='engine')){
       s.choice=prev.current;s.trail=prev.trail||[];s.xray=true;mounts.start(s.choice);
      }
      render(true);
     }
     else refreshPoint();
     break;
    }
    case 'reset':
     if(s.free){freeJob(()=>free.reset(),true);break}
     query='';s.spread=0;modify(s.removed,false,0,false,true);break;
    case 'choose':select(id,true);break;
    case 'xray':s.xray=!s.xray;render();break;
    case 'back':back();break;
    case 'leave':leave();break;
    case 'pair':if(innerWidth<=850)bench.scrollIntoView({block:'start'});s.pairSpread=0;s.peer=id===s.peer?'':id;s.solo=!s.peer&&removed(s.choice);render();break;
    case 'follow':{const old=s.choice;s.choice=id;s.peer=old;mounts.start(id);render();break}
    case 'solo':if(innerWidth<=850)bench.scrollIntoView({block:'start'});s.solo=!s.solo;s.peer='';render();break;
   }
  });
  on(el,'input',e=>{
   if(e.target===range)setSpread(+range.value/100);
   else if(e.target.matches('.wfind input'))search(e.target.value);
  });
  on(el,'change',e=>{
   if(s.free?.selecting&&e.target.matches('[data-pick]'))toggleSelection(e.target.dataset.pick.split(','));
  });
  on(view,'change',()=>view.value==='0'?viewer.orient():viewer.orient(...views[+view.value].slice(1)));
  on(document,'keydown',e=>{
   if(dlg.open||e.ctrlKey||e.metaKey||e.altKey)return;
   if(e.key==='Escape'){
    if(bench.classList.contains('wfull'))expand();
    else if(s.free?.selecting)$('[data-w=cancel-selection]',side).click();
    else if(modeOn()&&s.drive.inspect)player.inspect('');
    else if(ZXDrive.active(s.drive))player.change('off');
    else if(s.fix&&s.closeFix){s.closeFix=false;render()}
    else if(s.peer||s.solo)leave();
    else if(s.choice)back();
    else if(guiding()&&s.guide>=0)directory(-1);
    else if(guiding()?s.guideQuery:query)control('clear')?.click();
    else if(guiding())directory(null);
   }
   if(e.key==='/'&&!modeOn()&&!e.target.matches('input,select')){
     e.preventDefault();if(guiding()&&s.guide>=0)directory(-1);else if(s.choice)select('');$('.wfind input',side).focus();
   }
  });
  function navigate(key,number,n){
   if(key==='free'||key==='only'){
    setMode(true);
    if(key==='only'){
     s.free=free=new ZXFreeAssembly(number);
     opened=-1;query='';scroll=0;s.spread=0;
    }
    const group=number==='system'&&systems[Number(n)-1]?Number(n)-1:number==='systems'?-1:null;
    directory(group);
   }else if(key==='engine')navigate('locate','engine',n);
   else if(key==='locate'&&Object.hasOwn(parts,number)){
    setMode(false);
    const trail=s.choice===number?s.trail.slice():[];
    directory(null);select(number,true,n,trail);
   }else if(key==='layers')directory(null);
   else if(key==='systems')directory(-1);
   else if(key==='system')directory(systems[Number(number)-1]?Number(number)-1:-1);
   else if(key==='swing'){directory(4);diagram('swing')}
   else if(player&&Object.hasOwn(ZXDrive.modes,key)&&s.drive.mode!==key)player.change(key);
   else render();
  }
  // Browser Back can restore the system URL while inspecting a specific
  // component. Keep the selected part and its connection on that return.
  const sameGuide=lesson==='systems'&&s.guide===-1||lesson==='system'&&s.guide===Number(section)-1;
  if(sameGuide&&!ZXDrive.active(s.drive))render();else navigate(lesson,section,occurrence);
  const destroy=()=>{remember();abort.abort();player?.cleanup();viewer.destroy()};
  destroy.navigate=navigate;
  return destroy;
 };
})();

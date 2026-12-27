'use strict';
const $=(sel,root=document)=>root.querySelector(sel), $$=(sel,root=document)=>Array.from(root.querySelectorAll(sel));
const app=$('#app'), dlg=$('#dialog');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic=(name,size=19)=>`<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]||''}</svg>`;
const btn=(a,i,t,size=18,cls='')=>`<button type="button" class="icon ${cls}" data-act="${a}" aria-label="${t}" title="${t}">${ic(i,size)}</button>`;
const pad=n=>String(n).padStart(2,'0');
const pics=new Map(Object.entries(PHOTOS).map(([k,[d,label]])=>[d+'-'+label,k]));
const systems=SYSTEMS.map(([name,sub,img,l,r,guide,text,list],i)=>({i,name,sub,img,l,r,guide,text,list:list.map(([id,title,page,info,note],j)=>{
  id=String(id);const parts=(window.PARTS[id]||[]).map(([num,cn,en],k)=>({num,cn,en,k,pic:pics.get(id+'-'+en)}));
  return {id,title,page,info,note,i,j,parts,pins:CALLOUTS[id]||{},domestic:['arm','rear'].includes(id),photo:['7517','7518'].includes(id)};
})}));
const docs=systems.flatMap(s=>s.list),byId=id=>docs.find(d=>d.id===id);
const media=path=>window.INLINE_ASSETS?.[path]||path;
const asset=d=>media('assets/plates/'+d.id+(d.domestic?'.svg':'.jpg'));
const getRepresentative=s=>{
 const [id,name]=PHOTOS[s.img], part=byId(id).parts.find(p=>p.en===name);
 return '#plate/'+id+'/'+part.k;
};
const pic=(key,alt='',lazy=false)=>`<img draggable="false" ${lazy?'loading="lazy"':''} class="product" src="${media('assets/photos/'+key+'.webp')}"  alt="${esc(alt)}">`;
const original=(url,name)=>`<a class="source" href="${url}" target="_blank" rel="noopener noreferrer">${name}${ic('ArrowUpRight',15)}</a>`;
const manual=(page,title='中文手册')=>original(MANUAL+'#page='+page,title+' · 第 '+(page-1)+' 页');
let current='',filter='',stageCleanup,overlayCleanup,atlasScroll=0;
let mode=0,side='left',showMarkers=true,photoGroup=-1;
function header(section){
 $('#bar').innerHTML=`<div class="mast">
   <a class="brand" href="https://thinking-park.pages.dev/" target="_top" lang="en">Thinking Park</a>
   <a class="model-home" href="#workshop" aria-label="ZXMOTO 500RR · 返回 3D 拆解"><span class="logo" aria-hidden="true"></span></a>
 </div>
 <nav aria-label="主导航">${[['workshop','Box','3D 拆解'],['atlas','Layers','零件图册']].map(([key,icon,text])=>`<a href="#${key}" ${section===key?'aria-current="page"':''}>${ic(icon,20)}${text}</a>`).join('')}</nav>
 <div class="actions"><button data-act="docs" aria-label="车型资料">${ic('BookOpen',20)}<span>车型资料</span></button></div>`;
}
function modal(content,extra=''){
 if(dlg.open)closeDialog();
 dlg.className=extra;dlg.innerHTML=content;
 dlg.showModal();dlg.scrollTop=0;document.body.classList.add('modal');
}
function closeDialog(){dlg.close();document.body.classList.remove('modal');if(overlayCleanup)overlayCleanup();overlayCleanup=null}
dlg.addEventListener('close',()=>{if(!dlg.open){document.body.classList.remove('modal');if(overlayCleanup)overlayCleanup();overlayCleanup=null;dlg.innerHTML=''}});
dlg.addEventListener('click',e=>{if(e.target===dlg){let r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog()}});
const titlebar=t=>`<div class="dialog-head"><h2>${t}</h2>${btn('close','X','关闭',21)}</div>`;
function sourceArchive(){
 const text=window.INLINE_ASSETS?.sources;
 if(!text)return `<div class="refs">${original('assets/sources.txt','图像出处')}${original('assets/Lucide-LICENSE.txt','Lucide 许可')}${original('assets/Three-LICENSE.txt','Three.js 许可')}</div>`;
 const linked=esc(text).replace(/https?:\/\/[^\s<>]+/g,url=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`);
 return `<details class="sources"><summary>图像出处与开源许可</summary><pre>${linked}</pre></details>`;
}
function references(){
 const refs=[
  [MANUAL,'原厂使用说明书（中文 PDF）'],
  [CN,'张雪机车 · 双摇臂版配置'],
  ['https://global.zxmoto.com/index.php?c=show&id=40','ZXMOTO · 全球车型页'],
  ['https://parts.zxmoto.co.uk/microfiche/0000008184','英国零件图册（单摇臂版）'],
  ['https://www.scribd.com/document/987954954/500RR-Motorcycle-Repair-Manual0925','同系英文维修手册（转载）'],
  ['https://global.honda/en/tech/Hondas_Flagship_Sports_Philosophy/part2-2/','Honda · 双向快排'],
  ['https://www.bosch-mobility.com/en/solutions/powertrain/gasoline/gasoline-port-fuel-injection/','Bosch · 进气道喷射'],
  ['https://www.bosch-mobility.com/en/solutions/braking-systems/antilock-braking-system-2w/','Bosch · 摩托车 ABS'],
  ['https://www-nrd.nhtsa.dot.gov/pdf/ESV/Proceedings/20/print11.pdf#page=78','ESV · 制动液压回路（PDF）'],
  ['https://global.yamaha-motor.com/business/mc/mc-tech/standard-technology/tcs.html','Yamaha · 牵引力控制']
 ];
 modal(titlebar('车型资料')+`<div class="dialog-body">
 <div class="eyebrow">ZX500GS-2 &nbsp; / &nbsp; 熔岩红</div><h3>张雪机车 500RR · 2026 款双摇臂版</h3>
 <dl class="specs">${[['发动机','ZX459MR · 直列四缸'],['总排量','470 mL'],['缸径 × 行程','59 × 43 mm'],['压缩比','12.9 ∶ 1'],['最大净功率','62 kW / 13,500 rpm'],['最大扭矩','46 N·m / 11,500 rpm'],['离合器','湿式多片滑动离合器'],['变速与传动','六挡 · 双向快排 · 链传动'],['长 × 宽 × 高','2,005 × 705 × 1,125 mm'],['轴距 / 座高','1,395 / 795 mm'],['前 / 后轮胎','120/70 ZR17 · 180/55 ZR17'],['后摇臂','钢制双摇臂'],['整备质量','170 kg'],['油箱容积','15 L'],['冷却液容量','2.3 L'],['机油容量（发动机全干）','3.0 L']].map(([n,v])=>`<div><dt>${n}</dt><dd>${v}</dd></div>`).join('')}</dl>
 <p>本站为非官方学习项目，引用的资料和图像均通过公开渠道获取，相关商标和版权归各自权利人所有。模型和动画仅供学习参考。部分零件图对应单摇臂版，维修和选购配件请以实际车型的原厂资料为准。</p>
 <h3>参考资料</h3>
 <div class="refs references">${refs.map(([url,name])=>original(url,name)).join('')}</div>
 ${sourceArchive()}</div>`,'specsheet');
}
const modelName=`<h1 class="model"><img src="${media('assets/bike/500rr.svg')}" alt="500RR" draggable="false"></h1>`;
function diagram(id){
 const title={cycle:'四冲程循环',drive:'动力传递',swing:'双摇臂结构'}[id];
 if(!title)return;
 modal(titlebar(title)+'<div class="motion"><div class="m-layout"></div></div>','mechanism');
 overlayCleanup=mountDiagram($('.m-layout',dlg),id);
}
function searchBox(value='',kind='atlas'){
 return `<label class="search ${value?'typed':''}">${ic('Search',18)}<input type="search" autocomplete="off" value="${esc(value)}" placeholder="搜索零件或系统" aria-label="搜索零件或系统" data-search="${kind}"><kbd>/</kbd>${btn('clear-search','X','清空搜索',16)}</label>`;
}
function controls(extra=''){
 return `<div class="zoomcontrols">${btn('minus','Minus','缩小')}<button data-act="reset" class="zoomvalue" title="还原缩放">100%</button>${btn('plus','Plus','放大')}<i></i>${btn('reset','RotateCcw','重置视图',17)}${extra}</div>`;
}
const modePick=()=>`<div class="modes" role="group" aria-label="显示模式">${[['Motorbike','整车'],['ScanLine','透视'],['Boxes','分解']].map(([icon,title],i)=>`<button data-mode="${i}" aria-pressed="${mode===i}">${ic(icon,18)}${title}</button>`).join('')}</div>`;
// The original two side profiles stay available for visual comparison.
function profiles(index){
  photoGroup=index;
  modal(titlebar('整车侧视图')+`<section class="stage" aria-label="整车侧视图">
    <div class="caption">${modePick()}</div>
    <div class="viewport" data-canvas><div class="moving" id="view"></div></div>
    <div class="footTools"><div class="view-turn">${btn('turn','ChevronLeft','上一视图')}<button class="direction" data-act="turn"></button>${btn('turn','ChevronRight','下一视图')}</div>
    ${controls()}
    <button data-act="marks" class="marks"></button></div>
    <div class="stats">${[['实际排量','470','cc'],['最大净功率','62','kW'],['最大扭矩','46','N·m'],['整备质量','170','kg']].map(([n,v,u])=>`<button data-act="docs"><small>${n}</small><strong>${v}</strong> <em>${u}</em></button>`).join('')}<button class="details-link" data-act="docs">全部参数 ${ic('ArrowUpRight',16)}</button></div>
   </section>`,'profiles');
  renderView();
}
let mover;
function renderView(){
 const panel=$('.stage'),left=side==='left';
 panel.classList.toggle('cut',mode===1);panel.classList.toggle('exploded',mode===2);panel.classList.toggle('nomarks',!showMarkers);
 $('.direction').innerHTML=left?'左侧视图':'右侧视图';
 $('.marks').innerHTML=ic(showMarkers?'Eye':'EyeOff',17)+'<span>'+(showMarkers?'隐藏标记':'显示标记')+'</span>';
 $('.marks').ariaLabel=showMarkers?'隐藏标记':'显示标记';
 $('.modes').outerHTML=modePick();
 const loc=s=>left?s.l:s.r;
 const pin=(s,x,y,cls='')=>`<a class="hot ${cls}" style="left:${x/8.4}%;top:${y/5.6}%" href="#workshop/system/${s.i+1}" data-index="${s.i}" aria-label="${s.name}"><span>${pad(s.i+1)}</span><b>${s.name}</b></a>`;
 const exploded=mode===2;

 const choices=left?[[287,471],[500,77],[506,471],[288,74],[734,471],[88,471],[734,76],[85,75]]:[[554,471],[343,77],[333,471],[550,74],[108,471],[751,471],[107,76],[756,75]];
 const xyz=choices.map(([x,y],i)=>[x,y,systems[i]]);
 const desc=['活塞','油箱','离合器','散热器','后减震器','制动盘','电瓶','侧整流罩'];
 $('#view').innerHTML=`<div class="bikeBox">${motorView(side,mode===1)}
 ${!exploded?`<div class="wheelbase"><span>1395 mm</span></div>${systems.map(s=>pin(s,...loc(s))).join('')}`:
 `<svg class="leads" viewBox="0 0 840 560" aria-hidden="true">${xyz.map(([x,y,s])=>{
  const [ox,oy]=loc(s),gx=420+(ox-420)*.61,gy=280+(oy-280)*.61;
  return `<path d="M${gx} ${gy} L${x} ${y+(y<200?96:-75)} V${y+(y<200?65:-42)}"/><circle cx="${gx}" cy="${gy}" r="4"/>`;
 }).join('')}</svg>${xyz.map(([x,y,s])=>`<a href="${getRepresentative(s)}" style="left:${x/8.4}%;top:${y/5.6}%" class="pulled" data-index="${s.i}">${pic(s.img)}<span><i>${pad(s.i+1)}</i> ${desc[s.i]}</span></a>`).join('')}`}
 </div>`;
 $('.stage .scheme')?.remove();
 if(mode) $('.viewport').insertAdjacentHTML('afterend',`<div class="scheme">${ic('Info',14)}${mode===1?'内部位置示意 · 未按比例绘制':'代表零件分组示意 · 图中间距不代表装配顺序'}</div>`);
 overlayCleanup?.();
 const zoom=panZoom(panel,$('#view'),1,2.75);
 $('.footTools .zoomcontrols',panel).onclick=e=>{
  const key=e.target.closest('[data-act]')?.dataset.act;
  if(key){e.stopPropagation();zoom.change(key==='plus'?.25:key==='minus'?-.25:0)}
 };
 overlayCleanup=zoom.destroy;
 $$('.hot, .pulled').forEach(el=>el.classList.toggle('active',+el.dataset.index===photoGroup));
}
const normalize=s=>String(s).toLowerCase()
 .replaceAll('避震','减震').replaceAll('水箱','散热器').replaceAll('刹车','制动').replaceAll('轮圈','轮辋').replaceAll('电瓶','蓄电池').replaceAll('空滤','空气滤').replaceAll('链条','链').replaceAll('平叉','摇臂').replaceAll('档','挡').replaceAll('整流罩','导流罩').replaceAll('快排','换挡').replaceAll('火嘴','火花塞').replace(/[\s·×.,，。/\-]/g,'');
const aliases={7371:'滑动离合',7364:'配气机构 双顶置 DOHC',7367:'配气机构',7334:'引擎 直列四缸 470cc ZX459MR',7370:'变速箱 变速器',7338:'水冷 水箱',7339:'倒叉 倒置减震',7352:'电喷 电子油门',7368:'四缸 曲柄',7326:'后避震 悬挂',7322:'轮胎 刹车盘 双盘',7355:'刹车片 刹车卡钳',7356:'保险丝 电控 电池 TCS',7354:'防抱死',7336:'排气管 头段 尾段 三元催化 氧传感器',7358:'座椅 坐垫',7325:'屏幕 TFT',arm:'双摇臂 链条调节器 后平叉',rear:'后轮 后刹车盘 后刹车片 后轮毂 后卡钳',7333:'换档杆 脚踏换挡 双向电子快排'};
function matches(d,q){
 const f=t=>normalize(t).includes(normalize(q));
 const rank=p=>(normalize(p.cn).split('（')[0].startsWith(normalize(q))?3:0)+(p.pic?2:0)+(p.cn.includes('熔岩红')?1:0);
 const parts=d.parts.filter(p=>f(p.cn)||f(p.en)).sort((a,b)=>rank(b)-rank(a));
 return {hit:f(systems[d.i].name)||f(d.title)||f(aliases[d.id]||"")||parts.length>0,parts};
}
function lessonLink(s,id){
 const specific={7333:['shift'],7370:['shift'],7371:['gearbox'],7369:['gearbox'],7368:['motor'],
   7373:['oil'],7374:['oil'],7338:['cooling'],7365:['cooling'],arm:['swing'],rear:['brake','swing']};
 const modes=specific[id]||(s.guide.diagram==='swing'?['swing']:s.guide.modes.slice(0,s.guide.modes.includes('oil')?2:1));
 return modes.map(mode=>`<a class="lesson-link" href="#workshop/${mode}">${ic('CirclePlay',18)}${mode==='swing'?'双摇臂结构':ZXDrive.modes[mode].name}${ic('ChevronRight',15)}</a>`).join('');
}
function sideCard(d,parts=[]){
 return `<a href="#plate/${d.id}${parts.length?'/'+parts[0].k:''}" class="side-card" data-index="${d.i}"><img src="${asset(d)}" alt="" loading="lazy"><span>${d.title}<small>${parts.length?esc(parts[0].cn)+(parts.length>1?' 等 '+parts.length+' 项':''):d.domestic?'双摇臂示意图':d.photo?'部件照片':'分解图'}</small></span>${ic('ChevronRight',17)}</a>`;
}
const emptySearch=`<div class="empty">${ic('ScanSearch',32)}<h3>没有找到匹配的图</h3><p>试试“曲轴”“前叉”或“ABS”</p><button class="outline" data-act="clear-search">清空搜索</button></div>`;
function highlight(i){
 if(!$('.workshop'))return;
 for(let n of $$('[data-index]'))n.classList.toggle('glow',+n.dataset.index===i);
}
function atlas(){
 app.innerHTML=`<section class="atlas content"><div class="page-head"><div><h1>零件图册</h1><p>从系统进入分解图，按图号查看零件名称和实物。</p></div>${searchBox(filter,'atlas')}</div>
 <div class="filters"></div><div id="library"></div></section>`;
 drawAtlas();
}
let category=-1;
function drawAtlas(){
 $('.filters').innerHTML=['全部',...systems.map(s=>s.name)].map((n,i)=>`<button data-cat="${i-1}" aria-pressed="${i-1===category}">${n}</button>`).join('');
 const q=filter.trim();
 const rows=docs.filter(d=>category===-1||d.i===category).map(d=>[d,q?matches(d,q):{hit:true,parts:[]}]).filter(([,m])=>m.hit);
 $('#library').innerHTML=`<div class="library-head"><b>${rows.length} 组图解</b><button data-act="docs">${ic('Info',15)} 版本与出处</button></div><div class="cards">${rows.map(([d,m])=>`
  <article class="card"><a href="#plate/${d.id}${m.parts.length?'/'+m.parts[0].k:''}"><div class="thumb"><img loading="lazy" src="${asset(d)}" alt=""></div><div class="card-info"><h3>${d.title}</h3><small>${m.parts.length?esc(m.parts[0].cn)+(m.parts.length>1?' 等 '+m.parts.length+' 项':''):systems[d.i].name+' · '+(d.domestic?'双摇臂示意图':d.photo?'部件照片':'同系分解图')}</small></div></a></article>`).join('')}</div>${rows.length?'':emptySearch}`;
}
let locator,docNow,selected=-1,docSearch='',plateFrom='atlas';
// UK list and drawing have exchanged callout numbers on the shift linkage.
const nums=p=>p.num.split(/,\s*/).filter(n=>n!=='0').map(n=>docNow?.id==='7333'?({'2':'3','3':'2','11':'12','12':'11'}[n]||n):n);
function drawPlate(d,start,fromPlate=false,occurrence,origin){
 docNow=d;selected=-1;docSearch='';
 const s=systems[d.i],p=s.list;
 const slide=(delta)=>p[(d.j+p.length+delta)%p.length].id;
 const source=d.domestic?'双摇臂版 · 结构示意':d.photo?'英国版 · 实物照片':'英国版 · 同系结构参考';
 const keys=Object.keys(d.pins);
 const unmapped=keys.filter(n=>!d.parts.some(p=>nums(p).includes(n))).length;
 app.innerHTML=`<div class="reader">
  <div class="crumb"><div><a href="#${plateFrom}">${ic('ArrowLeft',17)}${plateFrom==='atlas'?'零件图册':'3D 拆解'}</a><b>/</b><a href="#workshop/system/${s.i+1}">${s.name}</a></div>
   <div class="doc-turn"><a title="上一组" aria-label="上一组" href="#plate/${slide(-1)}">${ic('ChevronLeft')}</a><button data-act="chapter" title="切换图解">${ic('List',16)} ${pad(d.j+1)} / ${pad(p.length)}</button><a title="下一组" aria-label="下一组" href="#plate/${slide(1)}">${ic('ChevronRight')}</a></div>
  </div>
  <section class="sheet" data-layout="paper">
   <div class="sheetHead"><div><small>${source}</small><h1>${d.title}</h1></div>
    <div class="loc-switch">${ZXCatalog.modes()}${btn('enlarge','Maximize','展开视图',17)}</div>
   </div>
   <div class="atlas-stage"><div class="drawing-pane">
   <div class="paper" data-canvas><div class="moving"><div id="plateBox"><img src="${asset(d)}" draggable="false" alt="${d.title}">
    ${keys.map(n=>{const [x,y]=d.pins[n],names=d.parts.filter(p=>nums(p).includes(n));return `<button class="refpin ${names.length?'':'orphan'}" tabindex="-1" style="left:${x}%;top:${y}%" data-num="${n}" title="${n} · ${esc(names.length?names[0].cn:'原目录未列名称')}" aria-label="图号 ${n}"><span>${n}</span></button>`}).join('')}
   </div></div></div>
   <div class="sheetTools"><div>${ic(d.photo?'Camera':'MousePointerClick',17)}${d.photo?'双指缩放 · 拖动平移':'点图号查看 3D 安装位置 · 双指缩放'}</div>${controls()}</div>
   </div>${ZXCatalog.panel()}</div>
   <div class="loc-links"></div>
   <div class="guide"><p>${d.info}</p>${d.note?`<p class="note">${ic('Info',15)}<span>${d.note}</span></p>`:''}
    <div class="refs">${lessonLink(s,d.id)}${manual(d.page)}${d.domestic?'':original(UK+d.id,'原始图册')}</div>
   </div>
  </section>
  <aside class="partlist"><div class="pl-header"><h2>零件索引</h2><button data-act="docs">${ic('Info',16)} 图号说明</button></div>
   ${d.parts.length?`<label class="search simple">${ic('Search',17)}<input type="search" data-search="parts" placeholder="搜索图号或名称" aria-label="搜索图号或名称"></label>`:''}
   <div class="currentPart"></div><div id="partRows"></div>
   <div class="fineprint">${d.domestic?'图号为本站示意编号，位置与尺寸已简化。':d.photo?'该页仅展示部件外观。':(unmapped?'原图有 '+unmapped+' 个图号未列名称。':'')+'同号可有多种规格。图号仅用于对照本页。'}</div>
  </aside></div>`;
 const stage=$('.sheet'),img=$('#plateBox img'),box=$('#plateBox');
 const sizeImage=()=>{
  if(!img.naturalWidth)return;
  const r=$('.paper',stage).getBoundingClientRect(),w=img.naturalWidth,h=img.naturalHeight;
  if(r.width<=34||r.height<=26)return;
  const ratio=Math.min((r.width-34)/w,(r.height-26)/h);
  box.style.width=Math.round(w*ratio)+'px';box.style.height=Math.round(h*ratio)+'px';
  const pin=$('.refpin.active',stage);
  if(pin&&mover)mover.showPoint(box,d.pins[pin.dataset.num]);
 };
 const resizer=new ResizeObserver(sizeImage);resizer.observe($('.paper'));
 img.addEventListener('load',sizeImage); sizeImage();
 locator=ZXCatalog.mount(stage,d,occurrence,origin);
 mover=panZoom(stage,$('.moving',stage),1,8);
 stageCleanup=()=>{resizer.disconnect();mover.destroy();locator.destroy()};
 if(d.parts[start])selectPart(+start,false,'',!!occurrence||fromPlate||plateFrom==='atlas');else drawRows();
}
function drawRows(){
 const d=docNow,q=docSearch.trim();
 let rows=d.parts.filter(p=>!q||nums(p).includes(q)||normalize(p.cn+' '+p.en).includes(normalize(q)));
 $('#partRows').innerHTML=rows.length?rows.map(p=>`<button class="partrow ${selected===p.k?'selected':''}" data-part="${p.k}"><i>${p.num==='0'?'—':nums(p).join(', ')}</i><span>${esc(p.cn)}<small>${esc(p.en)}</small></span>${locator.summary(p)}${p.pic?ic('Camera',16):''}</button>`).join(''):`<div class="empty">${ic('ListTree',29)}<h3>${q?'没有匹配的零件':'原目录未提供清单'}</h3>${!q?`<a class="outline" href="#plate/${d.id==='7373'?7372:d.id==='7517'?7358:7313}">查看关联总成 ${ic('ArrowRight',16)}</a>`:''}</div>`;
 if(selected>=0){const row=$('.partrow.selected');if(row){
    const scroller=$('#partRows');
    if(row.offsetTop<scroller.scrollTop||row.offsetTop+row.offsetHeight>scroller.scrollTop+scroller.clientHeight)scroller.scrollTop=row.offsetTop;
  }}
}
function selectPart(k,update=true,num='',auto=true){
 const p=docNow.parts[k];
 selected=k;
 const targets=p?nums(p):[num];
 const target=targets.find(n=>docNow.pins[n]);
 $$('.refpin').forEach(el=>el.classList.toggle('active',targets.includes(el.dataset.num)));
 const groupCount=num?docNow.parts.filter(part=>nums(part).includes(num)).length:0;
 const note=p?purpose(docNow,p):'';
 $('.currentPart').innerHTML=p?`<div class="chosen">${p.pic?`<button class="expandPhoto" data-photo="${p.pic}" aria-label="放大实物照片">${pic(p.pic,p.cn)}${ic('Expand',14)}</button>`:''}
 <div><small>${p.num==='0'?'原图未标号':'图号 '+nums(p).join(', ')}${groupCount>1?' · 对应 '+groupCount+' 项':''}</small><strong>${esc(p.cn)}</strong><span>${esc(p.en)}</span></div>${btn('deselect','X','取消选择',15)}</div>${note?'<p class="functionText">'+esc(note)+'</p>':''}`:
 num?`<div class="chosen"><div><small>图号 ${num}</small><strong>原目录未列出这个图号的名称</strong></div>${btn('deselect','X','取消选择',15)}</div>${note?'<p class="functionText">'+esc(note)+'</p>':''}`:'';
 $('.sheet .readout')?.remove();
 if (p||num) {
  $('.atlas-stage').insertAdjacentHTML('afterend',`<div class="readout">${p?.pic?`<button data-photo="${p.pic}" aria-label="查看零件照片">${pic(p.pic,p.cn)}</button>`:''}<div><b>${p?(p.num==='0'?'':'#'+nums(p).join(', ')+' · ')+esc(p.cn):num+' 号 · 原目录未列名称'}</b>${note?'<p>'+esc(note)+'</p>':''}</div>${btn('deselect','X','取消选择',16)}</div>`);
 }
 if(update)history.replaceState(null,'','#plate/'+docNow.id+(p?'/'+k:''));
 locator.select(p,num,auto);
 if(target && !num)mover.showPoint($('#plateBox'),docNow.pins[target]);
 drawRows();

}
function panZoom(root,node,min,max){
 const viewport=$('[data-canvas]',root);
 let x=0,y=0,z=1,activePointer=null,moved=false;
 function apply(){
  let rx=viewport.clientWidth*(z-1)/2,ry=viewport.clientHeight*(z-1)/2;
  x=Math.max(-rx,Math.min(rx,x));y=Math.max(-ry,Math.min(ry,y));
  node.style.transform='translate('+x+'px,'+y+'px) scale('+z+')';
  node.style.setProperty('--inv',1/z);
  viewport.classList.toggle('zoomed',z>1);
  $('.zoomvalue',root).textContent=Math.round(z*100)+'%';
  $('[data-act="minus"]',root).disabled=z<=min;
  $('[data-act="plus"]',root).disabled=z>=max;
 }
 function change(delta,px=0,py=0){
  const nz=delta===0?1:Math.max(min,Math.min(max,z+delta));
  x=px+(x-px)*nz/z;y=py+(y-py)*nz/z;z=nz;apply();
 }
 const zoom=attachZoom(viewport,(factor,x,y)=>{if(factor!==1)change(z*(factor-1),x,y)},{
   allowScroll:()=>innerWidth<930&&z===1&&!root.classList.contains('expanded')
 });
 const touches=new Map();
 let separation=0;
 const gap=()=>{const [a,b]=[...touches.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])};
 viewport.onpointerdown=e=>{
  if(e.pointerType==='touch'){
   touches.set(e.pointerId,[e.clientX,e.clientY]);
   if(touches.size>1){
    activePointer=null;separation=gap();moved=true;
    for(const id of touches.keys())viewport.setPointerCapture(id);
    return;
   }
  }
  if(z<=1||e.button!==0)return;
  moved=false;activePointer={id:e.pointerId,x:e.clientX-x,y:e.clientY-y};
 };
 viewport.onpointermove=e=>{
  if(touches.has(e.pointerId)){
   touches.set(e.pointerId,[e.clientX,e.clientY]);
   if(touches.size>1){
    const [a,b]=[...touches.values()],r=viewport.getBoundingClientRect(),next=gap();
    if(!zoom.inGesture()&&separation&&next!==separation)change(z*(next/separation-1),(a[0]+b[0]-r.width)/2-r.left,(a[1]+b[1]-r.height)/2-r.top);
    separation=next;return;
   }
  }
  if(!activePointer||activePointer.id!==e.pointerId)return;
  if(Math.abs(e.clientX-x-activePointer.x)+Math.abs(e.clientY-y-activePointer.y)>4){moved=true;viewport.setPointerCapture(e.pointerId)}
  if(!moved)return;
  x=e.clientX-activePointer.x;y=e.clientY-activePointer.y;apply();
 };
 viewport.onpointerup=viewport.onpointercancel=e=>{touches.delete(e.pointerId);activePointer=null;if(!touches.size)setTimeout(()=>moved=false,10)};
 viewport.onclick=e=>{if(moved){e.preventDefault();e.stopPropagation()}};
 viewport.ondblclick=e=>{if(!e.target.closest('button,a'))change(z>1?0:1)};

 function showPoint(box,[a,b]){
  if(z===1)return;
  x=-(a-50)*box.offsetWidth*z/100;y=-(b-50)*box.offsetHeight*z/100;apply();
 }
 const resize=new ResizeObserver(apply);resize.observe(viewport);apply();
 return {change,showPoint,destroy(){zoom.destroy();resize.disconnect()}};
}
function enlarge(){
 const root=$('.sheet'),isFull=root.classList.toggle('expanded');
 const b=$('[data-act="enlarge"]');
 document.body.classList.toggle('full',isFull);b.innerHTML=ic(isFull?'Minimize':'Maximize',18);
 b.title=b.ariaLabel=isFull?'收起视图':'展开视图';mover.change(0);
}
function go(){
 let [page,arg,part,occurrence,origin]=location.hash.slice(1).split('/');
 // Existing links from older offline editions land in the same 3D workspace.
 if(page==='home'){page='workshop';arg='systems'}
 if(page==='system'){part=arg;page='workshop';arg='system'}
 if(page==='motion'){page='workshop';arg=({drive:'whole',swing:'swing'})[arg]||'cycle'}
 if(!['atlas','plate','workshop'].includes(page)){page='workshop';arg=''}
 const d=byId(arg);
 if(page==='plate'&&!d)page='atlas';
 if(dlg.open)closeDialog();
 if(current==='workshop'&&page==='workshop'){
   stageCleanup.navigate(arg||'layers',part,occurrence);return;
 }
 if(stageCleanup){stageCleanup();stageCleanup=null}
 if(current==='atlas')atlasScroll=window.scrollY;
 if(page==='plate'&&current!=='plate')plateFrom=current==='workshop'?'workshop':'atlas';
 const returning=current==='plate';current=page;
 document.body.classList.remove('full');document.body.dataset.view=page;
 header(page==='plate'?'atlas':page);
 document.title=(page==='plate'?d.title:page==='atlas'?'零件图册':'3D 拆解')+' · ZXMOTO 500RR 2026 · Thinking Park';
 window.scrollTo(0,0);
 if(page==='workshop')stageCleanup=mountWorkshop(app,arg,part,occurrence);
 else if(page==='atlas'){atlas();if(returning)window.scrollTo(0,atlasScroll)}
 else drawPlate(d,part,returning,occurrence,origin);
}
function changeSearch(input){
 const {search}=input.dataset;
 input.closest('label').classList.toggle('typed',!!input.value);
 if(search==='atlas'){filter=input.value;drawAtlas()}
 if(search==='parts'){docSearch=input.value;drawRows()}
}
document.addEventListener('input',e=>{if(e.target.dataset.search)changeSearch(e.target)});
document.addEventListener('click',e=>{
 const el=e.target.closest('button,a');if(!el)return;
 const a=el.dataset.act;
 if(el.tagName==='A'){
  const link=el.getAttribute('href');
  if(link&&link.startsWith('#')){
   if(dlg.open)closeDialog();
   if(current==='workshop'&&link===location.hash&&link.startsWith('#workshop')){
     e.preventDefault();const [,key,number,occurrence]=link.split('/');stageCleanup.navigate(key||'layers',number,occurrence);
   }
   if(link==='#atlas'&&current==='atlas'){category=-1;filter='';atlas();window.scrollTo(0,0)}
  }return;
 }
 if(el.dataset.mode!==undefined){mode=+el.dataset.mode;renderView();return}
 if(el.dataset.cat!==undefined){category=+el.dataset.cat;drawAtlas();return}
 if(el.dataset.part!==undefined){
   selectPart(+el.dataset.part);
   if(innerWidth<=900) $('.sheetHead').scrollIntoView({block:'start'});
   return
 }
 if(el.dataset.num){
   const box=$('#plateBox').getBoundingClientRect();
   const delta=pin=>Math.hypot(box.left+box.width*pin[0]/100-e.clientX,box.top+box.height*pin[1]/100-e.clientY);
   const n=e.detail?Object.entries(docNow.pins).sort((a,b)=>delta(a[1])-delta(b[1]))[0][0]:el.dataset.num;
   const list=docNow.parts.filter(p=>nums(p).includes(n));
   const part=list.find(p=>p.cn.includes('熔岩红'))||list.find(p=>nums(p).length===1)||list[0];
   docSearch='';const q=$('[data-search="parts"]');if(q)q.value='';
   selectPart(part?part.k:-1,true,n);

   return;
 }
 if(el.dataset.photo){
   const p=docNow.parts[selected];
   modal(titlebar(esc(p.cn))+'<div class="dialog-body detailPhoto"><div data-canvas>'+pic(el.dataset.photo,p.cn)+'</div>'+controls()+'<p>'+esc(p.en)+' · 英国版部件照片</p>'+original(UK+docNow.id,'原始图册')+'</div>','photo-dialog');
   const photo=panZoom(dlg,$('.detailPhoto img',dlg),1,8);
   const tools=$('.zoomcontrols',dlg);
   tools.onclick=e=>{
     const action=e.target.closest('[data-act]')?.dataset.act;
     if(!action)return;
     e.stopPropagation();photo.change(action==='plus'?.25:action==='minus'?-.25:0);
   };
   overlayCleanup=photo.destroy;return;
 }
 switch(a){
  case 'turn':side=side==='left'?'right':'left';renderView();break;
  case 'marks':showMarkers=!showMarkers;renderView();break;
  case 'clear-search':{
   const input=$('[data-search]');input.value='';if(current==='atlas')category=-1;changeSearch(input);input.focus();break;
  }
  case 'minus':case 'plus':case 'reset':mover.change(a==='reset'?0:a==='minus'?-.25:.25);break;
  case 'enlarge':enlarge();break;
  case 'deselect':selectPart(-1);break;
  case 'docs':references();break;
  case 'profiles':profiles(Number(el.dataset.index??-1));break;
  case 'diagram':diagram(el.dataset.diagram);break;
  case 'close':closeDialog();break;
  case 'chapter':{let s=systems[docNow.i];modal(titlebar(s.name)+'<div class="dialog-body">'+s.list.map(d=>sideCard(d)).join('')+'</div>');break}
 }
});
document.addEventListener('keydown',e=>{
 if(dlg.open&&dlg.classList.contains('profiles')&&['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault();$('.direction',dlg).click();return;
 }
 if(e.defaultPrevented||dlg.open||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.altKey||e.metaKey||e.ctrlKey)return;
 if(current==='workshop')return;
 if(e.key==='/'&&$('[data-search]')){e.preventDefault();$('[data-search]').focus()}
 if(e.key==='Escape'&&$('.expanded'))enlarge();
 if(['ArrowLeft','ArrowRight'].includes(e.key)){
   if($('.doc-turn'))$$('.doc-turn a')[e.key==='ArrowLeft'?0:1].click();
 }
});
for(const evt of ['pointerover','pointerout','focusin','focusout'])document.addEventListener(evt,e=>{
 const el=e.target.closest('[data-index],[data-part]');
 if(!el)return;
 const on=evt==='pointerover'||evt==='focusin';
 if(el.dataset.index!==undefined)highlight(on?+el.dataset.index:undefined);
 if(el.dataset.part!==undefined&&docNow){
  const keys=nums(docNow.parts[+el.dataset.part]);
  $$('.refpin').forEach(n=>n.classList.toggle('hover',on&&keys.includes(n.dataset.num)));
 }
});
if('scrollRestoration' in history)history.scrollRestoration='manual';
window.addEventListener('hashchange',go);go();

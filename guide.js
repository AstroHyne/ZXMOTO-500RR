// System index for the same 81 assemblies. The catalogue groups a few
// parts differently (e.g. the two sprockets share the swingarm drawing).
window.makeSystemGuide=function({side,stage,session:s}){
 const {parts}=ASSEMBLY;
 const exceptions={chain:2,sprockets:2,coverL:0,undertray:7};
 const members=systems.map(()=>[]);
 for(const p of Object.values(parts))members[exceptions[p.id]??byId(p.plate).i].push(p.id);
 const tabs=()=>`<div class="g-tabs" role="group" aria-label="部件目录">
   <button data-w="layers" aria-pressed="${s.guide===null}">部件目录</button>
   <button data-w="systems" aria-pressed="${s.guide!==null}">系统导览</button>
 </div>`;
 const photo=(i=-1)=>`<button class="g-photo" data-act="profiles" data-index="${i}">${ic('Images',16)}整车侧视图</button>`;
 const panel=()=>`<div class="wheading g-heading">
    <div>${tabs()}${photo()}</div>
    <label class="wfind">${ic('Search',17)}<input placeholder="搜索系统、部件或零件图" aria-label="搜索系统、部件或零件图" value="${esc(s.guideQuery)}">
    <button data-w="clear" aria-label="清空搜索">${ic('X',15)}</button></label>
  </div><div class="g-list"></div>`;
 const row=({i,name,img,list})=>`<button class="system" data-w="system" data-i="${i}" data-index="${i}">
   <i>${pad(i+1)}</i><div class="photo">${pic(img)}</div><div class="system-title"><strong>${name}</strong><small>${members[i].length} 组部件 · ${list.length} 张图解</small></div>${ic('ChevronRight',16)}</button>`;
 const partButton=id=>`<button data-w="choose" data-id="${id}">${ic(s.removed.includes(id)?'EyeOff':'Box',14)}${parts[id].name}</button>`;
 function fill(){
  const q=s.guideQuery.trim(),container=$('.g-list',side);
  $('.wfind',side).classList.toggle('has',!!q);
  if(!q){container.innerHTML=systems.map(row).join('');return}
  const includes=text=>normalize(text).includes(normalize(q));
  const hits=systems.filter(sys=>includes(sys.name+' '+sys.sub));
  const ids=Object.keys(parts).filter(id=>includes(parts[id].name));
  const plates=docs.map(d=>[d,matches(d,q)]).filter(([,m])=>m.hit);
  container.innerHTML=hits.map(row).join('')+
   (ids.length?`<h3>三维部件</h3><div class="g-parts">${ids.map(partButton).join('')}</div>`:'')+
   (plates.length?`<h3>零件图册</h3>${plates.map(([d,m])=>sideCard(d,m.parts)).join('')}`:'');
  if(!container.innerHTML)container.innerHTML='<p class="wempty">没有匹配项，请试试“曲轴”或“前叉”。</p>';
 }
 function detail(sys){
  const {i,name,text,list,img}=sys,config=sys.guide;
  const buttons=config.modes.map(key=>`<button data-view="${key}">${ic('CirclePlay',17)}${ZXDrive.modes[key].name}</button>`);
  if(config.diagram)buttons.push(diagramButton(config.diagram));
  side.innerHTML=`<div class="wback"><button data-w="systems">${ic('ArrowLeft',17)}系统导览</button>${photo(i)}</div>
   <div class="g-list g-detail">
    <div class="g-intro"><div>${pic(img)}<h2>${name}</h2></div><p>${text}</p></div>
    ${buttons.length?`<h3>工作原理</h3><div class="g-actions">${buttons.join('')}</div>`:''}
    <h3>三维部件 <small>${members[i].length}</small></h3>
    ${s.free?`<button class="free-system" data-w="keep" data-id="${members[i].join(',')}">${ic('Eye',16)}只留本系统</button>`:''}
    <div class="g-parts">${members[i].map(partButton).join('')}</div>
    <h3>零件图册 <small>${list.length}</small></h3>${list.map(d=>sideCard(d)).join('')}
   </div>`;
 }
 function show(){
  if(s.guide<0){side.innerHTML=panel();fill()}
  else detail(systems[s.guide]);
  $('.g-list',side).scrollTop=s.guideScroll[s.guide]||0;
 }
 function remember(){
  const list=$('.g-list',side);
  if(list)s.guideScroll[s.guide]=list.scrollTop;
 }

 // Attach each number to its assembly's centre as the model rotates or
 // separates. Move overlapping labels apart, keeping off-screen points hidden.
 const pins=document.createElement('div');
 pins.className='g-pins';stage.append(pins);
 pins.innerHTML=systems.map(({name,i})=>`<button class="hot" data-w="system" data-i="${i}" data-index="${i}" aria-label="${name}"><span>${pad(i+1)}</span><b>${name}</b></button>`).join('');
 const nodes=[...pins.children];
 const center=new THREE.Vector3();
 function prepare(){
  const active=s.guide!==null&&!s.choice&&!ZXDrive.active(s.drive);
  s.guideParts=active&&s.guide>=0&&s.guideXray?new Set(members[s.guide].filter(id=>!s.removed.includes(id))):null;
  pins.hidden=!active||s.guide!==-1||!s.guideMarks;
 }
 function project(registry,cam,width,height){
  if(pins.hidden)return;
  const placed=[],gap=width<560?28:36;
  nodes.forEach((button,i)=>{
   const key=systems[i].guide.point;
   const rec=registry.get(s.removed.includes(key)?members[i].find(id=>!s.removed.includes(id)):key);
   if(!rec){button.hidden=true;return}
   const pos=rec.bounds.getCenter(center).add(rec.group.position).project(cam);
   let x=(1+pos.x)*width/2,y=(1-pos.y)*height/2;
   button.hidden=pos.z>1||x<12||x>width-12||y<12||y>height-12;
   if(button.hidden)return;
   const y0=y;
   for(let n=1;n<18&&placed.some(([u,v])=>Math.hypot(x-u,y-v)<gap);n++){
     y=y0+Math.ceil(n/2)*gap*(n%2?1:-1);
     if(y<13||y>height-13)y=y0;
   }
   placed.push([x,y]);
   button.style.left=x+'px';button.style.top=y+'px';
  });
 }
 function legend(){
  if(s.guide===-1)return `<button class="g-toggle wtray" data-w="markers" aria-pressed="${s.guideMarks}">${ic(s.guideMarks?'Eye':'EyeOff',16)}${s.guideMarks?'隐藏标记':'显示标记'}</button>`;
  if(!members[s.guide].some(id=>!s.removed.includes(id)))return `<div class="wtray"><span>本系统已拆下</span><button data-w="layers">部件目录</button></div>`;
  return `<div class="wtray"><span class="${s.guideXray?'blue-dot':''}">${systems[s.guide].name}</span><i></i>
   <button data-w="guide-xray" aria-pressed="${s.guideXray}">${ic('ScanLine',16)}透视定位</button>
   <button data-w="systems" aria-label="返回系统导览">${ic('X',16)}</button></div>`;
 }
 return {tabs,show,fill,prepare,remember,project,legend};
};
window.diagramButton=id=>`<button class="g-diagram" data-act="diagram" data-diagram="${id}">${ic('BookOpen',16)}${{cycle:'四冲程图解',drive:'传动图解',swing:'双摇臂透视'}[id]}</button>`;

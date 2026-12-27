// Both simulated bikes share an immutable history of grip samples until
// the rider takes over. The selected lane drives the entire 3D assembly.
window.makeTractionPanel=function({el,side,d,on,viewer,glyph,paintRange,playback,fmt,description}){
 const T=ZXTCS,V=ZXTractionViews,D=ZXDrive,active=()=>d.mode==='tcs';
 const q=sel=>$(sel,el),all=sel=>$$(sel,el);
 const text=(sel,value)=>{const node=q(sel);if(node.textContent!==value)node.textContent=value};
 const press=(b,set)=>b.setAttribute('aria-pressed',String(set));
 const button=(k,label)=>'<button data-t="'+k+'" title="'+label+'" aria-label="'+label+'">'+glyph(k)+'</button>';
 q('.wcontrols').insertAdjacentHTML('beforebegin',`<div class="t-views wtray" role="group" aria-label="TCS 特写">
  ${Object.entries(V.views).map(([id,v])=>`<button data-tv="${id}">${v.name}</button>`).join('')}</div>`);
 q('.wcontrols').insertAdjacentHTML('afterbegin',`<div class="t-clock wtray">
  ${button('play','暂停')}${button('prev','上一步')}${button('next','下一步')}
  <input type="range" class="d-range" data-ttime min="0" max="4000" step=".1" value="0" aria-label="加速回放时间，毫秒">
  <output class="t-time"></output><i></i><select data-trate aria-label="TCS 播放速度">
   ${[1,2,4,16,120,480].map(x=>`<option value="${1/x}">${x===1?'原速':'1/'+x+' 速'}</option>`).join('')}</select></div>`);
 q('.wview').insertAdjacentHTML('afterbegin','<button class="t-fast" data-t="demo">急加速</button>');
 const modes={rain:'雨天',road:'公路',sport:'运动',c1:'自定义 1',c2:'自定义 2'};
 let preview,drag,lastGraph,lastLength,wasPlaying;
 const time=q('[data-ttime]'),rate=q('[data-trate]'),play=q('[data-t=play]');
 function enter(){
  const before=Object.fromEntries([...D.axes,'grip','rpm','gear','butterfly','coupled','cylinder'].map(k=>[k,d[k]]));
  d.beforeTraction=before;d.tcs=T.make();d.playing=true;T.sync(d);
 }
 function cleanup(){drag=null;preview?.dispose();preview=null;lastGraph=null}
 function leave(){cleanup();Object.assign(d,d.beforeTraction);delete d.beforeTraction;d.tcs=null}
 const chart=`<div class="t-chart"><svg viewBox="0 0 320 90" role="img" aria-label="同一段油门下两车的后轮滑移率，可拖动暂停">
   <path d="M29 9H311M29 41H311M29 73H311" stroke="#dbe3ef" stroke-dasharray="3 3"/>
   <text x="0" y="13">80%</text><text x="0" y="45">40%</text><text x="12" y="76">0</text>
   ${[0,1,2,3,4].map(i=>`<text x="${29+70.5*i}" y="88" text-anchor="middle">${i}s</text>`).join('')}
   <path class="t-off-line"/><path class="t-on-line"/>
   <path class="t-cursor" d="M0 5V74" stroke="#8c97a8"/>
   <circle class="t-off-dot" r="3.6"/><circle class="t-on-dot" r="3.6"/></svg></div>`;
 function panel(){
  side.innerHTML=`<div class="d-head"><h2>TCS 牵引力控制</h2><span class="t-light"></span>
   <button data-drive="reset" title="保留模式和路面，清空油门记录">${ic('RotateCcw',15)} 复位</button></div>
   <div class="d-scroll">
    <section class="t-experiment">
     <div class="t-options">
      <label>路面<select data-tsurface aria-label="模拟路面">${['干燥','湿滑','低附着'].map((x,i)=>`<option value="${i}">${x}</option>`).join('')}</select></label>
      <label>模式<select data-tmode aria-label="骑行模式">${Object.entries(modes).map(([id,m])=>`<option value="${id}">${m}</option>`).join('')}</select></label>
     </div>
     <div class="t-options t-custom">${['动力','TCS'].map((s,i)=>`<label>${s}<select data-tlevel="${i}" aria-label="${s}等级">${['低','中','高'].map((x,j)=>`<option value="${j+1}">${j+1} · ${x}</option>`).join('')}</select></label>`).join('')}</div>
     <div class="t-row"><small class="t-profile"></small><div class="d-clutch" role="group" aria-label="同油门开关对照">
      <button data-tlane="on">TCS 开</button><button data-tlane="off">TCS 关</button></div></div>
     <div class="t-row t-hands"><label for="t-grip">油门转把 <b class="a-percent"></b></label>
      <button data-t="release">收油</button><button data-t="demo">${glyph('play')} 急加速演示</button></div>
     <div class="a-handle" data-thandle title="按住向下拖动加油，向上收油">
      <div><span>收</span><i></i><span>加</span></div></div>
     <input class="d-range" type="range" min="0" max="100" step="1" id="t-grip" aria-label="手动油门百分比">
     <div class="t-speeds">${['前轮 · km/h','后轮 · km/h','后轮滑移率'].map((x,i)=>`<div>${x}<b data-tspeed="${i}"></b><small data-trpm="${i}"></small></div>`).join('')}</div>
     <div class="t-hint"></div>
    </section>
    <section class="t-actions">
     <div class="d-line">ECU 限扭<small class="t-motor"></small></div>
     ${['节气门','跳喷比例','推迟点火'].map((s,i)=>`<div class="t-act" data-actuator="${i}"><span>${s}</span><i><b></b></i><strong></strong></div>`).join('')}
     <div class="t-cyls">${[1,2,3,4].map(n=>`<button data-tcyl="${n}" title="放大 ${n} 缸节气门与喷油">${n} 缸 <b></b></button>`).join('')}</div>
     <div class="t-jumps"><button title="开启 TCS 并定位到后轮滑移峰值" data-t="peak">看限扭</button><button title="开启 TCS 并定位到首次跳喷" data-t="skip">看跳喷</button><button title="定位到当前车点火推迟最多的瞬间" data-t="spark">看点火</button><button data-t="replay">重播</button></div>
    </section>
    <section class="t-compare">
     <div class="d-line">后轮滑移率<small>同一段油门 · 4 秒</small></div>
     <div class="t-key"><span>TCS 开 <b class="t-on"></b></span><span>TCS 关 <b class="t-off"></b></span></div>
     ${chart}<div class="t-result"></div>
    </section>
    <section class="d-learn">
     <div class="d-tip"></div><div class="d-checks"><label><input type="checkbox" data-mark ${d.labels?'checked':''}>部件标注</label></div>
     <details><summary>如何读图与复现实验</summary>
      <p>固定二挡，初速 40 km/h。向下拖转把或拉动滑块，记录 4 秒油门。也可用“急加速演示”快速拧到底再收油。点曲线暂停，切换 TCS 看同一时刻的两辆车。更换路面或模式会按原油门记录重算。中途动转把会从此处接管，覆盖后续记录。</p>
      <p>这里把自由滚动的前轮当作车速参考。先用转速和半径计算前后轮圆周速度。驱动滑移率取两者之差除以后轮圆周速度，负值记零。前后轮半径取 0.300 和 0.315 m，纯滚动时两轮转速不同。</p>
      <p>路面短线间隔 10 cm。橙色箭头指向胎面相对路面的滑动方向，箭头长度和水花作示意。传感器亮环代表窗口经过，模型齿圈每转产生 44 个脉冲。蓝、橙箭头标出前后轮信号方向。绿、红、紫箭头分别表示节气门、喷油、点火，干预增强时变亮。</p>
      <p>点“看限扭”定位到开启 TCS 时的滑移峰值，点“看跳喷”定位到首次跳喷。“看点火”会定位到当前车点火推迟最多的一次火花。点任一气缸放大进气道。发动机特写自动慢放，单步 0.5 ms，其余视图单步 10 ms。</p>
     </details>
     <details><summary>车型资料与模拟假设</summary>
      <p>手册列出雨天、公路、运动和两组自定义模式。三种预设的动力依次增强，TCS 干预依次减弱。这里用 1 至 3 级表示由弱到强。开关用于对照实验，两辆模拟车共用同一动力设定。</p>
      <p>模型以 245 kg 总质量模拟直线加速，按滑移率和后轮载荷求驱动力。路面峰值附着系数取 0.96、0.43 和 0.235。忽略空气阻力、倾角、离合器打滑和发动机制动。轮速反馈使用连续值，齿圈脉冲用于解释测量原理。</p>
      <p>模型根据滑移率及变化趋势请求降扭。蝶片收小需要时间，暂时推迟点火，必要时再跳过部分喷油和点火。跳喷比例是目标占比，气缸状态显示逐次执行结果。点火延迟相对压缩上止点示意，输出扭矩按循环平均估算。控制参数、时序、线束路径和曲线均为教学假设，原厂未在手册中给出 ECU 标定。</p>
      ${manual(24,'骑行模式与指示灯')}${manual(47,'自定义模式')}${manual(56,'TCS 工作原理')}${original(CN,'双摇臂版参数')}${original('https://global.yamaha-motor.com/business/mc/mc-tech/standard-technology/tcs.html','通用控制原理 · Yamaha')}
     </details>
    </section>
   </div>`;
  lastGraph=null;wasPlaying=null;settings();
 }
 function settings(){
  const t=d.tcs,[power,level]=T.settings(t),custom=!!t.custom[t.mode];
  q('[data-tsurface]').value=t.surface;q('[data-tmode]').value=t.mode;
  q('.t-custom').hidden=!custom;
  for(const b of all('[data-tlevel]'))b.value=T.settings(t)[+b.dataset.tlevel];
  for(const b of all('[data-tlane]'))press(b,(b.dataset.tlane==='on')===t.enabled);
  for(const b of all('[data-tv]'))press(b,b.dataset.tv===t.view);
  for(const b of all('[data-tcyl]'))press(b,t.view==='throttle'&&d.cylinder===+b.dataset.tcyl);
  text('.t-profile','动力 '+['','低','中','高'][power]+'  ·  '+(t.enabled?'干预 '+['','弱','中','强'][level]:'关闭对照'));
  rate.value=t.rate;
 }
 function graph(t){
  const n=t.frames.length-1;
  if(t!==lastGraph||lastLength!==n){
   lastGraph=t;lastLength=n;
   for(const k of ['on','off']){
    let path='';
    for(let i=0;;i=Math.min(n,i+8)){
     path+=(i?'L':'M')+(29+282*i/T.end).toFixed(2)+' '+(73-80*t.frames[i][k].slip).toFixed(2);
     if(i===n)break;
    }
    q('.t-'+k+'-line').setAttribute('d',path);
   }
   const last=t.frames[n];
   text('.t-result',n?'峰值　开 '+V.pct(last.on.peak)+'　关 '+V.pct(last.off.peak):'拖动曲线暂停，切换开关比较同一时刻。');
  }
  const x=29+282*t.clock/T.end;
  q('.t-cursor').setAttribute('transform','translate('+x+' 0)');
  for(const k of ['on','off']){
   const dot=q('.t-'+k+'-dot');
   dot.setAttribute('cx',x);dot.setAttribute('cy',73-80*t[k].slip);
   text('.t-'+k,V.pct(t[k].slip));
  }
 }
 function cylinderHint(){
  const i=4-d.cylinder,phase=D.cycle(d,i),name=d.cylinder+' 缸';
  if(T.skip(d,i))return name+'跳喷，点火暂停。浅蓝色表示未燃烧的空气。';
  if(phase>=360&&phase<540){
   const delay=T.delay(d,i);
   return name+(phase<360+delay?'等待点火':'已点火')+' · 曲轴过上止点 '+(phase-360).toFixed(1)+'°，点火延迟 '+delay.toFixed(1)+'°。';
  }
  return name+' · '+V.phase(d,i)+'。浅蓝色表示跳喷缸内的空气，橙色表示燃烧。';
 }
 function tick(){
  if(!active()||!q('#t-grip'))return;
  const t=d.tcs,c=T.lane(t),slider=q('#t-grip');
  if(d.playing!==wasPlaying){
   wasPlaying=d.playing;play.innerHTML=glyph(d.playing?'pause':'play');
   play.title=play.ariaLabel=d.playing?'暂停':t.clock>=T.end?'重播':'继续';
  }
  time.disabled=!t.started;time.value=t.clock;paintRange(time);
  text('.t-time',(t.clock/1000).toFixed(T.engine(t)?4:3)+' s');
  q('[data-t=prev]').disabled=t.clock<=0;
  q('[data-t=next]').disabled=t.clock>=t.frames.length-1;
  q('[data-t=peak]').disabled=t.first<0;
  q('[data-t=skip]').disabled=t.cutFrame<0;
  q('[data-t=spark]').disabled=t.frames.length<18;
  q('[data-t=replay]').disabled=t.frames.length<2;
  if(!preview)preview=ZXGrip.preview(THREE);
  preview.show(q('[data-thandle]'),t.grip);
  slider.value=Math.round(t.grip*100);paintRange(slider);text('.a-percent',slider.value+'%');
  const lamp=q('.t-light');
  lamp.classList.toggle('off',!t.enabled);lamp.classList.toggle('blink',c.active&&d.playing);
  lamp.classList.toggle('lit',c.active);text('.t-light',V.light(d));
  text('[data-tspeed="0"]',(c.v*3.6).toFixed(1));text('[data-tspeed="1"]',(c.omega*T.R*3.6).toFixed(1));text('[data-tspeed="2"]',V.pct(c.slip));
  text('[data-trpm="0"]',V.rpm(c.v/T.Rf)+' r/min');text('[data-trpm="1"]',V.rpm(c.omega)+' r/min');
  text('[data-trpm="2"]','差 '+Math.max(0,(c.omega*T.R-c.v)*3.6).toFixed(1)+' km/h');
  text('.t-motor',fmt(c.rpm)+' r/min · '+c.torque.toFixed(1)+' N·m');
  const nominal=90*T.plateFor(c.nominal);
  const values=[c.plate,c.fuelCut,c.retard/12];
  const labels=[nominal.toFixed(1)+'° → '+(90*c.plate).toFixed(1)+'°',V.pct(c.fuelCut),c.retard.toFixed(1)+'°'];
  all('.t-act').forEach((row,i)=>{
   row.querySelector('b').style.width=(values[i]*100)+'%';
   row.querySelector('strong').textContent=labels[i];
  });
  for(const b of all('[data-tcyl]')){
   const i=4-b.dataset.tcyl;
   b.classList.toggle('cut',T.skip(d,i));b.querySelector('b').textContent=V.phase(d,i);
  }
  text('.t-hint',!t.started?'二挡 40 km/h · 向下拧转把，或点急加速演示。':
   t.clock>=T.end?'回放结束。切换路面或模式可用原油门重算。':
   t.view==='sensor'?'齿圈每转一圈，44 个窗口依次掠过固定探头。':
   T.engine(t)?cylinderHint():
   !t.enabled?(c.limiting?'后轮空转，发动机进入模拟转速限制区。':'TCS 已关闭。切回“开”可看同一时刻的干预。'):
   c.active?'ECU 正在限扭。节气门角度显示无干预值 → 实际值。':
   c.slip>.1&&t.grip<.01?'正在收油，后轮仍比车身快。':'前轮提供车速参考，橙色箭头表示后轮向后滑动。');
  graph(t);
 }
 function sync(){playback();viewer.sync()}
 function toggle(){
  if(!d.playing&&d.tcs.clock>=T.end)T.seek(d,0);
  d.playing=!d.playing;sync();
 }
 function reset(){
  d.tcs=T.make(d.tcs);d.playing=true;T.sync(d);settings();
  d.inspect='';description();viewer.recolor();q('.d-scroll').scrollTop=0;sync();
 }
 function view(key){
  const t=d.tcs,slow=T.engine(t);
  t.view=key;d.inspect='';description();
  if(slow!==T.engine(t))t.rate=slow?.25:1/120;
  if(key==='sensor')t.rate=1/120;
  else if(!T.engine(t)&&t.rate<=1/120)t.rate=.25;
  settings();viewer.orient();sync();
 }
 function input(x){T.input(d,x);playback();viewer.sync(true)}
 function seek(x){T.seek(d,x);sync()}
 function compare(enabled){d.tcs.enabled=enabled;T.sync(d);settings();sync()}
 on(el,'click',e=>{
  const b=e.target.closest('button');if(!active()||!b)return;
  const {t:action,tv,tlane,tcyl}=b.dataset,t=d.tcs,step=T.engine(t)?.5:10;
  if(tv){view(tv);return}
  if(tlane){compare(tlane==='on');return}
  if(tcyl){d.cylinder=+tcyl;view('throttle');return}
  switch(action){
   case 'demo':T.demo(d);if(t.rate<=1/120)d.tcs.rate=.25;settings();sync();break;
   case 'release':input(0);break;
   case 'play':toggle();break;
   case 'prev':seek(t.clock-step);break;
   case 'next':seek(t.clock+step);break;
   case 'replay':T.seek(d,0);d.playing=true;sync();break;
   case 'peak':compare(true);T.seek(d,t.peakFrame);view('signal');break;
   case 'spark':{
    const event=T.sparkEvent(t);if(!event)break;
    T.seek(d,event.ms);d.cylinder=4-event.i;view('engine');t.rate=1/120;settings();break;
   }
   case 'skip':{
    compare(true);T.seek(d,t.cutFrame);
    d.cylinder=4-[0,1,2,3].find(i=>T.skip(d,i));view('engine');t.rate=1/120;settings();break;
   }
  }
 });
 on(el,'input',e=>{
  if(!active())return;
  const n=e.target,t=d.tcs;
  if(n===time)seek(+n.value);
  else if(n===rate)t.rate=+n.value;
  else if(n.id==='t-grip')input(+n.value/100);
  else{
   let opts;
   if(n.hasAttribute('data-tsurface'))opts={surface:+n.value};
   else if(n.hasAttribute('data-tmode'))opts={mode:n.value};
   else if(n.hasAttribute('data-tlevel')){
    const levels=T.settings(t).slice();levels[n.dataset.tlevel]=+n.value;
    opts={custom:{...t.custom,[t.mode]:levels}};
   }else return;
   T.configure(d,opts);settings();sync();
  }
 });
 function scrub(e){
  const box=drag.host.getBoundingClientRect();
  seek(((e.clientX-box.left)/box.width*320-29)/282*T.end);
 }
 on(side,'pointerdown',e=>{
  if(!active()||!e.isPrimary||e.button!==0)return;
  const host=e.target.closest('[data-thandle],.t-chart');if(!host)return;
  host.setPointerCapture(e.pointerId);
  drag={host,id:e.pointerId,x:e.clientX,y:e.clientY,origin:d.grip,chart:host.classList.contains('t-chart')};
  if(drag.chart)scrub(e);else host.classList.add('held');
 });
 on(side,'pointermove',e=>{
  if(!drag||drag.id!==e.pointerId||!active())return;
  if(drag.chart)scrub(e);
  else input(drag.origin+(e.clientY-drag.y)/126+(e.clientX-drag.x)/248);
 });
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])on(side,ev,e=>{
  if(drag?.id===e.pointerId){drag.host.classList.remove('held');drag=null}
 });
 return {panel,tick,toggle,enter,leave,reset,cleanup,input};
};

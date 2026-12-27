// Independent brake transport, shared camera and assembly inspector.
window.makeBrakePanel=function({el,side,d,on,viewer,glyph,paintRange,playback}){
 const B=ZXBrake,V=ZXBrakeViews,q=sel=>$(sel,el),list=sel=>$$(sel,el);
 const names={front:'前',rear:'后'};
 const text=(sel,value)=>{const n=q(sel);if(n&&n.textContent!==value)n.textContent=value};
 const press=(n,yes)=>{if(n.getAttribute('aria-pressed')!==String(yes))n.setAttribute('aria-pressed',yes)};
 const active=()=>d.mode==='brake';
 const act=(k,label,icon)=>`<button data-b="${k}" title="${label}" aria-label="${label}">${glyph(icon)}</button>`;
 q('.wcontrols').insertAdjacentHTML('beforebegin',`<div class="b-views wtray" role="group" aria-label="制动特写">
  ${Object.entries(V.views).map(([id,p])=>`<button data-bview="${id}">${p.name}</button>`).join('')}</div>`);
 q('.wcontrols').insertAdjacentHTML('afterbegin',`<div class="b-clock wtray">
  ${act('play','暂停','pause')}${act('prev','后退 10 毫秒','prev')}${act('next','前进 10 毫秒','next')}
  <input class="d-range" type="range" data-btime min="0" step="1" value="0" aria-label="制动回放时间，拖动暂停">
  <output class="b-time"></output><i></i><select aria-label="制动播放速度" data-brate>
  ${[1,.5,.25,.125,.0625].map(x=>`<option value="${x}">${x===1?'原速':'1/'+1/x+' 速'}</option>`).join('')}</select>
 </div>`);
 q('.wview').insertAdjacentHTML('afterbegin','<button class="b-fast" data-b="panic">紧急制动</button>');
 const chart=`<div class="b-graph" role="img" aria-label="近三秒车速与前后轮线速度曲线">
  <span class="b-max"></span><span class="b-zero">0</span>
  <svg viewBox="26 8 290 64" preserveAspectRatio="none" aria-hidden="true">
   <path d="M26 8H316M26 40H316M26 72H316" stroke="#dce3ef" stroke-dasharray="3 3"/>
   <path class="b-car"/><path class="b-rear"/><path class="b-front"/>
  </svg><span class="b-left"></span><span class="b-now"></span></div>`;
 function control(key,label,letter){
  return `<div class="b-control b-${key}">
   <div><label for="b-${key}">${label}</label><b class="b-level"></b>
    <button data-press="${key}" aria-label="按住${label}，快捷键 ${letter}" title="按住施力，松手回位。也可按住键盘 ${letter} 键">按住 <kbd>${letter}</kbd></button></div>
   <input class="d-range" type="range" id="b-${key}" data-brake="${key}" min="0" max="100" step="1" aria-label="${label}行程百分比">
   <div class="b-hydraulic"><span>总泵 <b></b></span><i></i><em></em><i></i><span>卡钳 <b></b></span></div>
   <div class="b-valves">
    <span>进液阀 <b class="b-in"></b></span><span>出液阀 <b class="b-out"></b></span>
    <span>回液泵 <b class="b-pump"></b></span><span>滑移率 <b class="b-slip"></b></span>
   </div></div>`;
 }
 function panel(){
  side.innerHTML=`<div class="d-head"><h2>制动与 ABS</h2><span class="d-state"></span>
    <button data-drive="reset" title="按所选初速重新开始">${ic('RotateCcw',15)} 复位</button></div>
   <div class="d-scroll">
   <section class="b-experiment">
    <div class="b-actions"><button data-b="panic">紧急制动</button><button data-b="release">松开双刹</button></div>
    <div class="b-options">
     <label>初速<select data-kmh aria-label="初始车速">${[30,60,90].map(n=>`<option value="${n}">${n} km/h</option>`).join('')}</select></label>
     <label>路面<select data-road aria-label="模拟路面"><option value="0">干燥</option><option value="1">湿滑</option><option value="2">低附着</option></select></label>
     <label>调压<select data-abs aria-label="ABS 调压实验"><option value="1">ABS</option><option value="0">无调压对照</option></select></label>
    </div>
    <div class="b-speed">${[['car','车速'],['front','前轮'],['rear','后轮']].map(([key,label])=>`<div class="b-${key}"><span>${label}</span><b></b></div>`).join('')}<small>km/h</small></div>
    ${chart}
    <div class="b-alert"></div>
    <div class="b-steps"><span>急刹分解</span><select data-sample aria-label="急刹分解回路"><option value="front">前轮</option><option value="rear">后轮</option></select>
     ${[['release','减压'],['hold','保压'],['build','再增压']].map(([phase,name])=>`<button data-phase="${phase}" title="按当前设置重演急刹，定位首次${name}">${name}</button>`).join('')}</div>
   </section>
   <section class="b-manual">
    ${control('front','捏前刹','F')}${control('rear','踩后刹','R')}
    <p>在上泵特写中下拉手柄或踏板，松开后回位。滑块可保持行程，压力读数为相对值。</p>
   </section>
   <section class="b-travel">
    <div class="d-line">悬挂行程 <small>模拟值 · mm</small></div>
    <button data-bview="fork"><span>前叉压缩</span><i><u></u></i><b></b>${ic('ChevronRight',14)}</button>
    <button data-bview="shock"><span>后减震伸长</span><i><u></u></i><b></b>${ic('ChevronRight',14)}</button>
   </section>
   <section class="d-learn">
    <div class="d-tip"></div>
    <div class="d-checks"><label><input type="checkbox" data-mark ${d.labels?'checked':''}>部件标注</label></div>
    <details><summary>怎么看制动与 ABS</summary>
    <p>橙色是前制动，蓝色是后制动。拖动模型上的右手柄或脚踏板，也可以同时按住两个按钮。白色短线表示液体少量位移，颜色越亮，压力越高。刹车片贴盘以后，保持压力不需要液体持续流动。特写放大了间隙和行程。</p>
    <p>轮速以轮胎圆周线速度显示，便于与车速比较。轮速下降过快、有抱死趋势时，ABS 关闭对应进液阀、打开出液阀减压。两阀关闭时保压。轮速恢复后再开进液阀增压。回液泵把低压蓄液腔的制动液送回上游。拖动时间条可以回看最近 16 秒，在暂停时换特写或逐帧观察。</p>
    <p>车速低于 10 km/h 时停止 ABS 调压。点“急刹分解”的阶段按钮，会从所选初速重新计算一次紧急制动，暂停在该轮第一次相应调压阶段。选择“无调压对照”可以观察相同条件下轮速先于车速降到零的现象。切换初速、路面或调压方案会重新起步。</p>
    <p>直线制动时，载荷向前轮转移，前叉压缩，后减震伸长。松刹后，弹簧和阻尼让车身逐渐复位。整车视角保留外壳，回路视角移开壳体和动力部件。</p></details>
    <details><summary>车型资料与模拟假设</summary>
    <p>2026 双摇臂版配 320 mm 前双浮动盘、TAISKO 后单活塞浮动卡钳、赛福 ABS 和 41 mm 倒置前叉。手册列出 DOT 4 制动液和 ABS 低速条件。</p>
    <p>模型按轴距 1,395 mm、整备质量 170 kg 计算，另取骑手 75 kg、重心高 590 mm、静态前轮载荷占比 49%。仅模拟直线滑行制动。由轮速和车速计算滑移，分别调节两路压力。前钳采用对向四活塞示意，管路与阀体布置、轮胎附着、制动力矩、阀控时序和悬挂响应均为教学设定。曲线不用于预测实车制动距离。</p>
    ${original('https://www-nrd.nhtsa.dot.gov/pdf/ESV/Proceedings/20/print11.pdf#page=78','双通道液压回路 · ESV 论文集')}${original('https://www.zxmoto.com/products/56.html','双摇臂版配置')}${manual(11,'ABS 工作条件')}${manual(126,'制动液')}${original('https://www.bosch-mobility.com/en/solutions/braking-systems/antilock-braking-system-2w/','摩托车 ABS 原理 · Bosch')}</details>
   </section></div>`;
 }
 let rendered,playing;
 function graph(b){
  const svg=q('.b-graph svg');
  if(rendered===b.history[b.cursor]&&svg.dataset.drawn)return;
  rendered=b.history[b.cursor];svg.dataset.drawn='1';
  const scale=64/b.kmh,t0=Math.max(0,b.time-3);
  const path={car:'',front:'',rear:''};
  for(let i=Math.max(0,b.cursor-300);i<=b.cursor;i++){
   const h=b.history[i],x=(26+(h.time-t0)*290/3).toFixed(1);
   for(const key in path){
    const v=key==='car'?h.v:h[key].omega*h[key].radius;
    path[key]+=(path[key]?'L':'M')+x+' '+(72-v*3.6*scale).toFixed(1);
   }
  }
  for(const k in path)q('.b-graph .b-'+k).setAttribute('d',path[k]);
  text('.b-left',t0.toFixed(1)+' s');text('.b-now',(t0+3).toFixed(1)+' s');text('.b-max',String(b.kmh));
 }
 function tick(){
  if(!active()||!q('.b-experiment'))return;
  const b=d.brake;
  const timeline=q('[data-btime]');timeline.max=b.history.length-1;timeline.value=b.cursor;
  timeline.disabled=b.history.length===1;
  if(!timeline.disabled)paintRange(timeline);else timeline.style.setProperty('--amount','0%');
  text('.b-time',b.time.toFixed(2)+' s');
  const play=q('[data-b=play]');
  const status=d.playing?'暂停':b.rest>=.8?'重播':'继续播放';
  if(playing!==status){playing=status;play.title=play.ariaLabel=status;play.innerHTML=glyph(d.playing?'pause':'play')}
  q('[data-b=prev]').disabled=!b.cursor;q('[data-b=next]').disabled=b.rest>=.8;
  for(const [k,value] of Object.entries({brate:b.rate,kmh:b.kmh,road:b.road,abs:+b.enabled})){
   const s=q('[data-'+k+']');if(+s.value!==value)s.value=value;
  }
  for(const n of list('[data-bview]'))press(n,n.dataset.bview===b.view);
  text('.d-state',!b.v?'已停车':!d.playing?'已暂停':b.cursor<b.history.length-1?'回放中':'行驶中');
  text('.b-speed .b-car b',V.speed(b.v));
  for(const key of B.wheels){
   const c=b[key],sel='.b-control.b-'+key,slider=q('#b-'+key);
   const val=Math.round(c.target*100);if(+slider.value!==val)slider.value=val;
   paintRange(slider);text(sel+' .b-level',V.pct(c.input));
   text('.b-speed .b-'+key+' b',V.speed(c.omega*c.radius));
   text(sel+' .b-hydraulic span:first-child b',V.pct(c.master));text(sel+' .b-hydraulic span:last-child b',V.pct(c.pressure));
   text(sel+' em',V.valve(c));q(sel+' em').classList.toggle('adjust',c.abs);
   text(sel+' .b-in',V.input(c));text(sel+' .b-out',V.output(c));
   text(sel+' .b-pump',c.pump?'运转':'停止');
   text(sel+' .b-slip',V.pct(b.v?Math.max(0,1-c.omega*c.radius/b.v):0));
  }
  q('.b-steps').hidden=!b.enabled;
  const sample=b[q('[data-sample]').value];
  for(const n of list('[data-phase]'))press(n,sample.abs&&n.dataset.phase===sample.valve);
  const engaged=B.wheels.filter(k=>b[k].abs).map(k=>names[k]).join('、');
  const locked=B.wheels.filter(k=>b[k].omega===0&&b.v>.1).map(k=>names[k]).join('、');
  const alert=!b.v?'已停车 · 拖动时间条回看，或复位重试':!b.enabled?(locked?locked+'轮抱死 · 车身仍在前进':'无调压对照 · 制动压力直接传到卡钳'):
   b.v<B.cutoff?'低于 10 km/h · ABS 退出调压':engaged?'ABS 正在调节'+engaged+'轮制动压力':'ABS 待命 · 观察轮速与车速的差距';
  text('.b-alert',alert);q('.b-alert').classList.toggle('lit',!!engaged||!!locked);
  for(const [id,mm,max] of [['fork',b.fork,96],['shock',viewer.rig.shockTravel,20]]){
   const s='.b-travel [data-bview='+id+']';
   text(s+' b',Math.max(0,mm).toFixed(1));q(s+' u').style.width=V.pct(Math.max(0,Math.min(1,mm/max)));
  }
  graph(b);
 }
 function refresh(){viewer.sync();playback()}
 function reset(changes={}){
  d.brake=B.make({...d.brake,...changes});d.playing=true;refresh();
 }
 function toggle(){
  const b=d.brake;
  if(!d.playing&&b.rest>=.8)B.seek(b,0);
  d.playing=!d.playing;refresh();
 }
 function input(key,value){
  if(!active())return;
  B.command(d.brake,key,value);
  if(!d.playing){d.playing=true;refresh()}else tick();
 }
 function step(dir){
  const b=d.brake;d.playing=false;
  if(dir>0)B.next(b);else B.seek(b,b.cursor-1);
  refresh();
 }
 function reveal(){if(innerWidth<=850&&q('.wcanvas').getBoundingClientRect().top<0)q('.workbench').scrollIntoView({block:'start'})}
 on(el,'click',e=>{
  if(!active())return;
  const k=e.target.closest('button')?.dataset;if(!k)return;
  if(k.phase){
   B.locate(d,q('[data-sample]').value,k.phase);reveal();viewer.orient();refresh();
  }
  if(k.bview){d.brake.view=k.bview;reveal();viewer.orient();tick()}
  switch(k.b){
   case 'panic':B.stopTest(d);reveal();refresh();break;
   case 'release':input('front',0);input('rear',0);break;
   case 'prev':step(-1);break;
   case 'next':step(1);break;
   case 'play':toggle();break;
  }
 });
 on(el,'input',e=>{
  if(!active())return;
  const k=e.target.dataset,x=Number(e.target.value);
  if(k.brake)input(k.brake,x/100);
  if('btime' in k){d.playing=false;B.seek(d.brake,x);refresh()}
  if('sample' in k)tick();
  if('brate' in k)d.brake.rate=x;
  if('kmh' in k)reset({kmh:x});
  if('road' in k)reset({road:x});
  if('abs' in k)reset({enabled:!!x});
 });
 const held=new Map();
 function hold(id,key){
  if(held.has(id))return;
  held.set(id,key);input(key,1);q('[data-press='+key+']')?.classList.add('pressed');
 }
 function release(id){
  const key=held.get(id);if(!key)return;
  held.delete(id);if([...held.values()].includes(key))return;
  input(key,0);q('[data-press='+key+']')?.classList.remove('pressed');
 }
 on(el,'pointerdown',e=>{
  const btn=e.target.closest('[data-press]');if(!active()||!btn||e.button!==0)return;
  e.preventDefault();btn.setPointerCapture(e.pointerId);hold(e.pointerId,btn.dataset.press);
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])on(el,type,e=>release(e.pointerId));
 on(document,'keydown',e=>{
  if(!active()||dlg.open||e.altKey||e.ctrlKey||e.metaKey||e.repeat||e.target.matches('select,input[type=text]'))return;
  const key={KeyF:'front',KeyR:'rear'}[e.code]||(['Enter','Space'].includes(e.code)&&e.target.dataset.press);
  if(key){e.preventDefault();hold(e.code,key)}
 });
 on(document,'keyup',e=>release(e.code));
 on(window,'blur',()=>{for(const id of [...held.keys()])release(id)});
 return {panel,tick,toggle,reset,input};
};

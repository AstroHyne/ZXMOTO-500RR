// The crank, gas volumes, valve train and this chart share one 720° reference.
// The shift strip uses normalized progress, never an estimated ECU time in ms.
window.makePowerLessons=function({el,side,d,on,viewer,fmt,playback,paintRange,seek}){
 const D=ZXDrive,find=s=>$(s,side),all=s=>$$(s,side);
 const flow=makeFlowPanel({el,side,d,on,viewer,fmt,playback,paintRange,seek});
 const special=()=>ZXHeat.controlled(d)||d.mode==='cycle'||d.mode==='shift';
 const stageText=[
  '活塞下行，进气门打开，新鲜混合气进入气缸。',
  '气门关闭，活塞上行，混合气被压缩。',
  '混合气燃烧后膨胀，推动活塞下行。',
  '活塞上行，废气从打开的排气门排出。'
 ];
 const cyls=[1,2,3,4],columns=[0,1,2,3],gears=[1,0,2,3,4,5,6];
 const stat=(sel,value)=>{const obj=find(sel);if(obj.textContent!==value)obj.textContent=value};
 const pressed=(b,yes)=>{if(b.getAttribute('aria-pressed')!==String(yes))b.setAttribute('aria-pressed',yes)};
 const range=()=>`<div class="d-line"><label for="lesson-rpm">发动机转速</label><span><strong class="l-speed"></strong> r/min</span></div>
  <input class="d-range" data-power type="range" min="1500" max="13500" step="100" id="lesson-rpm" value="${d.rpm}">`;
 function cyclePanel(){
  return `<section class="d-settings l-panel" data-panel="cycle">
   ${range()}<div class="d-line l-sub"><small>凸轮轴 <b class="l-half"></b> r/min</small><small>曲轴每转两圈，凸轮轴转一圈</small></div>
  </section>
  <section class="l-chart">
   <div class="d-line">四缸行程表 <small>示例点火顺序　1 → 3 → 4 → 2</small></div>
   <div class="l-axis">${[0,180,360,540,720].map(n=>`<span>${n}°</span>`).join('')}</div>
   <div class="l-grid">${cyls.map(n=>`<button data-cylinder="${n}">${n} 缸</button>`+
    columns.map(col=>{
     const stage=D.stage({crank:col*Math.PI},4-n),name=D.strokes[stage];
     return `<button data-stroke="${col}" data-cyl="${n}" style="--gas:${D.colors[stage]}" aria-label="${n} 缸${name}中点">${name}</button>`;
    }).join('')).join('')}<div class="l-cursor"><i></i></div></div>
   <p class="l-caption">点色块暂停。气体颜色与行程表对应。</p>
  </section>
  <section class="l-cylinder">
   <div class="d-line"><b class="l-now"></b><button data-detail>${ic('Box',15)} <span></span></button></div>
   <div class="l-valves">${['进气门','排气门','火花塞'].map((v,i)=>`<div>${v}<b data-valve="${i}"></b></div>`).join('')}</div>
   <p class="l-explain"></p>
   <button class="l-fire" data-fire>定位点火</button>
  </section>`;
 }
 // Each stop is a reproducible pose on the same reversible timeline.
 const stops=[.16,.30,.54,.74,.94];
 function shiftPanel(){
  return `<section class="l-panel" data-panel="shift">
    <div class="d-line">换挡方式<div class="d-clutch"><button data-quick="1">双向快排</button><button data-quick="0">手动离合</button></div></div>
    <div class="l-gears" aria-label="挡位顺序">${gears.map(g=>`<b data-station="${g}">${g||'N'}</b>`).join('')}</div>
    <div class="l-actions"><button data-shift="-1">↓ 下踩降挡</button><button data-shift="0">空挡</button><button data-shift="1">↑ 上勾升挡</button></div>
    <div class="l-warning" role="status"></div>
    <div class="l-zoom"><span>也可上下拖动换挡杆</span><button data-detail>${ic('Box',15)} <span></span></button></div>
   </section>
   <section class="l-sequence">
    <div class="d-line"><b class="l-from"></b><small class="l-engaged"></small></div>
    <div class="l-steps">${stops.map((stop,i)=>`<button data-progress="${stop}"><i></i><span></span></button>`).join('')}</div>
    <p class="l-action"></p>
    <div class="l-ecu"><b>ECU</b><span></span></div>
   </section>
   <section class="d-settings l-panel">
    ${range()}<div class="d-line l-sub"><small class="l-target"></small><small class="l-wheel"></small></div>
    <div class="l-match" hidden>
     <svg viewBox="0 0 300 60" role="img" aria-label="换挡过程中发动机的示意转速，横轴表示换挡进度">
      <path d="M6 10H294M6 50H294" stroke="#d7deea" stroke-dasharray="3 4"/>
      <path class="l-curve" stroke="#1655cf" stroke-width="2.3" stroke-linecap="round" fill="none"/>
      <path class="l-needle" stroke="#799acb" stroke-width="1.5" d="M0 4V56"/>
      <circle cy="10" r="4.8" fill="#1655cf" stroke="white" stroke-width="1.8"/>
     </svg>
     <div class="d-line"><small>开始</small><small>转速匹配示意</small><small>到位</small></div>
    </div>
    <p class="l-caption l-assumption"></p>
   </section>`;
 }
 const content=()=>ZXHeat.controlled(d)?flow.content():d.mode==='cycle'?cyclePanel():shiftPanel();
 function sources(){
  if(ZXHeat.controlled(d))return flow.sources();
  return d.mode==='cycle'?`<details><summary>配气与点火的示意范围</summary>
    <p>从骑手左侧起依次标为 1 至 4 缸。1 缸进气上止点记作 0°，每隔 180° 有一缸开始做功。示例采用 1、3、4、2 的点火顺序，压缩上止点跳火。火光已放大并延长。</p>
    <p>两个进气门与两个排气门分别由两根凸轮轴控制。示例升程 3.4 mm，简化为无气门重叠。点火顺序、相位、升程、正时齿数均为示意。颜色与箭头表示行程和流向，未计算缸压、温度或燃烧速度。</p>${manual(123,'原厂发动机参数')}</details>`:
   `<details><summary>双向快排的依据与简化</summary>
    <p>这款双摇臂车配有双向电子快排。中文手册说明了升挡时传感器与发动机扭矩控制的配合。降挡自动补油按通用原理展示，未采用原厂控制曲线。</p>
    <p>换挡鼓、拨叉、接合套与连杆的位置和行程经过简化。进度条按教学阶段分段，实际时间随工况变化。转速由挡位速比换算。进入或退出空挡用手动离合示意，空挡时假设后轮静止。转速滑块范围仅用于演示。</p>
    ${original('https://www.zxmoto.com/products/56.html','500RR 车型配置')} ${manual(55,'快速换挡')} ${manual(124,'传动参数')}
    ${original('https://global.honda/en/tech/Hondas_Flagship_Sports_Philosophy/part2-2/','快排原理参考 · Honda')}</details>`;
 }
 function showCycle(angle){
  stat('.l-half',fmt(d.rpm/2));
  const n=d.cylinder,i=4-n,phase=D.cycle(d,i),stage=D.stage(d,i);
  find('.l-cursor i').style.left=(angle/720*100)+'%';
  for(const b of all('[data-stroke]'))pressed(b,+b.dataset.stroke===Math.floor(angle%720/180));
  for(const b of all('[data-cylinder]'))pressed(b,+b.dataset.cylinder===n);
  const plug=D.spark(phase)>0;
  stat('.l-now',n+' 缸 · '+D.strokes[stage]);
  stat('.l-explain',plug?'火花塞电极间跳火，点燃被压缩的混合气。':stageText[stage]);
  find('.l-now').style.setProperty('--gas',D.colors[stage]);
  stat('[data-detail] span',d.closeUp?'看四缸':'配气特写');
  stat('[data-fire]','定位 '+n+' 缸点火');
  const states=[D.lift(phase,true)>0,D.lift(phase,false)>0,plug];
  all('[data-valve]').forEach((b,j)=>{
   const value=j===2?(plug?'跳火':'待机'):(states[j]?'开启':'关闭');
   if(b.textContent!==value){b.textContent=value;b.classList.toggle('live',states[j])}
  });
 }
 // Draw the speed interpolation used by the crank, with its actual playhead.
 function showMatch(s){
  const plot=find('.l-match'),visible=!!(s&&s.from&&s.to);
  plot.hidden=!visible;
  stat('.l-assumption',visible?(s.dir>0?'后轮匀速时，升挡需要降低发动机转速。':'后轮匀速时，降挡需要提高发动机转速。')+
   (s.quick?'降挡补油按通用原理演示。':'这里用手动离合完成转速匹配。'):'前进挡之间切换时，假设后轮匀速。降挡补油按通用原理演示。');
  if(!visible)return;
  const y=t=>s.dir>0?10+40*t:50-40*t;
  const key=s.dir+'-'+s.quick;
  if(plot.dataset.profile!==key){
   plot.dataset.profile=key;
   const path=Array.from({length:101},(_,i)=>(i?'L':'M')+(6+2.88*i).toFixed(2)+' '+y(D.speedMatch(i/100,s.quick)[0]).toFixed(2));
   find('.l-curve').setAttribute('d',path.join(''));
  }
  const x=6+288*s.p,dot=find('.l-match circle');
  dot.setAttribute('cx',x);dot.setAttribute('cy',y((d.rpm-s.initial)/(s.end-s.initial)));
  find('.l-needle').setAttribute('transform','translate('+x+',0)');
 }
 function showShift(){
  const s=d.shift,p=s?.p||0,busy=!!s&&p<1;
  const neutral=s&&(!s.from||!s.to),up=s?.dir>0;
  const auto=s?s.quick:d.quick;
  const phase=p<.2?0:p<.35?1:p<.615?2:p<.85?3:4;
  const steps=['触发',auto?(s&&!up?'补油':'卸载'):'分离','拨叉',s?.to===0?'空挡':'接合','回位'];
  for(const b of all('[data-quick]')){b.disabled=busy;pressed(b,Boolean(+b.dataset.quick)===d.quick)}
  for(const b of all('[data-station]'))b.classList.toggle('current',d.gear===+b.dataset.station&&!(s&&p>=.455&&p<.615));
  for(const b of all('[data-shift]')){
   const dir=+b.dataset.shift;
   b.disabled=busy||(dir<0?d.gear===1:dir>0?d.gear===6:![1,2].includes(d.gear));
  }
  find('[data-power]').disabled=busy;
  const route=s?(D.gearName(s.from)+' → '+D.gearName(s.to)):D.gearName(d.gear)+' · 等待换挡';
  stat('[data-detail] span',d.closeUp?'看换挡杆':'拨叉特写');
  stat('.l-zoom > span',d.closeUp?'已隐藏输入轴与换挡杆':'也可上下拖动换挡杆');
  stat('.l-from',route+(neutral?' · 手动':''));
  stat('.l-engaged','离合器'+(d.coupled?'接合':'分离'));
  all('[data-progress]').forEach((b,i)=>{
   b.disabled=!s;pressed(b,s&&i===phase||false);
   if(b.lastElementChild.textContent!==steps[i])b.lastElementChild.textContent=steps[i];
  });
  const action=!s?'点“升挡”或“降挡”启动。拖动进度条或点上方阶段，观察换挡鼓怎样推动拨叉。':
   p===1?'换挡杆已回位，换挡鼓停在新位置。可重播或继续换挡。':
   [up?'脚尖上勾，踏板经连杆带动换挡轴。':'脚尖下踩，换挡轴随连杆转动。',
    auto?'传感器检测到连杆受力，发动机控制器暂时减小接合爪上的负载。':'分离离合器，减小接合爪上的负载。',
    p<.455?'换挡鼓开始转动，导槽带动拨叉退出原挡。':'接合爪已经脱开。拨叉沿导轴滑动，齿轮仍保持啮合。',
    s.to===0?'换挡鼓停在一、二挡之间，接合套处于中位。':'接合爪锁住目标齿轮。金色齿轮副开始传力。',
    '踏板在回位弹簧作用下返回，定位机构保持换挡鼓的位置。'][phase];
  stat('.l-action',action);
  stat('.l-ecu span',!auto?'手动离合 · 快排不介入':!s||p===1?'快排待机':p<.2?'接收换挡请求':p<.615?(up?'短暂降低驱动扭矩':'补油提速，匹配低挡转速'):p<.85?'平顺恢复扭矩':'控制结束');
  stat('.l-target',s&&!neutral?'转速 '+fmt(s.initial)+' → '+fmt(s.end):'点按阶段可暂停回看');
  stat('.l-wheel','后轮 '+fmt(D.rates(d).rear)+' r/min');
  showMatch(s);
 }
 function tick(a){
  if(ZXHeat.controlled(d))return flow.tick();
  if(!special()||!find('[data-panel="'+d.mode+'"]'))return;
  const input=find('[data-power]');
  stat('.l-speed',fmt(d.rpm));
  if(+input.value!==Math.round(d.rpm/100)*100)input.value=d.rpm;
  paintRange(input);
  if(d.mode==='cycle')showCycle(a);else showShift();
 }
 function reveal(){
  const canvas=$('.wcanvas',el);
  if(innerWidth<=850&&canvas.getBoundingClientRect().top<0)canvas.closest('.workbench').scrollIntoView({block:'start'});
 }
 function start(dir){
  const to=dir===0?0:d.gear?d.gear+dir:dir>0?2:1;
  if(to>6){stat('.l-warning','已在最高挡。');return}
  if(dir===-1&&d.gear===1){stat('.l-warning','已在最低挡。');return}
  if(!D.beginShift(d,to)){
   const high=D.target(d,to)>13500;
   stat('.l-warning',high?'目标转速超出演示范围，请先降低转速。':'目标转速低于演示范围，请先提高转速。');return;
  }
  reveal();stat('.l-warning','');d.playing=true;playback();viewer.refresh();viewer.sync();
 }
 function select(n){
  d.cylinder=n;
  if(d.closeUp||(d.mode==='flow'&&d.airView==='port'))viewer.refresh();else viewer.sync();
  playback();
 }
 on(el,'click',e=>{
  const b=e.target.closest('button');if(!b||!special())return;
  const k=b.dataset;
  if('fire' in k||'detail' in k||k.progress||k.stroke||k.cylinder)reveal();
  if(k.cylinder)select(+k.cylinder);
  if(k.stroke){d.cylinder=+k.cyl;seek(+k.stroke*180+90);if(d.closeUp)viewer.refresh()}
  if('fire' in k)seek((1080-D.cycle({crank:0},4-d.cylinder))%720);
  if('detail' in k){d.closeUp=!d.closeUp;viewer.orient();playback()}
  if(k.shift)start(+k.shift);
  if(k.progress)seek(Math.round(k.progress*100));
  if(k.quick){
   D.finishShift(d);d.quick=!!+k.quick;stat('.l-warning','');playback();viewer.sync();
  }
 });
 on(el,'input',e=>{
  if(!e.target.hasAttribute('data-power'))return;
  if(d.mode==='shift'){D.finishShift(d);stat('.l-warning','')}
  d.rpm=+e.target.value;playback();viewer.sync();
 });
 return {content,tick,special,sources,start,select,cleanup:flow.cleanup};
};

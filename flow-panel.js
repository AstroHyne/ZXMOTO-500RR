// Air path lesson. Slider, physical twist-grip and model share a single input.
window.makeFlowPanel=function({el,side,d,on,viewer,fmt,playback,paintRange,seek}){
 const D=ZXDrive,A=ZXAir,find=q=>$(q,side),all=q=>$$(q,side);
 let preview,drag=null;
 const pct=n=>Math.round(n*100)+'%';
 const pressed=(b,active)=>{if(b.getAttribute('aria-pressed')!==String(active))b.setAttribute('aria-pressed',active)};
 function text(sel,value){
  const o=find(sel);if(o.textContent!==value)o.textContent=value;
 }
 const fluids=ZXFluids.panel({el,side,d,on,viewer,playback,reveal,pressed,text,find,all});
 function controls(){
  return `<section class="a-controls" data-panel="${d.mode}">
    <div class="d-line"><label for="a-grip">油门转把 <b class="a-percent"></b></label>
     <div class="a-return"><label><input type="checkbox" data-spring ${d.spring?'checked':''}>松手回位</label><button data-idle>收油</button></div>
    </div>
    <div class="a-handle" data-handle title="按住转把向下拧油，向上收油，也可使用下方滑块">
     <div><span>收</span><i></i><span>加</span></div>
    </div>
    <input class="d-range" type="range" min="0" max="100" value="${Math.round(d.grip*100)}" id="a-grip" aria-label="油门转把位置，百分比">
    <div class="a-telemetry">
     <div><span>节气门开度</span><strong class="a-plate"></strong><i><b></b></i></div>
     <div><span>发动机转速 · r/min</span><strong class="a-tach"></strong><i><b></b></i></div>
    </div>
    <div class="d-line a-load">模拟负载<div class="d-clutch">${['轻','中','重'].map((name,i)=>`<button data-load="${i}">${name}</button>`).join('')}</div></div>
    <div class="a-help"></div>
   </section>`;
 }
 function content(){
  if(ZXHeat.active(d))return fluids.content(controls());
  return controls()+`<section class="a-air">
    <div class="d-line">气流路径 <span class="a-legend"><i></i>空气<i></i>燃油<i></i>混合气<i></i>废气</span></div>
    <div class="a-views">${Object.entries(A.views).map(([k,p])=>`<button data-air="${k}">${p.name}</button>`).join('')}</div>
    <div class="a-firing">${[1,2,3,4].map(n=>`<button data-bore="${n}">${n} 缸<i></i><span></span></button>`).join('')}</div>
    <div class="a-interval"><strong></strong><span></span></div>
    <div class="a-timing" title="所选缸从进气上止点起算的曲轴转角">${D.strokes.map((t,i)=>`<span style="--gas:${D.colors[i]}">${t}</span>`).join('')}<i></i><b></b></div>
    <div class="a-angles"><span>0°</span><span>180°</span><span>360°</span><span>540°</span><span>720°</span></div>
    <div class="a-jump"><button data-event="fuel">看喷油</button><button data-event="exhaust">看排气</button><button data-event="tail">追到尾口</button></div>
    <p class="a-note"></p>
    <div class="a-travel" hidden>${[[0,'头段'],[270,'催化器'],[510,'消声器'],[600,'尾口']].map(([age,name])=>`<button data-travel="${age}">${name}</button>`).join('')}</div>
   </section>`;
 }
 function sources(){
  if(ZXHeat.active(d))return fluids.sources();
  return `<details><summary>油门响应、喷油时刻与资料</summary>
   <p>本车配有电子油门、纸质滤芯和三元催化器。右手转把把请求传给控制器，电机再带动节气门蝶片。模型把蝶片从关闭平面转过的角度作为开度，给怠速留出进气间隙。</p>
   <p>示例中转把从零拧到最大，对应 8° 到 88°。以蝶片投影面积的变化近似进气变化。发动机转速随驱动力矩与阻力矩之差升降，负载越大，同转速下阻力越大。负载由这里的按钮设定。慢放比例只改变零件和气流动画，油门响应按屏幕时间演示。</p>
   <p>喷油器装在进气道。这里采用每缸进气时喷一次的示例，按本缸进气上止点起算，12° 开始，随开度增大延长喷射。实车喷油相位和持续时间还随转速、温度等工况改变。</p>
   <p>橙红色标出排气方向。四根头段汇流后，三元催化器转化部分有害气体，消声器削弱压力波。每股排气从气门到尾口的示意延迟为曲轴转过 600°。气流、管道内部和氧传感器位置、喷油与转速响应均为教学模拟，未使用实车 ECU 标定。</p>
   ${original('https://www.zxmoto.com/products/56.html','500RR 车型参数')}
   ${manual(76,'空气滤清器')} ${manual(116,'催化转换器')}
   ${original('https://www.bosch-mobility.com/en/solutions/powertrain/gasoline/gasoline-port-fuel-injection/','进气道喷射原理 · Bosch')}</details>`;
 }
 function tick(){
  const panel=find('[data-panel="'+d.mode+'"]');if(!panel)return;
  const host=find('[data-handle]');
  if(!preview)preview=ZXGrip.preview(THREE);
  preview.show(host,d.grip);
  const slider=find('#a-grip'),next=Math.round(d.grip*100);
  if(+slider.value!==next)slider.value=next;
  paintRange(slider);
  text('.a-percent',pct(d.grip));text('.a-plate',(90*d.butterfly).toFixed(1)+'°');text('.a-tach',fmt(d.rpm));
  find('.a-plate+i b').style.width=pct(d.butterfly);find('.a-tach+i b').style.width=pct(d.rpm/13500);
  all('[data-load]').forEach(b=>pressed(b,+b.dataset.load===d.load));
  text('.a-help',d.playing?'向下拧油，向上收油。稳态约 '+fmt(A.steady(d.grip,d.load))+' r/min。':'已暂停。可转动蝶片，继续播放后转速才会变化。');
  if(ZXHeat.active(d))return fluids.tick();
  all('[data-air]').forEach(b=>pressed(b,b.dataset.air===d.airView));
  all('[data-bore]').forEach(b=>{
   const n=+b.dataset.bore,phase=D.cycle(d,4-n),spray=A.injecting(d,phase);
   pressed(b,n===d.cylinder);b.classList.toggle('spraying',spray);
   const status=spray?'喷油':D.strokes[Math.floor(phase/180)];
   if(b.lastElementChild.textContent!==status)b.lastElementChild.textContent=status;
  });
  const phase=D.cycle(d,4-d.cylinder),spray=A.injecting(d,phase);
  text('.a-interval strong',d.cylinder+' 缸 · '+Math.floor(phase)+'°');
  text('.a-interval span','示例喷油区间 '+A.start+'° – '+A.end(d)+'°');
  const pulse=find('.a-timing i');pulse.style.left=A.start/7.2+'%';pulse.style.width=(A.end(d)-A.start)/7.2+'%';
  find('.a-timing b').style.left=phase/7.2+'%';
  const note=spray?'喷油嘴正在向进气门前喷油，燃油和空气混合后进入气缸。':
   ['进气门打开时，活塞下行吸入混合气。','进、排气门都已关闭。活塞压缩混合气。','燃烧后的气体膨胀做功，排气门仍然关闭。','排气门打开，活塞把废气推入排气管。'][Math.floor(phase/180)];
  const age=(phase+90)%720;
  const place=age<210?'排气头段':age<330?'三元催化器':age<420?'连接管':age<600?'消声器':age<660?'尾口':'';
  const atTail=d.airView==='outlet';
  find('.a-travel').hidden=!atTail;
  const route=place?'白点跟随 '+d.cylinder+' 缸的一次排气脉冲，当前在'+place+'。':'这股废气已从尾口排出，等待 '+d.cylinder+' 缸下次排气。';
  text('.a-note',atTail?route:d.cylinder+' 缸 · '+note);
  if(atTail)for(const b of all('[data-travel]'))pressed(b,place.includes(b.textContent));
 }
 function reveal(){
  if(innerWidth<=850&&$('.wcanvas',el).getBoundingClientRect().top<0)$('.workbench',el).scrollIntoView({block:'start'});
 }
 function orient(key){
  d.airView=key;viewer.orient();playback();
 }
 function input(value){
  A.setGrip(d,value);
  if(!d.playing)viewer.sync();
  tick();
 }
 on(el,'input',e=>{
  if(!ZXHeat.controlled(d))return;
  const t=e.target;
  if(t.id==='a-grip')input(t.value/100);
  if(t.hasAttribute('data-spring'))d.spring=t.checked;
 });
 on(el,'click',e=>{
  const b=e.target.closest('button');if(!b||!ZXHeat.controlled(d))return;
  const k=b.dataset;
  if('idle' in k)input(0);
  if('load' in k){d.load=+k.load;tick()}
  if(k.air){reveal();orient(k.air)}
  if(k.bore){d.cylinder=+k.bore;if(d.airView==='port')viewer.refresh();else viewer.sync();tick()}
  if(k.travel){reveal();seek(A.localAngle(d,630+Number(k.travel)))}
  if(k.event){
   const fuel=k.event==='fuel',tail=k.event==='tail';
   const phase=fuel?Math.round((A.start+A.end(d))*.5):630+(tail?600:0);
   reveal();orient(fuel?'port':'outlet');seek(A.localAngle(d,phase));
  }
 });
 on(el,'pointerdown',e=>{
  const handle=e.target.closest('[data-handle]');
  if(!handle||e.button!==0||drag)return;
  e.preventDefault();handle.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,origin:d.grip};handle.classList.add('held');
 });
 on(el,'pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  input(drag.origin+(e.clientY-drag.y)/126+(e.clientX-drag.x)/248);
 });
 function release(e){
  if(e.target.id==='a-grip'&&d.spring)input(0);
  if(!drag||drag.id!==e.pointerId)return;
  drag=null;find('[data-handle]')?.classList.remove('held');
  if(ZXHeat.controlled(d)&&d.spring)input(0);
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])on(el,type,release);
 function cleanup(){drag=null;preview?.dispose();preview=null}
 return {content,sources,tick,cleanup};
};

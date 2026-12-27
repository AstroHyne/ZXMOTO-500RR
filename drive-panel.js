// Playback controls and teaching notes for the shared WebGL workshop.
window.mountDrivePanel=function({el,bench,side,session,on,render,remember,viewer,view}){
 const D=ZXDrive,d=session.drive,$in=sel=>$(sel,el);
 const fmt=n=>Math.round(Math.abs(n)).toLocaleString('en-US');
 const glyph=key=>'<svg aria-hidden="true" width="17" height="17" fill="currentColor" viewBox="0 0 24 24">'+({
  play:'<path d="M6 4.3a1 1 0 0 1 1.55-.84l12 7.7a1 1 0 0 1 0 1.68l-12 7.7A1 1 0 0 1 6 19.7Z"/>',
  pause:'<rect x="5" y="4" width="5" height="16" rx="1"/><rect x="14" y="4" width="5" height="16" rx="1"/>',
  stop:'<rect x="5" y="5" width="14" height="14" rx="2"/>',
  prev:'<path d="M4 5h2v14H4zm15 0L8 12l11 7z"/>',
  next:'<path d="M20 5h-2v14h2zM5 5l11 7-11 7z"/>'
 })[key]+'</svg>';
 const button=(key,label,icon)=>`<button data-drive="${key}" aria-label="${label}" title="${label}">${glyph(icon)}</button>`;
 $('.wview',el).insertAdjacentHTML('afterbegin','<button class="engine-start" data-drive="start"></button>');
 $('.wview',el).insertAdjacentHTML('afterbegin','<button class="t-entry" data-view="tcs" title="牵引力控制与湿滑路面" aria-label="进入 TCS 牵引力控制演示">TCS</button><button class="b-entry" data-view="brake" aria-label="进入制动与 ABS 演示">制动与 ABS</button>');
 $('.wcontrols',el).insertAdjacentHTML('beforebegin',`<div class="d-modes wtray" role="group" aria-label="动力演示视图">
  ${Object.entries(D.modes).filter(([id])=>!['brake','tcs'].includes(id)).map(([key,m])=>`<button data-view="${key}">${m.name}</button>`).join('')}
 </div>`);
 $('.wcontrols',el).insertAdjacentHTML('afterbegin',`<div class="d-clock wtray">
  ${button('play','暂停演示','pause')}${button('prev','曲轴倒转 15°','prev')}${button('next','曲轴前进 15°','next')}
  <input class="d-range" data-angle type="range" min="0" max="720" step="1" aria-label="曲轴转角，拖动时暂停">
  <output title="曲轴转角" class="d-deg">0°</output><i></i>
  <select data-slow aria-label="播放速度，实际速度的分数" title="播放速度">${[480,240,120,60,30].map(n=>`<option value="${n}" ${d.slow===n?'selected':''}>1/${n} 速</option>`).join('')}</select>
 </div>`);
 const angle=$in('[data-angle]'),degree=$in('.d-deg'),play=$in('[data-drive=play]'),start=$in('.engine-start');

 let seekBase=null;
 const tc=()=>d.mode==='tcs';
 const traction=makeTractionPanel({el,side,d,on,viewer,glyph,paintRange,playback,fmt,description});
 const brakes=makeBrakePanel({el,side,d,on,viewer,glyph,paintRange,playback});
 const braking=()=>d.mode==='brake';
 const shifting=()=>d.mode==='shift';
 const lessons=makePowerLessons({el,side,d,on,viewer,fmt,playback,paintRange,seek});
 function seek(a){
  d.playing=false;
  if(shifting())D.seekShift(d,a/100);
  else{
   if(seekBase===null)seekBase=d.crank-D.degrees(d)*D.tau/360;
   D.turn(d,seekBase+a*D.tau/360-d.crank);
  }
  angle.value=a;playback();viewer.sync();
 }
 function paintRange(input){
  input.style.setProperty('--amount',((input.value-input.min)/(input.max-input.min)*100)+'%');
 }
 function tick(){
  if(tc()){traction.tick();return}
  if(braking()){brakes.tick();if(d.playing!==isPlaying)updatePlay();return}
  const a=shifting()?Math.round((d.shift?.p||0)*100):seekBase!==null?+angle.value:Math.floor(D.degrees(d));
  if(a!==+angle.value)angle.value=a;
  degree.textContent=a+(shifting()?'%':'°');paintRange(angle);
  lessons.tick(a);
  if(d.playing!==isPlaying)updatePlay();
 }
 let isPlaying;
 function updatePlay(){
  isPlaying=d.playing;
  const ready=shifting()&&!d.shift,done=shifting()&&d.shift?.p===1;
  play.innerHTML=glyph(d.playing?'pause':'play');
  play.title=play.ariaLabel=ready?'演示相邻换挡':done?'重播换挡':d.playing?'暂停演示':'继续演示';
  angle.disabled=ready;
  for(const key of ['prev','next']){
    const b=$in('[data-drive='+key+']');
    b.disabled=ready;
    b.title=b.ariaLabel=shifting()?(key==='prev'?'换挡后退 5%':'换挡前进 5%'):(key==='prev'?'曲轴倒转 15°':'曲轴前进 15°');
  }
  const status=$('.d-state',side);
  if(status){status.textContent=braking()?(d.brake.v===0?'已停车':d.playing?'行驶中':'已暂停'):ready?'待换挡':done?'已到位':d.playing?'慢放中':'已暂停';status.classList.toggle('paused',!d.playing&&!done)}
 }
 function playback(){updatePlay();tick()}
 function header(){
  const active=D.active(d);
  angle.max=shifting()?100:720;
  degree.title=angle.ariaLabel=shifting()?'换挡进度，拖动时暂停':'曲轴转角，拖动时暂停';
  el.classList.toggle('driving',active);
  el.classList.toggle('braking',braking());
  el.classList.toggle('traction',tc());
  el.classList.toggle('d-bike',d.mode==='bike');
  start.innerHTML=glyph(active?'stop':'play')+(active?'结束演示':'启动发动机');
  start.title=active?'回到进入演示前的拆解视图':'观察进排气、冷却、润滑、四缸循环、换挡与动力传递';
  for(const b of $$('.d-modes button',el))b.setAttribute('aria-pressed',b.dataset.view===d.mode);
  playback();
 }
 const notes={
  coils:'火花塞固定在缸盖上。压缩接近结束时，线圈产生高压，电极间跳出电火花，点燃混合气。点“定位点火”可以停在跳火瞬间。',
  block:'透明缸壁内的颜色表示行程。蓝色是吸入的混合气，紫色是压缩中的混合气，橙色是膨胀做功的燃气，灰色是正在排出的废气。',
  lever:'上勾升挡，下踩降挡。连杆上的传感器检测受力，发出快排请求。脚下的动作仍通过换挡轴传到换挡鼓。',
  selector:'拨叉卡在接合套的环槽里。换挡鼓转过一个角度，拨叉就沿轴滑动，让接合爪先退出原挡，再锁住目标齿轮。',
  pistons:'活塞沿倾斜的缸孔往复运动。两端活塞一起运动，中间两个的曲柄销与它们相差 180°。',
  rods:'连杆长度固定。小头绕活塞销摆动，大头跟着偏心的曲柄销转动。',
  crank:'曲柄销离主轴线 21.5 mm。从上止点开始，曲轴转过 180°，活塞走完 43 mm 到达下止点。',
  clutch:'外鼓跟随初级从动齿轮旋转，内毂连接输入轴。分离离合器，可以看见两者转速不同。',
  gearbox:'金色表示所选挡位的齿轮副。其他齿轮仍然啮合，空套齿轮可以相对轴旋转。',
  chain:'链条沿两条直线段和两段包角轨迹循环。彩色链节便于追踪运动方向。',
  sprockets:'前链轮连着变速箱输出轴，后链轮连着后轮毂。后链轮直径更大，转速更低。',
  rearDisc:'后制动盘固定在轮毂右侧。它和后轮同转，制动卡钳随摇臂移动。',
  rearRim:'后链轮把扭矩传到轮毂。轮毂由轴承支承，绕固定的后轮轴旋转。',
  rearTyre:'轮胎与轮辋同转。这里把车架固定，便于观察后轮相对车架的转动。'
 };
 function description(){
  const box=$('.d-tip',side);if(!box)return;
  const meta=D.modes[d.mode],p=tc()&&ZXTractionViews.parts[d.inspect]||ZXBrakeViews.parts[d.inspect]||ZXFluids.parts[d.inspect]||ASSEMBLY.parts[d.inspect];
  const explain={
   chain:'离合器已分离。试试重新接合，观察橙色链节沿上段向车头、沿下段向车尾运动。',
   gearbox:'试着从右侧看离合器。分离后，曲轴仍带动外鼓旋转，内毂和变速箱输入轴在这里保持静止。',
   whole:'曲轴继续带动外鼓转动。内毂与外鼓分离后，发动机的扭矩无法再传给后轮。'
  };
  box.innerHTML=`<div><h3>${p?p.name:meta.title}</h3>${p?`<button data-drive="clear" aria-label="取消部件选中">${ic('X',17)}</button>`:''}</div>
    <p>${p?(tc()&&ZXTractionViews.parts[d.inspect]?.info||d.mode==='oil'&&ZXFluids.oilNotes[d.inspect]||notes[d.inspect]||p.info):(!d.coupled&&explain[d.mode]||meta.text)}</p>
    ${p?`<a href="#plate/${p.plate}">查看零件图 ${ic('ArrowUpRight',14)}</a>`:''}`;
 }
 function readings(){
  const rates=D.rates(d),label=$('.d-setpoint',side);
  if(!label)return;
  const ratio=D.ratio(d);
  label.textContent=fmt(d.rpm);
  $('.d-ratio',side).textContent=ratio?'挡位速比 '+ratio.toFixed(3):'N · 空挡';
  for(const b of $$('[data-gear]',side))b.setAttribute('aria-pressed',+b.dataset.gear===d.gear);
  for(const b of $$('[data-couple]',side))b.setAttribute('aria-pressed',Boolean(+b.dataset.couple)===d.coupled);
  for(const row of $$('[data-shaft]',side)){
   const speed=rates[row.dataset.shaft];
   $('strong',row).textContent=fmt(speed);$('i',row).style.width=Math.abs(speed)/d.rpm*100+'%';
  }
  $('.d-formula',side).textContent=!ratio?'目前为空挡。选择一个挡位，观察后轮转速。':d.coupled?
    `后轮转一圈，曲轴转 ${(D.primary*D.ratio(d)*D.final).toFixed(2)} 圈。`:
    '离合器已分离。假设后轮静止，忽略惯性滑行，外鼓仍随曲轴转动。';
  $('.d-equation',side).textContent=!ratio?'齿轮保持啮合，接合套没有锁住齿轮。':d.coupled?
   `${fmt(d.rpm)} ÷ 1.949 ÷ ${D.ratio(d).toFixed(3)} ÷ 3.142 ≈ ${fmt(rates.rear)}`:
   '内毂与输入轴停止，输出轴和链条随之停止。';
  const rpm=$('[data-rpm]',side);rpm.value=d.rpm;paintRange(rpm);
 }
 function panel(){
  if(tc()){traction.panel();description();playback();return}
  if(braking()){brakes.panel();description();playback();return}
  side.innerHTML=`<div class="d-head">
    <h2>${lessons.special()?D.modes[d.mode].name:"动力演示"}</h2><span class="d-state"></span>
    <button data-drive="reset" title="重置挡位、转速和曲轴转角">${ic('RotateCcw',15)} 重置</button>
   </div>
   <div class="d-scroll">
    ${lessons.special()?lessons.content():`<section class="d-settings">
     <div class="d-line"><label for="d-rpm">发动机转速</label><span><strong class="d-setpoint"></strong> r/min</span></div>
     <input class="d-range" data-rpm type="range" id="d-rpm" min="1500" max="13500" step="100" value="${d.rpm}">
     <div class="d-limits"><span>1,500</span><span>13,500</span></div>
     <div class="d-line">挡位<small class="d-ratio"></small></div>
     <div class="d-gear">${D.gears.map((_,i)=>`<button data-gear="${i+1}" aria-label="${i+1} 挡">${i+1}</button>`).join('')}</div>
     <div class="d-line">离合器<div class="d-clutch"><button data-couple="1">接合</button><button data-couple="0">分离</button></div></div>
    </section>
    <section class="d-speeds"><div class="d-line">各轴转速<small>r/min</small></div>
     ${[['crank','曲轴'],['basket','离合器外鼓'],['input','输入轴'],['output','输出轴'],['rear','后轮']].map(([k,label])=>`<div data-shaft="${k}"><span>${label}</span><div><i></i></div><strong></strong></div>`).join('')}
     <p class="d-formula"></p><div class="d-equation"></div>
    </section>`}
    <section class="d-learn">
     <div class="d-tip"></div>
     ${['cycle','motor'].includes(d.mode)?diagramButton('cycle'):['gearbox','chain','whole','shift'].includes(d.mode)?diagramButton('drive'):''}
     <div class="d-checks">
     <label><input type="checkbox" data-mark ${d.labels?'checked':''}>部件标注</label>
     ${d.mode==='gearbox'?`<label><input type="checkbox" data-only ${d.selectedOnly?'checked':''}>只看所选挡位</label>`:''}
     </div>
     ${lessons.special()?lessons.sources():`<details><summary>演示依据与操作</summary><p>活塞位移从上止点量起，连杆偏角取相对缸轴的夹角。外侧两缸在上止点时，曲轴转角记为 0°。拖动角度条可暂停，每次步进 15°。速度菜单只改变播放快慢。演示会单独显示动力部件，“边拆边看”沿用当前拆解进度。</p>
     <p>按手册中的 43 mm 行程、初级速比 1.949、六挡速比及末级速比 3.142 计算。连杆长取 106 mm 作示意。齿形、齿数和配合尺寸已简化。接合时忽略离合器滑差，这里可直接切换挡位比较转速。“换挡与快排”展示相邻挡位的切换过程。</p>${manual(124,'原厂传动参数')}</details>`}
    </section>
   </div>`;
  playback();readings();description();
 }
 function inspect(id){
  if(id.startsWith('cylinder-')){lessons.select(+id.slice(9));return}
  d.inspect=id===d.inspect?'':id;
  description();viewer.recolor();
  if(d.inspect){
    const tip=$('.d-tip',side),scroller=$('.d-scroll',side);
    if(innerWidth>850&&tip.getBoundingClientRect().bottom>scroller.getBoundingClientRect().bottom)scroller.scrollTop=scroller.scrollHeight;
  }
 }
 function toggle(){
  if(tc()){traction.toggle();return}
  if(braking()){brakes.toggle();return}
  if(shifting()){
   if(!d.shift){lessons.start(d.gear===6?-1:1);return}
   if(d.shift.p===1)D.seekShift(d,0);
  }
  seekBase=null;d.playing=!d.playing;playback();viewer.sync();
 }
 function change(mode){
  if(mode===d.mode)return;
  if(!D.focused(d))remember();
  if(shifting())D.finishShift(d);
  if(tc())traction.leave();
  if(mode==='tcs')traction.enter();
  const entering=ZXHeat.controlled({mode})&&!ZXHeat.controlled(d);
  if(entering)ZXAir.enter(d);
  if(!D.active(d)||shifting()||entering)d.playing=true;
  if(mode==='brake'){
   d.brake=ZXBrake.make();d.playing=true;
  }
  if(mode==='shift'){d.playing=false;d.coupled=true}
  d.closeUp=false;
  if(mode==='off')d.playing=false;
  d.mode=mode;d.inspect='';seekBase=null;
  if(ZXHeat.controlled(d))ZXHeat.enter(d);
  render();
  if(innerWidth<=850&&window.scrollY>100)bench.scrollIntoView({block:'start'});
 }
 on(el,'click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const {drive,gear,couple,view:mode}=b.dataset;
  if(mode&&D.modes[mode]){change(mode);return}
  if(gear){d.gear=+gear;readings();viewer.refresh();return}
  if(couple){d.coupled=!!+couple;readings();description();viewer.refresh();return}
  switch(drive){
   case 'start':{
    const key=session.choice;
    const entry=['abs','lines','pegR','frontCaliperL','frontCaliperR','rearCaliper','frontDiscR','frontDiscL','rearDisc','forkL','forkR','shock'].includes(key)?'brake':['coolant','fan','radiator'].includes(key)?'cooling':['sump','oilFilter'].includes(key)?'oil':['airbox','throttle','headers','silencer','barR'].includes(key)?'flow':['selector','lever'].includes(key)?'shift':['clutch','gearbox'].includes(key)?'gearbox':D.modes.chain.ids.includes(key)?'chain':D.modes.motor.ids.includes(key)?'motor':'cycle';
    change(D.active(d)?'off':entry);break;
   }
   case 'play':toggle();break;
   case 'clear':inspect('');break;
   case 'prev':case 'next':
    if(shifting()){seek(Math.min(100,Math.max(0,Math.round(d.shift.p*100)+(drive==='prev'?-5:5))));break}
    seekBase=null;d.playing=false;D.turn(d,(drive==='prev'?-1:1)*D.tau/24);
    playback();viewer.sync();break;
   case 'reset':{
    if(tc()){traction.reset();return}
    if(braking()){brakes.reset();return}
    const mode=d.mode,playing=shifting()?false:d.playing;
    Object.assign(d,D.create(),{mode,playing});if(ZXHeat.controlled(d)){ZXAir.enter(d);ZXHeat.enter(d)}seekBase=null;
    $in('[data-slow]').value=d.slow;render();viewer.orient();break;
   }
  }
 });
 on(el,'input',e=>{
  const t=e.target;
  if(t===angle)seek(+t.value);
  if(t.hasAttribute('data-rpm')){d.rpm=+t.value;readings();if(!d.playing)viewer.sync()}
  if(t.hasAttribute('data-slow'))d.slow=+t.value;
  if(t.hasAttribute('data-mark')){d.labels=t.checked;viewer.sync()}
  if(t.hasAttribute('data-only')){d.selectedOnly=t.checked;viewer.refresh()}
 });
 on(document,'keydown',e=>{
  if(!D.active(d)||dlg.open||e.metaKey||e.ctrlKey||e.altKey||e.target.matches('input,button,select,summary,a'))return;
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)toggle()}
 });
 return {tick,header,panel,inspect,change,throttle:traction.input,brake:brakes.input,shift:lessons.start,cleanup:()=>{lessons.cleanup();traction.cleanup()}};
};

// Project the moving wrist pins and shaft centres through the actual 3D camera.
// The leader tips track the selected mechanism when panning, orbiting or seeking.
window.ZXAnnotations=function(slot,registry,d,choose,rig){
 const overlay=document.createElement('div');overlay.className='d-tags';slot.append(overlay);
 const group=id=>registry.get(id).group;
 const points=(id,i)=>group(id).children.find(m=>m.userData.index===i).position;
 const piston=()=>points('pistons',0);
 const chain=group('chain').children.find(n=>n.userData.driveRole==='chain').userData;
 const rpm=n=>Math.round(Math.abs(n)).toLocaleString('en-US')+' r/min';
 function reading(label,rates){
   if(d.mode==='tcs')return ZXTractionViews.reading(d,label);
   if(d.mode==='brake')return ZXBrakeViews.reading(d,label,rig);
   if(ZXHeat.active(d))return ZXFluids.reading(d,label);
   switch(label){
    case '活塞':{
     const p=piston(),h=Math.hypot(p.x+110,p.y-383);
     return '距上止点 '+Math.max(0,127.5-h).toFixed(1)+' mm';
    }
    case '连杆':{
     const arm=group('rods').children.find(m=>m.userData.index===3);
     return '偏角 '+Math.abs(arm.rotation.z*180/Math.PI).toFixed(1)+'°';
    }
    case '曲轴':return rpm(rates.crank);
    case '纸质滤芯':return '净化空气';
    case '节气门':return (d.butterfly*90).toFixed(1)+'°';
    case '喷油嘴':return d.cylinder+' 缸 · '+(ZXAir.injecting(d,ZXDrive.cycle(d,4-d.cylinder))?'喷油':'关闭');
    case '气缸':return d.cylinder+' 缸 · '+ZXDrive.strokes[ZXDrive.stage(d,4-d.cylinder)];
    case '排气头段':return '四管汇流';
    case '三元催化器':return '转化污染物';
    case '消声器':return '减弱噪声';
    case '尾口':return '排向大气';
    case '进气凸轮轴':case '排气凸轮轴':return rpm(rates.crank/2);
    case '进气门':case '排气门':return ZXDrive.lift(ZXDrive.cycle(d,4-d.cylinder),label==='进气门')?'开启':'关闭';
    case '火花塞':return ZXDrive.spark(ZXDrive.cycle(d,4-d.cylinder))?'跳火':'待机';
    case '换挡杆':return !d.shift||d.shift.p>=1?'已回位':d.shift.dir>0?'上勾':'下踩';
    case '快排传感器':return d.shift?.quick&&d.shift.p>.05&&d.shift.p<.94?'检测到受力':'待机';
    case '换挡鼓':return d.shift&&d.shift.p>.35&&d.shift.p<.65?'转动中':'已定位';
    case '拨叉':return d.shift&&d.shift.p>.35&&d.shift.p<.65?'轴向滑动':'就位';
    case '接合套':return !d.gear?'已脱开':d.gear+' 挡接合';
    case '所选齿轮':return ZXDrive.gearName(d.gear);
    case '发动机':return rpm(rates.crank);
    case '离合器':return d.coupled?'已接合':'已分离';
    case '输入轴':return rpm(rates.input);
    case '变速箱':return ZXDrive.gearName(d.gear);
    case '前链轮':case '输出轴':return rpm(rates.output);
    case '后轮':case '后链轮':return rpm(rates.rear);
    case '驱动链':return d.gear&&d.coupled?(d.mode==='chain'?'下段向车尾':'上段向车头'):'静止';
   }
 }
 const rod=()=>points('rods',3).clone().lerp(points('pistons',3),.53);
 const v=(...a)=>new THREE.Vector3(...a);
 const anchor=(id,name)=>{const obj=group(id).getObjectByName(name);return ()=>obj.getWorldPosition(pos)};
 const atValve=(role,intake,row)=>()=>group(role==='camshaft'?'cams':'valves').children.find(g=>{
   const u=g.userData;
   return u.role===role&&u.intake===intake&&(role==='camshaft'||(u.index===4-d.cylinder&&u.row===row));
 }).position.clone().setZ((2.5-d.cylinder)*72+row*13.4);
 const inlet=(x,y)=>()=>v(x,y,(2.5-d.cylinder)*72);
 const labels={
  ...ZXTractionViews.labels(v,d),
  ...ZXBrakeViews.labels(rig,group),
  ...ZXFluids.labels(v,points),
  all:[
   ['airbox','纸质滤芯',.12,.24,()=>v(-8,710,46),'#1482cc'],
   ['throttle','节气门',.64,.166,inlet(-81,623),'#156ac5'],
   ['headers','排气头段',.11,.66,()=>v(-274,378,83),'#e65231'],
   ['headers','三元催化器',.69,.835,()=>v(166,199,-4),'#d67638'],
   ['silencer','消声器',.89,.31,()=>v(557,434,-255),'#61738d']],
  inlet:[
   ['airbox','纸质滤芯',.14,.14,()=>v(-40,708,53),'#198bda'],
   ['throttle','节气门',.86,.28,inlet(-81,623),'#156ac5'],
   ['throttle','喷油嘴',.85,.73,inlet(-79,594),'#de7f12'],
   ['block','气缸',.14,.78,inlet(-156,503),'#097f80']],
  port:[
   ['throttle','节气门',.145,.25,inlet(-81,623),'#156ac5'],
   ['throttle','喷油嘴',.845,.31,inlet(-79,594),'#de7f12'],
   ['valves','进气门',.14,.76,atValve('valve',true,1),'#1a77b4']],
  outlet:[
   ['headers','排气头段',.10,.31,()=>v(-273,378,83),'#e65231'],
   ['headers','三元催化器',.624,.885,()=>v(166,199,-4),'#d67638'],
   ['silencer','消声器',.60,.175,()=>v(557,434,-255),'#61738d'],
   ['silencer','尾口',.88,.69,()=>v(768,572,-267),'#61738d']],
  valves:[
   ['cams','排气凸轮轴',.135,.26,atValve('camshaft',false,-1),'#60748c'],
   ['cams','进气凸轮轴',.865,.18,atValve('camshaft',true,1),'#1a77b4'],
   ['valves','排气门',.135,.68,atValve('valve',false,-1),'#60748c'],
   ['valves','进气门',.865,.58,atValve('valve',true,1),'#1477b0'],
   ['coils','火花塞',.49,.89,()=>points('coils',4-d.cylinder),'#e46215']],
  forks:[
   ['selector','拨叉',.135,.24,anchor('selector','activeFork'),'#137e82'],
   ['selector','换挡鼓',.86,.15,anchor('selector','drumFace'),'#7652be'],
   ['selector','接合套',.17,.77,anchor('selector','dogSleeve'),'#087c80'],
   ['gearbox','输出轴',.865,.78,()=>v(60,366,115),'#08786f']],
  cycle:[0,1,2,3].map(i=>['cylinder-'+(4-i),(4-i)+' 缸',.14+.24*i,.92,()=>{
   const pin=points('pistons',i),h=(Math.hypot(pin.x+110,pin.y-383)+174)/2;
   return pos.set(-110-h*Math.sin(.35),383+h*Math.cos(.35),pin.z);
  },'#1965cc']),
  shift:[['lever','换挡杆',.82,.87,anchor('lever','pedalTip'),'#1759bf'],['lever','快排传感器',.91,.31,anchor('lever','quickSensor'),'#187eaa'],
    ['selector','换挡鼓',.53,.12,anchor('selector','drumFace'),'#7652be'],['selector','拨叉',.14,.24,anchor('selector','activeFork'),'#147b7e'],
    ['selector','接合套',.20,.83,anchor('selector','dogSleeve'),'#087c80']],

  motor:[['pistons','活塞',.15,.27,piston,'#1655cf'],['rods','连杆',.84,.4,rod,'#b96616'],['crank','曲轴',.17,.74,()=>v(-110,383,-90),'#425876']],
  gearbox:[['clutch','离合器',.84,.34,()=>v(8,421,-170),'#b96616'],['gearbox','输入轴',.16,.32,()=>v(8,421,100),'#1655cf'],['gearbox','输出轴',.17,.73,()=>v(60,366,117),'#08786f'],['gearbox','所选齿轮',.84,.74,()=>v(34,393,-82+33*(d.gear-1)),'#ce7607']],
  chain:[['sprockets','前链轮',.115,.28,()=>v(60,366,118),'#1655cf'],['chain','驱动链',.37,.76,()=>chain.bottom,'#b96616'],['sprockets','后链轮',.88,.68,()=>v(697.5,315,118),'#1655cf']],
  whole:[['pistons','发动机',.113,.23,piston,'#1655cf'],['gearbox','变速箱',.23,.76,()=>v(34,393,0),'#b96616'],['chain','驱动链',.46,.29,()=>chain.top,'#b96616'],['rearRim','后轮',.898,.69,()=>v(697.5,315,100),'#425876']]
 };
 let mode='',tags=[],gearLabels=[],tracker=null;
 const marker=group('headers').getObjectByName('exhaustMarker');
 const gearCenters=group('gearbox').children.filter(g=>g.userData.drive==='driven');
 function update(key){
  mode=key;overlay.dataset.lesson=mode;
  overlay.innerHTML='<svg aria-hidden="true">'+labels[mode].map(([,name,x,y,get,c])=>`<path/><circle r="4.3" fill="${c}"/>`).join('')+'</svg>';
  tracker=null;
  if(mode==='outlet'||mode==='all'){
    tracker=document.createElement('i');tracker.className='a-trace';overlay.append(tracker);
  }
  gearLabels=mode==='forks'?gearCenters.map(g=>{
   const number=document.createElement('b');number.textContent=g.userData.gear;overlay.appendChild(number);
   return {number,g};
  }):[];
  tags=labels[mode].map(([id,name,u,w,get,col],i)=>{
   const b=document.createElement('button');
   const title=document.createElement('span'),data=document.createElement('small');
   title.textContent=name;b.append(title,data);b.style.setProperty('--tag',col);
   b.onclick=()=>choose(id);overlay.appendChild(b);
   const nodes=overlay.firstChild.children;
   return {b,u,w,get,id,name,data,line:nodes[2*i],dot:nodes[2*i+1]};
  });
 }
 const pos=new THREE.Vector3();
 let tcBounds=null;
 function render(cam,width,height){
  const key=d.mode==='tcs'?'t_'+d.tcs.view:d.mode==='brake'?'b_'+d.brake.view:ZXHeat.active(d)?d.fluidView:d.mode==='flow'?d.airView:d.closeUp?(d.mode==='cycle'?'valves':'forks'):d.mode;
  const show=d.labels&&!!labels[key]&&cam.zoom<2.2;
  overlay.hidden=!show;
  if(!show)return;
  if(mode!==key)update(key);
  // Keep upper-left telemetry below the trim caption at all breakpoints.
  const tc=key.startsWith('t_');
  if(tc&&(!tcBounds||tcBounds.width!==width||tcBounds.height!==height)){
   const title=slot.parentElement.querySelector('.wtitle').getBoundingClientRect();
   const box=slot.getBoundingClientRect();
   tcBounds={width,height,right:title.right-box.left+61,bottom:title.bottom-box.top+(width<585?26:34)};
  }
  const rates=ZXDrive.rates(d);
  if(tracker){
   marker.getWorldPosition(pos).project(cam);
   tracker.hidden=!marker.visible||Math.abs(pos.x)>.98||Math.abs(pos.y)>.975;
   tracker.style.left=((1+pos.x)*50)+'%';tracker.style.top=((1-pos.y)*50)+'%';
  }
  let lastX=-Infinity;
  for(const {g,number} of gearLabels){
   pos.copy(g.position).add(v(0,-66,0)).project(cam);
   const x=(pos.x+1)*width*.5,y=(1-pos.y)*height*.5;
   number.hidden=x<12||x>width-12||y<10||y>height-10||Math.abs(x-lastX)<21;
   if(!number.hidden){
    number.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%)`;
    number.classList.toggle('gold',g.userData.gear===d.gear);lastX=x;
   }
  }
  const cycle=mode==='cycle';
  const order=cycle?tags.map(({get},index)=>({index,x:get().project(cam).x})).sort((a,b)=>a.x-b.x).map(a=>a.index):[];
  for(const [index,{b,u,w,get,id,line,dot,name,data}] of tags.entries()){
   const stage=cycle?ZXDrive.stage(d,index):0;
   const value=cycle?(ZXDrive.spark(ZXDrive.cycle(d,index))>0?'点火':ZXDrive.strokes[stage]):reading(name,rates);
   if(cycle){b.style.setProperty('--tag',ZXDrive.colors[stage]);dot.setAttribute('fill',ZXDrive.colors[stage])}
   if(data.textContent!==value)data.textContent=value;
   pos.copy(get()).project(cam);
   const x=(pos.x+1)*width*.5,y=(1-pos.y)*height*.5;
   const compact=width<585;
   const column=compact&&(mode==='coolAll'||mode==='oilAll'||mode==='b_circuit')?[.14,.5,.86][index%3]:cycle?.14+.24*order.indexOf(index):mode==='shift'&&u>.9&&width<1020?.865:u;
   const safeTop=key.startsWith('t_')&&width>395?.153:key.startsWith('b_')&&width>540?.143:.092;
   const tx=Math.round(width*column);
   const top=tc&&tx<tcBounds.right?tcBounds.bottom:0;
   const ty=Math.round(Math.max(top,height*(compact?(w<.5?safeTop:.905):w)));
   b.style.transform=`translate(${tx}px,${ty}px) translate(-50%,-50%)`;
   const hidden=x<0||x>width||y<0||y>height||pos.z>1;
   b.hidden=hidden;dot.style.display=line.style.display=hidden?'none':'';
   if(hidden)continue;
   const elbow=tx+Math.sign(x-tx)*Math.min(Math.abs(x-tx)*.55,80);
   line.setAttribute('d',`M${tx} ${ty}H${elbow.toFixed(1)}L${x.toFixed(2)} ${y.toFixed(2)}`);
   dot.setAttribute('cx',x);dot.setAttribute('cy',y);
   if(cycle)line.setAttribute('d',`M${tx} ${ty}L${x.toFixed(1)} ${y.toFixed(1)}`);
   b.classList.toggle('focused',cycle?d.cylinder===4-index:d.inspect===id);
  }
 }
 return {render,destroy:()=>overlay.remove()};
};

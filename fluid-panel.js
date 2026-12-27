// Inspection views in the same coordinate system as the moving engine (mm).
window.ZXFluids=(()=>{
 const H=ZXHeat;
 const views={
  cooling:{
   coolAll:{name:'全回路',view:[-.405,.135],center:[-226,469,0],field:[598,806]},
   coolPump:{name:'水泵',view:[-.10,-.21],center:[-149,297,-118],field:[135,210]},
   coolJacket:{name:'水套',view:[1.97,.32],center:[-147,476,0],field:[250,470]},
   coolValve:{name:'节温器',view:[-.09,-.06],center:[-182,548,172],field:[109,167]},
   coolFan:{name:'散热风扇',view:[.90,.50],center:[-348,586,0],field:[319,450]}
  },
  oil:{
   oilAll:{name:'全油路',view:[-1.96,.17],center:[-126,417,0],field:[566,770]},
   oilPump:{name:'泵与机滤',view:[-2.46,-.14],center:[-121,285,-47],field:[228,475]},
   oilCrank:{name:'曲轴连杆',view:[-1.29,.14],center:[-110,372,0],field:[212,475]},
   oilCam:{name:'凸轮轴',view:[-1.11,.45],center:[-187,585,0],field:[245,492]}
  }
 };
 const preset=d=>views[d.mode][d.fluidView];
 const parts={
  thermostat:{name:'节温器',plate:7365,info:'水温上升，感温元件推动阀门，打开通往散热器的出口。选择“半开 90°”，观察弹簧和阀片如何移动。'},
  waterPump:{name:'水泵',plate:7372,info:'叶轮旋转，把冷却液从中心甩向外缘，送进缸体水套。回水从旁通管和散热器两路汇入叶轮中心。'},
  waterJacket:{name:'缸体与缸盖水套',plate:7363,info:'冷却液环绕缸筒，流经缸盖，吸收金属传来的热量，再流向节温器。水套与气缸内部隔开。'},
  bypass:{name:'旁通管',plate:7372,info:'节温器关闭时，冷却液绕过散热器回到水泵。这里用互补的两路流量演示小循环向大循环的过渡。'},
  oilPump:{name:'转子式机油泵',plate:7373,info:'传动链带动泵轴。内、外转子偏心啮合，齿间空间变大时吸入机油，变小时把机油压向机滤。'},
  oilPickup:{name:'吸油口与集滤网',plate:7372,info:'吸油口浸在油底壳的机油中。集滤网先拦住较大的杂质，避免它们随油进入机油泵。'},
  oilGallery:{name:'主油道与支路',plate:7372,info:'机滤出口接入主油道。横向油道通过多处支路给曲轴主轴承供油，另一支向上通往缸盖。'},
  oilReturn:{name:'重力回油',plate:7374,info:'润滑后的机油从轴承间隙流出，沿回油孔和箱体内壁流回油底壳。青绿色标出回油方向。'}
 };
 const oilNotes={
  crank:'来自主油道的机油进入主轴承，经曲轴内部随轴旋转的斜油孔流向偏心的曲柄销。',
  rods:'连杆大头套在曲柄销上，机油从曲柄销的油孔进入轴承间隙，在相对运动的表面之间形成油膜。',
  cams:'缸盖油道分成两路，分别向进、排气凸轮轴的轴颈供油。机油从轴颈间隙流出，沿回油孔向下流。'
 };
 const hot='#dc542d',cold='#167acc',purple='#8254c8',teal='#00857e',oil='#e06c0a',amber='#b77718';
 const value=t=>t.toFixed(1)+' °C';
 const aperture=h=>h.opening===0?'关闭':h.opening===1?'全开':Math.max(1,Math.min(99,Math.round(h.opening*100)))+'%';
 function reading(d,name){
  const h=d.thermal;
  if(name==='凸轮轴')return Math.round(d.rpm/2).toLocaleString('en-US')+' r/min';
  return {
   '节温器':aperture(h),'水泵':'泵入水套','发动机水套':value(h.temp),'旁通管':h.opening===1?'关闭':'返回水泵',
   '散热器':h.opening?'回水 '+value(h.returnTemp):'等待通流','风扇':h.fan?'运转中':'停止',
   '油底壳':'收集机油','集滤网':'吸油粗滤','机油泵':'转子排油','机滤':'滤除杂质','主油道':'分路供油',
   '主轴颈':'支承曲轴','连杆大头':'曲柄销供油',
   '缸盖油道':'向上供油','回油孔':'重力回流'
  }[name]||'';
 }
 function labels(v,points){
  const tags={
   valve:['thermostat','节温器',[-182,548,172],hot],pump:['waterPump','水泵',[-149,297,-118],cold],
   jacket:['waterJacket','发动机水套',[-150,486,108],hot],sleeve:['waterJacket','发动机水套',[-150,486,-108],hot],bypass:['bypass','旁通管',[-44,417,193],purple],
   rad:['radiator','散热器',[-404,632,-64],cold],core:['radiator','散热器',[-406,631,120],cold],fan:['fan','风扇',[-317,598,0],teal],
   pan:['sump','油底壳',[-71,216,40],amber],strainer:['oilPickup','集滤网',[-71,228,40],amber],
   rotor:['oilPump','机油泵',[-149,297,-111],amber],filter:['oilFilter','机滤',[-196,298,-27],oil],
   supply:['oilGallery','主油道',[-158,337,55],oil],journal:['crank','主轴颈',[-110,383,72],oil],
   rod:['rods','连杆大头',()=>points('rods',2),oil],cam:['cams','凸轮轴',[-226,593,72],oil],
   head:['oilGallery','缸盖油道',[-187,503,164],oil],drain:['oilReturn','回油孔',[-113,484,-177],teal]
  };
  const tag=(key,x,y)=>{
   const [id,label,p,c]=tags[key];
   return [id,label,x,y,typeof p==='function'?p:()=>v(...p),c];
  };
  return {
   coolAll:[tag('rad',.13,.25),tag('valve',.655,.11),tag('jacket',.86,.22),tag('fan',.14,.74),tag('pump',.49,.91),tag('bypass',.86,.73)],
   coolJacket:[tag('sleeve',.84,.77),tag('valve',.1,.39)],
   coolValve:[tag('valve',.15,.32)],coolPump:[tag('pump',.84,.32)],
   coolFan:[tag('core',.13,.22),tag('fan',.85,.68)],
   oilAll:[tag('drain',.14,.24),tag('cam',.725,.11),tag('rod',.86,.43),tag('rotor',.14,.66),tag('pan',.49,.92),tag('filter',.85,.79)],
   oilPump:[tag('rotor',.18,.19),tag('supply',.89,.19),tag('strainer',.85,.7),tag('filter',.51,.93)],
   oilCrank:[tag('journal',.85,.27),tag('rod',.145,.25),tag('supply',.85,.76)],
   oilCam:[tag('cam',.15,.18),tag('head',.86,.73),tag('drain',.14,.78)]
  };
 }
 const oilSteps={
  oilAll:'机油经集滤网、泵和机滤进入主油道，再分两路润滑曲轴和凸轮轴。沿青绿色回油孔可以追到油底壳。',
  oilPump:'看偏心转子间的空隙。空隙变大时从油底壳吸油，缩小时把油压进机滤。机油穿过滤纸，沿中心管流出。',
  oilCrank:'橙色斜油孔随曲轴旋转，把机油从主轴颈引向曲柄销。连杆大头与曲柄销之间的油膜承受交变载荷。',
  oilCam:'沿立管向上看。机油分别进入进气和排气凸轮轴的供油通道，再经各个轴颈流出，靠重力回落。'
 };
 function panel({el,side,d,on,viewer,playback,reveal,pressed,text,find,all}){
  function content(controls){
   const cooling=d.mode==='cooling',h=d.thermal;
   const legend=cooling?[[hot,'发动机出水'],[cold,'散热器回水'],[purple,'旁通']]:[[amber,'吸油'],[oil,'压力供油'],[teal,'重力回油']];
   return `<section class="f-path">
    <div class="a-views">${Object.entries(views[d.mode]).map(([k,p])=>`<button data-fluid="${k}">${p.name}</button>`).join('')}</div>
    <div class="f-key">${legend.map(([color,title])=>`<span style="--key:${color}">${title}</span>`).join('')}</div>
    ${cooling?`<div class="f-stats">
      <div><span>模拟水温</span><b class="f-temp"></b></div>
      <div><span>节温器开度</span><b class="f-valve"></b></div>
      <div><span>散热风扇</span><b class="f-fan"></b></div>
    </div>
    <svg class="f-plot" viewBox="0 0 320 76" role="img" aria-label="模拟水温曲线。橙线为发动机出水，蓝线为散热器出口，绿色底纹为风扇运转时段。">
     <g class="f-grid"></g><path class="f-bands" fill="#0bad8720"/>
     <path class="f-cold" stroke="${cold}"/><path class="f-hot" stroke="${hot}"/>
     <circle r="3.2" fill="${hot}"/>
    </svg>
    <div class="f-caption"><span class="f-time"></span><span class="f-outlet"></span><span class="f-event"></span></div>
    <div class="f-limits">节温器参考值　85 °C 初开，95 °C 全开<br>风扇演示值　　100 °C 启动，95 °C 停止</div>
    <div class="a-jump">${[[25,'冷车'],[90,'半开'],[99,'热车']].map(([n,label])=>`<button data-heat="${n}" aria-label="从 ${n} 摄氏度重新演示" title="从 ${n} °C 重新演示">${label} ${n}°</button>`).join('')}</div>
    <div class="f-weather">
     <div class="d-clutch" aria-label="散热器迎面风">${['无风','微风','强风'].map((name,i)=>`<button data-wind="${i}">${name}</button>`).join('')}</div>
     <label>温度演示<select aria-label="温度变化时间倍率" data-heat-speed>${[1,5,10,30,60].map(n=>`<option value="${n}" ${n===h.speed?'selected':''}>×${n}</option>`).join('')}</select></label></div>`:
     `<p class="f-oil-step"></p>
     <div class="f-route"><span>油底壳 → 集滤网 → 机油泵 → 机滤</span>
      <b>主油道</b><div><span>主轴承 → 曲轴油孔 → 连杆大头</span><span>缸盖油道 → 凸轮轴轴颈</span></div>
      <span>回油孔与箱体内壁 → 油底壳</span></div>`}
    </section>${controls}`;
  }
  function sources(){
   return d.mode==='cooling'?`<details><summary>水温模拟与参考数据</summary>
    <p>环境温度取 25 °C。模型分别计算发动机水套和散热器的温度。转速、进气量和负载影响发热，水泵和节温器改变传热，迎面风和风扇增强散热。无风时仍有自然散热。蓝线表示散热器出口处的液温，节温器关闭时这部分冷却液停留在散热器里。</p>
    <p>节温器参考同系 500RR 英文维修手册第 25、172 页。初开 85 ± 3 °C，全开 95 ± 3 °C。演示在两个标称值之间线性打开，升程取 6 mm，旁通流量比例随之减小。风扇用两个温度控制启停，避免在同一温度附近频繁开关。</p>
    <p>国内 2026 款用户手册列出冷却液容量 2.3 L。风扇阈值、热容量、散热系数及水路走向为教学设定，未按实车标定。曲线的绿色底纹表示风扇运转时段。散热器旁的浅蓝箭头表示迎面风，青绿箭头表示风扇抽风。温度倍率只改变升降温的快慢，底部慢放只影响机构和流动标记。暂停后拖动曲轴不会改写热历史。</p>
    ${manual(126,'原厂容量')}${manual(99,'散热风扇')}${original('https://www.scribd.com/document/987954954/500RR-Motorcycle-Repair-Manual0925','同系英文维修手册转载 · 2025 年 5 月')}</details>`:
    `<details><summary>机油循环与参考数据</summary>
    <p>同系维修手册第 90、154–155 页列出压力与飞溅复合润滑、链传动转子泵、纸质机滤与主油道。这里着重展示通向曲轴、连杆大头和凸轮轴的压力供油与回油。润滑油和冷却液各自循环。</p>
    <p>沿曲轴旋转的油孔和各分支走向均作了简化。泵链轮按等齿数演示，机油泵的内转子取 6 齿，外转子取 7 齿。流动标记跟随转速，便于看清供油方向，不能用于读取油压或实际流量。国内手册中 3.0 L 指发动机完全干燥时的机油容量。</p>
    ${manual(126,'原厂容量')}${original('https://www.scribd.com/document/987954954/500RR-Motorcycle-Repair-Manual0925','同系英文维修手册转载 · 2025 年 5 月')}</details>`;
  }
  let lastChart,lastRender;
  function plot(h){
   const chart=find('.f-plot');
   if(lastChart===chart&&lastRender===h.history&&chart.dataset.last===String(h.history.at(-1).s))return;
   lastChart=chart;lastRender=h.history;
   const data=h.history,last=data.at(-1).s;
   chart.dataset.last=last;
   const left=Math.max(0,last-240),width=Math.max(60,last-left);
   const x=s=>Math.max(30,30+284*(s-left)/width).toFixed(1);
   const bottom=data.every(p=>Math.min(p.r,p.t)>70)?70:20;
   const y=t=>(69-60*(t-bottom)/(105-bottom)).toFixed(1);
   const path=k=>'M'+data.map(p=>x(p.s)+' '+y(p[k])).join('L');
   let bands='',since=null;
   for(const p of data){
    if(p.fan&&since===null)since=x(p.s);
    if(!p.fan&&since!==null){bands+=`M${since} 4H${x(p.s)}V70H${since}Z`;since=null}
   }
   if(since!==null)bands+=`M${since} 4H${x(last)}V70H${since}Z`;
   find('.f-bands').setAttribute('d',bands);
   find('.f-hot').setAttribute('d',path('t'));find('.f-cold').setAttribute('d',path('r'));
   find('.f-grid').innerHTML=[100,85,bottom].map(t=>`<text x="0" y="${+y(t)+3}">${t}°</text><path d="M30 ${y(t)}H317"/>`).join('');
   const dot=find('.f-plot circle');dot.setAttribute('cx',x(last));dot.setAttribute('cy',y(data.at(-1).t));
   text('.f-time',Math.floor(left)+' – '+Math.ceil(left+width)+' 秒');
  }
  function tick(){
   all('[data-fluid]').forEach(b=>pressed(b,b.dataset.fluid===d.fluidView));
   if(d.mode==='oil'){text('.f-oil-step',oilSteps[d.fluidView]);return}
   const h=d.thermal;
   text('.f-temp',value(h.temp));text('.f-valve',aperture(h));text('.f-fan',h.fan?'运转中':'停止');
   find('.f-fan').classList.toggle('on',h.fan);
   text('.f-outlet','出口 '+value(h.returnTemp));
   const route=h.opening===0?'小循环':h.opening===1?'大循环':'两路分流';
   const trend=!d.playing?'暂停':h.rate>.003?'升温':h.rate<-.003?'降温':'稳定';
   const recent=h.event&&h.seconds-h.eventTime<Math.max(5,Math.min(40,h.speed*2.5));
   text('.f-event',recent?h.event:trend+' · '+route);
   all('[data-wind]').forEach(b=>pressed(b,+b.dataset.wind===h.wind));
   plot(h);
  }
  on(el,'click',e=>{
   if(!H.active(d))return;
   const k=e.target.closest('button')?.dataset;if(!k)return;
   if(k.fluid){d.fluidView=k.fluid;reveal();viewer.orient();playback()}
   if(k.heat){H.setStart(d.thermal,+k.heat);viewer.sync();tick()}
   if(k.wind){d.thermal.wind=+k.wind;viewer.sync();tick()}
  });
  on(el,'change',e=>{
   if(H.active(d)&&e.target.hasAttribute('data-heat-speed'))d.thermal.speed=+e.target.value;
  });
  return {content,sources,tick};
 }
 return {views,preset,parts,oilNotes,labels,reading,panel};
})();

/* ZX500GS-2 educational schematics, dimensions and transmission ratios from
   the March 2026 owner's manual, printed pp. 121–124. No network or libraries. */
(() => {
  'use strict';
  const manual = 'https://www.zxmoto.com/uploadfile/202605/a71b81a4cf5ed1d.pdf';
  const pi = Math.PI, rad = pi / 180, sin = Math.sin, cos = Math.cos;
  const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const fmt = n => Math.round(n).toLocaleString('en-US');
  const attr = (el, k, v) => el.setAttribute(k, v);
  const move = (el, t) => attr(el, 'transform', t);
  const pressed = (el, on) => attr(el, 'aria-pressed', String(on));
  const fillRange = input => input.style.setProperty('--fill', (input.value - input.min) / (input.max - input.min) * 100 + '%');
  const icons = {
    pause: '<path d="M8 5v14M16 5v14" stroke-width="4" stroke-linecap="square"/>',
    play: '<path d="M6 4l14 8-14 8z" fill="currentColor"/>',
    link: '<path d="M7 17 17 7m-9 0h9v9"/>',
    xray: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'
  };
  const icon = id => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${icons[id]}</svg>`;
  const foot = (note, num, title, links) => `<div class="m-foot">${note}<div class="m-foot-links">
    ${links.map(([id, name]) => `<a href="#plate/${id}">${name}${icon('link')}</a>`).join('')}
    <a href="${manual}#page=${num}" target="_blank" rel="noopener">手册第 ${title} 页${icon('link')}</a>
    </div></div>`;
  const heading = (tag, title, desc) => `<div><div class="m-tag">${tag}</div><h2>${title}</h2><p>${desc}</p></div>`;
  const controls = (content) => `<div class="m-controls"><button type="button" class="m-play"></button>${content}<button type="button" class="m-speed" title="切换演示速度" aria-label="切换演示速度">1×</button></div>`;
  const defs = `<defs>
    <linearGradient id="m-steel"><stop stop-color="#8a96a3"/><stop offset=".18" stop-color="#f6f8f9"/><stop offset=".55" stop-color="#cbd2da"/><stop offset=".86" stop-color="#a0aab7"/><stop offset="1" stop-color="#626c79"/></linearGradient>
    <linearGradient id="m-red-metal"><stop stop-color="#a4211f"/><stop offset=".3" stop-color="#ff7974"/><stop offset=".65" stop-color="#e42d2a"/><stop offset="1" stop-color="#911514"/></linearGradient>
    <linearGradient id="m-gun" x2=".4" y2="1"><stop stop-color="#656f7d"/><stop offset=".45" stop-color="#303944"/><stop offset=".7" stop-color="#48515e"/><stop offset="1" stop-color="#222a35"/></linearGradient>
    <linearGradient id="m-face" x2=".6" y2="1"><stop stop-color="#fff"/><stop offset=".3" stop-color="#c8cfd6"/><stop offset=".57" stop-color="#e9edf0"/><stop offset="1" stop-color="#85909b"/></linearGradient>
    <pattern id="m-hatch" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#e2e6eb"/><path d="M0 6 6 0" stroke="#adb5c1" stroke-width="1"/></pattern>
    <radialGradient id="m-fire" cx="50%" cy="0%" r="112%"><stop stop-color="#fff8bd"/><stop offset=".3" stop-color="#ffbb5b"/><stop offset=".65" stop-color="#fb644b"/><stop offset="1" stop-color="#ea3427"/></radialGradient>
    <linearGradient id="m-cold" x2=".4" y2="1"><stop stop-color="#8ed3f0"/><stop offset=".7" stop-color="#c5e7fa"/><stop offset="1" stop-color="#f2f9ff"/></linearGradient>
    <linearGradient id="m-tyre"><stop stop-color="#171a20"/><stop offset=".21" stop-color="#343b45"/><stop offset=".43" stop-color="#444d59"/><stop offset=".82" stop-color="#303844"/><stop offset="1" stop-color="#171a20"/></linearGradient>
  </defs>`;
  const metal = 'url(#m-steel)', dark = 'url(#m-gun)', face = 'url(#m-face)';
  const disk = (r, fill, stroke = '#3f4955', sw = 1.4) => `<circle r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  const bearing = r => disk(r, metal) + disk(r*.72,dark) + disk(r*.5,face) + disk(r*.24,'#303744');
  function frame(host, num, title, aside, drawing, strip, body) {
    host.innerHTML = `<figure class="m-figure"><div class="m-paper">
      <figcaption class="m-caption"><span><span class="m-fig-no">FIG. 0${num}</span>${title}</span><span>${aside}</span></figcaption>
      <svg class="m-drawing" viewBox="0 0 660 450" role="img" aria-label="${title}">${defs}${drawing}</svg>
    </div>${strip}</figure><div class="m-info">${body}</div>`;
    return q => host.querySelector(q);
  }

  // Re-arm only while the current diagram is attached, visible and playing.
  function player(host, draw) {
    const play = host.querySelector('.m-play'), speed = host.querySelector('.m-speed');
    let running = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    let last = 0, raf, rate = 1;
    const tick = now => {
      if (!running || !play.isConnected) return;
      if (!document.hidden) draw(last ? Math.min((now-last)/1000, .1)*rate : 0);
      last = now;
      raf = requestAnimationFrame(tick);
    };
    function set(on) {
      cancelAnimationFrame(raf);
      running = on;
      play.innerHTML = icon(running ? 'pause' : 'play');
      play.title = running ? '暂停演示' : '播放演示';
      attr(play,'aria-label',play.title);
      if (running) {last=0;raf=requestAnimationFrame(tick);}
    }
    play.onclick = () => set(!running);
    speed.onclick = () => {
      rate = rate===1 ? .5 : rate===.5 ? .25 : rate===.25 ? 2 : 1;
      speed.textContent=rate+'×';
      attr(speed,'aria-label','演示速度 '+rate+' 倍，点击切换');
      draw(0);
    };
    set(running); draw(0);
    return {pause:()=>set(false), stop:()=>{running=false;cancelAnimationFrame(raf);}};
  }
  const lead = (title,x,y,dx,dy,anchor='start') => `<g><path class="m-lead" d="M${x} ${y+9} H${dx+(dx>x?-42:42)} L${dx} ${dy}"/><circle cx="${dx}" cy="${dy}" r="3.5" fill="#37404b" stroke="white"/><text x="${x}" y="${y}" text-anchor="${anchor}">${title}</text></g>`;
  const phases = [
    ['进气', '活塞下行，缸内压力下降。进气门打开，空气和喷入进气道的汽油一起进入气缸。'],
    ['压缩', '进、排气门都关闭。曲轴通过连杆推着活塞上行，混合气的体积减小，压力和温度升高。'],
    ['做功', '火花塞点燃混合气，燃烧使缸内压力迅速升高。气体膨胀，推着活塞下行，连杆带动曲轴转动。'],
    ['排气', '排气门打开，活塞上行，把燃烧后的废气推出气缸。回到上止点后，下一次进气开始。']
  ];
  function valve(x, name) {
    return `<g transform="translate(${x} 0)">
      <path d="M-10 43H10V75H-10z" fill="${metal}" stroke="#343e48"/>
      <path class="m-coil-${name}" stroke="#45505d" stroke-width="3" fill="none"/>
      <g class="m-valve-${name}" stroke="#303944" stroke-linejoin="round">
        <path d="M-3 18H3V98Q3 104 18 109V112H-18V109Q-3 104-3 98Z" fill="${metal}"/>
        <rect x="-14" y="21" width="28" height="5" rx="1" fill="${dark}"/>
      </g></g>`;
  }

  function cycle(host) {
    const $ = frame(host,1,'单缸剖面示意','缸径 59 mm · 行程 43 mm',`
      <path d="M330 18V435" class="m-axis"/>
      <path d="M260 86H400V280Q445 326 406 393Q330 470 254 393Q215 326 260 280Z" fill="#edf0f4" stroke="#778290"/>
      <path d="M260 285H239V127H222V110H237V68H423V110H438V127H421V285H400V112H260Z" stroke="#697381" stroke-width="1.4" fill="url(#m-hatch)"/>
      <path d="M251 113H260V280H251Z M400 113H409V280H400Z" fill="${metal}" stroke="#535d69"/>
      <path d="M238 131H250V260H238Z M410 131H422V260H410Z" fill="#a7c9df" opacity=".65" />
      <rect class="m-gas" x="260.5" y="112" width="139" height="64" fill="url(#m-cold)"/>
      <path d="M210 77H270Q309 77 309 110H281Q281 99 266 99H210" fill="#d8ecf8" stroke="#667682" stroke-width="1.4"/>
      <path d="M450 77H390Q351 77 351 110H379Q379 99 394 99H450" fill="#e2e4e7" stroke="#667682" stroke-width="1.4"/>
      <g class="m-inflow" stroke="#3286b3" stroke-width="2.6" fill="none">
        <path class="m-stream-in" d="M211 87H270Q287 87 287 103L273 130" stroke-dasharray="10 7"/>
        <path d="M241 80l9 7-9 7"/></g>
      <g class="m-outflow" stroke="#8b5c4a" stroke-width="2.6" fill="none">
        <path class="m-stream-out" d="M387 130L373 103Q373 87 390 87H449" stroke-dasharray="10 7"/>
        <path d="M416 80l9 7-9 7"/></g>
      ${valve(295,'in')}${valve(365,'out')}
      <g transform="translate(330 0)" stroke="#404a55">
        <path d="M-4 35H4V47H7V76H-7V47H-4Z" fill="white"/>
        ${repeat(4,i=>`<rect x="-9" width="18" y="${49+i*5}" height="3" rx="1" fill="#fff"/>`)}
        <path d="M-11 74H11V86H8V109H-8V86H-11Z" fill="${metal}"/>
        <path d="M-7 108V115H0M0 108V112" stroke-width="2" fill="none"/>
        ${repeat(6,i=>`<path d="M-8 ${88+i*3.5}l16 -1"/>`)}
      </g>
      <path class="m-spark" fill="#fff" stroke="#ec7b18" stroke-width="1.4" d="M328 112l-12 6 12 -2 -5 4 21 -6 -14 1 6 -4z"/>
      <g transform="translate(330 350)">
        ${disk(80,'none','#a2acb7',1)}${disk(71,'#dee3e9','#9da6b1',1)}${disk(50.74,'none','#a2acb7',1)}
        <g class="m-web">
          <path d="M-18 -51A18 18 0 0 1 18 -51L24 -8L61 19A64 64 0 0 1 -61 19L-24 -8Z" fill="${dark}" stroke="#252b31"/>
          <path d="M-46 26Q0 76 46 26M-43 17Q0 64 43 17" stroke="#85909d" stroke-width="2" fill="none"/>
          ${bearing(21)}
        </g>
      </g>
      <g class="m-rod">
        <path d="M-9 0Q-4 113-15 144H15Q4 113 9 0Z" fill="${metal}" stroke="#323d47" stroke-width="1.5"/>
        <path d="M-3 13L-5 132H5L3 13Z" fill="${dark}"/>
        <g transform="translate(0 150.73)">${bearing(18)}</g>
      </g>
      <g class="m-piston">
        <path d="M-69 0H69V47H38Q29 39 17 40H-17Q-29 39-38 47H-69Z" fill="${metal}" stroke="#45505b" stroke-width="1.7"/>
        <path d="M-69 5H69M-69 10H69M-69 15H69" stroke="#34404c" stroke-width="2.7"/>
        <path d="M-65 19H65" stroke="#f5f8f9"/>
        <g transform="translate(0 28)">${bearing(12)}</g>
      </g>
      <g stroke="#7c8793" fill="none"><path d="M429 120.5H458M429 222H458M448 120.5V222"/><path d="M444 128L448 121L452 128M444 214L448 221L452 214"/></g>
      <text x="464" y="177" class="m-small">43 mm</text>
      ${lead('进气门',55,50,292,72)}
      ${lead('排气门',605,50,368,72,'end')}
      <path class="m-lead" d="M332 42L394 16H472"/><text x="480" y="22">火花塞</text>
      <path class="m-piston-lead m-lead"/><text x="55" y="209">活塞</text>
      <path class="m-rod-lead m-lead"/><text x="55" y="297">连杆</text>
      ${lead('曲轴',605,373,351,350,'end')}
      <path class="m-lead" d="M439 267H527L573 239"/><text x="605" y="234" text-anchor="end">气缸壁</text><path class="m-lead" d="M406 267H439"/>
      <path d="M311 431A86 86 0 0 1 244 350M238 359L244 350L250 359" fill="none" stroke="#e42d2a" stroke-width="2"/>
      <g class="m-stroke" fill="none" stroke="#e42d2a" stroke-width="2.6" stroke-linejoin="round"><path d="M213 145V184M206 177L213 184L220 177"/></g>`,
      controls(`<div class="m-timer"><input class="m-slider" type="range" min="0" max="720" value="90" aria-label="曲轴角度（度）"><div class="m-ticks">${[0,180,360,540,720].map(n=>`<span>${n}°</span>`).join('')}</div></div><output class="m-angle">90°</output>`),
      heading('ZX459MR / 470 mL','四冲程循环','四个气缸并排，共用一根曲轴。曲轴每转两圈，每缸的活塞往复两次，其中只有一次下行由燃烧推动。')+
      `<div class="m-segment">${phases.map(p=>`<button type="button" title="定位到${p[0]}冲程">${p[0]}</button>`).join('')}</div>
      <div class="m-stage-note"><h3></h3><p></p></div>
      <div class="m-stats"><div><small>距上止点</small><div><b></b> <small>mm</small></div></div><div><small>进气门</small><span></span></div><div><small>排气门</small><span></span></div></div>`+
      foot('每缸有 4 个气门，图中画出 1 个进气门和 1 个排气门。连杆长度为示意值，配气和点火时刻已简化。',122,'121–122',[[7368,'活塞与曲轴'],[7364,'配气机构']]));
    const slider = $('.m-slider'), output = $('.m-angle'), piston = $('.m-piston'), rod = $('.m-rod'), web = $('.m-web'), gas = $('.m-gas');
    const pistonLead = $('.m-piston-lead'), rodLead = $('.m-rod-lead'), motion = $('.m-stroke');
    const title = $('.m-stage-note h3'), desc = $('.m-stage-note p'), valves = host.querySelectorAll('.m-stats span');
    const distance = $('.m-stats b'), buttons = host.querySelectorAll('.m-segment button');
    const inlet = $('.m-inflow'), exhaust = $('.m-outflow'), spark = $('.m-spark');
    const stems = ['in','out'].map(k => [$('.m-valve-'+k), $('.m-coil-'+k), $('.m-stream-'+k)]);
    let theta = 90, current = -1;
    const r=50.74, L=150.73; // pixels, 2.36 px per millimetre
    function draw(dt) {
      if (dt) theta = (theta+dt*76)%720;
      const stage = Math.min(3,Math.floor(theta/180));
      const x = r*sin(theta*rad), y = 350-r*cos(theta*rad);
      const pin = y-Math.sqrt(L*L-x*x), top=pin-28;
      move(piston,`translate(330 ${top})`);
      move(web,`rotate(${theta})`);
      move(rod,`translate(330 ${pin}) rotate(${-Math.asin(x/L)/rad})`);
      attr(pistonLead,'d',`M55 218H185L268 ${top+24}`);
      attr(rodLead,'d',`M55 306H213L${330+x*.45} ${pin*.55+y*.45}`);
      attr(gas,'height',top-112);
      attr(gas,'opacity',stage===2 ? 1-(theta-360)/340 :stage===1 ? .6+(theta-180)/450 : .9);
      attr(spark,'visibility',theta>=360 && theta<380?'visible':'hidden');
      distance.textContent=((top-120.53)/2.36).toFixed(1);
      const deg = Math.floor(theta);
      slider.value=deg; output.textContent=deg+'°'; fillRange(slider);
      if(stage!==current) {
        current=stage;
        buttons.forEach((b,i)=>pressed(b,i===stage));
        title.innerHTML=`${phases[stage][0]}冲程<small>${stage*180}° – ${(stage+1)*180}°</small>`;
        desc.textContent=phases[stage][1];
        attr(gas,'fill',['url(#m-cold)','#a7d3ec','url(#m-fire)','#bac3cf'][stage]);
        move(motion,stage%2?'translate(0 329) scale(1 -1)':'');
      }
      const lift = 16*sin((theta%180)*rad);
      inlet.style.visibility=stage===0 && lift>.01?'visible':'hidden';
      exhaust.style.visibility=stage===3 && lift>.01?'visible':'hidden';
      stems.forEach(([valve,coil,flow],i)=>{
        const h=stage===(i?3:0) ? lift : 0;
        move(valve,`translate(0 ${h})`);
        attr(coil,'d','M-13 '+(26+h)+repeat(6,j=>`L${j%2?-13:13} ${26+h+(j+1)*(40-h)/6}`));
        attr(flow,'stroke-dashoffset',-theta*.74);
        const open = h>.01;
        if (valves[i].textContent!==(open?'开启':'关闭')) {
          valves[i].textContent=open?'开启':'关闭';
          valves[i].classList.toggle('m-on',open);
        }
      });
      attr(motion,'visibility',lift<.02?'hidden':'visible');
    }
    const p = player(host,draw);
    slider.oninput=()=>{p.pause();theta=Number(slider.value);draw(0);};
    buttons.forEach((b,i)=>b.onclick=()=>{p.pause();theta=i*180+90;draw(0);});
    return p.stop;
  }

  // Successive speed reductions. The tooth shapes are illustrative, while
  // the angular velocities use the ratios published for the ZX500GS-2.
  function cog(radius, n, fill, holes=6) {
    const h = Math.min(4.5, radius*2.65/n);
    const d = repeat(n,i=>[-.48,-.26,-.16,.16,.26].map((f,j)=>{
      const a=2*pi*(i+f)/n, r=radius+((j===2||j===3)?h:-h);
      return `${i+j?'L':'M'}${(cos(a)*r).toFixed(2)} ${(sin(a)*r).toFixed(2)}`;
    }).join(''));
    return `<path d="${d}Z" fill="${fill}" stroke="#333d48" stroke-width="1.3" stroke-linejoin="round"/>${disk(radius-h-3, 'none','#6c7580',1)}
    ${repeat(holes,i=>`<g transform="rotate(${i*360/holes}) translate(0 ${-radius*.61})">${disk(radius*.12,'#43505f','#222b37',1)}</g>`)}
    <path d="M0 ${-radius+h+1}v${radius*.2}" stroke="#e42d2a" stroke-width="4" stroke-linecap="round"/>`;
  }
  const {gears,primary,final:secondary}=ZXDrive;
  function drive(host) {
    const front=21, rear=front*secondary;
    const span = 264, delta=Math.asin((rear-front)/span);
    const a = -front*sin(delta), b = front*cos(delta), c = span-rear*sin(delta), d=rear*cos(delta);
    // Common external tangents of the two chain sprockets.
    const line = `M${a} ${-b} L${c} ${-d} A${rear} ${rear} 0 1 1 ${c} ${d} L${a} ${b} A${front} ${front} 0 0 1 ${a} ${-b}Z`;
    const rEngine=Math.hypot(82,50)/(1+primary);
    const $ = frame(host,2,'传动路径示意','各轴转速 · r/min',`
      <path class="m-axis" d="M15 227H646M502 70V378M238 100V349"/>
      <g transform="translate(502 227)"><g class="m-wheel">
        ${disk(127,'url(#m-tyre)','#1a1f26',2)}
        ${disk(122,'none','#515863',1.4)}
        ${repeat(48,i=>`<path d="M-1 -126l4 7" transform="rotate(${i*7.5})" stroke="#171d23" stroke-width="2.6"/>`)}
        ${disk(110,'none','#505965',1.6)}
        ${disk(102,'#eff1f4','#171e25',7)}
        ${disk(99,'none','#717c87',2)}
        ${repeat(5,i=>`<g transform="rotate(${i*72})"><path d="M-10 -18L-24 -98H-14L-3 -57L10 -100H20L9 -18Z" fill="${dark}" stroke="#171e25"/></g>`)}
        ${cog(rear,44,face,10)}${bearing(27)}
        <path d="M-10 -110H10" stroke="#ed302c" stroke-width="4"/>
      </g></g>
      <g transform="translate(66 211)"><g class="m-crank">${cog(rEngine,20,metal)}${bearing(13)}</g></g>
      <g transform="translate(148 161)"><g class="m-outer">${cog(rEngine*primary,39,'#a6b0bb',9)}${disk(53,dark)}${repeat(18,i=>`<path d="M0 -54V-43" stroke="#aeb7c2" stroke-width="7" transform="rotate(${i*20})"/>`)}</g>
        <g class="m-inn"></g><g class="m-clutch-open" visibility="hidden">${disk(29,'#fff','#dc342e',2)}<path d="M-12 0H-5M5 0H12M-7 10L7 -10" stroke="#dc342e" stroke-width="3"/></g>
      </g>
      <g transform="translate(238 227)"><g class="m-output"></g>
        <g class="m-small-gear">${cog(front,14,metal,0)}${bearing(10)}</g>
        <path d="${line}" fill="none" stroke="#222d38" stroke-width="8"/>
        <path d="${line}" fill="none" stroke="#76818c" stroke-width="5"/>
        <path class="m-links" d="${line}" fill="none" stroke="#f3f5f7" stroke-width="3.6" stroke-linecap="round"/>
      </g>
      <path class="m-lead" d="M65 173V110L42 90H13M148 93V55H277M238 318V361H127M502 360V389H615"/>
      <text x="24" y="51">曲轴</text><text x="24" y="78" class="m-num m-rpm0"></text>
      <text x="165" y="42">离合器内毂</text><text class="m-num m-rpm1" x="164" y="82"></text>
      <text x="120" y="351">变速器输出轴</text><text class="m-num m-rpm2" x="120" y="390"></text>
      <text x="518" y="380">后轮</text><text x="518" y="415" class="m-num m-rpm3"></text>
      ${lead('驱动链',343,92,347,187)}
      <path d="M383 152L343 159M351 151L343 159 353 164" stroke="#e42d2a" stroke-width="2" fill="none" class="m-chain-dir"/>
      <path class="m-axis" d="M66 211L148 161L238 227"/>
      `,controls(`<span class="m-control-note">慢放演示 · 1/120 实际转速</span><button type="button" class="m-outline" aria-pressed="false">分离离合器</button>`),
      heading('ZX500GS-2 / 6-SPEED','动力怎样到达后轮','曲轴先带动离合器外毂。摩擦片压紧后，内毂带动变速器输入轴，输出轴再通过链条驱动后轮。')+`
      <div><label class="m-range">曲轴转速<output><b></b> <small>r/min</small></output></label>
        <input type="range" aria-label="曲轴转速，每分钟转数" class="m-slider" min="1500" max="13500" value="6000" step="100">
      </div>
      <div><div class="m-range">选择挡位<small class="m-ratio"></small></div><div class="m-segment" style="--cols:6">${gears.map((_,i)=>`<button type="button" aria-label="${i+1} 挡">${i+1}</button>`).join('')}</div></div>
      <div><div class="m-side-number"><span>后轮转速</span><span><strong></strong> <small>r/min</small></span></div>
        <output class="m-equation"></output><p class="m-compare"></p></div>`+
      foot('按初级、挡位和末级传动比依次折算。假设离合器接合时无滑差。齿数、轴位与各挡切换过程仅作示意。',124,'123–124',[[7371,'离合器'],[7369,'输出轴']]));
    const crank=$('.m-crank'), outer=$('.m-outer'), inner=$('.m-inn'), out=$('.m-output'), small=$('.m-small-gear'), wheel=$('.m-wheel'), links=$('.m-links');
    const slider=$('.m-slider'), clutch=$('.m-outline'), open=$('.m-clutch-open'), arrow=$('.m-chain-dir');
    const buttons=host.querySelectorAll('.m-segment button'), label=$('.m-range b');
    const note=$('.m-compare'), speed=$('.m-side-number strong'), eq=$('.m-equation');
    const scaleNote=$('.m-control-note'), multiplier=$('.m-speed');
    const rates=[0,1,2,3].map(i=>$('.m-rpm'+i));
    const pitch=links.getTotalLength()/Math.round(links.getTotalLength()/(front*2*pi/14));
    attr(links,'stroke-dasharray','0.6 '+(pitch-.6));
    let gear=2, rpm=6000, connected=true, prev=-1;
    let n0=0,n1=0,n2=0,n3=0,n4=0;
    function draw(dt) {
      const da=dt*rpm*6/120; // 120-fold slow motion
      n0-=da;n1+=da/primary;
      if (connected) {n2+=da/primary;n3-=da/(primary*gears[gear]);n4-=da/(primary*gears[gear]*secondary);}
      move(crank,`rotate(${n0})`);move(outer,`rotate(${n1})`);move(inner,`rotate(${n2})`);
      move(out,`rotate(${n3})`);move(small,`rotate(${n3})`);move(wheel,`rotate(${n4})`);
      attr(links,'stroke-dashoffset',-n3*rad*front);
      const msg = '慢放演示 · 1/'+Math.round(120/parseFloat(multiplier.textContent))+' 实际转速';
      if (scaleNote.textContent!==msg) scaleNote.textContent=msg;
    }
    function update() {
      rpm=Number(slider.value);
      const ratio=gears[gear], k=primary*ratio*secondary;
      if (gear!==prev) {
        const inputR=Math.hypot(90,66)/(ratio+1);
        const teeth=[13,18,19,21,25,27][gear];
        inner.innerHTML=cog(inputR,teeth,'#dce3e9')+bearing(14);
        out.innerHTML=cog(inputR*ratio,Math.round(teeth*ratio),dark,8)+disk(26,face);
        prev=gear;
      }
      fillRange(slider);label.textContent=fmt(rpm);
      $('.m-ratio').textContent=`挡位速比 ${ratio.toFixed(3)}`;
      speed.textContent=connected?fmt(rpm/k):'0';
      eq.textContent=connected?`${fmt(rpm)} ÷ (1.949 × ${ratio.toFixed(3)} × 3.142)`:'输入轴与离合器外毂分离';
      note.textContent=connected?`后轮转一圈，曲轴转 ${k.toFixed(2)} 圈。在相同发动机转速下，六挡的后轮转速约为一挡的 ${(gears[0]/gears[5]).toFixed(2)} 倍。`:'假设后轮原本静止。曲轴和离合器外毂仍在转，后轮却得不到驱动力。若车辆正在滑行，后轮可以继续转动。';
      [rpm,connected?rpm/primary:0,connected?rpm/primary/ratio:0,connected?rpm/k:0].forEach((n,i)=>rates[i].textContent=fmt(n));
      attr(open,'visibility',connected?'hidden':'visible');
      attr(arrow,'visibility',connected?'visible':'hidden');
      clutch.textContent=connected?'分离离合器':'接合离合器';pressed(clutch,!connected);
      buttons.forEach((b,i)=>pressed(b,gear===i));
      draw(0);
    }
    buttons.forEach((b,i)=>b.onclick=()=>{gear=i;update();});
    slider.oninput=update;
    clutch.onclick=()=>{connected=!connected;update();};
    update();
    return player(host,draw).stop;
  }

  const parts = [
    ['摇臂枢轴','双摇臂的前端通过枢轴连接车架。后轮越过凸起时，摇臂绕这根轴转动，后轮轴沿圆弧运动。'],
    ['两侧支臂','两根钢制支臂在前端连成一体，后端分别支承后轮轴的两端。后轮上下运动时，两臂一起摆动。'],
    ['后轮轴','后轮轴横跨两根支臂。轮毂通过轴承绕它旋转，轮胎受到的力通过轮毂、轴承和轮轴传给摇臂。'],
    ['驱动链','从骑手的位置看，链条在后轮左侧。小链轮牵动链条，链条拉动后链轮，驱动后轮。'],
    ['后制动卡钳','后轮右侧的制动盘与车轮一起转动。踩下后制动踏板，液压推动浮动卡钳的活塞，制动片夹住制动盘。'],
    ['链条调节器','两个调节器分别位于后轮轴两端。它们共同确定后轮轴的前后位置，影响链条松紧和后轮与车架的对正。']
  ];
  function swing(host) {
    const label=(i,left,y,dx,dy)=>{
      const x=left?20:502;
      return `<g class="m-select" data-component="${i}">
      <path class="m-lead" d="M${x+69} ${y} H${left?178:482}L${dx} ${dy}"/>
      <rect class="m-choice" x="${x}" y="${y-21}" width="138" height="42" rx="7"/>
      <text x="${x+69}" y="${y+6}" text-anchor="middle">${parts[i][0]}</text>
      <circle class="m-node" cx="${dx}" cy="${dy}" r="4" fill="#333c46" stroke="white" stroke-width="1.3"/></g>`;
    };
    const item=(i,shape)=>`<g class="m-detail" data-component="${i}"><g>${shape}</g></g>`;
    const $=frame(host,3,'后悬架俯视示意','左、右以骑手为准',`
      <path class="m-axis" d="M330 8V442M179 60H481M155 265H512"/>
      <path d="M330 33V11M323 18L330 11L337 18" stroke="#56606c" stroke-width="2" fill="none"/>
      <text class="m-small" x="342" y="28">车头</text>
      ${item(1,`<path class="m-metal" fill="${dark}" stroke="#1f2630" stroke-width="1.6" d="M216 57H444V306H415L402 106Q400 91 383 91H277Q260 91 258 106L245 306H216Z"/>
        ${repeat(2,i=>`<g transform="${i?'translate(660 0) scale(-1 1)':''}">
          <path d="M222 76H266L239 114L232 235H222Z" fill="#8b94a0" opacity=".6"/>
          <path d="M216 87H227L234 224M224 297V111L253 81H273" fill="none" stroke="#b8c0c8" stroke-width="1.1"/>
          <rect x="219" y="238" width="25" height="60" rx="3" fill="#1e252d" stroke="#8a919c"/>
        </g>`)}
        <path d="M260 71H400V84H260Z" fill="#414c59" stroke="#939dab"/>
        <path d="M289 83L274 72 M371 83L386 72" stroke="#98a4b2"/>`)}
      ${item(0,`<rect class="m-metal" x="195" y="52" width="270" height="16" fill="${face}" stroke="#46505c"/>
        ${repeat(2,i=>`<g transform="translate(${202+i*230} 46)"><rect width="26" height="28" rx="2" fill="${metal}" stroke="#39434e"/><path d="M4 1V27M22 1V27" stroke="#343c45"/></g>`)}
        <path d="M185 60H475" class="m-axis"/>`)}
      ${item(3,`<rect x="254" y="221" width="15" height="88" fill="${metal}" stroke="#48525e" rx="4"/>
      <rect x="256" y="205" width="9" height="120" fill="#4b5863" stroke="#303944"/>
      <rect class="m-metal" x="255" y="12" width="11" height="312" fill="${face}" stroke="#454f59" rx="3"/>
      ${repeat(26,n=>`<g transform="translate(260 ${19+n*12})">
        <rect x="-6" y="-6" width="13" height="11" rx="2" fill="none" stroke="#2b3440" stroke-width="2"/>
        <path d="M-5 -4H6" stroke="#fff" opacity=".6"/>
        <path d="M-8 4H8" stroke="#4a5460" stroke-width="3"/></g>`)}
      <path d="M266 233L273 240V290L266 297" fill="${dark}"/>`)}
      ${item(4,`<rect x="386" y="222" width="12" height="86" fill="${metal}" stroke="#48525e"/>
        <rect class="m-metal" x="396" y="196" width="5" height="138" fill="${face}" stroke="#435262"/>
        <path d="M411 264H406V221Q406 213 398 213H388V244Q395 246 401 267V279H411Z" fill="${metal}" stroke="#27323f"/>
        <rect class="m-metal" x="384" y="197" width="27" height="41" rx="7" fill="${dark}" stroke="#202933"/>
        <rect x="387" y="202" width="21" height="14" rx="3" fill="#929ba5" stroke="#303945"/>
        <circle cx="399" cy="227" r="6" fill="${face}" stroke="#252d35"/>
        <path d="M395 227H403" stroke="#29323c" stroke-width="2"/>`)}
      <rect x="269" y="237" width="122" height="56" rx="10" fill="${face}" stroke="#454f5b"/>
      ${item(5,repeat(2,i=>`<g transform="translate(${i?429:231} 265)">
        <rect class="m-metal" x="-15" y="-17" width="30" height="35" fill="${metal}" stroke="#495560"/>
        <path d="M-15 -11H15M-15 11H15M0 17V51" stroke="#39434e" stroke-width="2"/>
        <rect x="-4" y="18" width="8" height="34" fill="${metal}" stroke="#49525f"/>
        ${repeat(12,n=>`<path d="M-4 ${19+n*2.8}l8 1" stroke="#3c4550"/>`)}
        <path d="M-15 35H15V42H-15Z M-8 42H8V48H-8Z" fill="${face}" stroke="#4e5964"/>
      </g>`))}
      <g class="m-tyre">
        <rect x="277" y="101" width="106" height="328" rx="51" fill="url(#m-tyre)" stroke="#242931" stroke-width="2"/>
        ${repeat(2,i=>`<g transform="${i?'translate(660 0) scale(-1 1)':''}">
          <path d="M287 165Q287 127 311 116M287 165V367Q287 398 313 414" stroke="#59626d" stroke-width="1.6" fill="none"/>
          ${repeat(8,j=>`<g transform="translate(0 ${j*31})"><path d="M280 148L312 170L321 190L301 167L280 154Z" fill="#1e242b"/><path d="M280 154L301 167L321 190" stroke="#505961" fill="none"/></g>`)}
        </g>`)}
        <path d="M330 107V422" stroke="#7a828c" opacity=".45" stroke-dasharray="3 5"/>
      </g>
      <g class="m-bearings" visibility="hidden">${repeat(2,i=>`<g transform="translate(${i?372:288} 265)">
         <rect x="-11" y="-25" width="22" height="50" fill="${metal}" stroke="#42515f"/>
         <circle cy="-15" r="6" fill="${face}" stroke="#4d5d6d"/><circle cy="15" r="6" fill="${face}" stroke="#4d5d6d"/>
      </g>`)}</g>
      ${item(2,`<path class="m-metal m-through" d="M205 259H455V271H205Z" fill="${metal}" stroke="#424c59"/>
        <path class="m-metal" d="M205 259H273V271H205Z M387 259H455V271H387Z" fill="${metal}" stroke="#424c59"/>
        ${repeat(2,i=>`<g transform="translate(${i?451:209} 265)"><rect x="-6" y="-14" width="12" height="28" fill="${face}" stroke="#2b323d"/><path d="M-6 6H6 M-6 -6H6" stroke="#3c4653"/></g>`)}
        <path class="m-axis" d="M173 265H488" stroke-width="1.4"/>`)}
      ${label(0,false,58,428,60)}${label(1,false,127,426,146)}
      ${label(2,true,260,210,265)}${label(3,true,145,260,163)}
      ${label(4,false,208,399,226)}${label(5,false,337,429,303)}
      <text x="166" y="404" class="m-small" text-anchor="middle">左 · 传动侧</text>
      <text x="494" y="404" class="m-small" text-anchor="middle">右 · 制动侧</text>
      `,`<div class="m-controls"><button class="m-outline" aria-pressed="false" type="button">${icon('xray')}透视后轮</button><span class="m-control-note">点选部件，查看它如何连接后轮。</span></div>`,
      heading('ZX500GS-2 / SWINGARM','钢制双摇臂','从上往下看，后轮夹在两根支臂之间。左侧链轮传递驱动力，右侧制动盘负责减速。')+
      `<div class="m-segment m-swing-grid">${parts.map(([name],i)=>`<button type="button" data-mechanism="${i}"><b>0${i+1}</b>${name}</button>`).join('')}</div>
      <div class="m-stage-note" aria-live="polite"><h3></h3><p></p></div>`+
      foot('图中省略后减震器、链罩及部分紧固件。轮轴和轴承仅示意连接关系，未按实际尺寸绘制。',106,'105',[['arm','双摇臂'],['rear','后轮']]));
    const buttons = host.querySelectorAll('[data-mechanism]'), shapes = host.querySelectorAll('[data-component]');
    const xray = $('.m-outline');
    let transparent=false;
    function showWheel(on) {
      transparent=on;
      pressed(xray,on);
      xray.innerHTML=icon('xray')+(on?'还原后轮':'透视后轮');
      attr($('.m-tyre'),'opacity',on?.13:1);
      attr($('.m-bearings'),'visibility',on?'visible':'hidden');
      attr($('.m-through'),'visibility',on?'visible':'hidden');
      $('.m-control-note').textContent=on?'轮轴穿过轮毂，两侧的轴承让轮毂自由转动。':'点选部件，查看它如何连接后轮。';
    }
    function pick(i) {
      buttons.forEach((b,k)=>pressed(b,k===i));
      shapes.forEach(g=>g.classList.toggle('active',Number(g.dataset.component)===i));
      $('.m-stage-note h3').textContent=parts[i][0];
      $('.m-stage-note p').textContent=parts[i][1];
    }
    buttons.forEach((b,i)=>b.onclick=()=>pick(i));
    shapes.forEach(g=>g.onclick=()=>pick(Number(g.dataset.component)));
    xray.onclick=()=>{showWheel(!transparent);if(transparent) pick(2);};
    showWheel(false);pick(1);
    return ()=>{};
  }

  const build={cycle,drive,swing};
  // A contextual detail view inside the workshop. The caller owns navigation.
  window.mountDiagram=(host,id)=>{
    const stop=build[id](host);
    return ()=>{stop();host.replaceChildren()};
  };
})();

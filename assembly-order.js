// Directed access constraints in this teaching model. A connection in
// ASSEMBLY.links is not, by itself, a reason to remove another assembly.
window.ZXOrder=(()=>{
 const {parts,layers}=ASSEMBLY;
 const engine=new Set([...layers[5].ids,...layers[6].ids]);
 const ids=Object.keys(parts);
 const names={...parts,engine:{id:'engine',name:'发动机总成',layer:5,plate:'7334',num:'1',links:[],
   info:'机体和变速箱一起离开车架。移出总成时，仍在机体内的活塞、连杆和齿轮随总成移动。'}};
 const before={},after={};
 for(const id of Object.keys(names)){before[id]=[];after[id]=[]}
 function need(id,prerequisites,why){
   for(const other of prerequisites.split(' ')){
     before[id].push({id:other,why});
     after[other].push({id,why});
   }
 }
 // Body, controls and electrical supports.
 need('nose','screen mirrorL mirrorR wingL wingR','先让出车头外罩的边缘和安装耳。');
 need('headlamp','nose','外罩包围灯体，遮挡灯组的安装点。');
 need('instruments','screen','从风挡内侧露出仪表上缘。');
 need('maskStay','headlamp instruments','灯体和仪表由车头支架承托。');
 need('saddle','pillion','后座垫覆盖前座垫后缘的连接处。');
 need('battery','saddle','蓄电池位于前座垫下方。');
 need('ecu','saddle battery','座下电气件共用有限的出入空间。');
 need('wiring','battery ecu','移开座下供电和控制器连接，露出主线束。');
 need('plateHolder','pillion','从后座垫下方接近牌照架根部。');
 need('tailLight','pillion tailL tailR','移开尾灯两侧与上方的覆盖件。');
 need('undertray','tailLight plateHolder wiring','座下底板托住线束，后缘与车尾支承相接。');
 need('tank','saddle trimL trimR','油箱后安装耳位于座垫前端和两侧饰板之间。');
 need('airbox','tank','油箱覆盖空滤盒上方。');
 need('throttle','airbox','空滤盒的出口套在进气喇叭口上。');
 need('abs','lines','制动管路接入液压单元。');
 need('pegL','lever','换挡连杆与左脚踏支架相接。');
 need('pegR','silencer','消声器吊耳由右后脚踏支架支承。');

 // The external path leaves the head, crank train and gearbox assembled.
 need('headers','bellyL bellyR silencer','左右下罩围住排气汇合段，后端与消声器相接。');
 need('coolant','sideL sideR','侧罩挡住靠近机体的水管接头。');
 need('fan','sideL sideR','从侧面接近散热器背面的风扇支架。');
 need('radiator','coolant fan','散热器前后连接水管和风扇支架。');
 const outside='sideL sideR bellyL bellyR headers coolant wiring throttle lever chain';
 need('engine',outside,'让出发动机移出空间，并解除车架与发动机之间的连接。');
 need('coverL','sideL','左侧整流罩挡住发电机侧盖边缘。');
 need('coverR','sideR','右侧整流罩挡住离合器侧盖边缘。');
 need('starter','wiring alternator','起动电机与电缆相连，减速齿轮位于发电机一侧。');
 need('alternator','coverL','发电机位于左侧盖内。');
 need('coils','airbox','空滤盒位于点火线圈上方。');
 need('headCover','coils','点火线圈穿过缸盖罩的孔。');
 need('oilFilter','bellyL','从左下方接近机滤盖。');
 need('sump','headers','排气汇合段经过油底壳下方。');
 need('cams','headCover','凸轮轴和轴承座位于盖罩下。');
 need('head','cams throttle headers coolant','露出缸盖接合面，分离进气、排气和冷却接口。');
 need('valves','cams head','气门杆穿过缸盖，气门头朝向燃烧室。');
 need('block','head','缸盖压在缸体上端。');
 need('pistons','block','气缸壁包住活塞和销孔。');
 need('rods','pistons sump','从活塞销和曲轴端分别露出连杆两端。');
 need('clutch','coverR','离合器位于右侧盖内。');
 need('selector','lever clutch','分离外部换挡连杆，露出换挡机构。');
 need('gearbox','selector sprockets','拨叉与齿轮接合，输出轴端连接前链轮。');
 need('crank','rods clutch alternator starter','连杆大头、初级传动和两端附件仍连在曲轴上。');
 need('crankcase',outside+' valves crank gearbox oilFilter','单拆箱体需先移开外部连接和箱体支承的内部机构。');

 // The tyre beads and the disc hardware are accessible after axle release.
 need('frontAxle','frontCaliperL frontCaliperR','卡钳横跨两侧制动盘，限制车轮移出。');
 need('frontTyre','frontAxle','先解除前轴对轮毂的约束，才可分离胎圈。');
 for(const s of ['L','R']){
   need('frontDisc'+s,'frontAxle','先解除前轮轴的约束。');
   need('fork'+s,'frontAxle fender bar'+s,'叉脚与轮轴、挡泥板相连，手把夹在叉管上。');
 }
 need('frontRim','frontTyre frontDiscL frontDiscR','轮胎和两侧制动盘装在轮辋与轮毂上。');
 need('yokes','forkL forkR maskStay','两根前叉在联板内，车头支架靠近转向头。');
 need('sprockets','chain','链条与前后链轮啮合。');
 need('rearAxle','rearCaliper chain','后卡钳跨在制动盘外，链条绕在后链轮上。');
 need('rearDisc','rearAxle','先解除后轴对轮毂的约束。');
 need('rearTyre','rearAxle','先解除后轴的约束，才可分离胎圈。');
 need('rearRim','rearTyre rearDisc sprockets','后轮毂两侧分别安装制动盘和链轮。');
 need('swingarm','rearAxle shock','后轮轴和减震器下支点连接两侧摇臂。');
 // The frame is what remains after the supported groups have left the bike.
 need('frame',['engine',...ids.filter(k=>!engine.has(k)&&k!=='frame')].join(' '),'主车架是其余总成的支承，最后移出。');
 const reason={
   sideL:'露出左侧水路和机体安装耳。',sideR:'露出右侧水管和发动机支点。',
   bellyL:'让出排气头段左侧的空间。',bellyR:'让出排气管及机体下方的空间。',
   headers:'四根头段与缸盖排气口相接。',coolant:'解除机体与散热器之间的水路连接。',
   wiring:'解除线束与点火、起动和传感器的连接。',throttle:'进气歧管接在缸盖进气口。',
   lever:'换挡连杆接到变速箱的换挡轴。',chain:'让链条脱离变速箱输出端的前链轮。'
 };
 return {before,after,engine,names,reason};
})();

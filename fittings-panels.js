// Reuse the actual curved panel meshes, including their inside faces. The
// direction is for opening up a view, not an order of workshop operations.
window.ZXPanelFittings=(()=>{
 const data=[];
 function panel(plate,num,axis,why,options={}){
   const map=ZXBodyMap[plate]||ZXFrameMap[plate]||ZXPowerMap[plate];
   const group=map.groups?.[num]||map.base;
   const names=map.meshes[num];
   data.push({plate:String(plate),owner:[group].flat()[0],axis,why,
    items:[[num,'surface']],surfaces:[names].flat(),...options});
 }
 for(const sign of [1,-1]){
   const left=sign===1;
   panel(left?7342:7344,left?14:11,[0,-.18,sign],'下侧护板沿前侧护板下缘拼接，拆开后可以对照两片相接的边线。');
   panel(7314,left?1:4,[0,.45,sign],'上侧护板位于仪表两旁，向下与同侧的下段连接。');
   panel(7314,left?6:7,[0,-.12,sign],'下段沿外罩内侧延伸，上缘和仪表旁的护板相接。');
   panel(left?7343:7345,left?4:14,[0,.24,sign],'饰板贴在翼片表面，拆出后可以看到翼片本体。');
   panel(7315,2,[0,0,sign],'反光片位于前挡泥板外侧，棱镜面朝外。',{side:sign});
 }
 panel(7313,3,[-1,.45,0],'内护板贴合车头外罩内侧，向外移开可查看背面的轮廓。');
 panel(7313,6,[-1,0,0],'饰条沿内护板的边缘收口。');
 panel(7349,4,[.5,1,0],'围板沿仪表边缘包覆车头支架，开口对着仪表。');
 panel(7349,9,[-1,.14,0],'密封件位于进气道与车头支架的交界处，贴合接合面的轮廓。');
 panel(7307,6,[-.43,1,0],'前护板覆盖油箱前缘，向上分离后可对照油箱和前方安装点。');
 panel(7341,4,[-1,-.52,0],'前下护板位于前灯下方，沿车头下缘收口。');
 panel(7319,6,[0,.6,1],'座垫饰板沿座垫侧缘接到左后侧板上。');
 panel(7320,6,[.55,1,0],'中央护板跨过车尾，连接左右两侧的内护板。');
 panel(7348,7,[.7,1,0],'上支架从尾灯上缘连接尾部支承结构。');
 panel(7348,11,[.7,-1,0],'下支架托住尾灯下缘，与上方固定点一起限制灯体摆动。');
 panel(7335,5,[0,1,.28],'挡泥板跨过后胎前上方，向上移开可对照左右支点和护链板。');
 panel(7335,6,[0,0,1],'连接链节的两根销轴穿过相邻套筒。这里选取上方直线段的一节展示，实际位置随链条移动。',{instances:{plates:[42,43],pins:[21,22]}});
 return data;
})();
